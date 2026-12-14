import { act, renderHook } from '@testing-library/react';
import { useLocalStorage } from './useLocalStorage';

// Same pattern as the app code: Array.isArray narrows unknown to any[], so the result is
// assigned to unknown[] first and every item is checked by a type guard.
const parseNumbers = (value: unknown): number[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items: unknown[] = value;
  return items.every((item): item is number => typeof item === 'number') ? items : undefined;
};
const parseNumber = (value: unknown) => (typeof value === 'number' ? value : undefined);
const parseString = (value: unknown) => (typeof value === 'string' ? value : undefined);

describe('useLocalStorage', () => {
  it('returns the initial value when the key is empty', () => {
    const { result } = renderHook(() => useLocalStorage('numbers', [1], parseNumbers));
    expect(result.current[0]).toEqual([1]);
  });

  it('reads a stored value', () => {
    window.localStorage.setItem('numbers', '[4,5]');
    const { result } = renderHook(() => useLocalStorage('numbers', [], parseNumbers));
    expect(result.current[0]).toEqual([4, 5]);
  });

  it('writes updates, including functional updates', () => {
    const { result } = renderHook(() => useLocalStorage('count', 1, parseNumber));
    act(() => result.current[1](2));
    act(() => result.current[1]((previous) => previous + 10));
    expect(result.current[0]).toBe(12);
    expect(window.localStorage.getItem('count')).toBe('12');
  });

  it('keeps the setter stable between renders', () => {
    const { result, rerender } = renderHook(() => useLocalStorage('count', 1, parseNumber));
    const firstSetter = result.current[1];
    act(() => result.current[1](3));
    rerender();
    expect(result.current[1]).toBe(firstSetter);
  });

  it('falls back to the initial value on broken JSON', () => {
    window.localStorage.setItem('numbers', '{oops');
    const { result } = renderHook(() => useLocalStorage('numbers', [0], parseNumbers));
    expect(result.current[0]).toEqual([0]);
  });

  it('falls back to the initial value when the parser rejects the data', () => {
    window.localStorage.setItem('numbers', '["a"]');
    const { result } = renderHook(() => useLocalStorage('numbers', [0], parseNumbers));
    expect(result.current[0]).toEqual([0]);
  });

  it('falls back to the initial value when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    const { result } = renderHook(() => useLocalStorage('numbers', [7], parseNumbers));
    expect(result.current[0]).toEqual([7]);
  });

  it('keeps working in memory when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const { result } = renderHook(() => useLocalStorage('count', 1, parseNumber));
    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
  });

  it('switches to the value of a new key', () => {
    window.localStorage.setItem('a', '"from a"');
    window.localStorage.setItem('b', '"from b"');
    const { result, rerender } = renderHook(
      ({ key }) => useLocalStorage(key, 'default', parseString),
      {
        initialProps: { key: 'a' },
      },
    );
    expect(result.current[0]).toBe('from a');

    rerender({ key: 'b' });
    expect(result.current[0]).toBe('from b');

    act(() => result.current[1]('changed'));
    expect(window.localStorage.getItem('b')).toBe('"changed"');
    expect(window.localStorage.getItem('a')).toBe('"from a"');
  });
});
