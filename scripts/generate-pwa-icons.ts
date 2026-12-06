import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

type RGB = [number, number, number];

const BG: RGB = [7, 14, 13];
const PINE: RGB = [12, 50, 44];
const EMERALD: RGB = [48, 186, 120];
const MINT: RGB = [144, 235, 205];
const WHITE: RGB = [233, 243, 238];

// CRC32 lookup table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type None
    rgba.subarray(y * stride, (y + 1) * stride).forEach((val, idx) => {
      raw[y * (stride + 1) + 1 + idx] = val;
    });
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPoly(px: number, py: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function renderGeekoIcon(size: number, maskable: boolean): Buffer {
  const rgba = new Uint8Array(size * size * 4);
  // Maskable icons enforce >=15% safe zone margin on all sides (scale 0.72)
  const scale = maskable ? 0.72 : 0.9;

  const outerWing: Array<[number, number]> = [
    [0, -0.72],
    [0.32, -0.28],
    [0.68, 0.22],
    [0.54, 0.58],
    [0.28, 0.42],
    [0, 0.62],
    [-0.28, 0.42],
    [-0.54, 0.58],
    [-0.68, 0.22],
    [-0.32, -0.28],
  ];

  const innerHull: Array<[number, number]> = [
    [0, -0.58],
    [0.28, -0.16],
    [0.36, 0.2],
    [0.18, 0.38],
    [0, 0.26],
    [-0.18, 0.38],
    [-0.36, 0.2],
    [-0.28, -0.16],
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coordinates centered at (0, 0) in [-1, 1]
      const nx = ((x + 0.5) / size * 2 - 1) / scale;
      const ny = ((y + 0.5) / size * 2 - 1) / scale;

      let rgb: RGB = BG;
      const r2 = nx * nx + ny * ny;

      // Subtle circular pine aura
      if (r2 < 0.85 * 0.85) {
        rgb = [9, 24, 21];
      }

      if (pointInPoly(nx, ny, outerWing)) {
        rgb = PINE;
        // Emerald rim glow near border
        if (!pointInPoly(nx * 1.08, ny * 1.08, outerWing)) {
          rgb = EMERALD;
        }
      }

      if (pointInPoly(nx, ny, innerHull)) {
        rgb = EMERALD;
      }

      // Dorsal mint ridge
      if (Math.abs(nx) < 0.032 && ny > -0.44 && ny < 0.16) {
        rgb = MINT;
      }

      // Twin wing blasters
      if ((Math.abs(nx - 0.42) < 0.045 || Math.abs(nx + 0.42) < 0.045) && ny > -0.12 && ny < 0.22) {
        rgb = MINT;
      }

      // Twin thruster jets
      if ((Math.abs(nx - 0.16) < 0.05 || Math.abs(nx + 0.16) < 0.05) && ny > 0.46 && ny < 0.68) {
        rgb = MINT;
      }

      // Chameleon turret eyes
      const leftEye = (nx + 0.17) ** 2 + (ny + 0.16) ** 2;
      const rightEye = (nx - 0.17) ** 2 + (ny + 0.16) ** 2;
      if (leftEye < 0.095 ** 2 || rightEye < 0.095 ** 2) {
        rgb = BG;
      }
      if (
        (nx + 0.17) ** 2 + (ny + 0.175) ** 2 < 0.042 ** 2 ||
        (nx - 0.17) ** 2 + (ny + 0.175) ** 2 < 0.042 ** 2
      ) {
        rgb = WHITE;
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = rgb[0];
      rgba[idx + 1] = rgb[1];
      rgba[idx + 2] = rgb[2];
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

const targets: Array<{ name: string; size: number; maskable: boolean }> = [
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
  { name: 'pwa-192x192.png', size: 192, maskable: false },
  { name: 'pwa-512x512.png', size: 512, maskable: false },
  { name: 'pwa-maskable-512x512.png', size: 512, maskable: true },
];

for (const t of targets) {
  const png = renderGeekoIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(publicDir, t.name), png);
  console.log(`Generated public/${t.name} (${t.size}x${t.size}, ${png.length} bytes)`);
}
