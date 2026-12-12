import { describe, it, expect } from 'vitest';
import { classesNeeded, canMiss, predict, zoneOf } from '../utils/insights';

describe('75% maths', () => {
  it('classesNeeded: 6 of 10 attended needs 6 more in a row', () => {
    // (6 + 6) / (10 + 6) = 0.75
    expect(classesNeeded(6, 10)).toBe(6);
  });
  it('classesNeeded: already above 75% needs 0', () => {
    expect(classesNeeded(9, 10)).toBe(0);
  });
  it('canMiss: 9 of 10 can miss 2 more and stay at 75%', () => {
    // 9 / 12 = 0.75
    expect(canMiss(9, 10)).toBe(2);
  });
  it('canMiss never goes below 0', () => {
    expect(canMiss(5, 10)).toBe(0);
  });
});

describe('prediction', () => {
  it('keeps the same % if recent rate equals current rate', () => {
    expect(predict(80, 100, 0.8, 50)).toBeCloseTo(80);
  });
  it('goes down if recent attendance is poor', () => {
    expect(predict(80, 100, 0.5, 50)).toBeLessThan(80);
  });
});

describe('zones', () => {
  it('maps % to the right zone', () => {
    expect(zoneOf(90).cls).toBe('safe');
    expect(zoneOf(78).cls).toBe('warn');
    expect(zoneOf(60).cls).toBe('danger');
  });
});
