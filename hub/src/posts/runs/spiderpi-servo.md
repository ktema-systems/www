---
title: "The machine is its own host"
description: >-
  The record runs on the robot's own computer rather than an external bench, and keeps the machine's
  history through the loss of a joint rail.
ktma:
  kind: "run"
  order: 0
  line: "record-on-the-machine"
  id: "aarch64"
  products: ["Ktema", "Kletos"]
  platforms: ["host"]
  surfaces: ["cli"]
  command: "hub/tools/record/robot-session.sh"
  href: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-robot/20261203-1319.mp4"
  poster: "/proofs/spiderpi-pro.webp"
  posterAlt: >-
    The SpiderPi Pro in close-up: two 20 kg-cm bus servos in black brackets at the left and right, the
    controller between them with its display reading 888, and loose servo leads in front.
  video: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-robot/20261203-1319.mp4"
---

A robot has to explain itself even when one of its parts loses power. Here the record layer runs on
the robot's own computer rather than a separate bench machine, and the record of what the controller
reported and what it was told is written as it happens.

The SpiderPi Pro is a Raspberry Pi 5 with the vendor's own controller. The Ktema engine runs
natively on the Pi's aarch64 Debian, as the robot's brain rather than an external bench host. The
controller answers while the joint rail is off: the rail is the failure the record has to survive,
and the take writes what the controller still reports, which commands are refused, and which
joints are absent, each at its own computed address. One take writes and reads the volume and
measures the controller and the joint bus; another drives the cockpit's commands.

## The host

<pre><code>kleis -p /tmp/ktema-aarch64 init
ok: volume at /tmp/ktema-aarch64/.ktema, format 0.1, 0 facts

kleis -p /tmp/ktema-aarch64 write '{"schema":"klet/demo/1","machine":"spiderpi","arch":"aarch64"}'
{"ok":true,"hash":"0002kh87o2if5cg5iy3j686s4le2uq6sr2w55me3f328r3jp17h4bg1y857j"}

kleis -p /tmp/ktema-aarch64 records
{"at":...,"bytes":62,"content":"{...}","id":"0002kh87...","kind":"fact","origin":"kleis"}</code></pre>

The address is the one the writer computed. A reader with the volume and the specification lands on
the same record. The `aarch64-unknown-linux-gnu` cell is a run recorded on the part, not under
emulation.

## The controller

| Reading | Value | Address |
|---|---|---|
| Battery | 12,506 mV | `0003bw6tc1xo80x1g845t8ik0n941v67b1ic3gk1l32p71zf5x34ba0du1pb` |
| IMU | 0.091, -0.070, 1.043, -1.463, -0.061, -2.317 | `00134z5zi2hs0fa0dy0bi5uw7jn41x0j14yf56j0e37k14ev5jo5eq0jw60p` |
| Pose, commanded | 21=500, 22=500, 23=500, 24=500, 25=120 | `0007b881a49186d0hp7ld65q5ad8608452pi3wp12n22f1y50ct2xp1g77k9` |

The battery and IMU are the controller's own reports. The pose is what the controller was told, not
what the joints did.

## The cockpit

Each command below was driven through the vendor's controller and penned at its own address. The
take that shows them is [the earlier recording](https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-robot/20261202-133600.mp4).

| Command | Outcome | Address |
|---|---|---|
| `SetSonarRGB 0 0 255` | accepted | `00074f76274v05n6gx8cr4ns0pi3ru7i26p02ge6ri2o52e470a6li4sv83e` |
| `StopActionGroup` | accepted | `0007003sh10e4fg6p36ew8ft3wh1ch0aj7lm3654gn1cv8431cx1ls77e0p0` |
| `Move 1 1 0 8 3` | refused `JOINT_POWER_OFF` | `0005cu3dd06r5266ax3vh76c71p4ea2g58ce6u21246nv8am3317no6zm5g7` |

A refusal is recorded as an outcome at its own address, so it is not mistaken for a command that was never run.

## The joints

Position, VIN, and temperature were requested for joints 21 through 25, fifteen reads in all, and
the bus answered none of them. Every value below is `no answer`, recorded as an absence at its own
address rather than as a zero, so an unpowered joint is distinguishable from a joint that was never
asked.

| Joint | Measure | Address |
|---|---|---|
| 21 | position | `00075h7yn4ge3941f64fl5de1q487c88q0c956a6y02bt5z86n28fj39k22j` |
| 21 | VIN | `00025w0eu1716b35oc2k90m04qk6ew6mz8022ag1sv32q5ca2ny3x04ao424` |
| 21 | temperature | `0013ad1g74i36tv6ca1dy3az7vj3v00a92t83go37i5935i40id7a10o80pe` |
| 22 | position | `0003h963q1zb5hf3tx3b882e0la4640is2ud1rp5767pk7iw66q6ez5448lu` |
| 22 | VIN | `00060c5gl2l08k30u40l90214ee15i6nr1x45jx3be1y97dj54o6bo8dt0rm` |
| 22 | temperature | `0002pg2ah4xg1l16028bh2eu18n13a4mo2g859b1wa0695q70yg2fk3l41lx` |
| 23 | position | `0005he58z4al0mk7lj0qm67r6hm2yb5q307m38k6n64q27je6jv26e0el5a5` |
| 23 | VIN | `0007d18m37gh5n010r1d04dn3bu18s0tf56d79h5gl4st6t12ma3zm4kb32m` |
| 23 | temperature | `0006kw38r6wf3hy8g22a52uw1kd5an0vw6vg6xf7bt1s03ar1if46h0go32r` |
| 24 | position | `0011oj4la2pk6d91bu3kw63b21c5y776r61p46k2tt1mv1dd33q6ff4m95up` |
| 24 | VIN | `0005j30r26j14344w90r663l6ud77x2422238if32e81l8ci4pn3tn33i4sg` |
| 24 | temperature | `00049d6vd0nt5kp2cg2ca5m36yt5a41q20223x36cx58r0ux7487tj66u42c` |
| 25 | position | `00000102o43a2qh0kv0kd4ap22q2d24ay1og4ug01g41t07u45486e3de010` |
| 25 | VIN | `00012572b3po5v12j75vs72l3t165230a6db4og12a6e45ey6ru67u72e1h3` |
| 25 | temperature | `0008e28058b82s34fh4830214ys0ky8ju3iv2gr2m456j3yo5ao2467lh6aw` |

One script on the Pi drives both takes: it writes each reading with `kleis`, reads the volume back,
and prints the tables.

## What it does not cover

With the rail on, the same three reads return the position in pulse, the VIN in mV, and the
temperature in degrees Celsius, and the record carries those values at the same addresses. Until
then the walk is unobserved, and so is any claim about locomotion. The link-cut case also waits:
nothing changes while the joints are still, so a cut accumulates no new observation. A command
refused against the manifest reads nothing, so its record cites no observation.
