import * as React from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { AccessibilityState, HostInstance } from 'react-native';

// A press that changes nothing, such as on a read-only switch, must not have a
// later change from elsewhere read out as its result.
const PRESS_WINDOW_MS = 2000;

export type ToggleState = Pick<
  AccessibilityState,
  'checked' | 'selected' | 'expanded'
>;

/**
 * Has the screen reader read a control again after a press changes its
 * checked, selected or expanded state.
 *
 * The screen reader reads the control as the press lands, before the new state
 * reaches the native view, so it speaks the old state (VoiceOver) or none
 * (TalkBack). Reading the control again once the state is in speaks the new
 * one, in the screen reader's own words.
 *
 * @returns A callback to run on every press of the control.
 */
export function useStateChangeAnnouncement(
  ref: React.RefObject<HostInstance | null>,
  { checked, selected, expanded }: ToggleState
) {
  const pressedAt = React.useRef<number | null>(null);
  const state = `${checked}|${selected}|${expanded}`;
  const previousState = React.useRef(state);

  React.useEffect(() => {
    if (previousState.current === state) {
      return undefined;
    }

    previousState.current = state;

    const lastPress = pressedAt.current;
    pressedAt.current = null;

    if (lastPress === null || Date.now() - lastPress > PRESS_WINDOW_MS) {
      return undefined;
    }

    let cancelled = false;
    let done = false;

    const readAgain = async () => {
      const enabled = await AccessibilityInfo.isScreenReaderEnabled();
      done = true;

      const node = ref.current;

      if (cancelled || !enabled || !node) {
        return;
      }

      // TalkBack ignores `focus` on the element it is already on, and only says
      // its name. A hover over that element has it read the whole element.
      AccessibilityInfo.sendAccessibilityEvent(
        node,
        Platform.OS === 'android' ? 'viewHoverEnter' : 'focus'
      );
    };
    void readAgain();

    return () => {
      cancelled = true;

      // The state changed again before it was read out, so the press is still
      // owed a read, of the state it settles on.
      if (!done) {
        pressedAt.current = lastPress;
      }
    };
  }, [ref, state]);

  return () => {
    pressedAt.current = Date.now();
  };
}
