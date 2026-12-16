import { useState } from 'react';
import { Button, cn, LABEL, ROW } from '@ssccsorg/skene-frame/ui';
import { useConnect } from './connect';
import { CONNECT_PREFIX, parseConnectString, reachable, type AgentStatus, type Fields } from './works';

/**
 * The stack's own settings: which server this frame is a window over, and what that server says it is.
 *
 * This is works' connect form, because the two windows reach one stack and a person who has learned one has
 * learned the other. The fields are the four `connect` reads, and the paste field fills all four so a phone
 * can be given a server in one line rather than four that have to arrive in order.
 *
 * The fields are drawn from the state the requests use but are not that state while they are being typed at.
 * A connect is what writes them, so a typo left in the form leaves the stored credential alone and the next
 * launch still reaches the server that worked.
 *
 * Under the form is the server's own answer: the URL, where the token came from, which store holds the
 * record, and a line per agent. A roster and not a panel, because it is the same reading the space draws,
 * asked at the scale of the host.
 *
 * The dots are the one thing this card says twice. The transport sits above readiness, since a dropped
 * connection is the one thing readiness cannot see, so a row reads its agent's transport first and its
 * readiness after.
 */

const FIELD = 'w-full rounded-sm border bg-transparent px-1.5 py-0.5 text-[11.5px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';
const HINT = 'text-[11.5px] text-muted-foreground';

/** What an agent's own state draws as. The blocked and busy cases arrive with the room, which owns them. */
const MARK: Record<string, string> = {
  on: 'bg-working',
  off: 'border-[1.5px] border-offline',
};

function markOf(agent: AgentStatus): string {
  if (agent.connected === false) return 'off';
  return agent.ready ? 'on' : 'off';
}

function detailOf(agent: AgentStatus): string {
  if (agent.connected === false) return 'not connected to the server';
  if (agent.ready) return `${agent.capabilities.transport}${agent.capabilities.parallel ? ', parallel' : ''}`;
  return agent.last_error ?? 'not ready';
}

export function ConnectCard() {
  const stored = useConnect((state) => state.fields);
  const agents = useConnect((state) => state.agents);
  const recordStore = useConnect((state) => state.recordStore);
  const workspace = useConnect((state) => state.workspace);
  const live = useConnect((state) => state.live);
  const down = useConnect((state) => state.down);
  const busy = useConnect((state) => state.busy);
  const failure = useConnect((state) => state.error);
  const connect = useConnect((state) => state.connect);
  const report = useConnect((state) => state.report);

  const [draft, setDraft] = useState<Fields>(stored);
  const [paste, setPaste] = useState('');
  const [said, setSaid] = useState('');
  const [exporting, setExporting] = useState('');

  const write = (key: keyof Fields) => (value: string) => setDraft({ ...draft, [key]: value });

  const fill = () => {
    try {
      setDraft(parseConnectString(paste));
      // Cleared once it is in the fields: the line carries both credentials, and this is the screen it was
      // pasted onto.
      setPaste('');
      setSaid('');
    } catch (error) {
      setSaid(error instanceof Error ? error.message : String(error));
    }
  };

  const submit = async () => {
    setSaid('');
    await connect(draft);
    setSaid('');
  };

  const exportLogs = async () => {
    setExporting('collecting');
    try {
      const bundle = await report([]);
      setExporting(`written to ${bundle.path}`);
      const file = new File([bundle.text], 'kletos-diagnostics.txt', { type: 'text/plain' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(bundle.text);
        setExporting(`written to ${bundle.path}; copied to the clipboard`);
      }
    } catch (error) {
      setExporting(error instanceof Error ? error.message : String(error));
    }
  };

  const trouble = said || failure;

  return (
    <div data-region="connect" className="flex flex-col gap-1.5">
      <h2 className={cn(LABEL, 'px-0 pb-0.5')}>Connect</h2>
      {!reachable() ? (
        <p className={cn(HINT, 'text-idle')}>
          this view has no shell, so it reaches no stack: open it through the window, which is where the
          commands are.
        </p>
      ) : null}

      <label className="flex flex-col gap-0.5">
        <span className={HINT}>Connect string</span>
        <input
          type="password"
          value={paste}
          placeholder={CONNECT_PREFIX + '...'}
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setPaste(event.target.value)}
          className={FIELD}
        />
        <Button size="xs" variant="outline" onClick={fill}>
          Fill the fields below
        </Button>
      </label>

      <label className="flex flex-col gap-0.5">
        <span className={HINT}>Server URL</span>
        <input
          type="url"
          value={draft.baseUrl}
          placeholder="http://127.0.0.1:9191"
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => write('baseUrl')(event.target.value)}
          className={FIELD}
        />
        <span className={HINT}>A bare host:port works; the scheme defaults to http.</span>
      </label>

      <label className="flex flex-col gap-0.5">
        <span className={HINT}>Token (id:key)</span>
        <input
          type="password"
          value={draft.token}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(event) => write('token')(event.target.value)}
          className={FIELD}
        />
        <span className={HINT}>
          Type id:key: the id names an identity on the host and the key authenticates it. An empty token uses
          the one on this machine, from ~/.actus/api_token.
        </span>
      </label>

      <label className="flex flex-col gap-0.5">
        <span className={HINT}>Access client id</span>
        <input
          value={draft.accessId}
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => write('accessId')(event.target.value)}
          className={FIELD}
        />
        <span className={HINT}>
          Only when the host is published behind Cloudflare Access. It comes from a service token, and the id
          without the secret is refused.
        </span>
      </label>

      <label className="flex flex-col gap-0.5">
        <span className={HINT}>Access client secret</span>
        <input
          type="password"
          value={draft.accessSecret}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(event) => write('accessSecret')(event.target.value)}
          className={FIELD}
        />
      </label>

      <Button size="xs" disabled={busy} onClick={() => void submit()}>
        Connect
      </Button>
      {trouble ? <p className="text-[11.5px] text-destructive">{trouble}</p> : null}

      <div data-region="connect-status" className="flex flex-col">
        <div className={cn(ROW, 'px-0 text-muted-foreground')}>
          <span className="flex-1">Server</span>
          <span className="truncate">{down ?? (live ? 'answering' : 'not asked yet')}</span>
        </div>
        <div className={cn(ROW, 'px-0 text-muted-foreground')}>
          <span className="flex-1">Token</span>
          <span className="truncate">{stored.token ? 'typed in this window' : 'from the host, or none'}</span>
        </div>
        <div className={cn(ROW, 'px-0 text-muted-foreground')}>
          <span className="flex-1">Storage</span>
          <span className="truncate">{recordStore || 'the server did not say'}</span>
        </div>
        {workspace?.name ? (
          <div className={cn(ROW, 'px-0 text-muted-foreground')}>
            <span className="flex-1">Workspace</span>
            <span className="truncate">
              {[workspace.name, ...workspace.participants.filter(Boolean)].join(' · ')}
            </span>
          </div>
        ) : null}
        {agents.map((agent) => (
          <div key={agent.name} className={cn(ROW, 'px-0 gap-2')} title={detailOf(agent)}>
            <span className={cn('size-2 shrink-0 rounded-full', MARK[markOf(agent)])} />
            <span className="min-w-0 flex-1 truncate text-foreground">{agent.name}</span>
            <span className="truncate text-muted-foreground">{detailOf(agent)}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-0.5">
        <span className={LABEL}>Diagnostics</span>
        <Button size="xs" variant="outline" onClick={() => void exportLogs()}>
          Export logs
        </Button>
        <span className={HINT}>
          Collects this window's view of the projects and threads with the server's own answers into one file,
          written on the device.
        </span>
        {exporting ? <span className={HINT}>{exporting}</span> : null}
      </div>
    </div>
  );
}
