const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'public', 'images');
const files = fs.readdirSync(dir);

async function optimize() {
  console.log('Starting image optimization with Sharp...');
  for (const f of files) {
    if (f.endsWith('.jpg') || f.endsWith('.png')) {
      const ext = path.extname(f);
      const base = path.basename(f, ext);
      const input = path.join(dir, f);
      const output = path.join(dir, base + '.webp');
      
      try {
        await sharp(input)
          .webp({ quality: 82, effort: 6 })
          .toFile(output);
        const originalSize = fs.statSync(input).size;
        const newSize = fs.statSync(output).size;
        console.log(`Converted: ${base}.webp: ${Math.round(originalSize/1024)}KB -> ${Math.round(newSize/1024)}KB (${Math.round((1 - newSize/originalSize)*100)}% reduction)`);
      } catch (err) {
        console.error(`Error converting ${f}:`, err.message);
      }
    }
  }
}

optimize().then(() => console.log('Optimization complete!'));
