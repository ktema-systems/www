#!/usr/bin/env bash
# Record the SpiderPi's own state and its joint path on the Pi, one fact per reading.
#
# The controller is on; the joint rail may be off. A battery or IMU value is a
# measurement, a commanded pose is what the controller was told, and a joint read
# that times out is absent rather than zero. The three are recorded separately so
# a reader can tell an unpowered joint from an unasked one.
#
# Usage: robot-session.sh
#   KLEIS     the record engine's CLI (default: kleis)
#   SDK_DIR   the vendor SDK's common directory (default: /home/pi/spiderpi/spiderpi_sdk/common_sdk/common)
#   VOLUME    the volume directory (default: /tmp/ktema-spiderpi)
#   JOINTS    bus servo ids to read (default: 21 22 23 24 25)
#   POSE      commanded pulse per joint, as id:pulse (default: the arm's home pose)
set -euo pipefail

: "${KLEIS:=kleis}"
: "${SDK_DIR:=/home/pi/spiderpi/spiderpi_sdk/common_sdk/common}"
: "${VOLUME:=/tmp/ktema-spiderpi}"
: "${JOINTS:=21 22 23 24 25}"
: "${POSE:=21:500 22:500 23:500 24:500 25:120}"

"$KLEIS" -p "$VOLUME" init

python3 - "$SDK_DIR" "$KLEIS" "$VOLUME" "$JOINTS" "$POSE" <<'PY'
import json
import os
import subprocess
import sys
import time

sdk, kleis, volume, joints, pose = sys.argv[1:6]
joints = [int(value) for value in joints.split()]
pose = [[int(part.split(":")[0]), int(part.split(":")[1])] for part in pose.split()]

sys.path.insert(0, sdk)
from ros_robot_controller_sdk import Board

board = Board(os.environ.get("DEVICE", "/dev/ttyAMA0"))
board.enable_reception()
time.sleep(0.3)


def record(fact):
    out = subprocess.run(
        [kleis, "-p", volume, "write", json.dumps(fact, separators=(",", ":"))],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(out.stdout)["hash"]


def row(label, measure, value):
    fact = {"schema": "klet/spiderpi/1", "joint": label, "measure": measure, "value": value}
    address = record(fact)
    shown = "no answer" if value is None else value
    print(f"{label:>4}  {measure:<10}  {str(shown):<28}  {address}")
    sys.stdout.flush()
    time.sleep(0.25)


def poll(read, tries=20):
    # The controller reports on its own schedule, so a first read can be empty.
    for _ in range(tries):
        value = read()
        if value is not None:
            return value
        time.sleep(0.05)
    return None


def first(value):
    return value[0] if value else None


print("host    aarch64  Raspberry Pi 5")
row("pi", "battery_mv", poll(board.get_battery))
imu = poll(board.get_imu)
row("pi", "imu", [round(value, 3) for value in imu] if imu else None)

# The rail is off, so this is a record of the command and not of a movement.
board.bus_servo_set_position(0.5, pose)
row("pi", "pose", pose)

for joint in joints:
    row(joint, "position", first(board.bus_servo_read_position(joint)))
    row(joint, "vin", first(board.bus_servo_read_vin(joint)))
    row(joint, "temp", first(board.bus_servo_read_temp(joint)))

sys.stdout.flush()
# The SDK's receive thread is a daemon blocked on the port; skip interpreter
# shutdown so it cannot abort the process after the last row is printed.
os._exit(0)
PY

"$KLEIS" -p "$VOLUME" records
