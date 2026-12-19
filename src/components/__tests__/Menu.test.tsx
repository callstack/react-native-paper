import { createRef, type ComponentProps, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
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
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import PaperProvider from '../../core/PaperProvider';
import { render } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import { Palette } from '../../theme/tokens';
import type { Elevation } from '../../theme/types';
import Appbar from '../Appbar';
import Button from '../Button/Button';
import Divider from '../Divider';
import IconButton from '../IconButton/IconButton';
import Menu from '../Menu/Menu';
import Portal from '../Portal/Portal';
import TouchableRipple from '../TouchableRipple/TouchableRipple';

jest.mock('react-native-reanimated', () => {
  const ReanimatedModule = jest.requireActual<
    typeof import('react-native-reanimated')
  >('react-native-reanimated');

  return {
    __esModule: true,
    ...ReanimatedModule,
    default: ReanimatedModule.default,
    withTiming: jest.fn(ReanimatedModule.withTiming),
  };
});

describe('web focus', () => {
  const PAST_ANIMATION_MS = 300;
  const focus = jest.fn();
  const originalPlatform = Platform.OS;
  const originalHTMLElement = Object.getOwnPropertyDescriptor(
    globalThis,
    'HTMLElement'
  );
  const originalDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    'document'
  );
  const originalQuerySelector = Object.getOwnPropertyDescriptor(
    View.prototype,
    'querySelector'
  );
  const originalMeasureInWindow = Object.getOwnPropertyDescriptor(
    View.prototype,
    'measureInWindow'
  );

  beforeEach(() => {
    Platform.OS = 'web';
    focus.mockClear();
    // Native View refs stand in for DOM elements in the native test renderer.
    Object.defineProperty(globalThis, 'HTMLElement', {
      configurable: true,
      value: View,
    });
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      },
    });
    Object.defineProperty(View.prototype, 'querySelector', {
      configurable: true,
      value: () => ({ focus }),
    });
    const measureInWindow: ComponentRef<typeof View>['measureInWindow'] = (
      fn
    ) => fn(100, 100, 80, 32);
    Object.defineProperty(View.prototype, 'measureInWindow', {
      configurable: true,
      value: measureInWindow,
    });
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
    for (const [target, key, descriptor] of [
      [globalThis, 'HTMLElement', originalHTMLElement],
      [globalThis, 'document', originalDocument],
      [View.prototype, 'querySelector', originalQuerySelector],
      [View.prototype, 'measureInWindow', originalMeasureInWindow],
    ] as const) {
      if (descriptor) {
        Object.defineProperty(target, key, descriptor);
      } else {
        Reflect.deleteProperty(target, key);
      }
    }
  });

  const makeMenu = (visible: boolean) => (
    <Portal.Host>
      <Menu visible={visible} anchor={<Button>Open menu</Button>}>
        <Menu.Item title="Undo" />
      </Menu>
    </Portal.Host>
  );

  it('does not move focus when mounted hidden', async () => {
    await render(makeMenu(false));
    await act(() => jest.advanceTimersByTime(PAST_ANIMATION_MS));
    expect(focus).not.toHaveBeenCalled();
  });

  it('moves focus when opened and restores it when closed', async () => {
    const { rerender } = await render(makeMenu(false));
    await rerender(makeMenu(true));
    await act(() => jest.advanceTimersByTime(PAST_ANIMATION_MS));
    expect(focus).toHaveBeenCalledTimes(1);
    await rerender(makeMenu(false));
    await act(() => jest.advanceTimersByTime(PAST_ANIMATION_MS));
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it('moves focus when mounted visible', async () => {
    await render(makeMenu(true));
    await act(() => jest.advanceTimersByTime(PAST_ANIMATION_MS));
    expect(focus).toHaveBeenCalledTimes(1);
  });
});

describe('screen reader focus', () => {
  const PAST_ANIMATION_MS = 300;
  // The focus call is deferred one frame past the animation.
  const PAST_FRAME_MS = 32;
  let sendEvent: jest.SpiedFunction<
    typeof AccessibilityInfo.sendAccessibilityEvent
  >;

  const originalMeasureInWindow = Object.getOwnPropertyDescriptor(
    View.prototype,
    'measureInWindow'
  );

  beforeEach(() => {
    // Measuring never resolves in the test renderer, which blocks showing.
    const measureInWindow: ComponentRef<typeof View>['measureInWindow'] = (
      fn
    ) => fn(100, 100, 80, 32);
    Object.defineProperty(View.prototype, 'measureInWindow', {
      configurable: true,
      value: measureInWindow,
    });
    sendEvent = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    if (originalMeasureInWindow) {
      Object.defineProperty(
        View.prototype,
        'measureInWindow',
        originalMeasureInWindow
      );
    } else {
      Reflect.deleteProperty(View.prototype, 'measureInWindow');
    }
    sendEvent.mockRestore();
  });

  const makeMenu = (visible: boolean, disabled: string[] = []) => (
    <Portal.Host>
      <Menu visible={visible} anchor={<Button>Open menu</Button>}>
        {['undo', 'redo', 'copy'].map((id) => (
          <Menu.Item
            key={id}
            title={id}
            testID={id}
            disabled={disabled.includes(id)}
          />
        ))}
      </Menu>
    </Portal.Host>
  );

  const finishAnimation = async () => {
    await act(() => jest.advanceTimersByTime(PAST_ANIMATION_MS));
    await act(() => jest.advanceTimersByTime(PAST_FRAME_MS));
  };

  // The focus event receives the host ref, which in the test renderer is the
  // mocked `View` instance. There is no user-visible way to identify it, so
  // read its testID and compare ids to keep failure output small.
  const focusedTestIDs = () =>
    sendEvent.mock.calls.map(([node]) => {
      if (typeof node !== 'object' || node === null || !('props' in node)) {
        return undefined;
      }
      const { props } = node;
      return typeof props === 'object' && props !== null && 'testID' in props
        ? props.testID
        : undefined;
    });

  it('focuses the first enabled item after the show animation, skipping a disabled one', async () => {
    const { rerender } = await render(makeMenu(false, ['undo']));
    await rerender(makeMenu(true, ['undo']));
    await finishAnimation();

    expect(focusedTestIDs()).toEqual(['redo']);
    expect(sendEvent.mock.calls[0][1]).toBe('focus');
  });

  it('returns focus to the anchor after the hide animation', async () => {
    const { rerender } = await render(makeMenu(true));
    await finishAnimation();
    sendEvent.mockClear();

    await rerender(makeMenu(false));
    await finishAnimation();

    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(focusedTestIDs()).not.toContain('undo');
  });

  describe('returning focus to the anchor', () => {
    type Anchor = ComponentProps<typeof Menu>['anchor'];

    const makeAnchoredMenu = (visible: boolean, anchor: Anchor) => (
      <Portal.Host>
        <Menu visible={visible} anchor={anchor}>
          <Menu.Item title="undo" testID="undo" />
        </Menu>
      </Portal.Host>
    );

    const closeMenu = async (anchor: Anchor) => {
      const { rerender } = await render(makeAnchoredMenu(true, anchor));
      await finishAnimation();
      sendEvent.mockClear();

      await rerender(makeAnchoredMenu(false, anchor));
      await finishAnimation();
    };

    it('targets the anchor itself when it forwards its ref', async () => {
      await closeMenu(
        <Pressable testID="anchor">
          <Button>Open menu</Button>
        </Pressable>
      );

      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(focusedTestIDs()).toEqual(['anchor']);
    });

    it('targets the pressable inside a Paper Button anchor', async () => {
      await closeMenu(
        <Button testID="anchor" onPress={() => {}}>
          Open menu
        </Button>
      );

      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(focusedTestIDs()).toEqual(['anchor']);
    });

    it('targets the pressable inside an Appbar.Action anchor', async () => {
      await closeMenu(
        <Appbar.Action
          testID="anchor"
          icon="dots-vertical"
          onPress={() => {}}
        />
      );

      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(focusedTestIDs()).toEqual(['anchor']);
    });

    it('targets the outermost pressable when the anchor nests another', async () => {
      await closeMenu(
        <TouchableRipple testID="outer" onPress={() => {}}>
          <IconButton testID="inner" icon="dots-vertical" onPress={() => {}} />
        </TouchableRipple>
      );

      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(focusedTestIDs()).toEqual(['outer']);
    });

    it('falls back to the wrapper when the anchor does not forward its ref', async () => {
      const Plain = () => <View testID="plain" />;

      await closeMenu(<Plain />);

      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(focusedTestIDs()).toEqual([undefined]);
    });

    it('does not move focus on close when the anchor is a position', async () => {
      await closeMenu({ x: 100, y: 100 });

      expect(sendEvent).not.toHaveBeenCalled();
    });

    it('keeps a ref the anchor already has', async () => {
      const ref = createRef<ComponentRef<typeof View>>();

      await render(
        makeAnchoredMenu(
          false,
          <Pressable ref={ref} testID="anchor">
            <Button>Open menu</Button>
          </Pressable>
        )
      );

      expect(ref.current).not.toBeNull();
    });
  });

  describe('Android Up / Down focus links', () => {
    const originalPlatform = Platform.OS;
    const tags: Record<string, number> = { undo: 11, redo: 22, copy: 33 };

    beforeEach(() => {
      Platform.OS = 'android';
      jest
        .spyOn(require('react-native'), 'findNodeHandle')
        .mockImplementation((node) => {
          if (typeof node !== 'object' || node === null || !('props' in node)) {
            return null;
          }
          const { props } = node;
          return typeof props === 'object' &&
            props !== null &&
            'testID' in props &&
            typeof props.testID === 'string'
            ? (tags[props.testID] ?? null)
            : null;
        });
    });

    afterEach(() => {
      Platform.OS = originalPlatform;
      jest.restoreAllMocks();
    });

    it('links each enabled item to its neighbours and skips a disabled one', async () => {
      const { rerender } = await render(makeMenu(false, ['undo']));
      await rerender(makeMenu(true, ['undo']));
      await finishAnimation();

      expect(screen.getByTestId('redo')).toHaveProp('nextFocusDown', 33);
      expect(screen.getByTestId('redo')).not.toHaveProp('nextFocusUp');
      expect(screen.getByTestId('copy')).toHaveProp('nextFocusUp', 22);
      expect(screen.getByTestId('copy')).not.toHaveProp('nextFocusDown');
      expect(screen.getByTestId('undo')).not.toHaveProp('nextFocusDown');
    });

    it('relinks when an item becomes enabled', async () => {
      const { rerender } = await render(makeMenu(false, ['undo']));
      await rerender(makeMenu(true, ['undo']));
      await rerender(makeMenu(true));
      await finishAnimation();

      expect(screen.getByTestId('undo')).toHaveProp('nextFocusDown', 22);
      expect(screen.getByTestId('redo')).toHaveProp('nextFocusUp', 11);
      expect(screen.getByTestId('redo')).toHaveProp('nextFocusDown', 33);
    });
  });

  it('stops targeting an item once it becomes disabled', async () => {
    const { rerender } = await render(makeMenu(false));
    await rerender(makeMenu(true));
    await rerender(makeMenu(true, ['undo']));
    await finishAnimation();

    expect(focusedTestIDs()).toEqual(['redo']);
  });

  it('keeps tree order for an item enabled while the menu is open', async () => {
    const { rerender } = await render(makeMenu(false, ['undo']));
    await rerender(makeMenu(true, ['undo']));
    await rerender(makeMenu(true));
    await finishAnimation();

    expect(focusedTestIDs()).toEqual(['undo']);
  });

  describe('when host nodes can compare their position', () => {
    let screenOrder: string[] = [];

    beforeEach(() => {
      Object.defineProperty(View.prototype, 'compareDocumentPosition', {
        configurable: true,
        value(this: { props: { testID: string } }, other: typeof this) {
          const { props: ownProps } = this;
          const { props: otherProps } = other;
          const diff =
            screenOrder.indexOf(otherProps.testID) -
            screenOrder.indexOf(ownProps.testID);

          return diff > 0 ? 4 : diff < 0 ? 2 : 0;
        },
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(View.prototype, 'compareDocumentPosition');
    });

    const makeOrderedMenu = (order: string[]) => (
      <Portal.Host>
        <Menu visible anchor={<Button>Open menu</Button>}>
          {order.map((id) => (
            <Menu.Item key={id} title={id} testID={id} />
          ))}
        </Menu>
      </Portal.Host>
    );

    it('focuses the first item on screen after the items are reordered', async () => {
      screenOrder = ['undo', 'redo', 'copy'];
      const { rerender } = await render(makeOrderedMenu(screenOrder));

      screenOrder = ['copy', 'redo', 'undo'];
      await rerender(makeOrderedMenu(screenOrder));
      await finishAnimation();

      expect(focusedTestIDs()).toEqual(['copy']);
    });

    it('focuses an item inserted before the others first', async () => {
      screenOrder = ['redo', 'copy'];
      const { rerender } = await render(makeOrderedMenu(screenOrder));

      screenOrder = ['undo', 'redo', 'copy'];
      await rerender(makeOrderedMenu(screenOrder));
      await finishAnimation();

      expect(focusedTestIDs()).toEqual(['undo']);
    });
  });

  it('sends no focus event to an item when every item is disabled', async () => {
    const { rerender } = await render(makeMenu(false));
    await rerender(makeMenu(true, ['undo', 'redo', 'copy']));
    await finishAnimation();

    expect(sendEvent).not.toHaveBeenCalled();
  });
});

it('renders visible menu', async () => {
  const tree = (
    await render(
      <Portal.Host>
        <Menu
          visible
          onDismiss={jest.fn()}
          anchor={<Button mode="outlined">Open menu</Button>}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders not visible menu', async () => {
  const tree = (
    await render(
      <Portal.Host>
        <Menu
          visible={false}
          onDismiss={jest.fn()}
          anchor={<Button mode="outlined">Open menu</Button>}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

const ViewPrototype: ComponentRef<typeof View> = View.prototype;

const elevations: Elevation[] = [0, 1, 2, 3, 4, 5];

elevations.forEach((elevation) =>
  it(`uses surfaceContainerLow fill independent of elevation value = ${elevation}`, async () => {
    const theme = LightTheme;
    const testID = 'menu-with-elevation';

    await render(
      <Portal.Host>
        <Menu
          visible
          onDismiss={jest.fn()}
          anchor={<Button mode="outlined">Open menu</Button>}
          elevation={elevation}
          mode="flat"
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    );

    // C1: MD3 menu fill is surfaceContainerLow, not elevation.levelN
    // (level2 is surfaceContainer tones in this theme — a different color).
    expect(screen.getByTestId(testID)).toHaveStyle({
      backgroundColor: theme.colors.surfaceContainerLow,
    });
    expect(theme.colors.surfaceContainerLow).not.toBe(
      theme.colors.elevation.level2
    );
  })
);

it('uses corner.large for the menu surface', async () => {
  const theme = LightTheme;

  await render(
    <Portal.Host>
      <Menu
        visible
        testID="menu-surface"
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
      </Menu>
    </Portal.Host>
  );

  expect(screen.getByTestId('menu-surface')).toHaveStyle({
    borderRadius: theme.shapes.corner.large,
  });
});

it('uses tertiaryContainer for vibrant color scheme', async () => {
  const theme = LightTheme;

  await render(
    <Portal.Host>
      <Menu
        visible
        testID="menu-surface"
        colorScheme="vibrant"
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
      </Menu>
    </Portal.Host>
  );

  expect(screen.getByTestId('menu-surface')).toHaveStyle({
    backgroundColor: theme.colors.tertiaryContainer,
  });
});

it('inherits the vibrant color scheme for items rendered inside a wrapper', async () => {
  const theme = LightTheme;

  await render(
    <Portal.Host>
      <Menu
        visible
        colorScheme="vibrant"
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
      >
        <View>
          <Menu.Item onPress={jest.fn()} title="Undo" testID="wrapped-item" />
        </View>
      </Menu>
    </Portal.Host>
  );

  expect(screen.getByText('Undo')).toHaveStyle({
    color: theme.colors.onTertiaryContainer,
  });
});

it('rounds items at rest to corner.extra-small', async () => {
  await render(
    <Portal.Host>
      <Menu
        visible
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
      >
        <Menu.Item onPress={jest.fn()} title="First" testID="first-item" />
        <Menu.Item onPress={jest.fn()} title="Last" testID="last-item" />
      </Menu>
    </Portal.Host>
  );

  const radius = LightTheme.shapes.corner.extraSmall;

  expect(screen.getByTestId('first-item')).toHaveStyle({
    borderRadius: radius,
  });
  expect(screen.getByTestId('last-item')).toHaveStyle({ borderRadius: radius });
});

it('still renders Divider between items', async () => {
  await render(
    <Portal.Host>
      <Menu
        visible
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
      >
        <Menu.Item onPress={jest.fn()} title="A" />
        <Divider testID="menu-divider" />
        <Menu.Item onPress={jest.fn()} title="B" />
      </Menu>
    </Portal.Host>
  );
  // Divider is decorative (`aria-hidden`), so include hidden elements.
  expect(
    screen.getByTestId('menu-divider', { includeHiddenElements: true })
  ).toBeOnTheScreen();
});

it('renders menu with a custom background color', async () => {
  const testID = 'menu-with-background-color';

  await render(
    <Portal.Host>
      <Menu
        visible
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
        mode="flat"
        backgroundColor={Palette.error60}
        testID={testID}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
      </Menu>
    </Portal.Host>
  );

  expect(screen.getByTestId(testID)).toHaveStyle({
    backgroundColor: Palette.error60,
  });
});

it('lets backgroundColor override the vibrant container but keeps vibrant item colors', async () => {
  const testID = 'vibrant-menu-with-background-color';

  await render(
    <Portal.Host>
      <Menu
        visible
        colorScheme="vibrant"
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
        backgroundColor={Palette.error60}
        testID={testID}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
      </Menu>
    </Portal.Host>
  );

  expect(screen.getByTestId(testID)).toHaveStyle({
    backgroundColor: Palette.error60,
  });
  expect(screen.getByText('Undo')).toHaveStyle({
    color: LightTheme.colors.onTertiaryContainer,
  });
});

it('uses the default anchorPosition of top', async () => {
  const testID = 'top-positioned-menu';
  const dimensionsSpy = jest.spyOn(Dimensions, 'get').mockReturnValue({
    width: 400,
    height: 800,
    scale: 2,
    fontScale: 2,
  });
  const measureSpy = jest
    .spyOn(ViewPrototype, 'measureInWindow')
    .mockImplementation((fn) => fn(100, 100, 80, 32));

  function makeMenu(visible: boolean) {
    return (
      <Portal.Host>
        <Menu
          visible={visible}
          onDismiss={jest.fn()}
          anchor={
            <Button mode="outlined" testID="anchor">
              Open menu
            </Button>
          }
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    );
  }

  const { rerender, toJSON } = await render(makeMenu(false));

  // You must update instead of creating directly and using it because
  // componentDidUpdate isn't called by default in jest. Forcing the update
  // than triggers measureInWindow, which is how Menu decides where to show
  // itself.
  await act(async () => {
    await rerender(makeMenu(true));
    // Menu waits a tick for Portal refs to be up-to-date.
    await Promise.resolve();
  });

  await waitFor(() => {
    const json = JSON.stringify(toJSON());
    expect(json).toContain('"left":100');
    expect(json).toContain('"top":100');
  });

  expect(toJSON()).toMatchSnapshot();

  measureSpy.mockRestore();
  dimensionsSpy.mockRestore();
});

it('respects anchorPosition bottom', async () => {
  const testID = 'bottom-positioned-menu';
  const dimensionsSpy = jest.spyOn(Dimensions, 'get').mockReturnValue({
    width: 400,
    height: 800,
    scale: 2,
    fontScale: 2,
  });
  const measureSpy = jest
    .spyOn(ViewPrototype, 'measureInWindow')
    .mockImplementation((fn) => fn(100, 100, 80, 32));

  function makeMenu(visible: boolean) {
    return (
      <Portal.Host>
        <Menu
          visible={visible}
          onDismiss={jest.fn()}
          anchor={
            <Button mode="outlined" testID="anchor">
              Open menu
            </Button>
          }
          anchorPosition="bottom"
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    );
  }

  const { rerender, toJSON } = await render(makeMenu(false));

  await act(async () => {
    await rerender(makeMenu(true));
    // Menu waits a tick for Portal refs to be up-to-date.
    await Promise.resolve();
  });

  await waitFor(() => {
    const json = JSON.stringify(toJSON());
    expect(json).toContain('"left":100');
    expect(json).toContain('"top":132');
  });

  expect(toJSON()).toMatchSnapshot();

  measureSpy.mockRestore();
  dimensionsSpy.mockRestore();
});

it('renders menu with mode "elevated"', async () => {
  const testID = 'elevated-menu';

  await render(
    <Portal.Host>
      <Menu
        visible
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
        mode="elevated"
        testID={testID}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
        <Menu.Item onPress={jest.fn()} title="Redo" />
      </Menu>
    </Portal.Host>
  );

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  const styles = StyleSheet.flatten(screen.getByTestId(testID).props.style);

  expect(styles).toHaveProperty('shadowColor');
  expect(styles).toHaveProperty('shadowOpacity');
});

it('renders menu with mode "flat"', async () => {
  const testID = 'flat-menu';

  await render(
    <Portal.Host>
      <Menu
        visible
        onDismiss={jest.fn()}
        anchor={<Button mode="outlined">Open menu</Button>}
        mode="flat"
        testID={testID}
      >
        <Menu.Item onPress={jest.fn()} title="Undo" />
        <Menu.Item onPress={jest.fn()} title="Redo" />
      </Menu>
    </Portal.Host>
  );

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  const styles = StyleSheet.flatten(screen.getByTestId(testID).props.style);

  expect(styles).not.toHaveProperty('shadowColor');
  expect(styles).not.toHaveProperty('shadowOpacity');
});

it('accounts for a keyboard that is already open when the menu mounts', async () => {
  const testID = 'keyboard-aware-menu';
  const dimensionsSpy = jest.spyOn(Dimensions, 'get').mockReturnValue({
    width: 400,
    height: 800,
    scale: 2,
    fontScale: 2,
  });
  const keyboardMetricsSpy = jest.spyOn(Keyboard, 'metrics').mockReturnValue({
    screenX: 0,
    screenY: 500,
    width: 400,
    height: 300,
  });

  let measureCalls = 0;
  const measureSpy = jest
    .spyOn(ViewPrototype, 'measureInWindow')
    .mockImplementation((fn) => {
      measureCalls += 1;
      if (measureCalls % 2 === 1) {
        // Menu content is tall enough to overflow the remaining window.
        fn(100, 100, 200, 400);
      } else {
        fn(100, 100, 80, 32);
      }
    });

  function makeMenu(visible: boolean) {
    return (
      <Portal.Host>
        <Menu
          visible={visible}
          onDismiss={jest.fn()}
          anchor={
            <Button mode="outlined" testID="anchor">
              Open menu
            </Button>
          }
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
          <Menu.Item onPress={jest.fn()} title="Redo" />
        </Menu>
      </Portal.Host>
    );
  }

  const { rerender } = await render(makeMenu(false));

  await act(async () => {
    await rerender(makeMenu(true));
    await Promise.resolve();
  });

  await waitFor(() => {
    // eslint-disable-next-line no-restricted-syntax -- layout height is not otherwise exposed.
    const styles = StyleSheet.flatten(screen.getByTestId(testID).props.style);
    // Available height is window (800) minus keyboard (300) minus top (100) minus SCREEN_INDENT (8).
    expect(styles).toEqual(expect.objectContaining({ height: 392 }));
  });

  measureSpy.mockRestore();
  keyboardMetricsSpy.mockRestore();
  dimensionsSpy.mockRestore();
});
it('does not crash when Keyboard.metrics is unavailable (react-native-web)', async () => {
  const testID = 'no-metrics-menu';
  const original = Keyboard.metrics;
  // @ts-expect-error simulate react-native-web, where metrics doesn't exist
  Keyboard.metrics = undefined;

  const dimensionsSpy = jest.spyOn(Dimensions, 'get').mockReturnValue({
    width: 400,
    height: 800,
    scale: 2,
    fontScale: 2,
  });
  const measureSpy = jest
    .spyOn(ViewPrototype, 'measureInWindow')
    .mockImplementation((fn) => fn(100, 100, 80, 32));

  function makeMenu(visible: boolean) {
    // PaperProvider reduceMotion="on" is the real product path for reduce-motion.
    return (
      <Portal.Host>
        <Menu
          visible={visible}
          onDismiss={jest.fn()}
          anchor={<Button mode="outlined">Open menu</Button>}
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
        </Menu>
      </Portal.Host>
    );
  }

  try {
    const { rerender, toJSON } = await render(makeMenu(false));

    await act(async () => {
      await rerender(makeMenu(true));
      await Promise.resolve();
    });

    await waitFor(() => {
      const json = JSON.stringify(toJSON());
      expect(json).toContain('"left":100');
      expect(json).toContain('"top":100');
    });
  } finally {
    Keyboard.metrics = original;
    measureSpy.mockRestore();
    dimensionsSpy.mockRestore();
  }
});

it('scales in again when reopened at the same anchor', async () => {
  const testID = 'reopened-menu';
  const measureSpy = jest
    .spyOn(ViewPrototype, 'measureInWindow')
    .mockImplementation((fn) => fn(100, 100, 80, 32));

  function makeMenu(visible: boolean) {
    return (
      <Portal.Host>
        <Menu
          visible={visible}
          onDismiss={jest.fn()}
          anchor={<Button mode="outlined">Open menu</Button>}
          testID={testID}
        >
          <Menu.Item onPress={jest.fn()} title="Undo" />
        </Menu>
      </Portal.Host>
    );
  }

  const openAndSample = async () => {
    await act(async () => {
      await screen.rerender(makeMenu(true));
    });
    await act(() => jest.advanceTimersByTimeAsync(100));
    const style = Reanimated.getAnimatedStyle(screen.getByTestId(testID));
    await act(() => jest.advanceTimersByTimeAsync(500));
    return style;
  };

  try {
    await render(makeMenu(false));

    const firstOpen = await openAndSample();
    // Partway through the first open, the menu is still growing.
    expect(firstOpen).not.toMatchObject({
      transform: [{ scaleX: 1 }, { scaleY: 1 }],
    });

    await act(async () => {
      await screen.rerender(makeMenu(false));
    });
    await act(() => jest.advanceTimersByTimeAsync(500));
    expect(screen.queryByTestId(testID)).toBeNull();

    const secondOpen = await openAndSample();
    expect(secondOpen).toEqual(firstOpen);
  } finally {
    measureSpy.mockRestore();
  }
});

it.each([
  { reduceMotion: 'off', duration: 250 },
  { reduceMotion: 'on', duration: 0 },
] as const)(
  'opens and closes in $duration ms when reduceMotion is "$reduceMotion"',
  async ({ reduceMotion, duration }) => {
    const withTiming = jest.mocked(Reanimated.withTiming);
    const durations = () =>
      withTiming.mock.calls.map(([, config]) => config?.duration);
    const measureSpy = jest
      .spyOn(ViewPrototype, 'measureInWindow')
      .mockImplementation((fn) => fn(100, 100, 80, 32));

    function makeMenu(visible: boolean) {
      return (
        <PaperProvider reduceMotion={reduceMotion}>
          <Menu
            visible={visible}
            onDismiss={jest.fn()}
            anchor={<Button mode="outlined">Open menu</Button>}
          >
            <Menu.Item onPress={jest.fn()} title="Undo" />
          </Menu>
        </PaperProvider>
      );
    }

    try {
      const { rerender } = await render(makeMenu(false));
      // Earlier tests can leave a menu waiting for an animation frame to open.
      await act(async () => {
        await jest.runOnlyPendingTimersAsync();
      });
      withTiming.mockClear();

      await act(async () => {
        await rerender(makeMenu(true));
        // Menu waits a tick for Portal refs to be up-to-date.
        await Promise.resolve();
      });
      // The open animation starts on the next animation frame.
      await act(async () => {
        await jest.advanceTimersByTimeAsync(50);
      });

      // Width, height and opacity.
      expect(durations()).toEqual([duration, duration, duration]);

      withTiming.mockClear();
      await act(async () => {
        await rerender(makeMenu(false));
        await Promise.resolve();
      });

      expect(durations()).toEqual([duration]);
    } finally {
      measureSpy.mockRestore();
    }
  }
);

describe('Android menu window', () => {
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    Platform.OS = 'android';
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
  });

  const makeMenu = (onDismiss: () => void) => (
    <Portal.Host>
      <Menu
        visible
        onDismiss={onDismiss}
        overlayTestID="menu-overlay"
        anchor={<Button>Open menu</Button>}
      >
        <Menu.Item title="Undo" testID="undo" />
      </Menu>
    </Portal.Host>
  );

  // The aria-modal menu hides its sibling backdrop from the default queries.
  const getOverlay = () =>
    screen.getByTestId('menu-overlay', { includeHiddenElements: true });

  // RN's `Modal` is the separate window that holds the menu.
  const getMenuWindow = () => {
    let node = screen.getByTestId('undo').parent;
    while (node && node.type !== 'Modal') {
      node = node.parent;
    }
    if (!node) {
      throw new Error('The menu is not inside a Modal');
    }
    return node;
  };

  it('opens in a window of its own, so keys never reach the screen behind', async () => {
    await render(makeMenu(jest.fn()));

    expect(getMenuWindow()).toHaveProp('transparent', true);
  });

  it('closes on Escape and Back, which the window reports as a close request', async () => {
    const onDismiss = jest.fn();
    await render(makeMenu(onDismiss));

    await fireEvent(getMenuWindow(), 'requestClose');

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the backdrop out of keyboard focus', async () => {
    await render(makeMenu(jest.fn()));

    expect(getOverlay()).toHaveProp('accessible', false);
  });

  it('still closes when TalkBack activates the backdrop', async () => {
    const onDismiss = jest.fn();
    await render(makeMenu(onDismiss));

    await fireEvent(getOverlay(), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the menu in the Portal on iOS', async () => {
    Platform.OS = 'ios';
    await render(makeMenu(jest.fn()));

    expect(() => getMenuWindow()).toThrow();
    expect(getOverlay()).not.toHaveProp('accessible', false);
  });
});
