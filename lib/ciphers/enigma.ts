import { Cipher } from './types';

function parseRotors(key: string): { rotors: string[]; alphabet: string; start: number } {
  let start = 0;
  let body = key.trim();

  // Support optional prefix "<number>|" or "start=<number>|" to set initial rotor offset.
  const startMatch = body.match(/^start=(\d+)\|(.*)$/i);
  if (startMatch) {
    start = parseInt(startMatch[1], 10) || 0;
    body = startMatch[2];
  } else {
    const pipeIdx = body.indexOf('|');
    if (pipeIdx !== -1) {
      const prefix = body.slice(0, pipeIdx).trim();
      const parsed = parseInt(prefix, 10);
      if (!Number.isNaN(parsed)) {
        start = Math.max(0, parsed);
        body = body.slice(pipeIdx + 1);
      }
    }
  }

  const parts = body
    .split(/;|\n/)
    .map((p) => p.trim().toUpperCase().replace(/\s+/g, ''))
    .filter(Boolean);

  // Fallback: if the first part still contains a leading "<number>|" or "start=<n>|", extract it.
  if (parts.length > 0 && parts[0].includes('|')) {
    const first = parts[0];
    const prefixMatch = first.match(/^(?:start=)?(\d+)\|(.*)$/i);
    if (prefixMatch) {
      start = Math.max(0, parseInt(prefixMatch[1], 10) || 0);
      parts[0] = prefixMatch[2];
    }
  }

  if (parts.length === 0) throw new Error('Provide at least one rotor');
  parts.forEach((rotor, idx) => {
    if (!/^[A-Z]+$/.test(rotor)) {
      throw new Error(`Rotor ${idx + 1} must contain only A-Z letters`);
    }
  });

  // Alphabet is derived from the union of all rotor characters (sorted unique) with no preset default.
  const alphabet = Array.from(new Set(parts.join('').split('')))
    .sort()
    .join('');

  if (!alphabet) {
    throw new Error('Alphabet could not be derived from rotors');
  }

  parts.forEach((rotor, idx) => {
    if (rotor.length !== alphabet.length) {
      throw new Error(`Rotor ${idx + 1} must match alphabet length ${alphabet.length}`);
    }
    const set = new Set(rotor.split(''));
    if (set.size !== alphabet.length || alphabet.split('').some((ch) => !set.has(ch))) {
      throw new Error(`Rotor ${idx + 1} must be a permutation of the alphabet ${alphabet}`);
    }
  });

  return { rotors: parts, alphabet, start };
}

export class EnigmaCipher implements Cipher {
  name = 'Enigma';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const { rotors, alphabet, start } = parseRotors(key);
    return text
      .toUpperCase()
      .split('')
      .map((char, idx) => this.applyRotorStep(char, rotors[(start + idx) % rotors.length], alphabet, 'encode'))
      .join('');
  }

  decode(text: string, key: string): string {
    const { rotors, alphabet, start } = parseRotors(key);
    return text
      .toUpperCase()
      .split('')
      .map((char, idx) => this.applyRotorStep(char, rotors[(start + idx) % rotors.length], alphabet, 'decode'))
      .join('');
  }

  private applyRotorStep(char: string, rotor: string, alphabet: string, mode: 'encode' | 'decode'): string {
    if (!alphabet.includes(char)) return char;
    if (mode === 'encode') {
      const idx = alphabet.indexOf(char);
      return rotor[idx];
    }
    const idx = rotor.indexOf(char);
    if (idx === -1) throw new Error('Character not found in rotor during decode');
    return alphabet[idx];
  }
}
