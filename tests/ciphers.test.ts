import { describe, expect, it } from 'vitest';
import {
  AffineCipher,
  EnigmaCipher,
  HillCipher,
  PlayfairCipher,
  VigenereCipher,
  ciphers,
} from '../lib/ciphers';

const plaintext = 'HELLO WORLD';

// Registry shape

describe('ciphers registry', () => {
  it('exposes all cipher instances in order', () => {
    expect(ciphers.map((c) => c.name)).toEqual([
      'Vigenère',
      'Affine',
      'Playfair',
      'Enigma',
      'Hill',
    ]);
  });
});

// Vigenère

describe('Vigenère cipher', () => {
  const cipher = new VigenereCipher();

  it('encodes and decodes symmetrically', () => {
    const key = 'KEY';
    const encoded = cipher.encode(plaintext, key);
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(plaintext);
  });

  it('ignores non-letters and preserves them', () => {
    const key = 'KEY';
    const text = 'Hello, World! 123';
    const encoded = cipher.encode(text, key);
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe('HELLO, WORLD! 123');
  });
});

// Affine

describe('Affine cipher', () => {
  const cipher = new AffineCipher();

  it('encodes and decodes with valid coprime key', () => {
    const key = '5,8';
    const encoded = cipher.encode(plaintext, key);
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(plaintext);
  });

  it('throws on non-coprime key', () => {
    expect(() => cipher.encode(plaintext, '2,4')).toThrow(/coprime/);
  });
});

// Playfair

describe('Playfair cipher', () => {
  const cipher = new PlayfairCipher();

  it('encodes and decodes, accounting for padding X and removed spaces', () => {
    const key = 'SECRET';
    const encoded = cipher.encode(plaintext, key);
    const decoded = cipher.decode(encoded, key);
    // Playfair removes spaces and may add/remove X padding; strip spaces and trailing padding X for equality
    expect(decoded.replace(/X/g, '')).toBe(plaintext.replace(/ /g, ''));
  });

  it('builds a 5x5 grid without J', () => {
    const grid = cipher.getGrid('SECRET');
    expect(grid).toHaveLength(5);
    grid.forEach((row) => expect(row).toHaveLength(5));
    const flat = grid.flat();
    expect(flat).not.toContain('J');
    expect(new Set(flat).size).toBe(25);
  });
});

// Enigma / Rotor

describe('Enigma cipher', () => {
  const cipher = new EnigmaCipher();

  it('cycles rotors per character (spec example)', () => {
    const key = 'CDEAB; BEACD; EADBC';
    const text = 'BACADE';
    const encoded = cipher.encode(text, key);
    expect(encoded).toBe('DBDCCC');
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(text);
  });

  it('uses first rotor as alphabet order (no default/sorting)', () => {
    const key = 'BAC';
    const text = 'ABC';
    const encoded = cipher.encode(text, key); // alphabet derived from rotor -> ABC
    expect(encoded).toBe('BAC');
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(text);
  });

  it('respects rotor start offset', () => {
    const key = '1|CDEAB; BEACD; EADBC'; // start at K1, then K2, K0, ...
    const text = 'BACADE';
    const encoded = cipher.encode(text, key);
    expect(encoded).toBe('EEEBBB');
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(text);
  });

  it('preserves characters outside alphabet', () => {
    const key = 'CDEAB';
    const text = 'ABC-XYZ';
    const encoded = cipher.encode(text, key);
    expect(encoded.startsWith('CDE')).toBe(true);
    expect(encoded.slice(3)).toBe('-XYZ');
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe('ABC-XYZ');
  });

  it('throws on invalid rotors (non A-Z or length mismatch)', () => {
    expect(() => cipher.encode('A', 'A1C')).toThrow();
    expect(() => cipher.encode('A', '')).toThrow();
    expect(() => cipher.encode('A', 'ABCDE; ABC')).toThrow(/length/);
  });
});

// Hill

describe('Hill cipher', () => {
  const cipher = new HillCipher();

  it('encodes and decodes with 2x2 matrix', () => {
    const key = '3 3; 2 5';
    const text = 'HELP';
    const encoded = cipher.encode(text, key);
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(text);
  });

  it('supports up to 5x5 matrices', () => {
    const key = '1 0 0 0 0; 0 1 0 0 0; 0 0 1 0 0; 0 0 0 1 0; 0 0 0 0 1';
    const text = 'HELLOWORLD';
    const encoded = cipher.encode(text, key);
    expect(encoded).toBe(text);
    const decoded = cipher.decode(encoded, key);
    expect(decoded).toBe(text);
  });

  it('exposes parsed matrix and validates invertibility', () => {
    const matrix = cipher.getMatrix('3 3; 2 5');
    expect(matrix).toEqual([
      [3, 3],
      [2, 5],
    ]);
    expect(() => cipher.encode('TEST', '2 4; 2 4')).toThrow(/coprime|inverse/i);
  });

  it('rejects non-numeric or oversized matrices', () => {
    expect(() => cipher.encode('TEST', 'A B; C D')).toThrow();
    expect(() => cipher.encode('TEST', '1 0 0 0 0 0; 0 1 0 0 0 0; 0 0 1 0 0 0; 0 0 0 1 0 0; 0 0 0 0 1 0; 0 0 0 0 0 1')).toThrow(/2x2|5x5|supported/i);
  });
});

// Cipher chain

describe('Cipher chaining', () => {
  const vigenere = new VigenereCipher();
  const affine = new AffineCipher();
  const enigma = new EnigmaCipher();

  const chain = [
    { cipher: vigenere, key: 'KEY' },
    { cipher: affine, key: '5,8' },
    {
      cipher: enigma,
      key: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ; BCDEFGHIJKLMNOPQRSTUVWXYZA; ZABCDEFGHIJKLMNOPQRSTUVWXY',
    },
  ];

  const applyChain = (text: string) =>
    chain.reduce((acc, step) => step.cipher.process(acc, step.key, 'encode'), text);

  const reverseChain = (text: string) =>
    [...chain]
      .reverse()
      .reduce((acc, step) => step.cipher.process(acc, step.key, 'decode'), text);

  it('encodes through the chain then decodes back to original', () => {
    const text = 'CHAINED CIPHERS ROCK';
    const encoded = applyChain(text);
    expect(encoded).not.toBe(text);
    const decoded = reverseChain(encoded);
    expect(decoded).toBe(text);
  });
});
