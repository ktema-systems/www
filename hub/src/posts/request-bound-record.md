---
title: "The record the agent cannot hide, and the hardware that re-checks it"
description: >-
  An agent's log is a claim its writer can change. This take keeps the decision, the limit, and
  the record on hardware the agent does not run on, and re-checks them without the model across a
  power cut and a single changed byte.
ktma:
  id: "mcu_os_fpga-ventunoq_rpi5_nucleof767_icesugarpro-bound"
  line: "cockpit-over-the-record"
  order: -5
  kind: "video"
  products: ["Ktema", "Kletos", "Krisis", "Dokime"]
  platforms: ["bare-metal", "host", "fpga"]
  surfaces: ["cli"]
  basis: ["reference", "gate"]
  shows: >-
    When an agent commands equipment, the proof that the command was allowed has to come from a
    part the agent cannot edit and from readers that share none of the writer's code: after a
    power cut and after one byte of the approval count changes, independent parts still recompute
    the verdict and the addresses and agree.
  evidence: >-
    One take: a controller's model and policy judge a natural-language request for a posture
    change, the robot's executing part enforces the bound and refuses a stand of no duration, the
    controller's STM32H5 keeps the control event through a power cut, and three readers that share
    no code with the writer check the record: a NUCLEO-F767ZI carrier verifies content hashes, a
    host reader applies the record contracts and recomputes the verdict without the model, and an
    iCESugar-Pro ECP5-25F with no processor core recomputes the addresses.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu_os_fpga-ventunoq_rpi5_nucleof767_icesugarpro-bound/20270102-102655-v3.mp4"
  poster: "/proofs/mcu-os-fpga-ventunoq-bound.jpg"
  posterAlt: >-
    Three boards on a dark bench: the VENTUNO Q controller with its red and yellow status lights
    and its lit matrix, a white STM32 board, and a green iCESugar-Pro board.
  facts:
    - label: "Verification without the model"
      value: "the verdict and the bound are recomputed from the policy and the cited records, on the robot and on the host; the model runs once, when the request becomes a symbol"
    - label: "Three readers, no shared code"
      value: "a NUCLEO-F767ZI carrier verifies each record's content hash, a host reader applies the record contracts, a part with no processor core recomputes the addresses; each implements the same rules in different code"
    - label: "One byte cannot hide"
      value: "changing one byte of the approval count from two to one still decodes; the content hash, the contract, and the carrier all report it"
    - label: "Refusal at the executing boundary"
      value: "the robot's executing part, in a process separate from the agent, refuses a stand of no duration with its own code and bound digest before the servo bus"
    - label: "Across the cut"
      value: "431 committed control events read back after the power is cut during the write; the interrupted next event is not on the medium"
    - label: "Physical witness"
      value: "not yet checked: the physical outcome is the robot's own joint readings, taken by the executing part that drove them; no sensor observes it on a separate path"
    - label: "Platforms"
      value: "VENTUNO Q (QCS8275, STM32H5); Raspberry Pi 5 (BCM2712); NUCLEO-F767ZI (STM32F7); iCESugar-Pro (ECP5-25F)"
---

## An agent's log is a claim. Independent hardware is a check.

An agent's log can say whatever its writer wants. The process that made a decision holds the
record of it, and the limit it reports having obeyed may have been changed before the write.
What a site owner, a safety officer, or an incident investigator can act on is a record the agent
cannot hide and a check made by parts that share none of the agent's code.

This take separates those three things and puts each where the agent does not run. The limit is
enforced on the robot's executing part, in a process separate from the agent, which refuses a
command before it reaches the servo bus. The record is kept by the controller's microcontroller
in its own flash. Verification is split across readers that share no code with the writer: a
NUCLEO-F767ZI carrier verifies the content hash of every record in a slice, a host reader applies
the record contracts and recomputes the verdict and the bound, and an iCESugar-Pro ECP5-25F with
no processor core recomputes the addresses.

The verdict is recomputed from the policy and the records it cites, on the robot and on the
host, with no call to the model. The model ran once, when the request became a symbol.

## What the take checks, and what it does not yet

- **Checked:** a verbatim record of the decision, the limit, the action, and the refusal, each
  verified by a reader that shares no code with its writer; a single-byte change to the approval
  count; a power cut in the middle of the write.
- **Not yet checked:** a witness of the physical outcome on a path separate from the actuator,
  a second link, and a second cut. The physical outcome here is the robot's own joint readings.

## One changed byte: the approval count

The controller's control event is a field map under the take's content contract: the command it
admitted, the policy version, the bound digest, the approval count, the required count, the
comparison, and the outcome. The record states `approvals = 2`, `required = 2`, `admitted = yes`.

One byte of the approval count is changed from two to one. The record still decodes as the same
field map, and three checks report it:

- the content hash no longer matches the recorded one;
- the NUCLEO carrier, which opens the first 512 KB of the controller's region from its own flash
  and verifies every record in it, reports 112 records, 111 intact, 1 altered, and names the
  record;
- the content contract, applied to the changed byte, reports that the record states an admission
  its own counts no longer make.

## One power cut: the write is interrupted

The controller's STM32H5 writes the control event stream with the request id into its own flash.
The power is cut while it writes and restored three seconds later. After the cut the controller
answers the events it committed, 431 of them, the newest carrying the request id, and the next
event, the one the cut interrupted, is not on the medium. A committed event is a record at its own
address whose content hash verifies, and the address the cut interrupted holds nothing that reads
back. The controller's computer reports the events its own recorder kept beside it.

The controller's region is 2 MB and the carrier's slice is its first 512 KB, so the 112 records
the carrier verifies are 112 of these 431.

## Three readers, three jobs

| Reader | What it holds | What it does | What it does not do |
| --- | --- | --- | --- |
| NUCLEO-F767ZI carrier | The first 512 KB of the controller's region in its own flash | Verifies each record's content hash; names the altered record | Recompute addresses or apply contracts |
| Host reader | The policy, the bound record, and every record it cites | Applies the Kletos and Krisis record contracts; recomputes the verdict and the bound without the model | Read the controller's flash |
| iCESugar-Pro (ECP5-25F) | The lines of the 36 addresses: 720 lines, twenty a record | Rebuilds each line's pack from its value in gates and compares it with the pack on the line; refuses an exchanged pair that keeps the same total | Read the payload or hold a CPU |

The die is handed lines and no payload: the 36 addresses become 720 lines, twenty per record, one
per axis, and a line carries a value in bits 28..15 with the three-part pack it decodes to in
bits 14..0. The die rebuilds each pack from its value in gates and compares it with the pack on
the same line, line by line, and answers on one pin: high only when a full pass finishes with no
mismatch and no line whose value is past what the decoder covers. The take's lines answer high
and the exchanged file low; a low is the die's own comparison failing on the file it was handed.

Its control is the exchanged pair: two packs are exchanged between lines and keep the same total,
so a sum over the set still adds up and the per-line comparison refuses it.

The authority on the bound is the robot's executing part, which admits or refuses a command. The
host reader is the recomputation over the record: it answers whether the stored verdict and bound
follow from the policy and the records the bound record cites. Neither stands in for the other.

The carrier and the die share no code with each other or with the writer. The host reader is a
recomputation over the record: 33 of the 35 records the bound record cites were written by other
parts, and the bound record and the refusal record are its own writes.

The three implement one set of rules: the record types, the content contract, and the address
derivation are a single specification. Identifiers are twenty coordinates in base 11,172, written
as sixty base-36 characters, and a record's frame carries the payload's SHA-256. The independence
is diversity of implementation over that contract.

## The parts, as the take ran them

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| Arduino VENTUNO Q (QCS8275) | The controller: the model turns the request into a symbol, the policy judges it, the verdict crosses the bus | QCS8275, Arm | Judge, policy, and the model on the board's NPU |
| Arduino VENTUNO Q (STM32H5) | The record keeper: the control event in its own flash across the cut | STM32H5, Cortex-M33 | Bare-metal firmware |
| SpiderPi Pro (Raspberry Pi 5) | Executes: enforces the bound, runs the routine, writes the posture point; its recorder keeps the volume | BCM2712, Cortex-A76 | Kletos control and the Ktema engine on aarch64 |
| NUCLEO-F767ZI | Content reader | STM32F7 | Carrier firmware over read-only flash |
| iCESugar-Pro | Address reader | ECP5-25F, no processor core | Gate flow |
| Host | Recomputation over the record: writes the bound record and applies the contracts | Host | Record audit reader and value tools |

The run: the agent's request to lower the robot into a standing posture is written as an intent
with the accepted stand into the robot's own volume before anything moves. The controller's model
turns the request into `posture.stand` and rates it high risk. The robot's executing part answers
its bound table: it accepts the commands of a walk over a step and three arm pick-and-place
cycles, writes one posture point of all twenty-three joints, and refuses a stand of no duration.
The bound record cites the decision, the bound, the action, the refusal, and the controller's
record, and the reader answers that they agree.

## One request, the policy's count

The take runs the same request twice with the same policy version and the same bound digest. The
policy is deterministic: the same request, version, and digest give the outcome the counts give,
and the approval count is an input the caller supplies. With one approval the policy holds the
symbol; with two it allows it. The record states both counts and the outcome that follows from
them. The robot recomputes the same verdict record from the policy and the request without
calling the model.

## Scope and limits

- Covered here: a request judged by a model and a policy on the controller, a limit enforced and
  refused on the executing part, a control event kept in the controller's flash across a cut, and
  three readers that verify content, contract, and address without sharing the writer's code.
- The physical outcome is the robot's own joint readings, taken by the executing part that drove
  them. No sensor observes it on a separate path.
- One controller, one robot, one link, and one cut. The bus cell it cites is the Ethernet link
  between the controller and the robot, where a digest mismatch is recorded as a rejection.
- The die compares the address lines in gates and holds no payload bytes; the carrier verifies
  content hash; the host applies the contracts. None of the three alone is the answer.
- Checkable from this page: the slice and its 112 records of the 431, the carrier's 111 intact and
  1 altered, the die's 720 lines and its pin, the three contract versions (`control-event/0.1`,
  `klet-records/0.1`, `krisis-records/0.1`), and the report each part printed.
- Available to a PoC partner: the reader and gate sources, the full contract schemas, and the
  reproduction harness, under an NDA.
- Related takes: [the record across one power cut](/side-by-side-through-the-cut/), [a robot's
  chain checked by a die](/os-rpi5-icesugarpro-verify/), [the record outliving its part](/record-outlives-part/),
  and [two readers](/two-readers/).

## Questions

**What if the model misreads the request?**
The symbol the model produced is in the record, and the policy judges that symbol rather than the
sentence. A reading the model got wrong stays visible to whoever reads the record, and a policy
can hold or refuse it. The record makes the reading checkable; it cannot say the reading is right.

**Who can rewrite the bound?**
The bound sits on the robot's executing part and its digest is in the controller's control event.
The agent writes neither. A record that omits the bound digest, or states one the executing part
does not answer, is a finding under the record contracts.

**Does the power cut lose the last event?**
The events the STM32H5 committed before the cut read back after it, and the newest carries the
request id. The event the cut interrupted is not on the medium.

**What does the part with no processor core prove?**
That the addresses have a second implementation rather than the writer's own arithmetic. A file
whose exchanged pair keeps the same total is still refused, because the die rebuilds each line's
pack from its value in gates and compares it with the pack the line carries.

**Does the verdict depend on the model at verification time?**
No. The verdict record is recomputed from the policy and the request on the robot, and again on
the host from the bound record and the records it cites.
