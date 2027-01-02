# Posters

The hub's posters are web pages rendered at 1280x720, not hand-composed images. One stylesheet puts
a still on a black field, so a poster is a source image and a line of HTML.

```
./poster.sh              render spiderpi.png, record.png and radio.png beside this file
./poster.sh --publish    render, and write hub/public/proofs
./poster.sh spiderpi     render one
```

The local Chrome is the renderer. `CHROME` names another binary.

| Source | Poster | Published as |
|---|---|---|
| `src/spiderpi.jpg` | `spiderpi.html` | `hub/public/proofs/spiderpi-pro.webp` |
| `src/record.jpg` | `record.html` | `hub/public/proofs/record-outlives-part.jpg` |
| `src/radio-litewing.jpg`, `src/radio-c6.jpg` | `radio.html` | `hub/public/proofs/record-over-radio.jpg` |
| `src/query-on-a-coin-sized-part.jpg` | `query-on-a-coin-sized-part.html` | `hub/public/proofs/query-on-a-coin-sized-part.jpg` |
| `src/side-by-side-through-the-cut.jpg` | `side-by-side-through-the-cut.html` | `hub/public/proofs/side-by-side-through-the-cut.jpg` |
| `src/os-fpga-rpi5-icesugarpro-verify.jpg` | `os-fpga-rpi5-icesugarpro-verify.html` | `hub/public/proofs/os-fpga-rpi5-icesugarpro-verify.jpg` |
| `src/mcu-os-fpga-ventunoq-bound.jpg` | `mcu-os-fpga-ventunoq-bound.html` | `hub/public/proofs/mcu-os-fpga-ventunoq-bound.jpg` |

Each source is a 16:9 still. The radio poster sets the drone as the main image and overlays the
bridge inset at the lower right; the other two fill the card with one still.
The card below the poster carries the title and the summary.
