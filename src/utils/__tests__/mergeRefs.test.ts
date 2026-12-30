import { createRef } from 'react';

import { describe, expect, it, jest } from '@jest/globals';

import { mergeRefs } from '../mergeRefs';

describe('mergeRefs', () => {
  it('writes the node to object refs and calls callback refs', () => {
    const object = createRef<string>();
    const callback = jest.fn<(node: string | null) => void>();

    mergeRefs<string>(object, callback)('node');

    expect(object.current).toBe('node');
    expect(callback).toHaveBeenCalledWith('node');
  });

  it('skips refs that were not passed', () => {
    const object = createRef<string>();

    expect(() =>
      mergeRefs<string>(undefined, object, null)('node')
    ).not.toThrow();
    expect(object.current).toBe('node');
  });

  it('clears every ref when react detaches it', () => {
    const object = createRef<string>();
    const callback = jest.fn<(node: string | null) => void>();
    const merged = mergeRefs<string>(object, callback);

    merged('node');
    merged(null);

    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });

  it('runs the cleanup a callback ref returns instead of calling it with null', () => {
    const cleanup = jest.fn<() => void>();
    const callback = jest.fn<(node: string | null) => () => void>(
      () => cleanup
    );

    mergeRefs<string>(callback)('node')();

    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('clears the other refs in its cleanup', () => {
    const object = createRef<string>();
    const callback = jest.fn<(node: string | null) => void>();

    mergeRefs<string>(object, callback)('node')();

    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });
});
