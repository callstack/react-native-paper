import type { LayoutRectangle } from 'react-native';

import { isWithinRect } from './utils';

// Ensures only one tooltip is visible at a time
let dismissCurrentTooltip: (() => void) | null = null;

export const takeSingletonSlot = (dismiss: () => void) => {
  dismissCurrentTooltip?.();
  dismissCurrentTooltip = dismiss;
};

export const releaseSingletonSlot = (dismiss: () => void) => {
  if (dismissCurrentTooltip === dismiss) {
    dismissCurrentTooltip = null;
  }
};

// Mobile backdrop hit-forwarding: each RichTooltip registers its trigger so
// the backdrop can forward presses that land on another trigger rather than
// consuming them. This allows one-tap switching between tooltips. Triggers are
// measured when the backdrop is pressed, not when they register, as a scroll or
// an animated parent moves them without a layout event.
type RichTriggerEntry = {
  measure: (callback: (rect: LayoutRectangle | null) => void) => void;
  onPress: () => void;
};

const richTriggerRegistry = new Map<symbol, RichTriggerEntry>();

export const registerRichTrigger = (
  id: symbol,
  entry: RichTriggerEntry
): void => {
  richTriggerRegistry.set(id, entry);
};

export const unregisterRichTrigger = (id: symbol): void => {
  richTriggerRegistry.delete(id);
};

// Presses the first registered trigger under the point, or calls `onMiss`
// when there is none. A pressed trigger takes the singleton slot, which
// dismisses the current tooltip.
export const forwardPressToTriggerAt = (
  pageX: number,
  pageY: number,
  onMiss: () => void
): void => {
  const entries = [...richTriggerRegistry.values()];
  const rects: (LayoutRectangle | null)[] = entries.map(() => null);
  let pending = entries.length;

  const pressTriggerOrMiss = () => {
    const hit = entries.find((_, index) => {
      const rect = rects[index];
      return rect != null && isWithinRect(pageX, pageY, rect);
    });
    if (hit) {
      hit.onPress();
    } else {
      onMiss();
    }
  };

  if (pending === 0) {
    onMiss();
    return;
  }

  entries.forEach(({ measure }, index) => {
    measure((rect) => {
      rects[index] = rect;
      pending -= 1;
      if (pending === 0) {
        pressTriggerOrMiss();
      }
    });
  });
};
