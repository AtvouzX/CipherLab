import { Cipher } from './types';

export class CaesarCipher implements Cipher {
  name = 'Caesar';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const shift = parseInt(key, 10);
    if (isNaN(shift)) throw new Error('Key must be a number');
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const x = char.charCodeAt(0) - 65;
        return String.fromCharCode(((x + shift) % 26) + 65);
      })
      .join('');
  }

  decode(text: string, key: string): string {
    const shift = parseInt(key, 10);
    if (isNaN(shift)) throw new Error('Key must be a number');
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const x = char.charCodeAt(0) - 65;
        return String.fromCharCode(((x - shift + 26) % 26) + 65);
      })
      .join('');
  }
}
