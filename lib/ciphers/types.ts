export interface Cipher {
  name: string;
  process(text: string, key: string, mode: 'encode' | 'decode'): string;
  encode(text: string, key: string): string;
  decode(text: string, key: string): string;
  getGrid?(key: string): string[][];
  getMatrix?(key: string): number[][];
}
