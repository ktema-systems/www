---
title: "The image is a payload"
description: >-
  A display's pixel bytes are hashed and addressed in gates, so the identity of an image is
  recomputed from the bytes on the wire and a one-bit change is refused.
ktma:
  order: 30
  line: "second-reader"
  products: ["Ktema", "Dokime"]
  platforms: ["fpga"]
  shows: >-
    An image's content identity is derived and checked at the display boundary itself, with no
    operating system, media database, or network in the path.
---


## Purpose

To establish that an image can be a record at the point its bytes leave for display. A 160x80
RGB565 frame is streamed from an FPGA framebuffer to a panel. The exact 16-bit words sent to the
panel are tapped in fabric, hashed with SHA-256, addressed with the FIH content identity rule, and
compared with an expected identity held in the bitstream. The same image bytes give the same
identity on host and die, a second origin moves the identity while the content hash stays fixed,
and one flipped pixel bit is refused.

The image is an opaque payload with a MIME type. The hardware decodes no image format and reads no
file system, media database, or operating system. Provenance manifests such as C2PA rely on an
asset identity; this establishes that such an identity can be derived and checked in fabric from
delivered bytes without that infrastructure. It implements no C2PA manifest, signature, or
validation, and claims no network or distributed storage.

## Procedure

1. Build the deterministic frame in fabric and display it; tap the final pixel words leaving the
   panel driver.
2. Derive the content hash, the content id over hash and origin metadata, and the twenty
   base-11172 digits in fabric.
3. Compare the derived identity with an expected ROM and report the hash, id, digits, and match
   flags over UART.
4. Run the unchanged frame with origin `image` and origin `media`; the content hash stays fixed and
   the content id moves.
5. Flip one bit of one pixel, rebuild the frame; the content hash and content id move and the ROM
   comparison refuses it.
6. Derive the same values with the host reference and compare every reported field.

## Preconditions

- An image stream captured at its exact delivered bytes rather than through a sensor whose noise
  changes between frames.
- A gate implementation of the digest, identity derivation, and address conversion, with the
  expected identity in ROM and no processor or operating system in the bitstream.
- A host reference that derives the same values without sharing code with the fabric path.

## Deliverable

A take of the same image passing on host and die, the origin variant moving the identity while the
content hash stays fixed, and the one-bit pixel change carrying a different identity and a refusal.

## Verification

The hardware report is compared byte for byte with the host reference for each case, and the
refusal is carried by the die's comparison flags.

A third-party scenario adds an external device on the panel bus. It captures the serial bytes sent
to the display, reconstructs the frame, and recomputes the identity with its own code. A payload
copy received from the host verifies the derivation without proving the panel received those
bytes, and a camera of the panel changes the pixels. The third-party claim stays open until that
digital capture matches.
