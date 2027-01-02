---
title: "The request, the bound, and the record across a power cut"
description: >-
  An agent's request is judged before the robot moves, the robot enforces the limit the agent
  cannot rewrite, and the record of that decision survives a power cut and is checked without
  trusting the machine that wrote it.
ktma:
  id: "mcu_os_fpga-ventunoq_rpi5_nucleof767_icesugarpro-bound"
  line: "cockpit-over-the-record"
  order: -5
  kind: "video"
  products: ["Ktema", "Kletos", "Krisis"]
  platforms: ["bare-metal", "host", "fpga"]
  surfaces: ["cli"]
  basis: ["reference", "gate"]
  shows: >-
    An agent's request to lower a robot into a stand is judged by the controller's own model and
    policy before anything moves, enforced on the robot by a limit the agent cannot rewrite, and
    kept as one record through a power cut, so an operator can answer what was asked, what was
    allowed, and what actually ran.
  evidence: >-
    One take: the VENTUNO Q's model turns a natural-language request into a symbol and rates the
    move high risk; the policy holds the symbol with one approval and allows it with two; the
    verdict crosses the Ethernet bus to the robot, whose executing part accepts the routine and
    refuses a stand of no duration; the controller's STM32H5 keeps the control event through a
    power cut; a NUCLEO carrier verifies the record's content, a reader recomputes the verdict and
    the bound, and an ECP5 recomputes the addresses.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu_os_fpga-ventunoq_rpi5_nucleof767_icesugarpro-bound/20270102-102655.mp4"
  poster: "/proofs/mcu-os-fpga-ventunoq-bound.jpg"
  posterAlt: >-
    Three boards on a dark bench: the VENTUNO Q controller with its red and yellow status lights
    and its lit matrix, a white STM32 board, and a green iCESugar-Pro board.
  facts:
    - label: "Judgment"
      value: "the controller's own model translates the request into a symbol and rates it high risk; the policy holds the symbol with one approval and allows it with two"
    - label: "Bound"
      value: "the robot's executing part enforces the limit: it accepts the routine's commands and refuses a stand of no duration before the servo bus"
    - label: "Across the cut"
      value: "the controller's STM32H5 keeps the control event through a power cut; the record carries its intent and its bound constraint at the same address"
    - label: "Second readers"
      value: "a carrier verifies the record's content and names one altered byte; a reader recomputes the verdict and the bound; a part with no processor core recomputes the addresses"
    - label: "Boundary"
      value: "the model turns the request into a symbol for the judgment; the verdict is recomputed from the policy and the records, without the model"
    - label: "Platforms"
      value: "VENTUNO Q (QCS8275, STM32H5); Raspberry Pi 5 (BCM2712); NUCLEO-F767ZI (STM32F7); iCESugar-Pro (ECP5-25F)"
---

## An agent that has to answer for what it did

A robot on an inspection bench is driven by an agent that reads a request in plain language and
turns it into commands. When something goes wrong on that bench, the question the operator, the
site owner, or the insurer asks is not which lines a log printed. The question is who asked for
what, what was allowed to happen, what actually ran, and what record proves it when the machine
that did the work may be switched off or damaged.

Three things usually fail that question. A log kept on a workstation can be rewritten by whoever
holds the workstation. A limit kept in the same process as the agent can be changed by the agent.
And a record that only the writer can read gives no second opinion when the writer is the thing
under suspicion.

This take puts the judgment, the limit, and the record on the parts that hold them: the
controller's own model and policy judge the request on the controller, the robot's executing part
enforces the limit on the robot, the controller's microcontroller keeps the control event in its
own flash across a power cut, and readers that share no code with the writer check what was kept.

## What your system gets

- **A judgment before motion.** The controller's own model turns the request into one symbol from a
  closed vocabulary, and a policy on the controller decides it. Nothing reaches the servo bus until
  the verdict allows it.
- **A limit the agent cannot rewrite.** The robot's executing part holds the bound and answers
  every command against it. A command outside the bound is refused with its own code before it
  reaches the actuators, and the refusal is recorded.
- **A record that survives the power.** The control event is a field map the controller's
  microcontroller writes into its own flash. The power is cut while it writes, and the events it
  committed are the events that read back.
- **Answers that do not rest on the writer.** One device verifies the record's content hash, a
  reader recomputes the verdict and the bound from the policy and the records the bound record
  cites, and a part with no processor core recomputes the addresses.

## What happens in the take

1. The agent's request, lowering the robot into a standing posture for an inspection, is written
   as an intent with the accepted stand and a request id into the robot's own volume before
   anything moves.
2. The controller's model reads the request into the symbol `posture.stand` and rates the move
   high risk. The policy holds the symbol with one approval and allows it with two.
3. The verdict leaves the controller over the Ethernet bus to the robot, and the robot recomputes
   the same verdict record from the policy without the model. A frame whose digest does not match
   its payload is rejected and recorded as a rejection.
4. The robot's executing part answers its bound table. It accepts the commands of the walk and
   three arm pick-and-place cycles, writes a posture point of all twenty-three joints at one
   instant, and refuses a stand of no duration with its own code before anything reaches the
   servo bus.
5. The controller's STM32H5 writes the control event stream with the request id. The power is cut
   while it writes; after the cut the controller answers the events it committed and the
   controller's computer reports the events its own recorder kept.
6. The controller's record is read as a field map under the take's content contract: the command
   it admitted, the policy version, the bound digest, two approvals against two required, and the
   outcome. Its intent and its bound constraint sit at the same address. The same contract
   applied to one altered byte of the approval count reports that the record states an admission
   its own counts no longer make.
7. A NUCLEO carrier opens the controller's slice on its own flash and verifies every record's
   content hash: intact for the original slice, and one altered record named for the changed one.
8. A reader writes the bound record citing the decision, the bound, the action, the refusal, and
   the controller's record, recomputes the verdict and the bound from the policy and the cited
   records without the model, and applies the record contracts. A part with no processor core
   recomputes the address of the bound record, the controller record, and every record the bound
   record cites, and refuses a file whose exchanged pair keeps the same total.

## The parts and what each one answers

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| Arduino VENTUNO Q (QCS8275) | The controller: the model turns the request into a symbol, the policy judges it, the verdict crosses the bus | QCS8275, Arm | Judge, policy, and the model on the board's NPU |
| Arduino VENTUNO Q (STM32H5) | The record keeper: the control event in its own flash across the cut | STM32H5, Cortex-M33 | Bare-metal firmware |
| SpiderPi Pro (Raspberry Pi 5) | Executes: enforces the bound, runs the walk and the arm cycles, writes the posture point and the bound record | BCM2712, Cortex-A76 | Kletos control, Ktema engine and audit reader on aarch64 |
| NUCLEO-F767ZI | Second reader of content: carries a slice of the controller's region and verifies each record's hash | STM32F7 | Carrier firmware over read-only flash |
| iCESugar-Pro | Second reader of address: recomputes each address in gates | ECP5-25F, no processor core | Gate flow |
| Host | Applies the record contracts, writes the bound record, derives the die's lines | Host | Record audit reader and value tools |

## Two verdicts from one request

The same request and the same policy produce two answers. With one approval the policy holds the
symbol; with two it allows it. The hold and the allow are the same intent, the same policy
version, and the same bound digest. What changes is the count the policy compares.

The model's share is narrow on purpose. It turns the request into one symbol from a closed
vocabulary and rates the risk; the decision itself is a policy over that symbol, the actor, the
resource, and the required permission. The robot then recomputes the same verdict record from the
policy and the request without calling the model, so the verdict a robot obeys is a function of
records rather than of an inference. A reading the model got wrong stays visible in the record as
the symbol it produced.

## The record across the power cut

The controller keeps its control event as a field map in the STM32H5's own flash: the event kind,
the request it serves, the admitted command, the policy version, the bound digest, the approval
count, the required count, the comparison, the outcome, and the unit the counts are in. The power
is removed while the stream is being written and restored three seconds later. The controller
answers 431 committed events, the newest carries the request id, and the next event is not on the
medium.

The record is also what makes an altered byte visible. One byte of the first control event's
approval count changes from two to one. The record still decodes, its content hash no longer
matches, the carrier names it as the one altered record in the slice, and the content contract
reports that the stated admission is not what the counts say.

## Scope and limits

- Covered here: a natural-language request judged by a model and a policy on the controller, a
  verdict recomputed on the robot without the model, a bound enforced on the executing part with
  one refusal, and a control event kept in the controller's flash across a power cut, read under
  a content contract and by two independent readers.
- The die recomputes addresses and holds no payload bytes. The carrier verifies content hash,
  and the host reader applies the contracts. No single reader does all three.
- No witness separate from the actuator takes part. The physical outcome is the robot's own
  joint positions, read by the same executing part that drove them; a sensor on another path
  would be the next layer of evidence.
- The take shows one controller, one robot, one link, and one cut. The bound cells it cites are
  the Ethernet link between the controller and the robot, where a digest mismatch is recorded as
  a rejection.
- Related takes: [the record across one power cut](/side-by-side-through-the-cut/), [a robot's
  chain checked by a die](/os-rpi5-icesugarpro-verify/), [the record outliving its part](/record-outlives-part/),
  and [two readers](/two-readers/).

## Questions

**What if the model misreads the request?**
The symbol the model produced is in the record, and the policy judges that symbol rather than the
sentence. A misread symbol is therefore visible to whoever reads the record, and a policy can hold
or refuse it. The record makes the reading checkable; it cannot say the reading is right.

**Who can rewrite the bound?**
The bound sits on the robot's executing part and its digest is in the controller's control event.
The agent writes neither. A record that omits the bound digest, or states one the executing part
does not answer, is a finding under the record contracts.

**Does the power cut lose the last event?**
The events the STM32H5 committed before the cut read back after it, and the newest of them carries
the request id. The next event, which the cut interrupted, is not on the medium.

**What does the part with no processor core prove?**
That the addresses are a second implementation rather than the writer's own arithmetic. A file
whose exchanged pair keeps the same total is still refused, because the die compares each line
with the code it recomputes.

**Does the verdict depend on the model at verification time?**
No. The verdict record is recomputed from the policy and the request on the robot, and again on
the host from the bound record and the records it cites. The model took part once, when the
request became a symbol.

**What does this not show?**
That an independent observer saw the physical outcome. The next layer is a witness on a path
separate from the actuator, bound to the same address as the decision and the limit.
