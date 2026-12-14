# Card art credits

The card images in this folder are ready-made open-source art. They were
resized to 240 px wide and saved as WebP; nothing else was changed.

## Card faces (`2c.webp` … `As.webp`)

- Source: [notpeter/vector-playing-cards](https://github.com/notpeter/vector-playing-cards),
  commit `861b338eb931d635c442b568071e3829e552f383`, folder `cards-svg`.
- Original artwork by [Byron Knoll](http://www.byronknoll.com/), released into the
  public domain as [vector-playing-cards](https://code.google.com/archive/p/vector-playing-cards/).
  SVG collection by Peter Tripp; Python port by Mark Seminatore.
- License: public domain, or optionally the WTFPL where public domain is not recognised.
  Free to use, change and redistribute, including commercially.
- File names: the SVG `10H.svg` becomes `Th.webp`, `AS.svg` becomes `As.webp`, and so on,
  to match the card codes the game server sends.

## Card back (`back.webp`)

- Source: [htdebeer/SVG-cards](https://github.com/htdebeer/SVG-cards),
  commit `6d88bf9c594997b82bc5668ab0877a4e9b717665`, file `png/2x/back-maroon.png`
  (rendered from `svg-cards.svg` in that repository, which is the editable source).
- Authors: David Bellot, Huub de Beer and the other contributors listed in that repository's `AUTHORS` file.
- License: GNU Lesser General Public License 2.1. The full text is in
  [`LICENSE-card-back-LGPL-2.1.txt`](LICENSE-card-back-LGPL-2.1.txt). The modified file
  here (resized, converted to WebP) is under the same license.

## Regenerating

The images were made with [sharp](https://sharp.pixelplumbing.com/) (already in
`node_modules` through Next.js) at 300 dpi, resized to 240 px wide, WebP quality 88.
