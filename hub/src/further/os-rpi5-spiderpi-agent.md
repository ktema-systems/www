---
title: "A robot's action as a chain of points"
description: >-
  On a battery-powered Raspberry Pi 5 hexapod, the action is the chain of joint, host, and sensor
  points over time; a camera frame is optional input, and an address fixes the readback that
  reproduces it on the robot itself.
ktma:
  order: 31
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos"]
  platforms: ["host"]
  shows: >-
    A hexapod's own computer records the agent's decision, the limit that refuses a command, the
    gait it accepts, the chain of joint points over the body and the arm, and the host computer's
    own state. The action is that chain, and a query on its addresses reproduces it without a
    network.
---

## Purpose

To establish that the machine doing the work keeps the record of it, and that the record of a
robot's action is the chain of its state points over time. A hexapod running on a battery carries
a Raspberry Pi 5 and its own servo bus. The agent's decision, the floor the device's manifest puts
on a command, the refusal that follows, the gait the robot performs, and the points the robot's
own recorder writes as its joint values change are written into a volume on the robot, with the
host computer's internal state beside them; the robot's own engine reads them back and answers
each at its address.

The action is the chain, not any one query of it. One posture is one point where the joint values
meet: every axis the controller answers, at one time, under one address. The points in time order,
with the host computer's own state and any sensor axis the take reads, are the trajectory, and the
execution record cites the point it rested on. A query or readback is not a second action: it
fixes an address and reproduces a view of the chain that already exists, and the audit unit is
the pair of the chain and the address-fixed readback of it. The action point reads the whole body
and the arm: the eighteen leg servos, the arm's four, and the gripper at one instant.

The camera is a choice input rather than the body of the audit. It is off by default; when a take
enables it, one frame joins the chain as one more point, and the core remains the continuous
trajectory and the address-fixed reproduction of it.

The edge is the point: the machine is powered by its own battery, moves on its own servos, and
keeps its record where it runs. No network service, database server, or media database stands
between the decision and the record.

## Procedure

1. Read the board, the SoC, and the CPU from the robot itself, and confirm the controller answers
   the joint bus.
2. Have the agent write its decision into the robot's own volume before anything moves, through the
   robot's recorder, and show the address the recorder returns.
3. Send a move that crosses the manifest's declared floor and show the refusal, written as an
   outcome at its own address.
4. Play the movement plan: the agent writes the decision naming the plan by its digest before
   anything moves, and the robot runs the plan's movements in order: rise, run, walk, squat and
   spring, turn, and the arm's work with the gripper. After every movement all twenty-three joints
   are read at one instant and written as one point naming the plan, the step, and the call.
5. Write the host computer's internal state (load, memory, CPU temperature, kernel, uptime) as a
   fact at the declared moment; read the points in time order as the chain, and rebuild the
   movement timeline from the records alone. With the camera enabled, one frame's hash joins the
   chain.
6. Read the volume back on the robot from the starting count and name the new records in order.
7. Run the audit reader on the robot over the same volume and answer the intent, the refusal, one
   movement point, and the host state by address, with its integrity check.

## Preconditions

- A powered robot on the network, with the joint rail connected and the manifest declaring it, and
  a controller whose servo bus answers.
- The robot's own recorder active on its volume, and the audit reader built for the robot's
  architecture.
- The movement plan owns the servo bus while it plays, so the controller's service stops for the
  sequence and starts again after the last snapshot. The camera is optional and off unless enabled.

## Deliverable

A take of the decision naming the plan, the refusal, the plan's movements with one point per
movement, the chain of points and the host computer's state written into the robot's own volume,
the timeline rebuilt from the records alone, and the robot's own reader and audit tool answering
each at its address.

## Verification

The robot answers what it wrote: the read-back runs the engine on the robot and returns the records
the take wrote, in order, at the addresses the recorder returned; the audit reader opens the same
volume on the robot and reports each address with its origin, creator, time, and an intact content
hash. That is the device's response.

The verification belongs to a device that does not share the robot's execution: an iCESugar-Pro
(ECP5) recomputing the value behind each identifier from the chain the robot answered, or a
NUCLEO-F767ZI (STM32F7) reading an offline copy of the volume bytes and answering the same records
at the same addresses. The chain is accepted when the third party's recomputation agrees with the
robot's answer, and a changed point or an exchanged pair is refused.
