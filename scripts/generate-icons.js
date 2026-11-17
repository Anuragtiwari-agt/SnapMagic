// Pure Node.js script using built-in zlib to create crisp PNG icons for SnapMagic
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPng(width, height, pixelFn) {
  // RGBA buffer
  const rawData = Buffer.alloc((width * 4 + 1) * height);
  let offset = 0;

  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter byte: 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[offset++] = Math.max(0, Math.min(255, Math.round(r)));
      rawData[offset++] = Math.max(0, Math.min(255, Math.round(g)));
      rawData[offset++] = Math.max(0, Math.min(255, Math.round(b)));
      rawData[offset++] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // Helper to calculate CRC32
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[i] = c;
  }

  function crc32(buf, start, len) {
    let c = 0xFFFFFFFF;
    for (let i = start; i < start + len; i++) {
      c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function makeChunk(type, data) {
    const chunk = Buffer.alloc(4 + 4 + data.length + 4);
    chunk.writeUInt32BE(data.length, 0);
    chunk.write(type, 4, 4, 'ascii');
    data.copy(chunk, 8);
    const crc = crc32(chunk, 4, 4 + data.length);
    chunk.writeUInt32BE(crc, 8 + data.length);
    return chunk;
  }

  // PNG Header
  const header = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth: 8
  ihdr[9] = 6; // Color type: 6 (RGBA)
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // IDAT chunk
  const idatChunk = makeChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([header, ihdrChunk, idatChunk, iendChunk]);
}

// Draw a magical icon: rounded dark nebula background + glowing cyan-purple spark / hand-snap icon
function renderSnapIcon(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const rNorm = Math.hypot(x - cx, y - cy) / (w * 0.48);

  // Rounded squircle container
  const cornerR = w * 0.22;
  const dx = Math.max(Math.abs(x - cx) - (w * 0.48 - cornerR), 0);
  const dy = Math.max(Math.abs(y - cy) - (h * 0.48 - cornerR), 0);
  const distFromEdge = Math.hypot(dx, dy);

  if (distFromEdge > cornerR) {
    return [0, 0, 0, 0]; // Transparent outer
  }

  // Background gradient: Deep violet (#0c0a1e) to dark indigo-cyan (#0b1736)
  const gradT = (x + y) / (w + h);
  let bgR = 12 * (1 - gradT) + 15 * gradT;
  let bgG = 10 * (1 - gradT) + 24 * gradT;
  let bgB = 30 * (1 - gradT) + 60 * gradT;
  let bgA = 255;

  // Add subtle neon outer border glow
  const borderDist = cornerR - distFromEdge;
  if (borderDist < 2.5) {
    const borderAlpha = Math.max(0, 1 - borderDist / 2.5);
    bgR = bgR * (1 - borderAlpha) + 160 * borderAlpha;
    bgG = bgG * (1 - borderAlpha) + 120 * borderAlpha;
    bgB = bgB * (1 - borderAlpha) + 255 * borderAlpha;
  }

  // Draw 4-point magical snap star / sparkles in center
  const sx = (x - cx) / (w * 0.35);
  const sy = (y - cy) / (h * 0.35);

  // Astroid star equation: |x|^0.5 + |y|^0.5 <= 1
  const starDist = Math.pow(Math.abs(sx), 0.6) + Math.pow(Math.abs(sy), 0.6);

  // Secondary smaller spark at top right (snap burst)
  const spark2X = (x - (cx + w * 0.22)) / (w * 0.12);
  const spark2Y = (y - (cy - h * 0.22)) / (h * 0.12);
  const star2Dist = Math.pow(Math.abs(spark2X), 0.6) + Math.pow(Math.abs(spark2Y), 0.6);

  // Tertiary spark at bottom left
  const spark3X = (x - (cx - w * 0.2)) / (w * 0.08);
  const spark3Y = (y - (cy + h * 0.22)) / (h * 0.08);
  const star3Dist = Math.pow(Math.abs(spark3X), 0.6) + Math.pow(Math.abs(spark3Y), 0.6);

  let sparkleVal = 0;
  if (starDist < 1.0) {
    sparkleVal += Math.pow(1 - starDist, 1.2);
  }
  if (star2Dist < 1.0) {
    sparkleVal += Math.pow(1 - star2Dist, 1.2) * 0.85;
  }
  if (star3Dist < 1.0) {
    sparkleVal += Math.pow(1 - star3Dist, 1.2) * 0.7;
  }

  // Radial ambient glow
  const glow = Math.max(0, 1 - Math.hypot(sx, sy) * 0.9);
  const glowR = 140 * glow * 0.7;
  const glowG = 110 * glow * 0.7;
  const glowB = 255 * glow * 0.9;

  let r = Math.min(255, bgR + glowR + sparkleVal * 240);
  let g = Math.min(255, bgG + glowG + sparkleVal * 230);
  let b = Math.min(255, bgB + glowB + sparkleVal * 255);

  return [r, g, b, bgA];
}

const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, '..', 'icons');

sizes.forEach(size => {
  const buf = createPng(size, size, renderSnapIcon);
  const filePath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filePath, buf);
  console.log(`Generated: icon${size}.png (${buf.length} bytes)`);
});
