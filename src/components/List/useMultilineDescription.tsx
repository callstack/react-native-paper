import * as React from 'react';

import type { MultilineDescription } from './useMultilineDescription.types';

const LINE_TOLERANCE_PX = 1;

/**
 * Web has no `onTextLayout`, so the description `Text` is found by its
 * `nativeID` and measured from the DOM. A custom description (a function)
 * renders no such `Text` and is not measured, as on native.
 *
 * `useLayoutEffect` runs before paint, so a client-rendered row is laid out
 * at its final height in the frame it first appears. Server-rendered HTML
 * can't know the line count: a wrapping row renders at two-line padding and
 * settles after hydration. `ResizeObserver` re-measures on reflow, for
 * example when a web font swaps in or the column is resized.
 */
export const useMultilineDescription = (
  hasDescriptionText: boolean
): MultilineDescription => {
  const descriptionId = React.useId();
  const [isMultiline, setIsMultiline] = React.useState(false);

  React.useLayoutEffect(() => {
    const node = hasDescriptionText
      ? document.getElementById(descriptionId)
      : null;

    if (!(node instanceof HTMLElement)) {
      setIsMultiline(false);
      return undefined;
    }

    const measure = () => {
      // Layout height, unlike `getBoundingClientRect`, ignores transforms,
      // e.g. a Menu scaling in from 0.
      const height = node.offsetHeight;

      if (height === 0) {
        return;
      }

      const computed = window.getComputedStyle(node);
      const lineHeight = Number.parseFloat(computed.lineHeight);
      const resolvedLineHeight = Number.isNaN(lineHeight)
        ? Number.parseFloat(computed.fontSize) * 1.2 // `line-height: normal` fallback
        : lineHeight;

      setIsMultiline(height > resolvedLineHeight + LINE_TOLERANCE_PX);
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);

    return () => observer.disconnect();
  }, [descriptionId, hasDescriptionText]);

  return {
    isMultiline: hasDescriptionText && isMultiline,
    descriptionProps: { nativeID: descriptionId },
  };
};
