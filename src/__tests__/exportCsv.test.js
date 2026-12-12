import { describe, it, expect } from 'vitest';
import { toCsv } from '../utils/exportCsv';

describe('toCsv', () => {
  it('joins headers and rows with commas and new lines', () => {
    expect(toCsv(['Roll', 'Name'], [['1', 'Aman']])).toBe('Roll,Name\n1,Aman');
  });
  it('wraps values that contain a comma in quotes', () => {
    expect(toCsv(['Name'], [['Vohra, Mannat']])).toBe('Name\n"Vohra, Mannat"');
  });
});
