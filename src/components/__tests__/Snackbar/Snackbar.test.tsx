import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, userEvent } from '@testing-library/react-native';
import * as Worklets from 'react-native-worklets';

import { render, screen } from '../../../test-utils';
import Portal from '../../Portal/Portal';
import Snackbar from '../../Snackbar/Snackbar';

const styles = StyleSheet.create({
  wrapper: { paddingBottom: 16 },
  message: { textAlign: 'center' },
  container: { margin: 12 },
});

const renderSnackbar = (
  props: Partial<React.ComponentProps<typeof Snackbar>> = {}
) =>
  render(
    <Portal.Host>
      <Snackbar
        visible
        onDismiss={jest.fn()}
        message="Snackbar content"
        // Keeps the auto-dismiss timer out of the way, so that tests asserting
        // on the rendered output don't dismiss the Snackbar on their own.
        duration={Infinity}
        {...props}
      />
    </Portal.Host>
  );

/**
 * Flushes the enter animation and the work scheduled from its callback, so that
 * assertions and snapshots run against the shown state.
 */
const settle = async () => {
  await act(() => {
    jest.runAllTimers();
  });
  await act(async () => {
    await Promise.resolve();
  });
};

describe('Snackbar', () => {
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.restoreAllMocks();
  });

  it('renders the message', async () => {
    await renderSnackbar();
    await settle();

    expect(screen.getByText('Snackbar content')).toBeOnTheScreen();
  });

  it('renders nothing while it is not visible', async () => {
    await renderSnackbar({ visible: false });

    expect(screen.queryByText('Snackbar content')).toBeNull();
  });

  it('renders a message with an action and a close icon button', async () => {
    const tree = (
      await renderSnackbar({
        action: { label: 'Undo', onPress: jest.fn() },
        onIconPress: jest.fn(),
        elevation: 3,
        wrapperStyle: styles.wrapper,
        messageStyle: styles.message,
        style: styles.container,
        testID: 'snackbar',
      })
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('dismisses itself when its action is pressed', async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();

    await renderSnackbar({ onDismiss, action: { label: 'Undo', onPress } });
    await settle();

    await userEvent.press(screen.getByRole('button', { name: 'Undo' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('ignores a second press on the action after it was pressed once', async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();

    const { rerender } = await renderSnackbar({
      onDismiss,
      action: { label: 'Undo', onPress },
    });
    await settle();

    await userEvent.press(screen.getByRole('button', { name: 'Undo' }));

    await rerender(
      <Portal.Host>
        <Snackbar
          visible={false}
          onDismiss={onDismiss}
          message="Snackbar content"
          duration={Infinity}
          action={{ label: 'Undo', onPress }}
        />
      </Portal.Host>
    );

    await userEvent.press(screen.getByRole('button', { name: 'Undo' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('exposes the accessibility label of the action', async () => {
    await renderSnackbar({
      action: {
        label: 'Undo',
        onPress: jest.fn(),
        'aria-label': 'Undo changes',
      },
    });
    await settle();

    expect(
      screen.getByRole('button', { name: 'Undo changes' })
    ).toBeOnTheScreen();
  });

  it('falls back to the action label when it has no accessibility label', async () => {
    await renderSnackbar({ action: { label: 'Undo', onPress: jest.fn() } });
    await settle();

    expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();
  });

  it('renders a close icon button only when onIconPress is set', async () => {
    const { unmount } = await renderSnackbar();
    await settle();

    expect(screen.queryByRole('button', { name: 'Close icon' })).toBeNull();

    await unmount();

    await renderSnackbar({ onIconPress: jest.fn() });
    await settle();

    expect(
      screen.getByRole('button', { name: 'Close icon' })
    ).toBeOnTheScreen();
  });

  it('invokes onIconPress when the close icon button is pressed', async () => {
    const onIconPress = jest.fn();

    await renderSnackbar({ onIconPress });
    await settle();

    await userEvent.press(screen.getByRole('button', { name: 'Close icon' }));

    expect(onIconPress).toHaveBeenCalledTimes(1);
  });

  it('announces the message to assistive technology', async () => {
    await renderSnackbar({ testID: 'snackbar' });
    await settle();

    expect(screen.getByTestId('snackbar')).toHaveProp('aria-live', 'polite');
  });

  it('queues the message for VoiceOver once it is shown on iOS', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    // The React Native preset already mocks it, so earlier tests count too.
    announce.mockClear();

    await renderSnackbar();
    await settle();

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Snackbar content', { queue: true });
  });

  it('caps the text size of the action label with maxFontSizeMultiplier', async () => {
    await renderSnackbar({
      action: { label: 'Undo', onPress: jest.fn() },
      maxFontSizeMultiplier: 1.5,
    });
    await settle();

    expect(screen.getByText('Undo')).toHaveProp('maxFontSizeMultiplier', 1.5);
    expect(screen.getByText('Snackbar content')).toHaveProp(
      'maxFontSizeMultiplier',
      1.5
    );
  });

  it('invokes onDismiss once the duration has elapsed', async () => {
    const onDismiss = jest.fn();

    await renderSnackbar({ onDismiss, duration: 1000 });

    expect(onDismiss).not.toHaveBeenCalled();

    await settle();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each([Infinity, -Infinity])(
    'does not dismiss on its own when the duration is %s',
    async (duration) => {
      const onDismiss = jest.fn();

      await renderSnackbar({ onDismiss, duration });
      await settle();

      expect(onDismiss).not.toHaveBeenCalled();
      expect(screen.getByText('Snackbar content')).toBeOnTheScreen();
    }
  );

  /**
   * Holds back the work the animations hand to the JS thread, so that a test
   * can change the Snackbar before it runs, as it can happen on a device.
   */
  const deferJsHandOff = () => {
    const pending: (() => void)[] = [];
    const { scheduleOnRN } = Worklets;

    jest.spyOn(Worklets, 'scheduleOnRN').mockImplementation((...params) => {
      pending.push(() => scheduleOnRN(...params));
    });

    // Lets the held back work through. Timers need to run afterwards, as the
    // fake timers also hold back the microtask it's scheduled in.
    return async () => {
      await act(() => {
        pending.splice(0).forEach((run) => run());
      });
    };
  };

  it('does not start the dismiss timer when hidden before the enter animation hands off', async () => {
    const runHandOff = deferJsHandOff();
    const onDismiss = jest.fn();
    const props = { onDismiss, message: 'Snackbar content', duration: 1000 };

    const { rerender } = await renderSnackbar(props);
    await act(() => {
      jest.runAllTimers();
    });

    await rerender(
      <Portal.Host>
        <Snackbar visible={false} {...props} />
      </Portal.Host>
    );
    await runHandOff();
    await settle();

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('does not dismiss after being unmounted before the enter animation hands off', async () => {
    const runHandOff = deferJsHandOff();
    const onDismiss = jest.fn();

    const { unmount } = await renderSnackbar({ onDismiss, duration: 1000 });
    await act(() => {
      jest.runAllTimers();
    });

    await unmount();
    await runHandOff();
    await act(() => {
      jest.runAllTimers();
    });

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls the latest onDismiss when the duration elapses', async () => {
    const runHandOff = deferJsHandOff();
    const firstOnDismiss = jest.fn();
    const latestOnDismiss = jest.fn();

    const { rerender } = await renderSnackbar({
      onDismiss: firstOnDismiss,
      duration: 1000,
    });
    await act(() => {
      jest.runAllTimers();
    });
    // Starts the dismiss timer with the first `onDismiss` in scope.
    await runHandOff();
    await act(() => {
      jest.advanceTimersByTime(500);
    });

    await rerender(
      <Portal.Host>
        <Snackbar
          visible
          onDismiss={latestOnDismiss}
          message="Snackbar content"
          duration={1000}
        />
      </Portal.Host>
    );
    await act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(firstOnDismiss).not.toHaveBeenCalled();
    expect(latestOnDismiss).toHaveBeenCalledTimes(1);
  });

  it('removes itself from the tree after being dismissed', async () => {
    const { rerender } = await renderSnackbar();
    await settle();

    await rerender(
      <Portal.Host>
        <Snackbar
          visible={false}
          onDismiss={jest.fn()}
          message="Snackbar content"
          duration={Infinity}
        />
      </Portal.Host>
    );

    await settle();

    expect(screen.queryByText('Snackbar content')).toBeNull();
  });

  it('keeps itself mounted when visible turns true again during the exit animation', async () => {
    const onDismiss = jest.fn();
    const { rerender } = await renderSnackbar({
      onDismiss,
      duration: 1000,
      testID: 'snackbar',
    });
    await settle();

    expect(onDismiss).toHaveBeenCalledTimes(1);

    await rerender(
      <Portal.Host>
        <Snackbar
          visible={false}
          onDismiss={onDismiss}
          message="Snackbar content"
          duration={1000}
          testID="snackbar"
        />
      </Portal.Host>
    );

    await rerender(
      <Portal.Host>
        <Snackbar
          visible
          onDismiss={onDismiss}
          message="Snackbar content"
          duration={1000}
          testID="snackbar"
        />
      </Portal.Host>
    );

    expect(screen.getByTestId('snackbar')).toBeOnTheScreen();

    await settle();

    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it('renders next to its siblings when portal is false', async () => {
    await render(
      <View>
        <Text>Sibling</Text>
        <Snackbar
          visible
          portal={false}
          onDismiss={jest.fn()}
          message="Snackbar content"
          duration={Infinity}
          testID="snackbar"
        />
      </View>
    );
    await settle();

    expect(screen.getByText('Sibling')).toBeOnTheScreen();
    expect(screen.getByTestId('snackbar')).toBeOnTheScreen();
  });

  it('renders in the portal host above sibling content by default', async () => {
    await render(
      <Portal.Host>
        <Text>Sibling</Text>
        <Snackbar
          visible
          onDismiss={jest.fn()}
          message="Snackbar content"
          duration={Infinity}
          testID="snackbar"
        />
      </Portal.Host>
    );
    await settle();

    const tree = screen.toJSON();
    const serialized = JSON.stringify(tree);

    expect(serialized.indexOf('Sibling')).toBeLessThan(
      serialized.indexOf('Snackbar content')
    );
    expect(screen.getByTestId('snackbar')).toBeOnTheScreen();
  });

  const LONG_MESSAGE =
    'Snackbar with longer message which does not fit in one line';

  const reportMessageLines = (lineCount: number) =>
    fireEvent(screen.getByText(LONG_MESSAGE), 'textLayout', {
      nativeEvent: {
        lines: Array.from({ length: lineCount }, (_, i) => ({
          text: `line ${i + 1}`,
        })),
      },
    });

  // Serialized, so that the comparison skips handler identities and
  // compares only what gets rendered.
  const renderedLayout = () => JSON.stringify(screen.toJSON());

  const reportActionWidth = (name: string, width: number) =>
    fireEvent(screen.getByRole('button', { name }), 'layout', {
      nativeEvent: { layout: { width, height: 40, x: 0, y: 0 } },
    });

  it('moves a wide action onto its own line under a multiline message', async () => {
    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle theme', onPress: jest.fn() },
    });
    await settle();

    const inline = renderedLayout();

    await reportActionWidth('Toggle theme', 160);
    await reportMessageLines(2);

    expect(renderedLayout()).not.toBe(inline);
  });

  it('keeps the action on its own line once the message fits one line at full width', async () => {
    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle theme', onPress: jest.fn() },
      onIconPress: jest.fn(),
    });
    await settle();

    await reportActionWidth('Toggle theme', 160);
    await reportMessageLines(2);

    const stacked = renderedLayout();

    // The stacked layout gives the message the full width, where it fits.
    await reportMessageLines(1);

    expect(renderedLayout()).toBe(stacked);
  });

  it('measures the message again when its style changes while stacked', async () => {
    const props = {
      message: LONG_MESSAGE,
      action: { label: 'Toggle theme', onPress: jest.fn() },
    };
    const { rerender } = await renderSnackbar(props);
    await settle();

    await reportActionWidth('Toggle theme', 160);
    await reportMessageLines(2);

    await rerender(
      <Portal.Host>
        <Snackbar
          visible
          onDismiss={jest.fn()}
          duration={Infinity}
          messageStyle={{ fontSize: 12 }}
          {...props}
        />
      </Portal.Host>
    );

    // Back in the inline layout, so a count from there stacks it again.
    const remeasuring = renderedLayout();

    await reportMessageLines(2);

    expect(renderedLayout()).not.toBe(remeasuring);
  });

  const reportMessageWidth = (width: number) =>
    fireEvent(screen.getByText(LONG_MESSAGE), 'layout', {
      nativeEvent: { layout: { width, height: 20, x: 0, y: 0 } },
    });

  it('moves the action onto its own line when it leaves the message almost no room', async () => {
    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle app theme', onPress: jest.fn() },
      onIconPress: jest.fn(),
    });
    await settle();

    const inline = renderedLayout();

    // At the largest text sizes the action takes the line, the message gets
    // squeezed to nothing and never reports a second line.
    await reportActionWidth('Toggle app theme', 387);
    await reportMessageWidth(0);

    expect(renderedLayout()).not.toBe(inline);
  });

  it('keeps the action inline while the message has room next to it', async () => {
    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle theme', onPress: jest.fn() },
    });
    await settle();

    const inline = renderedLayout();

    await reportActionWidth('Toggle theme', 160);
    await reportMessageWidth(200);
    await reportMessageLines(1);

    expect(renderedLayout()).toBe(inline);
  });

  it('keeps a cramped stacked action on its own line once the message gets the full width', async () => {
    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle app theme', onPress: jest.fn() },
    });
    await settle();

    await reportActionWidth('Toggle app theme', 387);
    await reportMessageWidth(0);

    const stacked = renderedLayout();

    await reportMessageWidth(370);

    expect(renderedLayout()).toBe(stacked);
  });

  it('counts the message lines from its height on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    await renderSnackbar({
      message: LONG_MESSAGE,
      action: { label: 'Toggle theme', onPress: jest.fn() },
    });
    await settle();

    const inline = renderedLayout();

    await reportActionWidth('Toggle theme', 160);
    await fireEvent(screen.getByText(LONG_MESSAGE), 'layout', {
      nativeEvent: { layout: { width: 200, height: 40, x: 0, y: 0 } },
    });

    expect(renderedLayout()).not.toBe(inline);
  });
});

describe('Snackbar focus on web', () => {
  const overridden = [
    [globalThis, 'HTMLElement'],
    [globalThis, 'Node'],
    [globalThis, 'document'],
    [View.prototype, 'matches'],
    [View.prototype, 'contains'],
  ] as const;
  const originals = overridden.map(([target, key]) =>
    Object.getOwnPropertyDescriptor(target, key)
  );
  let activeElement: unknown;
  let focusVisible: boolean;

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
    activeElement = null;
    focusVisible = true;
    // Native View refs stand in for DOM elements in the native test renderer.
    for (const key of ['HTMLElement', 'Node']) {
      Object.defineProperty(globalThis, key, {
        configurable: true,
        value: View,
      });
    }
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        get activeElement() {
          return activeElement;
        },
      },
    });
    Object.defineProperty(View.prototype, 'matches', {
      configurable: true,
      value: (selectors: string) =>
        selectors === ':focus-visible' && focusVisible,
    });
    // Only the Snackbar's wrapper is asked what it contains.
    Object.defineProperty(View.prototype, 'contains', {
      configurable: true,
      value: (node: unknown) =>
        typeof node === 'object' &&
        node !== null &&
        'insideSnackbar' in node &&
        node.insideSnackbar === true,
    });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.restoreAllMocks();
    overridden.forEach(([target, key], index) => {
      const descriptor = originals[index];
      if (descriptor) {
        Object.defineProperty(target, key, descriptor);
      } else {
        Reflect.deleteProperty(target, key);
      }
    });
  });

  const createElement = ({
    insideSnackbar = false,
    isConnected = true,
    hiddenBy,
  }: {
    insideSnackbar?: boolean;
    isConnected?: boolean;
    hiddenBy?: string;
  } = {}) => {
    // Inherits from the View mock to pass the HTMLElement instanceof check.
    const element: object = Object.create(View.prototype);
    return Object.assign(element, {
      insideSnackbar,
      isConnected,
      closest: (selectors: string) =>
        hiddenBy && selectors.includes(hiddenBy) ? {} : null,
      focus: jest.fn(() => {
        activeElement = element;
      }),
    });
  };

  const snackbar = (visible: boolean) => (
    <Portal.Host>
      <Snackbar
        visible={visible}
        onDismiss={jest.fn()}
        message="Snackbar content"
        duration={Infinity}
        action={{ label: 'Undo', onPress: jest.fn() }}
        onIconPress={jest.fn()}
        testID="snackbar"
      />
    </Portal.Host>
  );

  // The focus event reaches the wrapper pinning the Snackbar to the bottom of
  // the screen, which listens for focus moving into any of its controls.
  const focusIntoSnackbar = async (relatedTarget: unknown) => {
    const control = createElement({ insideSnackbar: true });
    activeElement = control;
    await fireEvent(screen.getByTestId('snackbar'), 'focus', {
      nativeEvent: { relatedTarget },
    });
    return control;
  };

  const renderShownSnackbar = async () => {
    const { rerender } = await render(snackbar(true));
    await settle();
    return { hide: () => rerender(snackbar(false)) };
  };

  it('moves keyboard focus back to where it came from when the Snackbar hides', async () => {
    const previous = createElement();
    const { hide } = await renderShownSnackbar();
    await focusIntoSnackbar(previous);

    await hide();

    expect(previous.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('keeps the element from before focus entered when focus moves between the action and the close icon', async () => {
    const previous = createElement();
    const { hide } = await renderShownSnackbar();
    const action = await focusIntoSnackbar(previous);
    await focusIntoSnackbar(action);

    await hide();

    expect(previous.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('leaves focus alone when it already left the Snackbar before it hides', async () => {
    const previous = createElement();
    const { hide } = await renderShownSnackbar();
    await focusIntoSnackbar(previous);
    activeElement = createElement();

    await hide();

    expect(previous.focus).not.toHaveBeenCalled();
  });

  it('leaves focus alone after a mouse click on the action', async () => {
    focusVisible = false;
    const previous = createElement();
    const { hide } = await renderShownSnackbar();
    await focusIntoSnackbar(previous);

    await hide();

    expect(previous.focus).not.toHaveBeenCalled();
  });

  it.each([
    ['inside an aria-hidden subtree', { hiddenBy: '[aria-hidden="true"]' }],
    ['inside an inert subtree', { hiddenBy: '[inert]' }],
    ['no longer in the document', { isConnected: false }],
  ])(
    'leaves focus alone when the previous element is %s',
    async (_, options) => {
      const previous = createElement(options);
      const { hide } = await renderShownSnackbar();
      await focusIntoSnackbar(previous);

      await hide();

      expect(previous.focus).not.toHaveBeenCalled();
    }
  );
});
