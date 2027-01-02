---
title: "A witness separate from the actuator"
description: >-
  The physical outcome of an agent's action is observed by a sensor on a path the actuator does
  not share, and the observation resolves at the same address as the decision, the bound, and the
  action.
ktma:
  order: 21
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos", "Krisis"]
  platforms: ["host", "bare-metal"]
  shows: >-
    An agent's decision, the limit that governed it, the action it produced, and the physical
    outcome resolve at one address, and a witness that does not drive the actuator says the
    outcome happened.
---

## Purpose

To establish that the physical outcome of an agent's action is a record rather than a claim the
actuator makes about itself. The decision, the bound the executing part enforced, the action, and
the outcome are bound at one address, and an observer on a path separate from the actuator says
the outcome happened.

## Procedure

1. Run the stack the bound take recorded: the controller's judgment, the robot's bound, and the
   action the bound allows or refuses.
2. Place a witness on a separate path, a sensor on another part or a second reader, where it
   observes the physical outcome rather than the command.
3. Write the witness's observation as a record citing the action it observed, at the action's
   address.
4. Ask one address for the decision, the bound, the action, and the witness's observation; have a
   reader who was not there answer what happened and what allowed it.
5. Repeat with an action the bound refuses; the record carries the refusal and the witness's
   observation of the outcome that did not happen.

## Preconditions

- An actuator whose driver is not the witness; the witness observes the physical result through a
  separate path.
- The bound enforced on the executing part, not in the agent's process.
- A clock relation stated between the witness and the executing part, so the record's time is the
  witness's.

## Deliverable

A recorded take of the decision, the bound, the action, the witness's observation, and the reader's
answer at one address, including the run where the bound refused the action.

## Verification

A reader holding only the record answers the same address, recomputes the bound, and matches the
witness's observation. The recorded bound take is [the request, the bound, and the record](/request-bound-record/).
