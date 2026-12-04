import type * as React from 'react';

/**
 * Feeds a node to every ref, so an internal ref doesn't drop the consumer's.
 * Returns a cleanup, as a React 19 callback ref can: a callback ref that gave
 * its own cleanup gets it run, the other refs are cleared.
 */
export const mergeRefs =
  <T>(...refs: Array<React.Ref<T> | undefined>) =>
  (node: T | null): (() => void) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') {
        const cleanup = ref(node);
        return typeof cleanup === 'function' ? cleanup : () => ref(null);
      }

      if (ref) {
        ref.current = node;
        return () => {
          ref.current = null;
        };
      }

      return undefined;
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup?.());
    };
  };
