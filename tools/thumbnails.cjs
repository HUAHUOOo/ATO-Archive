// Offline build only: node tools/thumbnails.cjs [--check] (requires sharp).
// Keep full-size originals in assets/img; the reader never needs Node.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const assets = path.resolve(__dirname, '..', 'assets');
const originals = path.join(assets, 'img');
const widths = [240, 480];
const check = process.argv.includes('--check');
const missingOnly = process.argv.includes('--missing');
const output = path.join(assets, 'thumbs');
// An offline copy may include unused originals. Only publish the active registry.
global.window={};
require('../data/images.js');
const files=Object.values(window.__ATO_DB__.images).map(({src})=>{
  if(!/^assets\/img\/(lore|references)\/[\w-]+\.(jpe?g|png)$/i.test(src))throw Error('Unexpected image path '+src);
  return src.slice('assets/img/'.length);
}).sort();
const asWebP = name => name.replace(/\.[^.]+$/, '.webp');
const targets = new Set(files.map(name => asWebP(name).toLowerCase()));
if (!files.length || targets.size !== files.length) {
  throw Error('Missing originals or duplicate thumbnail paths');
}

const totals = {originals:0, 240:0, 480:0};
async function preview(name) {
  const source = path.join(originals, name);
  const image = sharp(source);
  const meta = await image.metadata();
  const {width, height} = meta.autoOrient || meta;
  // An all-opaque PNG alpha plane may be omitted by the WebP encoder.
  const transparent = meta.hasAlpha && !(await image.stats()).isOpaque;
  totals.originals += fs.statSync(source).size;
  for (const size of widths) {
    const file = path.join(output, String(size), asWebP(name));
    if (!check && (!missingOnly || !fs.existsSync(file))) {
      fs.mkdirSync(path.dirname(file), {recursive:true});
      const data = await image.clone().autoOrient().resize({width:size, withoutEnlargement:true})
        .webp({quality:80, effort:5, smartSubsample:true}).toBuffer();
      if (!fs.existsSync(file) || !fs.readFileSync(file).equals(data)) fs.writeFileSync(file, data);
    }
    const result = await sharp(file).metadata();
    const expected = Math.min(size, width);
    if (result.format !== 'webp' || result.width !== expected ||
        Math.abs(result.height - expected * height / width) > 1 ||
        (transparent && !result.hasAlpha)) {
      throw Error('Unexpected thumbnail format, size or transparency: ' + file);
    }
    totals[size] += fs.statSync(file).size;
  }
}

async function run() {
  // Avoid queueing full-resolution decodes for the whole collection at once.
  for (let i=0; i<files.length; i+=4) await Promise.all(files.slice(i,i+4).map(preview));
  console.log('Verified', files.length, 'originals and', files.length * widths.length, 'thumbnails. Bytes:', totals);
}
run().catch(err => {console.error(err); process.exitCode = 1});
