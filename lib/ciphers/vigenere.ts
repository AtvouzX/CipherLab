import { Cipher } from './types';

export class VigenereCipher implements Cipher {
  name = 'Vigenère';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const keyRepeated = this.repeatKey(text, key);
    let keyIndex = 0;
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const shift = keyRepeated[keyIndex % keyRepeated.length].charCodeAt(0) - 65;
        keyIndex++;
        return String.fromCharCode(((char.charCodeAt(0) - 65 + shift) % 26) + 65);
      })
      .join('');
  }

  decode(text: string, key: string): string {
    const keyRepeated = this.repeatKey(text, key);
    let keyIndex = 0;
    return text
      .toUpperCase()
      .split('')
      .map((char) => {
        if (!/[A-Z]/.test(char)) return char;
        const shift = keyRepeated[keyIndex % keyRepeated.length].charCodeAt(0) - 65;
        keyIndex++;
        return String.fromCharCode(((char.charCodeAt(0) - 65 - shift + 26) % 26) + 65);
      })
      .join('');
  }

  private repeatKey(text: string, key: string): string {
    const cleanText = text.replace(/[^A-Z]/gi, '');
    const keyUpper = key.toUpperCase().replace(/[^A-Z]/g, '');
    let repeated = '';
    for (let i = 0; i < cleanText.length; i++) {
      repeated += keyUpper[i % keyUpper.length];
    }
    return repeated;
  }
}
