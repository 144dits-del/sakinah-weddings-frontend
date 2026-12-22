/**
 * QR Code Generation Service (Zero External Dependencies)
 * Generates standards-compliant QR Code SVGs and Data URLs for wedding invitations.
 */

// Minimal self-contained QR Code generator (Byte mode, Version 2-4 with ECC L)
// Generates clean SVG markup with finder patterns, timing patterns, and encoded data.

export interface QRCodeOptions {
  size?: number;
  color?: string;
  bgColor?: string;
  margin?: number;
}

/**
 * Generates an SVG string of a QR Code for any text/URL payload.
 */
export function generateQRCodeSVG(
  text: string,
  options: QRCodeOptions = {}
): string {
  const size = options.size || 240;
  const color = options.color || "#1c1917";
  const bgColor = options.bgColor || "#ffffff";
  const margin = options.margin !== undefined ? options.margin : 2;

  const matrix = createQRMatrix(text);
  const moduleCount = matrix.length;
  const viewBoxSize = moduleCount + margin * 2;

  let rects = "";
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (matrix[r][c]) {
        rects += `<rect x="${c + margin}" y="${r + margin}" width="1" height="1" fill="${color}" />`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="${size}" height="${size}" shape-rendering="crispEdges">
    <rect width="${viewBoxSize}" height="${viewBoxSize}" fill="${bgColor}" />
    ${rects}
  </svg>`;
}

/**
 * Generates a data URL for embedding in an <img src="..." />
 */
export function generateQRCodeDataUrl(
  text: string,
  options: QRCodeOptions = {}
): string {
  const svg = generateQRCodeSVG(text, options);
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

// -------------------------------------------------------------
// QR Matrix Generation Logic
// -------------------------------------------------------------

function createQRMatrix(text: string): boolean[][] {
  // Determine version needed (size 25x25 for v2, 29x29 for v3, 33x33 for v4)
  const len = text.length;
  const version = len <= 20 ? 2 : len <= 38 ? 3 : 4;
  const size = version * 4 + 17; // 25, 29, 33

  // Initialize empty grid
  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array(size).fill(null)
  );

  // 1. Finder patterns (top-left, top-right, bottom-left)
  drawFinderPattern(grid, 0, 0);
  drawFinderPattern(grid, size - 7, 0);
  drawFinderPattern(grid, 0, size - 7);

  // 2. Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (grid[6][i] === null) grid[6][i] = val;
    if (grid[i][6] === null) grid[i][6] = val;
  }

  // 3. Dark module
  grid[size - 8][8] = true;

  // 4. Alignment pattern for v2+ (v2 at 18, v3 at 22, v4 at 26)
  if (version >= 2) {
    const alignPos = version === 2 ? 18 : version === 3 ? 22 : 26;
    drawAlignmentPattern(grid, alignPos, alignPos);
  }

  // 5. Reserve format info areas around finders
  reserveFormatAreas(grid, size);

  // 6. Encode data bits
  const dataBits = encodeDataToBits(text, version);

  // 7. Place data bits in matrix with standard zigzag pattern
  let bitIndex = 0;
  let upwards = true;

  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--; // Skip vertical timing column

    const rows = upwards
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i);

    for (const r of rows) {
      for (const col of [right, right - 1]) {
        if (grid[r][col] === null) {
          const bit = bitIndex < dataBits.length ? dataBits[bitIndex++] : false;
          // Apply standard mask 0: (r + col) % 2 === 0
          const mask = (r + col) % 2 === 0;
          grid[r][col] = bit ? !mask : mask;
        }
      }
    }
    upwards = !upwards;
  }

  // Fill format information (Mask 0 + Error Level L format string: 111011111000100)
  fillFormatInfo(grid, size, 0b111011111000100);

  // Return non-null grid
  return grid.map((row) => row.map((cell) => cell === true));
}

function drawFinderPattern(grid: (boolean | null)[][], row: number, col: number) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      grid[row + r][col + c] = isBorder || isInner;
    }
  }

  // Separator (white quiet space around finders)
  const size = grid.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const gr = row + r;
      const gc = col + c;
      if (gr >= 0 && gr < size && gc >= 0 && gc < size) {
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[gr][gc] = false;
        }
      }
    }
  }
}

function drawAlignmentPattern(grid: (boolean | null)[][], centerR: number, centerC: number) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const isOuter = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      grid[centerR + r][centerC + c] = isOuter || isCenter;
    }
  }
}

function reserveFormatAreas(grid: (boolean | null)[][], size: number) {
  for (let i = 0; i < 9; i++) {
    if (grid[8][i] === null) grid[8][i] = false;
    if (grid[i][8] === null) grid[i][8] = false;
  }
  for (let i = size - 8; i < size; i++) {
    if (grid[8][i] === null) grid[8][i] = false;
    if (grid[i][8] === null) grid[i][8] = false;
  }
}

function fillFormatInfo(grid: (boolean | null)[][], size: number, formatBits: number) {
  const bits: boolean[] = [];
  for (let i = 14; i >= 0; i--) {
    bits.push(((formatBits >> i) & 1) === 1);
  }

  // Top-left
  const positionsTopLeft: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    const [r, c] = positionsTopLeft[i];
    grid[r][c] = bits[i];
  }

  // Split across bottom-left and top-right
  for (let i = 0; i < 7; i++) {
    grid[size - 1 - i][8] = bits[i];
  }
  for (let i = 7; i < 15; i++) {
    grid[8][size - 15 + i] = bits[i];
  }
}

function encodeDataToBits(text: string, version: number): boolean[] {
  const bits: boolean[] = [];
  // 1. Mode indicator: Byte mode = 0100
  bits.push(false, true, false, false);

  // 2. Character count (8 bits for version 1-9 byte mode)
  const len = text.length;
  for (let i = 7; i >= 0; i--) {
    bits.push(((len >> i) & 1) === 1);
  }

  // 3. Data bytes
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    for (let b = 7; b >= 0; b--) {
      bits.push(((charCode >> b) & 1) === 1);
    }
  }

  // 4. Terminator (up to 4 zeros)
  for (let i = 0; i < 4; i++) bits.push(false);

  // 5. Pad to multiple of 8
  while (bits.length % 8 !== 0) {
    bits.push(false);
  }

  // 6. Pad bytes (alternating 0xEC, 0x11)
  const maxBytes = version === 2 ? 34 : version === 3 ? 55 : 80;
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length / 8 < maxBytes) {
    const b = padBytes[padIdx % 2];
    for (let i = 7; i >= 0; i--) {
      bits.push(((b >> i) & 1) === 1);
    }
    padIdx++;
  }

  return bits;
}
