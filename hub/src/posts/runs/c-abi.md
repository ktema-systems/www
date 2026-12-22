---
title: "One test body, two architectures"
description: >-
  The same product code runs on two different chip families with the same result, so adopting the
  record layer does not tie a product to one vendor.
ktma:
  kind: "run"
  line: "attaches-to-what-a-team-ships"
  products: ["Ktema"]
  platforms: ["host"]
  surfaces: ["abi"]
  command: "hub/tools/record/proof-capi-arch.sh"
  href: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-c-abi/20261201-233400.mp4"
  poster: "/proofs/c-abi.png"
  posterAlt: >-
    A terminal replaying the test body on a Cortex-M4 and on a RISC-V core: both report the same
    results, ending with PASS: C surface round trip.
  video: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-c-abi/20261201-233400.mp4"
---

Adopting a record layer should not tie a product to one chip vendor. This session links the same
test body for two different processor families and runs both, so the same product code reaches the
same result on either.

The shared test body lives in verify/capi/test.c; only the platform hooks and the linker script
differ. The session links it for a Cortex-M4 and for a RISC-V core, runs both under QEMU, and
compares the measurement lines. Both report the same results, from the read path per record to the
peak footprint inside a 65,536-byte arena.
