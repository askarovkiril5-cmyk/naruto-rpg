const fs = require('fs');
const path = require('path');
const { PNG } = require('../client/node_modules/pngjs');

const inputPath = path.join(__dirname, '..', 'client', 'public', 'frames', 'frame_creator_genesis_mlbb.png');
const outputPath = inputPath; // overwrite in-place

console.log('Reading PNG:', inputPath);
const data = fs.readFileSync(inputPath);
const png = PNG.sync.read(data);
const { width, height } = png;
console.log(`Dimensions: ${width}x${height}`);

function getPixel(x, y) {
  const idx = (width * y + x) << 2;
  return {
    r: png.data[idx],
    g: png.data[idx + 1],
    b: png.data[idx + 2],
    a: png.data[idx + 3],
    idx
  };
}

function setPixel(x, y, r, g, b, a) {
  const idx = (width * y + x) << 2;
  png.data[idx] = r;
  png.data[idx + 1] = g;
  png.data[idx + 2] = b;
  png.data[idx + 3] = a;
}

// 1. Ensure central viewport (where player avatar sits) is 100% cleanly transparent
// Inner square is from x: 295 to 729, y: 290 to 724
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const inCenterBox = (x >= 295 && x <= 729 && y >= 290 && y <= 724);
    if (inCenterBox) {
      const cornerRadius = 75;
      let inCorner = false;
      if (x < 295 + cornerRadius && y < 290 + cornerRadius) {
        const dx = x - (295 + cornerRadius);
        const dy = y - (290 + cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inCorner = true;
      }
      if (x > 729 - cornerRadius && y < 290 + cornerRadius) {
        const dx = x - (729 - cornerRadius);
        const dy = y - (290 + cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inCorner = true;
      }
      if (x < 295 + cornerRadius && y > 724 - cornerRadius) {
        const dx = x - (295 + cornerRadius);
        const dy = y - (724 - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inCorner = true;
      }
      if (x > 729 - cornerRadius && y > 724 - cornerRadius) {
        const dx = x - (729 - cornerRadius);
        const dy = y - (724 - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inCorner = true;
      }

      if (!inCorner) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }
  }
}

// 2. Clear out enclosed black pockets
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const p = getPixel(x, y);

    // Pocket A: behind crown (y < 260, x outside center crown peak)
    if (y < 260 && (x < 420 || x > 604)) {
      if (p.r < 40 && p.g < 40 && p.b < 40) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }

    // Pocket D: Upper notch between top frame and wing shoulders
    if (y >= 130 && y <= 260 && ((x >= 230 && x <= 330) || (x >= 690 && x <= 790))) {
      if (p.r < 40 && p.g < 40 && p.b < 40) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }

    // Pocket B: between frame and left wing (x: 180..245, y: 320..580)
    if (x >= 180 && x <= 245 && y >= 320 && y <= 580) {
      if (p.r < 35 && p.g < 35 && p.b < 35) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }

    // Pocket C: between frame and right wing (x: 775..840, y: 320..580)
    if (x >= 775 && x <= 840 && y >= 320 && y <= 580) {
      if (p.r < 35 && p.g < 35 && p.b < 35) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }
  }
}

// 3. Flood-fill from outer image perimeter to identify genuine background
const isOuterBackground = new Uint8Array(width * height);
const queue = [];

// Seed perimeter pixels
for (let x = 0; x < width; x++) {
  queue.push(x);
  queue.push((height - 1) * width + x);
  isOuterBackground[x] = 1;
  isOuterBackground[(height - 1) * width + x] = 1;
}
for (let y = 0; y < height; y++) {
  queue.push(y * width);
  queue.push(y * width + (width - 1));
  isOuterBackground[y * width] = 1;
  isOuterBackground[y * width + (width - 1)] = 1;
}

while (queue.length > 0) {
  const curr = queue.pop();
  const cy = Math.floor(curr / width);
  const cx = curr % width;

  const neighbors = [
    curr - 1, curr + 1, curr - width, curr + width
  ];
  for (const n of neighbors) {
    if (n >= 0 && n < width * height && !isOuterBackground[n]) {
      const nx = n % width;
      if (Math.abs(nx - cx) <= 1) {
        const idx = n << 2;
        const r = png.data[idx];
        const g = png.data[idx + 1];
        const b = png.data[idx + 2];
        // Dark background threshold (background is black studio void)
        if (r < 24 && g < 24 && b < 24) {
          isOuterBackground[n] = 1;
          queue.push(n);
        }
      }
    }
  }
}

// 4. Apply outer transparency and preserve pedestal & frame
let clearedCount = 0;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const idx = (width * y + x);
    const p = getPixel(x, y);

    // Everything below y = 978 (below pedestal bottom gold feet) is 100% transparent
    if (y >= 978) {
      setPixel(x, y, 0, 0, 0, 0);
      clearedCount++;
      continue;
    }

    if (isOuterBackground[idx]) {
      // It's part of the connected background void: set to 0 alpha
      setPixel(x, y, 0, 0, 0, 0);
      clearedCount++;
    } else {
      // It's inside the frame or pedestal
      // If it's part of the pedestal (y >= 750 && x >= 260 && x <= 765), keep it solid
      if (y >= 750 && x >= 260 && x <= 765) {
        setPixel(x, y, p.r, p.g, p.b, 255);
      }
    }
  }
}

// 5. Feather edges and clean dark fringe around wings/frame
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const p = getPixel(x, y);
    if (p.a > 0 && p.a < 255) {
      const maxC = Math.max(p.r, p.g, p.b);
      if (maxC < 15) {
        setPixel(x, y, 0, 0, 0, 0);
      }
    }
  }
}

console.log('Cleared outer background pixels:', clearedCount);
const refinedBuffer = PNG.sync.write(png);
fs.writeFileSync(outputPath, refinedBuffer);
console.log('SUCCESS! Refined transparent frame written to:', outputPath, 'size:', refinedBuffer.length);
