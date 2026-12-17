---
title: "The bound an agent cannot rewrite"
description: >-
  An agent's decision, the limit that governed it, the action it produced, and the physical outcome
  at one address, with a witness separate from the actuator.
ktma:
  order: 21
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos", "Delta", "Krisis"]
  platforms: ["host", "bare-metal"]
  shows: >-
    An agent's decision, the limit that governed it, the action it produced, and the physical outcome
    resolve at one address, and a witness separate from the actuator says the outcome happened.
---

## Purpose

To establish that an agent's decision is a record rather than a log entry: the intent the agent wrote, the limit the executing part enforced, the action, and the physical outcome are bound at one address, and a witness that does not drive the actuator says the outcome happened.

## Procedure

1. Run the agent on the host and have it write its intent, with the plan and the model's choice, as a record.
2. Set the bound on the executing part, where the agent cannot rewrite it, and let the part enforce or refuse the action.
3. Drive the actuator from the executing part, and place a witness on a separate path, a sensor on another part or the die, where it observes the physical outcome rather than the command.
4. Ask one address for the intent, the bound, the action, and the witness's observation; have a reader who was not there answer what happened and what allowed it.
5. Repeat with an intent that violates the bound; the record carries the refusal and the witness's observation of the outcome that did not happen.

## Preconditions

- An actuator whose driver is not the witness; the witness observes the physical result through a separate path.
- The bound enforced on the executing part, not in the agent's process.
- A clock relation stated between the witness and the executing part, so the record's time is the witness's.

## Deliverable

A recorded take of the agent's intent, the bound, the action, the witness's observation, and the reader's answer at one address, including the run where the bound refused the action.

## Verification

A reader holding only the record answers the same address, recomputes the bound, and matches the witness's observation.
