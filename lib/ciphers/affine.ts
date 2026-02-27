import { Cipher } from './types';

export class AffineCipher implements Cipher {
  name = 'Affine';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const [a, b] = this.parseKey(key);
    if (!this.isCoprime(a, 26)) throw new Error('a must be coprime with 26');
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const x = char.charCodeAt(0) - 65;
        return String.fromCharCode(((a * x + b) % 26) + 65);
      })
      .join('');
  }

  decode(text: string, key: string): string {
    const [a, b] = this.parseKey(key);
    if (!this.isCoprime(a, 26)) throw new Error('a must be coprime with 26');
    const aInv = this.modInverse(a, 26);
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const y = char.charCodeAt(0) - 65;
        return String.fromCharCode(((aInv * (y - b + 26)) % 26) + 65);
      })
      .join('');
  }

  private parseKey(key: string): [number, number] {
    const parts = key.split(',').map((s) => parseInt(s.trim(), 10));
    if (parts.length !== 2 || parts.some(isNaN)) {
      throw new Error('Key must be two numbers separated by comma');
    }
    return [parts[0], parts[1]];
  }

  private isCoprime(a: number, m: number): boolean {
    return this.gcd(a, m) === 1;
  }

  private gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }

  private modInverse(a: number, m: number): number {
    for (let i = 1; i < m; i++) {
      if ((a * i) % m === 1) return i;
    }
    throw new Error('No modular inverse exists');
  }
}
