import { describe, expect, it } from '@jest/globals';

import { describeValue } from '../describeValue';

describe('describeValue', () => {
  it('quotes a string and keeps a number as it is', () => {
    expect(describeValue('toString')).toBe('"toString"');
    expect(describeValue(24)).toBe('24');
    expect(describeValue(NaN)).toBe('NaN');
    expect(describeValue(-Infinity)).toBe('-Infinity');
  });

  it('describes a value JSON can not hold', () => {
    expect(describeValue(undefined)).toBe('undefined');
    expect(describeValue(Symbol('size'))).toBe('Symbol(size)');
    expect(describeValue(() => {})).toBe('() => {}');
    expect(describeValue(BigInt(3))).toBe('3');
  });

  it('does not throw for a circular object or one without a prototype', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(describeValue(circular)).toBe('[object Object]');
    expect(describeValue(Object.create(null))).toBe('{}');
  });
});
