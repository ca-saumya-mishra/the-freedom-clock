// Regenerate the social share image at public/og.png from scripts/og.svg.
//
// This is an optional, one-off build helper kept out of the runtime
// dependencies. To run it after editing scripts/og.svg:
//
//   npm i -D sharp
//   node scripts/gen-og.mjs
//   npm uninstall sharp   (optional - keep the dependency list clean)
//
// The generated public/og.png is committed, so a normal build never needs sharp.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const svg = readFileSync(resolve(here, 'og.svg'));
const out = resolve(here, '../public/og.png');

const png = await sharp(svg, { density: 144 }).resize(1200, 630).png().toBuffer();
writeFileSync(out, png);
console.log(`Wrote ${out} (${png.length} bytes)`);
