import { describe, expect, it } from 'vitest';
import { CopCurrencyPipe } from './cop-currency.pipe';

describe('CopCurrencyPipe', () => {
  const pipe = new CopCurrencyPipe();

  it('formats Colombian pesos with thousands separator', () => {
    expect(pipe.transform(90000)).toBe('$ 90.000');
    expect(pipe.transform(3000000, true)).toBe('$3.000.000');
  });

  it('handles nullish or invalid values gracefully', () => {
    expect(pipe.transform(null)).toBe('$ 0');
    expect(pipe.transform(undefined, true)).toBe('$0');
  });
});
