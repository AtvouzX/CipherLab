import { Cipher } from './ciphers/types';
import { AffineCipher } from './ciphers/affine';
import { EnigmaCipher } from './ciphers/enigma';
import { HillCipher } from './ciphers/hill';
import { PlayfairCipher } from './ciphers/playfair';
import { VigenereCipher } from './ciphers/vigenere';

export type { Cipher } from './ciphers/types';
export { AffineCipher } from './ciphers/affine';
export { EnigmaCipher } from './ciphers/enigma';
export { HillCipher } from './ciphers/hill';
export { PlayfairCipher } from './ciphers/playfair';
export { VigenereCipher } from './ciphers/vigenere';

export const ciphers: Cipher[] = [
  new VigenereCipher(),
  new AffineCipher(),
  new PlayfairCipher(),
  new EnigmaCipher(),
  new HillCipher(),
];