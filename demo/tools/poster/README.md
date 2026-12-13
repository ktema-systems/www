# Posters

The hub's posters are web pages rendered at 1280x720, not hand-composed images. One stylesheet puts
a still on a black field, so a poster is a source image and a line of HTML.

```
./poster.sh              render spiderpi.png and record.png beside this file
./poster.sh --publish    render, and write demo/public/proofs
./poster.sh spiderpi     render one
```

The local Chrome is the renderer. `CHROME` names another binary.

| Source | Poster | Published as |
|---|---|---|
| `src/spiderpi.jpg` | `spiderpi.html` | `demo/public/proofs/spiderpi-pro.webp` |
| `src/record.jpg` | `record.html` | `demo/public/proofs/record-outlives-part.jpg` |

Both sources are 16:9 photographs, so the poster fills the card without a crop.
The card below the poster carries the title and the summary.
