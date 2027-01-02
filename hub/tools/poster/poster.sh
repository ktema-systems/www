#!/usr/bin/env sh
# Render the hub's posters at 1280x720 through the local Chrome.
#
# The posters are web pages, not hand-composed images: one stylesheet puts a still on a black field,
# so a new poster is a source and a line of HTML. `--publish` writes the two proofs the hub serves;
# a render without it leaves the PNGs beside this script for inspection.
#
#   ./poster.sh              render spiderpi.png and record.png
#   ./poster.sh --publish    render, and write hub/public/proofs
#   ./poster.sh spiderpi     render one
#
# Chrome is the renderer the browser is; set CHROME to another binary when it lives elsewhere.

set -eu
here=$(cd "$(dirname "$0")" && pwd)
chrome=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

publish=0
[ "${1:-}" = "--publish" ] && { publish=1; shift; }
names=${*:-"spiderpi record radio query-on-a-coin-sized-part side-by-side-through-the-cut os-fpga-rpi5-icesugarpro-verify mcu-os-fpga-ventunoq-bound"}

[ -x "$chrome" ] || { echo "poster: no Chrome at $chrome; set CHROME" >&2; exit 1; }

for name in $names; do
  [ -f "$here/$name.html" ] || { echo "poster: no $name.html" >&2; exit 1; }
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1280,720 --screenshot="$here/$name.png" "file://$here/$name.html" >/dev/null 2>&1
  printf 'poster: %s/%s.png\n' "$here" "$name"
done

if [ "$publish" = 1 ]; then
  for name in $names; do
    case "$name" in
      spiderpi) magick "$here/spiderpi.png" -quality 86 "$here/../../public/proofs/spiderpi-pro.webp" ;;
      record) magick "$here/record.png" -quality 92 "$here/../../public/proofs/record-outlives-part.jpg" ;;
      radio) magick "$here/radio.png" -quality 92 "$here/../../public/proofs/record-over-radio.jpg" ;;
      query-on-a-coin-sized-part) magick "$here/query-on-a-coin-sized-part.png" -quality 92 "$here/../../public/proofs/query-on-a-coin-sized-part.jpg" ;;
      side-by-side-through-the-cut) magick "$here/side-by-side-through-the-cut.png" -quality 92 "$here/../../public/proofs/side-by-side-through-the-cut.jpg" ;;
      os-fpga-rpi5-icesugarpro-verify) magick "$here/os-fpga-rpi5-icesugarpro-verify.png" -quality 92 "$here/../../public/proofs/os-fpga-rpi5-icesugarpro-verify.jpg" ;;
      mcu-os-fpga-ventunoq-bound) magick "$here/mcu-os-fpga-ventunoq-bound.png" -quality 92 "$here/../../public/proofs/mcu-os-fpga-ventunoq-bound.jpg" ;;
      *) printf 'poster: no published proof for %s\n' "$name" >&2 ;;
    esac
  done
  printf 'poster: hub/public/proofs updated for %s\n' "$names"
fi
