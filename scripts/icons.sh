#!/bin/bash
# Regenerate the PNG app icons from the SVGs in public/ (needs rsvg-convert: brew install librsvg).
#   icon.svg       rounded square: favicon and the manifest's "any" icons
#   icon-full.svg  full bleed: iOS Home screen (iOS rounds it itself) and Android "maskable"
set -euo pipefail
cd "$(dirname "$0")/../public"
rsvg-convert -w 192 -h 192 icon.svg -o icon-192.png
rsvg-convert -w 512 -h 512 icon.svg -o icon-512.png
rsvg-convert -w 512 -h 512 icon-full.svg -o icon-maskable-512.png
rsvg-convert -w 180 -h 180 icon-full.svg -o apple-touch-icon.png
