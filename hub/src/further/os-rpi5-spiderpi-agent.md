---
title: "A decision and a camera frame, recorded on the robot"
description: >-
  On a battery-powered Raspberry Pi 5 hexapod, an agent's decision, the limit that refuses one
  command, the motion it accepts, the posture it observes, and a camera frame's hash are recorded
  and audited on the robot itself.
ktma:
  order: 31
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos"]
  platforms: ["host"]
  shows: >-
    A robot's own computer writes the agent's decision, the limit that refuses a command, the motion
    it accepts, the posture it observes, and a camera frame's hash into its own volume, and its own
    reader verifies each record at its address without a network.
---

## Purpose

To establish that the machine doing the work keeps the record of it. A hexapod running on a
battery carries a Raspberry Pi 5 and its own camera and servos. The agent's decision, the floor the
device's manifest puts on a command, the refusal that follows, the gait the robot performs, the
posture its recorder observes, and the hash of one camera frame are written into a volume on the
robot, and the robot's own engine reads them back and checks them at their addresses.

The edge is the point: the machine is powered by its own battery, moves on its own servos, answers
its own camera, and keeps its record where it runs. No network service, database server, or media
database stands between the decision and the record.

## Procedure

1. Read the board, the SoC, and the CPU from the robot itself, and confirm the controller answers.
2. Have the agent write its decision into the robot's own volume before anything moves, through the
   robot's recorder, and show the address the recorder returns.
3. Send a move that crosses the manifest's declared floor and show the refusal, written as an
   outcome at its own address.
4. Send the accepted gait and let the robot walk. The robot's recorder writes the posture as it
   changes, and the execution record cites the reading it rested on.
5. Capture one camera frame at the declared point, compute the SHA-256 of its exact bytes, and
   write the hash, the image type, and the byte count as a fact in the robot's volume. Show the
   hash of the same frame with one byte changed.
6. Read the volume back on the robot from the starting count and name the new records in order.
7. Run the audit reader on the robot over the same volume and answer the intent, the refusal, the
   gait, and the snapshot by address, with its integrity check.

## Preconditions

- A powered robot on the network, with the joint rail connected and the manifest declaring it, and
  a controller whose servo bus answers.
- The robot's own recorder active on its volume, and the audit reader built for the robot's
  architecture.
- A camera answering one snapshot at a declared point, so the bytes that are hashed are the bytes
  that were kept.

## Deliverable

A take of the decision, the refusal, the accepted gait, the observed posture, and the camera
frame's hash written into the robot's own volume, and the robot's own reader and audit tool
answering each at its address.

## Verification

The read-back runs the engine on the robot and returns the records the take wrote, in order, at
the addresses the recorder returned. The audit reader opens the same volume on the robot and
reports each address with its origin, creator, and an intact content hash. A third-party scenario
adds a second reader on another machine over an offline copy of the volume bytes, recomputes each
address, and compares the answers with the robot's.
