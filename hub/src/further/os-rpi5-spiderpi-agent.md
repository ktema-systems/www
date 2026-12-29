---
title: "A robot's action as a chain of points"
description: >-
  On a battery-powered Raspberry Pi 5 hexapod, an agent's decision, the limit that refuses one
  command, the point the whole body and arm describe, and the chain of joint posture points with
  the host computer's own state are recorded and answered on the robot itself.
ktma:
  order: 31
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos"]
  platforms: ["host"]
  shows: >-
    A robot's own computer writes the agent's decision, the limit that refuses a command, the motion
    it accepts, the point the body and the arm describe, and the chain of joint posture points
    with the host computer's own state into its own volume, and its own reader answers each record
    at its address without a network.
---

## Purpose

To establish that the machine doing the work keeps the record of it, and that the record of a
robot's action is the chain of its state points. A hexapod running on a battery carries a
Raspberry Pi 5 and its own servo bus. The agent's decision, the floor the device's manifest puts
on a command, the refusal that follows, the gait the robot performs, and the points the robot's
own recorder writes as its joint values change are written into a volume on the robot, with the
host computer's internal state beside them; the robot's own engine reads them back and answers
each at its address.

One posture is one point where the joint values meet: every axis the controller answers, at one
time, under one address. The chain is the points in time order, and the execution record cites the
point it rested on. The action point reads the whole body and the arm: the eighteen leg servos,
the arm's four, and the gripper at one instant. A sensor axis, the camera included, is another
record in the chain when a take names it; the camera is off by default and one frame joins the
chain when the take enables it.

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
4. Send the accepted gait and let the robot walk. The robot's recorder writes a posture point as
   the joint values change, and the execution record cites the reading it rested on.
5. Read every joint of the body and the arm at one instant and write the point; read the posture
   points in time order and show the joint vector at the action point; write the host computer's
   internal state (load, memory, CPU temperature, kernel, uptime) as a fact at the declared
   moment. With the camera enabled, one frame's hash joins the chain.
6. Read the volume back on the robot from the starting count and name the new records in order.
7. Run the audit reader on the robot over the same volume and answer the intent, the refusal, the
   gait, a posture point, and the host state by address, with its integrity check.

## Preconditions

- A powered robot on the network, with the joint rail connected and the manifest declaring it, and
  a controller whose servo bus answers.
- The robot's own recorder active on its volume, and the audit reader built for the robot's
  architecture.
- The body-and-arm point reads the servos through the vendor SDK, so the controller's two services
  stop for that read and start again after it. The camera is optional and off unless enabled.

## Deliverable

A take of the decision, the refusal, the accepted gait, the chain of posture points over the body
and the arm, and the host computer's state written into the robot's own volume, and the robot's own
reader and audit tool answering each at its address.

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
