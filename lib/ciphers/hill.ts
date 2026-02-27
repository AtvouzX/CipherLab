import { Cipher } from './types';

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function modInverse(a: number, m: number): number {
  for (let i = 1; i < m; i++) {
    if (mod(a * i, m) === 1) return i;
  }
  throw new Error('No modular inverse exists for determinant');
}

function determinant(matrix: number[][]): number {
  const n = matrix.length;
  if (n === 1) return matrix[0][0];
  let det = 0;
  for (let col = 0; col < n; col++) {
    det += ((col % 2 === 0 ? 1 : -1) * matrix[0][col] * determinant(minor(matrix, 0, col)));
  }
  return det;
}

function minor(matrix: number[][], row: number, col: number): number[][] {
  return matrix
    .filter((_, r) => r !== row)
    .map((r) => r.filter((_, c) => c !== col));
}

function adjugate(matrix: number[][]): number[][] {
  const n = matrix.length;
  const cofactors: number[][] = [];
  for (let r = 0; r < n; r++) {
    cofactors.push([]);
    for (let c = 0; c < n; c++) {
      const sign = (r + c) % 2 === 0 ? 1 : -1;
      cofactors[r][c] = sign * determinant(minor(matrix, r, c));
    }
  }
  // transpose cofactors
  const adj: number[][] = [];
  for (let r = 0; r < n; r++) {
    adj.push([]);
    for (let c = 0; c < n; c++) {
      adj[r][c] = cofactors[c][r];
    }
  }
  return adj;
}

function matrixInverse(matrix: number[][], modulus: number): number[][] {
  const det = determinant(matrix);
  const detMod = mod(det, modulus);
  if (detMod === 0 || gcd(detMod, modulus) !== 1) {
    throw new Error('Matrix determinant must be coprime with 26');
  }
  const detInv = modInverse(detMod, modulus);
  const adj = adjugate(matrix);
  return adj.map((row) => row.map((value) => mod(value * detInv, modulus)));
}

function assertInvertible(matrix: number[][], modulus: number): void {
  const det = determinant(matrix);
  const detMod = mod(det, modulus);
  if (detMod === 0 || gcd(detMod, modulus) !== 1) {
    throw new Error('Matrix determinant must be coprime with 26');
  }
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function parseMatrix(key: string): number[][] {
  const rows = key
    .trim()
    .split(/[;\n]+/)
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => row.split(/[\s,]+/).filter(Boolean).map((v) => Number(v)));

  if (rows.length === 0) throw new Error('Key must contain rows of numbers');
  const size = rows[0].length;
  if (!rows.every((r) => r.length === size)) throw new Error('Matrix rows must have equal length');
  if (size !== rows.length) throw new Error('Matrix must be square');
  if (size < 2 || size > 5) throw new Error('Only 2x2 up to 5x5 matrices are supported');
  if (rows.flat().some((n) => Number.isNaN(n))) throw new Error('Matrix must contain only numbers');
  return rows;
}

export class HillCipher implements Cipher {
  name = 'Hill';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const matrix = parseMatrix(key);
    assertInvertible(matrix, 26);
    const blockSize = matrix.length;
    const clean = text.toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length % blockSize !== 0) {
      throw new Error('Text length (letters only) must be divisible by the matrix size');
    }
    const encoded: string[] = [];
    for (let i = 0; i < clean.length; i += blockSize) {
      const block = clean
        .slice(i, i + blockSize)
        .split('')
        .map((char) => char.charCodeAt(0) - 65);
      const transformed = this.multiply(matrix, block, 26);
      encoded.push(...transformed.map((num) => String.fromCharCode(num + 65)));
    }
    return encoded.join('');
  }

  decode(text: string, key: string): string {
    const matrix = parseMatrix(key);
    assertInvertible(matrix, 26);
    const inverse = matrixInverse(matrix, 26);
    const blockSize = matrix.length;
    const clean = text.toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length % blockSize !== 0) {
      throw new Error('Text length (letters only) must be divisible by the matrix size');
    }
    const decoded: string[] = [];
    for (let i = 0; i < clean.length; i += blockSize) {
      const block = clean
        .slice(i, i + blockSize)
        .split('')
        .map((char) => char.charCodeAt(0) - 65);
      const transformed = this.multiply(inverse, block, 26);
      decoded.push(...transformed.map((num) => String.fromCharCode(num + 65)));
    }
    return decoded.join('');
  }

  getMatrix(key: string): number[][] {
    return parseMatrix(key);
  }

  private multiply(matrix: number[][], vector: number[], modulus: number): number[] {
    return matrix.map((row) => mod(row.reduce((sum, value, idx) => sum + value * vector[idx], 0), modulus));
  }
}
