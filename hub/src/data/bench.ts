// One workload, measured three ways on one host.
//
// The record is identical in all three: three 60-byte addresses (fact, intent, hint), a 5-byte
// origin, a 10-byte media type, and a payload of about 55 bytes. Each engine stores that
// content in its own shape, so what the charts compare is the shape, not the workload.
//
// The engine's rows are not in this file. They are the corpus records `corpus.json` carries in its
// `bench` and `runs` sections, exported by `ktema/corpus/assembly/export.sh`, so the page draws what a
// run measured rather than what someone typed here. A measurement is a run with a key, and the
// sentence under it is the run's own.
//
// A single volume stops at 4 GiB, because the format's offsets are 32 bits. At 495 bytes a
// record that is about 8.7M records, so 10M is not a volume this engine can hold: the ladder
// ends at a million and the ceiling is stated rather than drawn.

import corpus from './corpus.json';
import { revisionLabel } from './revision';

/**
 * One entry per subject: the record's own fields, and the payload as the run wrote it. The export declares no shape,
 * so a run's field names are read here rather than there.
 */
interface Entry<T> {
  key: string;
  subject: string;
  revision: string;
  created: string;
  /** The corpus wire field; the register calls this a statement. */
  claim: string;
  class: string;
  parameters: { sizes?: number[]; samples?: number; sqlite?: string; host?: string; [key: string]: unknown };
  payload: T;
}

/** A rung of the engine's own sweep, as `bench/` writes it. */
interface VolumeRow {
  records: number;
  volume_bytes: number;
  open_us: number;
  point_read_us: number;
  point_read_medium_bytes: number;
  query_us: number;
  query_answers: number;
  query_medium_bytes: number;
  scattered_us: number;
  scattered_answers: number;
  scattered_medium_bytes: number;
  write_us: number;
}

/** A rung of the two baselines, as `bench/peers/` writes them. */
interface LogRow {
  records: number;
  volume_bytes: number;
  map_bytes: number;
  open_us: number;
  point_read_us: number;
  range_us: number;
  range_answers: number;
  write_us: number;
}

interface SqliteRow extends Omit<LogRow, 'map_bytes'> {
  cache_bytes: number;
  point_read_medium_bytes: number;
  range_medium_bytes: number;
  box_answers: number;
  box_scan_us: number;
  box_scan_medium_bytes: number;
  box_indexed_us: number;
  box_indexed_medium_bytes: number;
  box_index_bytes: number;
}

/** The read contract's own probe, as `verify/reads` writes it. */
interface ContractRow {
  records: number;
  framing: number;
  fact: number;
  listing: number;
}

const entries = corpus.bench as unknown as Entry<unknown>[];

/** The model the measurements are read through: which subject is which role, and the constants the run does not measure. */
interface BenchModel {
  roles: { engine: string; peers: string; reads: string };
  labels: { engine: string; peers: string; reads: string };
  rung: number;
  engine_index_bytes: number;
  offset_bits: number;
  sqlite_pragmas: string;
}

const model = (corpus as unknown as { benchModel: BenchModel }).benchModel;

/**
 * The strings a document's placeholders ask for, computed by the corpus's own assembly.
 *
 * A page and the board take the same file, so two renderings of one document cannot state two numbers. A name the
 * document asks for and the export does not compute is caught where the values are written, not in a page.
 */
export const values: Record<string, string> = corpus.values.bench;

/** The record this page draws. */
const measured = entries.find((entry) => entry.subject === model.roles.engine)! as Entry<{ volumes: VolumeRow[] }>;

/** The two baselines the same host measured, from the peers record. */
const peers = entries.find((entry) => entry.subject === model.roles.peers)! as Entry<{
  append_log: LogRow[];
  sqlite_rows: SqliteRow[];
}>;

/** The read contract's counts, from the reads record. */
const contract = entries.find((entry) => entry.subject === model.roles.reads)! as Entry<{
  rows: ContractRow[];
}>;

/** The rung a comparison is stated at, declared by the bench model. */
const AT = model.rung;
const rung = <T extends { records: number }>(rows: T[]): T => rows.find((row) => row.records === AT)!;

export interface Row {
  records: number;
  /** Bytes the medium charges for one record. */
  bytes_per_record: number;
  /** Bytes the volume occupies. */
  volume_bytes: number;
  /** Time to make the volume answerable. */
  open_us: number;
  /** Time to fetch one record by its address. */
  point_read_us: number;
  /**
   * Bytes the store read from the medium to fetch that record. The engine counts them in its channel;
   * the database counts the pages its pager fetched, at its page size; the log maps its file, so its
   * reads are page faults no counter in this harness sees.
   */
  point_read_bytes?: number;
  /** Time to enumerate the addresses in a contiguous tenth of the range. */
  range_us: number;
  range_answers: number;
  /** Bytes the channel read to answer that range. Counted by the engine and by the database's pager; the log maps its file. */
  range_bytes?: number;
  /** Time to append one record once the volume is built. */
  write_us: number;
}

export interface Engine {
  id: 'ktema' | 'log' | 'sqlite';
  name: string;
  rows: Row[];
  color: string;
}

const volumeRows: Row[] = measured.payload.volumes.map((row) => ({
  records: row.records,
  bytes_per_record: Math.round(row.volume_bytes / row.records),
  volume_bytes: row.volume_bytes,
  open_us: row.open_us,
  point_read_us: row.point_read_us,
  point_read_bytes: row.point_read_medium_bytes,
  range_us: row.query_us,
  range_answers: row.query_answers,
  range_bytes: row.query_medium_bytes,
  write_us: row.write_us,
}));

const logRows: Row[] = peers.payload.append_log.map((row) => ({
  records: row.records,
  bytes_per_record: Math.round(row.volume_bytes / row.records),
  volume_bytes: row.volume_bytes,
  open_us: row.open_us,
  point_read_us: row.point_read_us,
  range_us: row.range_us,
  range_answers: row.range_answers,
  write_us: row.write_us,
}));

const sqliteRows: Row[] = peers.payload.sqlite_rows.map((row) => ({
  records: row.records,
  bytes_per_record: Math.round(row.volume_bytes / row.records),
  volume_bytes: row.volume_bytes,
  open_us: row.open_us,
  point_read_us: row.point_read_us,
  point_read_bytes: row.point_read_medium_bytes,
  range_us: row.range_us,
  range_answers: row.range_answers,
  range_bytes: row.range_medium_bytes,
  write_us: row.write_us,
}));

// The ladder is the rungs the engine's own record covers; the baselines measure further, and the memory
// note uses the rung beyond the ladder.
const rungs = new Set(volumeRows.map((row) => row.records));
const atLadder = (rows: Row[]): Row[] => rows.filter((row) => rungs.has(row.records));
const atLadderRaw = <T extends { records: number }>(rows: T[]): T[] => rows.filter((row) => rungs.has(row.records));
const fiveMillion = peers.payload.append_log.reduce((a, b) => (a.records > b.records ? a : b));

export const engines: Engine[] = [
  {
    id: 'ktema',
    name: 'Ktema',
    color: 'var(--accent)',
    rows: volumeRows,
  },
  {
    id: 'log',
    name: 'Append log',
    color: 'var(--fg-2)',
    rows: atLadder(logRows),
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    color: 'rgb(122, 121, 119)',
    rows: atLadder(sqliteRows),
  },
];

/**
 * The index a volume has to hold to answer by address.
 *
 * The bare log builds one map entry per record, and the bytes are what it allocated. The
 * engine's series is its optional structural index: a fixed array of alphabet-sized levels,
 * about 354 kB on a 32-bit target, whose size does not follow the record count. This
 * benchmark does not build it, because it opens the volume without record maps, so the
 * measured run answers a box query by walking the log instead. A database keeps its index in
 * a file, so the memory it holds is the page cache that file is read through, taken after the
 * range query; it grows to about the size the cache was configured with and stops there.
 */
export const indexMemory = {
  engine_bytes: model.engine_index_bytes,
  log: atLadderRaw(peers.payload.append_log).map((row) => ({ records: row.records, bytes: row.map_bytes })),
  sqlite: atLadderRaw(peers.payload.sqlite_rows).map((row) => ({ records: row.records, bytes: row.cache_bytes })),
  /** Measured at five million, beyond the drawn ladder, for the projection the text states. */
  log_at_five_million: fiveMillion.map_bytes,
} as const;

/** The volume ceiling the format imposes, and what it costs at this record size. */
export const ceiling = {
  bytes: 2 ** model.offset_bits - 1,
  records: Math.floor((2 ** model.offset_bits - 1) / rung(volumeRows).bytes_per_record),
} as const;

/**
 * What one operation costs the medium, counted in the reads the engine asked it for. The probe reads the same record at
 * two volume sizes, so a cost that follows the volume shows up as a difference rather than as a trend nobody checks.
 */
export const reads = {
  probe: 'verify/reads/check.sh',
  key: contract.key,
  rows: contract.payload.rows,
};

/**
 * One box over a tenth of one axis, at a million records, through each store's own query path.
 *
 * The engine's address is computed, so a box costs the same whichever axis it constrains and it holds no index. A
 * database stores one order, so a box that matches that order is a range read and any other is a scan, or an index
 * built for that one shape. The indexed rows carry the bytes that index occupies. Every number is the run's: a renamed
 * field is a build failure rather than a zero.
 */
export const boxes = {
  records: AT,
  rows: [
    {
      store: 'Ktema, the leading axis',
      answers: rung(measured.payload.volumes).query_answers,
      us: rung(measured.payload.volumes).query_us,
      bytes: rung(measured.payload.volumes).query_medium_bytes,
      index_bytes: 0,
    },
    {
      store: 'Ktema, an inner axis',
      answers: rung(measured.payload.volumes).scattered_answers,
      us: rung(measured.payload.volumes).scattered_us,
      bytes: rung(measured.payload.volumes).scattered_medium_bytes,
      index_bytes: 0,
    },
    {
      store: 'SQLite, the key range',
      answers: rung(peers.payload.sqlite_rows).range_answers,
      us: rung(peers.payload.sqlite_rows).range_us,
      bytes: rung(peers.payload.sqlite_rows).range_medium_bytes,
      index_bytes: 0,
    },
    {
      store: 'SQLite, an inner axis',
      answers: rung(peers.payload.sqlite_rows).box_answers,
      us: rung(peers.payload.sqlite_rows).box_scan_us,
      bytes: rung(peers.payload.sqlite_rows).box_scan_medium_bytes,
      index_bytes: 0,
    },
    {
      store: 'SQLite, an inner axis, indexed',
      answers: rung(peers.payload.sqlite_rows).box_answers,
      us: rung(peers.payload.sqlite_rows).box_indexed_us,
      bytes: rung(peers.payload.sqlite_rows).box_indexed_medium_bytes,
      index_bytes: rung(peers.payload.sqlite_rows).box_index_bytes,
    },
  ],
};

/** What produced the numbers, so a reader can reproduce them rather than trust them. */
export const source = {
  host: String(peers.parameters.host ?? ''),
  recorded: measured.created.slice(0, 10),
  samples: measured.parameters.samples ?? 0,
  /** The key the engine's rows came from, and the command those rows name. */
  engine: `ktema ${revisionLabel(measured.revision)}, ktema-bench ${volumeRows.map((row) => row.records).join(' ')}`,
  key: measured.key,
  peers: peers.key,
  sqlite: `${peers.parameters.sqlite ?? 'unknown'}, ${model.sqlite_pragmas}`,
} as const;

/** The record a run is, for the link that opens it in Space: the day it was made and the revision it was. */
export interface RunEntry {
  /** What the entry is about: the subject the record was filed under. */
  subject: string;
  label: string;
  key: string;
  created: string;
  revision: string;
  /** The figure this subject's page draws from it, in the words the page uses. */
  heading: string;
}

/**
 * The runs this page is drawn from, each with the record behind it.
 *
 * Every number on the page is one of these records: a reader who has read the page is one press from the run's own
 * figures in Space, where the same rungs are drawn from the same fields.
 */
const roleEntries = [
  { role: 'engine' as const, entry: measured },
  { role: 'peers' as const, entry: peers },
  { role: 'reads' as const, entry: contract },
];

export const runs: RunEntry[] = roleEntries.map(({ role, entry }) => ({
  subject: entry.subject,
  label: `${revisionLabel(entry.revision)} on ${entry.created.slice(0, 10)}`,
  key: entry.key,
  created: entry.created,
  revision: revisionLabel(entry.revision),
  heading: model.labels[role] ?? entry.subject,
}));
