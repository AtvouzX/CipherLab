import { Cipher } from './types';

export class PlayfairCipher implements Cipher {
  name = 'Playfair';

  process(text: string, key: string, mode: 'encode' | 'decode'): string {
    return mode === 'encode' ? this.encode(text, key) : this.decode(text, key);
  }

  encode(text: string, key: string): string {
    const grid = this.createGrid(key);
    const pairs = this.prepareText(text);
    let result = '';

    for (const pair of pairs) {
      const pos1 = this.findPosition(grid, pair[0]);
      const pos2 = this.findPosition(grid, pair[1]);

      if (pos1.row === pos2.row) {
        result += grid[pos1.row][(pos1.col + 1) % 5];
        result += grid[pos2.row][(pos2.col + 1) % 5];
      } else if (pos1.col === pos2.col) {
        result += grid[(pos1.row + 1) % 5][pos1.col];
        result += grid[(pos2.row + 1) % 5][pos2.col];
      } else {
        result += grid[pos1.row][pos2.col];
        result += grid[pos2.row][pos1.col];
      }
    }

    return result;
  }

  decode(text: string, key: string): string {
    const grid = this.createGrid(key);
    const pairs = this.prepareText(text);
    let result = '';

    for (const pair of pairs) {
      const pos1 = this.findPosition(grid, pair[0]);
      const pos2 = this.findPosition(grid, pair[1]);

      if (pos1.row === pos2.row) {
        result += grid[pos1.row][(pos1.col - 1 + 5) % 5];
        result += grid[pos2.row][(pos2.col - 1 + 5) % 5];
      } else if (pos1.col === pos2.col) {
        result += grid[(pos1.row - 1 + 5) % 5][pos1.col];
        result += grid[(pos2.row - 1 + 5) % 5][pos2.col];
      } else {
        result += grid[pos1.row][pos2.col];
        result += grid[pos2.row][pos1.col];
      }
    }

    return result.replace(/X$/g, '').replace(/X(?=X)/g, '');
  }

  getGrid(key: string): string[][] {
    return this.createGrid(key);
  }

  private createGrid(key: string): string[][] {
    const grid: string[][] = Array(5)
      .fill(null)
      .map(() => Array(5).fill(''));
    const used = new Set<string>();

    const cleanKey = key.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    let keyChars = '';
    for (const char of cleanKey) {
      if (!used.has(char)) {
        used.add(char);
        keyChars += char;
      }
    }

    let index = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        if (index < keyChars.length) {
          grid[row][col] = keyChars[index++];
        }
      }
    }

    const alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
    for (const char of alphabet) {
      if (!used.has(char)) {
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 5; col++) {
            if (grid[row][col] === '') {
              grid[row][col] = char;
              used.add(char);
              break;
            }
          }
          if (used.has(char)) break;
        }
      }
    }

    return grid;
  }

  private prepareText(text: string): string[] {
    const clean = text.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    const pairs: string[] = [];

    for (let i = 0; i < clean.length; i += 2) {
      let pair = clean[i];
      if (i + 1 < clean.length) {
        if (clean[i] === clean[i + 1]) {
          pair += 'X';
          i--;
        } else {
          pair += clean[i + 1];
        }
      } else {
        pair += 'X';
      }
      pairs.push(pair);
    }

    return pairs;
  }

  private findPosition(grid: string[][], char: string): { row: number; col: number } {
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        if (grid[row][col] === char) {
          return { row, col };
        }
      }
    }
    throw new Error(`Character ${char} not found in grid`);
  }
}
