import * as React from 'react';
import {
  AccessibilityInfo,
  Platform,
  PlatformColor,
  Pressable,
  Text,
  View,
  processColor,
} from 'react-native';
import type { GestureResponderEvent, Role } from 'react-native';

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, userEvent } from '@testing-library/react-native';

import { ownFocusEvent, render, screen } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import TouchableRipple from '../TouchableRipple/TouchableRipple.native';
import { getAndroidRippleBackground } from '../TouchableRipple/utils';

describe('TouchableRipple', () => {
  it('renders children correctly', async () => {
    await render(
      <TouchableRipple>
        <Text>Button</Text>
      </TouchableRipple>
    );

    expect(screen.getByText('Button')).toBeOnTheScreen();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn<(event: GestureResponderEvent) => void>();
    await render(
      <TouchableRipple onPress={onPress}>
        <Text>Button</Text>
      </TouchableRipple>
    );

    await userEvent.press(screen.getByText('Button'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disables the button when disabled prop is true', async () => {
    const onPress = jest.fn<(event: GestureResponderEvent) => void>();
    await render(
      <TouchableRipple disabled onPress={onPress}>
        <Text>Button</Text>
      </TouchableRipple>
    );

    await userEvent.press(screen.getByText('Button'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('lets a press reach the parent when no touch handler is passed', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    await render(
      <Pressable onPress={onPress}>
        <TouchableRipple>
          <Text>Icon</Text>
        </TouchableRipple>
      </Pressable>
    );

    await userEvent.press(screen.getByText('Icon'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is reported as enabled with a touch handler, even with aria-disabled', async () => {
    await render(
      <TouchableRipple testID="ripple" onPress={() => {}} aria-disabled>
        <Text>Button</Text>
      </TouchableRipple>
    );

    expect(screen.getByTestId('ripple')).not.toBeDisabled();
  });

  it('is not reported as disabled when no touch handler is passed', async () => {
    await render(
      <TouchableRipple testID="plain">
        <Text>Not a button</Text>
      </TouchableRipple>
    );

    expect(screen.getByTestId('plain')).not.toBeDisabled();
  });

  it('drops a button role when no touch handler is passed', async () => {
    await render(
      <TouchableRipple role="button" aria-label="Add item">
        <Text>Not a button</Text>
      </TouchableRipple>
    );

    expect(screen.queryByRole('button')).not.toBeOnTheScreen();

    // hiding the element instead would silence the label, which for an icon
    // only control is all it has to announce
    expect(screen.getByLabelText('Add item')).toBeOnTheScreen();
  });

  // `imagebutton` and `togglebutton` are legacy `accessibilityRole` values, not
  // `Role` values, so they are covered by the next test
  const activatableRoles: Role[] = ['link', 'menuitem', 'tab'];

  it.each(activatableRoles)(
    'drops the %s role too when no touch handler is passed',
    async (role) => {
      await render(
        <TouchableRipple role={role}>
          <Text>Not a control</Text>
        </TouchableRipple>
      );

      expect(screen.queryByRole(role)).not.toBeOnTheScreen();
    }
  );

  it.each(['button', 'imagebutton', 'togglebutton'] as const)(
    'drops a legacy %s accessibilityRole when no touch handler is passed',
    async (accessibilityRole) => {
      await render(
        <TouchableRipple testID="ripple" accessibilityRole={accessibilityRole}>
          <Text>Not a control</Text>
        </TouchableRipple>
      );

      expect(screen.queryByRole(accessibilityRole)).not.toBeOnTheScreen();
      // iOS reads role 'none' as no role and falls back to accessibilityRole,
      // so the legacy prop itself has to go
      expect(screen.getByTestId('ripple')).not.toHaveProp('accessibilityRole');
    }
  );

  it('resolves role ahead of accessibilityRole, as every platform does', async () => {
    await render(
      <TouchableRipple accessibilityRole="button" role="checkbox">
        <Text>Read only</Text>
      </TouchableRipple>
    );

    expect(screen.getByRole('checkbox')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('keeps a non button role when no touch handler is passed', async () => {
    await render(
      <TouchableRipple role="checkbox" aria-checked>
        <Text>Read only</Text>
      </TouchableRipple>
    );

    // reachable by role, so the element was kept, not hidden
    expect(screen.getByRole('checkbox', { checked: true })).toBeOnTheScreen();
  });

  // A toggle reports a state of its own, so the role reporting it stays even with
  // no handler: `Button` passes `aria-checked` for its `selected` prop. Reporting
  // it unchecked says "off", which is still saying "toggle".
  it.each([
    { state: 'aria-checked', prop: 'aria-checked', value: true },
    { state: 'aria-checked', prop: 'aria-checked', value: false },
    { state: 'aria-pressed', prop: 'aria-pressed', value: true },
    { state: 'aria-pressed', prop: 'aria-pressed', value: false },
    {
      state: 'a checked accessibilityState',
      prop: 'accessibilityState',
      value: { checked: true },
    },
  ])(
    'keeps a button role carrying $state when no touch handler is passed',
    async ({ prop, value }) => {
      await render(
        <TouchableRipple role="button" {...{ [prop]: value }}>
          <Text>Toggle</Text>
        </TouchableRipple>
      );

      expect(screen.getByRole('button')).toHaveProp(prop, value);
    }
  );

  // A selection is not a toggle state, so it doesn't keep the role. iOS and
  // Android still report a selection whatever the role, so it stays there.
  it.each([true, false])(
    'drops a button role carrying aria-selected of %s but keeps the flag when no touch handler is passed',
    async (value) => {
      await render(
        <TouchableRipple testID="plain" role="button" aria-selected={value}>
          <Text>Not a button</Text>
        </TouchableRipple>
      );

      expect(screen.queryByRole('button')).not.toBeOnTheScreen();
      expect(screen.getByTestId('plain')).toHaveProp('aria-selected', value);
    }
  );

  it('keeps the selection in an accessibilityState when it drops the role', async () => {
    await render(
      <TouchableRipple
        testID="plain"
        role="button"
        accessibilityState={{ selected: true, disabled: false }}
      >
        <Text>Not a button</Text>
      </TouchableRipple>
    );

    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.getByTestId('plain')).toBeSelected();
  });

  describe('on Android', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    // `accessible` makes an Android view keyboard focusable, so a hardware
    // keyboard or D-pad would stop on something with nothing to activate
    it('is no keyboard stop but one screen reader element when no touch handler is passed', async () => {
      await render(
        <TouchableRipple testID="plain" aria-label="Info">
          <Text>Not a control</Text>
        </TouchableRipple>
      );

      const plain = screen.getByTestId('plain');

      expect(plain).toHaveProp('accessible', false);
      expect(plain).toHaveProp('screenReaderFocusable', true);
      // unlike `accessible`, screenReaderFocusable lets Fabric flatten the
      // children into the parent, which would split the element in two
      expect(plain).toHaveProp('collapsable', false);
    });

    // The press that disables the touchable is only cleared by the ripple's
    // own press out, so dropping the ripple then would leave it drawn.
    it('keeps its ripple when disabled, so a press that disables it ends', async () => {
      jest.replaceProperty(TouchableRipple, 'supported', true);
      jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
      const ripple = expect.objectContaining({ type: 'RippleAndroid' });
      const renderRipple = (disabled: boolean) => (
        <TouchableRipple testID="ripple" disabled={disabled} onPress={() => {}}>
          <Text>Press</Text>
        </TouchableRipple>
      );

      await render(renderRipple(false));
      expect(screen.getByTestId('ripple')).toHaveProp(
        'nativeForegroundAndroid',
        ripple
      );

      await screen.rerender(renderRipple(true));
      expect(screen.getByTestId('ripple')).toHaveProp(
        'nativeForegroundAndroid',
        ripple
      );
    });

    // React Native 0.85 and older throw "Unexpected color given for Ripple
    // color" for a ripple color `processColor` doesn't turn into a number.
    // Jest's `PlatformColor` is the iOS one, which processes to an object as
    // the Android one does.
    describe('with a PlatformColor ripple color', () => {
      const platformColor = PlatformColor('@android:color/system_accent1_600');

      const setReactNativeMinor = (minor: number) => {
        const constants = Platform.constants;
        jest.spyOn(Platform, 'constants', 'get').mockReturnValue({
          ...constants,
          reactNativeVersion: {
            major: 0,
            minor,
            patch: 0,
            prerelease: undefined,
          },
        });
      };

      beforeEach(() => {
        jest.replaceProperty(TouchableRipple, 'supported', true);
        jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
      });

      it('draws the default ripple on React Native 0.85', async () => {
        setReactNativeMinor(85);
        const pressedLayer = processColor(LightTheme.colors.stateLayerPressed);

        await render(
          <TouchableRipple
            testID="ripple"
            rippleColor={platformColor}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(pressedLayer).toEqual(expect.any(Number));
        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({
            type: 'RippleAndroid',
            color: pressedLayer,
          })
        );
      });

      it("leaves the color to Android on React Native 0.85 when the theme's pressed layer is a PlatformColor too", async () => {
        setReactNativeMinor(85);

        await render(
          <TouchableRipple
            testID="ripple"
            rippleColor={platformColor}
            theme={{ colors: { stateLayerPressed: platformColor } }}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({ type: 'RippleAndroid', color: undefined })
        );
      });

      it('keeps the PlatformColor on React Native 0.86, which takes it', async () => {
        setReactNativeMinor(86);

        await render(
          <TouchableRipple
            testID="ripple"
            rippleColor={platformColor}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({ color: processColor(platformColor) })
        );
      });

      it('keeps a string ripple color on React Native 0.85', async () => {
        setReactNativeMinor(85);

        await render(
          <TouchableRipple testID="ripple" rippleColor="red" onPress={() => {}}>
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({ color: processColor('red') })
        );
      });

      it("keeps the caller's own background with a string color on React Native 0.85", async () => {
        setReactNativeMinor(85);

        await render(
          <TouchableRipple
            testID="ripple"
            rippleColor={platformColor}
            background={{ color: 'blue', borderless: true, radius: 12 }}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeBackgroundAndroid',
          expect.objectContaining({
            color: processColor('blue'),
            borderless: true,
            rippleRadius: 12,
          })
        );
      });

      it("gives the caller's own background with a PlatformColor the default ripple color on React Native 0.85, keeping its other fields", async () => {
        setReactNativeMinor(85);

        await render(
          <TouchableRipple
            testID="ripple"
            background={{
              color: platformColor,
              borderless: true,
              radius: 12,
              foreground: true,
            }}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({
            type: 'RippleAndroid',
            color: processColor(LightTheme.colors.stateLayerPressed),
            borderless: true,
            rippleRadius: 12,
          })
        );
      });

      it("keeps the caller's own background with a PlatformColor on React Native 0.86, which takes it", async () => {
        setReactNativeMinor(86);

        await render(
          <TouchableRipple
            testID="ripple"
            background={{
              color: platformColor,
              borderless: true,
              radius: 12,
              foreground: true,
            }}
            onPress={() => {}}
          >
            <Text>Press</Text>
          </TouchableRipple>
        );

        expect(screen.getByTestId('ripple')).toHaveProp(
          'nativeForegroundAndroid',
          expect.objectContaining({
            type: 'RippleAndroid',
            color: processColor(platformColor),
            borderless: true,
            rippleRadius: 12,
          })
        );
      });

      it("returns the caller's own background object itself when its color can be used", () => {
        const withString = { color: 'blue', borderless: true };
        const withoutColor = { borderless: true, radius: 12 };
        const withPlatformColor = { color: platformColor, radius: 12 };

        setReactNativeMinor(85);
        expect(
          getAndroidRippleBackground({
            theme: LightTheme,
            background: withString,
          })
        ).toBe(withString);
        expect(
          getAndroidRippleBackground({
            theme: LightTheme,
            background: withoutColor,
          })
        ).toBe(withoutColor);

        setReactNativeMinor(86);
        expect(
          getAndroidRippleBackground({
            theme: LightTheme,
            background: withPlatformColor,
          })
        ).toBe(withPlatformColor);
      });
    });

    it('is a keyboard stop when the consumer passes accessible', async () => {
      await render(
        <TouchableRipple testID="plain" accessible>
          <Text>Not a control</Text>
        </TouchableRipple>
      );

      expect(screen.getByTestId('plain')).toHaveProp('accessible', true);
    });

    it('leaves the children to the screen reader when the consumer turns accessible off', async () => {
      await render(
        <TouchableRipple testID="plain" accessible={false}>
          <Text>Not a control</Text>
        </TouchableRipple>
      );

      const plain = screen.getByTestId('plain');

      expect(plain).toHaveProp('screenReaderFocusable', false);
      expect(plain).not.toHaveProp('collapsable');
    });
  });

  it('respects a focusable prop of its own', async () => {
    await render(
      <TouchableRipple testID="plain" role="button" focusable>
        <Text>Not a button</Text>
      </TouchableRipple>
    );

    expect(screen.getByTestId('plain')).toHaveProp('focusable', true);
  });

  it('keeps the button role on a disabled control', async () => {
    await render(
      <TouchableRipple role="button" disabled>
        <Text>Disabled</Text>
      </TouchableRipple>
    );

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('stays a disabled control when the disabled prop is passed', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    await render(
      <TouchableRipple testID="off" disabled onPress={onPress}>
        <Text>Disabled</Text>
      </TouchableRipple>
    );

    const off = screen.getByTestId('off');

    expect(off).toBeDisabled();

    await userEvent.press(off);

    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps the element when toggling with disabled, and swaps it without a handler', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    const { rerender } = await render(
      <TouchableRipple role="button" onPress={onPress}>
        <Text>Press me</Text>
      </TouchableRipple>
    );

    const enabled = screen.getByRole('button');

    // switching off with `disabled` keeps the same element, so a child that
    // holds focus or state is not remounted
    await rerender(
      <TouchableRipple role="button" disabled onPress={onPress}>
        <Text>Press me</Text>
      </TouchableRipple>
    );

    const off = screen.getByRole('button');

    expect(off).toBeDisabled();
    expect(off).toBe(enabled);

    // dropping the handler instead renders a plain view
    await rerender(
      <TouchableRipple role="button">
        <Text>Press me</Text>
      </TouchableRipple>
    );

    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.getByText('Press me')).not.toBeDisabled();
  });

  it('never reports a press when no touch handler is passed', async () => {
    // `testOnly_pressed` is what the platform reports for a press held down.
    // A handler-less ripple has nothing to press, so it keeps seeing idle.
    await render(
      <TouchableRipple testOnly_pressed>
        {({ pressed }) => <Text>{pressed ? 'pressed' : 'idle'}</Text>}
      </TouchableRipple>
    );

    expect(screen.getByText('idle')).toBeOnTheScreen();
  });

  it('does not show press feedback on a disabled control', async () => {
    // this one reaches the underlay branch, unlike the handler-less case above
    // which returns a plain View before that subtree is ever built
    const { toJSON } = await render(
      <TouchableRipple testOnly_pressed disabled onPress={() => {}}>
        <Text>Disabled</Text>
      </TouchableRipple>
    );

    expect(toJSON()).toMatchSnapshot();
  });

  describe('on iOS', () => {
    Platform.OS = 'ios';

    it('displays the underlay when pressed', async () => {
      const { toJSON } = await render(
        <TouchableRipple testOnly_pressed onPress={() => {}}>
          <Text>Press me!</Text>
        </TouchableRipple>
      );

      expect(toJSON()).toMatchSnapshot();
    });

    it('renders custom underlay color', async () => {
      const { toJSON } = await render(
        <TouchableRipple
          testOnly_pressed
          underlayColor="purple"
          onPress={() => {}}
        >
          <Text>Press me!</Text>
        </TouchableRipple>
      );

      expect(toJSON()).toMatchSnapshot();
    });
  });

  describe('hitSlop', () => {
    it('does not add its own hitSlop when none is supplied', async () => {
      const tree = (
        await render(
          <TouchableRipple onPress={() => {}}>
            <Text>Button</Text>
          </TouchableRipple>
        )
      ).toJSON();

      expect(tree).toMatchSnapshot();
    });

    it('passes a caller-supplied hitSlop straight through', async () => {
      const tree = (
        await render(
          <TouchableRipple
            onPress={() => {}}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text>Button</Text>
          </TouchableRipple>
        )
      ).toJSON();

      expect(tree).toMatchSnapshot();
    });

    // A touch in the slop goes to the view that owns it, so a slop on
    // something that can't be pressed takes touches from its neighbors
    it.each([
      { when: 'no touch handler is passed', props: {} },
      { when: 'it is disabled', props: { onPress: () => {}, disabled: true } },
    ])('takes no touches outside its bounds when $when', async ({ props }) => {
      await render(
        <TouchableRipple testID="ripple" hitSlop={16} {...props}>
          <Text>Not pressable</Text>
        </TouchableRipple>
      );

      expect(screen.getByTestId('ripple')).not.toHaveProp('hitSlop');
    });
  });

  it('hands its ref to the view it renders when no touch handler is passed', async () => {
    const ref = React.createRef<React.ComponentRef<typeof View>>();
    await render(
      <TouchableRipple ref={ref}>
        <Text>Plain</Text>
      </TouchableRipple>
    );

    expect(ref.current).not.toBeNull();
  });

  // Both branches of the component need to behave the same, so the tests below
  // are run once with the native ripple effect enabled (Android >= Lollipop)
  // and once with the highlight fallback used everywhere else.
  describe.each([
    { supported: false, label: 'with the highlight fallback' },
    { supported: true, label: 'with the native ripple effect' },
  ])('$label', ({ supported }) => {
    const originalSupported = TouchableRipple.supported;

    beforeAll(() => {
      TouchableRipple.supported = supported;
    });

    afterAll(() => {
      TouchableRipple.supported = originalSupported;
    });

    it('renders more than one child, with and without a touch handler', async () => {
      const onPress = jest.fn<(e: GestureResponderEvent) => void>();
      const { rerender } = await render(
        <TouchableRipple>
          <Text>First</Text>
          <Text>Second</Text>
        </TouchableRipple>
      );

      expect(screen.getByText('First')).toBeOnTheScreen();
      expect(screen.getByText('Second')).toBeOnTheScreen();

      // the element a handler switches to has to keep the same children
      await rerender(
        <TouchableRipple onPress={onPress}>
          <Text>First</Text>
          <Text>Second</Text>
        </TouchableRipple>
      );

      expect(screen.getByText('First')).toBeOnTheScreen();
      expect(screen.getByText('Second')).toBeOnTheScreen();

      await userEvent.press(screen.getByText('Second'));

      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('supports children as a render function', async () => {
      await render(
        <TouchableRipple>
          {({ pressed }) => <Text>{pressed ? 'pressed' : 'idle'}</Text>}
        </TouchableRipple>
      );

      expect(screen.getByText('idle')).toBeOnTheScreen();
    });

    it('passes the pressed state to the children render function', async () => {
      await render(
        <TouchableRipple testOnly_pressed onPress={() => {}}>
          {({ pressed }) => <Text>{pressed ? 'pressed' : 'idle'}</Text>}
        </TouchableRipple>
      );

      expect(screen.getByText('pressed')).toBeOnTheScreen();
    });

    it('applies the style returned by a style function', async () => {
      await render(
        <TouchableRipple
          testID="touchable-ripple"
          testOnly_pressed
          onPress={() => {}}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Text>Press me!</Text>
        </TouchableRipple>
      );

      expect(screen.getByTestId('touchable-ripple')).toHaveStyle({
        opacity: 0.5,
      });
    });

    it('keeps rendering element children with a style object', async () => {
      await render(
        <TouchableRipple testID="touchable-ripple" style={{ opacity: 0.5 }}>
          <Text>Press me!</Text>
        </TouchableRipple>
      );

      expect(screen.getByText('Press me!')).toBeOnTheScreen();
      expect(screen.getByTestId('touchable-ripple')).toHaveStyle({
        opacity: 0.5,
      });
    });
  });
});

describe('TouchableRipple focus ring', () => {
  const focus = async () => {
    await act(async () => {
      await fireEvent(screen.getByTestId('ripple'), 'focus', ownFocusEvent());
    });
  };

  it('rings on keyboard focus and clears on blur', async () => {
    await render(
      <TouchableRipple testID="ripple" onPress={() => {}}>
        <Text>Button</Text>
      </TouchableRipple>
    );

    await focus();
    expect(screen.getByTestId('ripple')).toHaveStyle({
      outlineWidth: 3,
      outlineOffset: 2,
    });

    await act(async () => {
      await fireEvent(screen.getByTestId('ripple'), 'blur');
    });
    expect(screen.getByTestId('ripple')).not.toHaveStyle({ outlineWidth: 3 });
  });

  // Inward is opt-in, for controls a clipping ancestor would trim.
  it('draws the ring inward only when asked', async () => {
    await render(
      <TouchableRipple testID="ripple" onPress={() => {}} focusRing="inward">
        <Text>Button</Text>
      </TouchableRipple>
    );

    await focus();
    expect(screen.getByTestId('ripple')).toHaveStyle({
      outlineWidth: 3,
      outlineOffset: -3,
    });
  });

  // The disabled case is covered in useFocusRing's own tests. RNTL's focus()
  // won't dispatch to a disabled element, so asserting it here would mean
  // calling the host's onFocus directly.
  it('does not ring when the ring is turned off', async () => {
    await render(
      <TouchableRipple testID="ripple" onPress={() => {}} focusRing="none">
        <Text>Button</Text>
      </TouchableRipple>
    );

    await focus();
    expect(screen.getByTestId('ripple')).not.toHaveStyle({ outlineWidth: 3 });
  });

  it('still calls a caller onFocus', async () => {
    const onFocus = jest.fn();
    await render(
      <TouchableRipple testID="ripple" onPress={() => {}} onFocus={onFocus}>
        <Text>Button</Text>
      </TouchableRipple>
    );

    await focus();
    expect(onFocus).toHaveBeenCalled();
  });

  // Without a touch handler it renders a plain View, which keeps the caller's
  // focus handlers but takes none of the ring.
  it('keeps caller focus handlers and draws no ring without a touch handler', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(
      <TouchableRipple testID="ripple" onFocus={onFocus} onBlur={onBlur}>
        <Text>Not a button</Text>
      </TouchableRipple>
    );

    // Checked on the host view: `fireEvent` would also find them on the
    // TouchableRipple element itself, so calling them proves nothing.
    expect(screen.getByTestId('ripple')).toHaveProp('onFocus', onFocus);
    expect(screen.getByTestId('ripple')).toHaveProp('onBlur', onBlur);

    await focus();
    expect(screen.getByTestId('ripple')).not.toHaveStyle({ outlineWidth: 3 });
  });
});

describe('state change after a press', () => {
  const originalPlatform = Platform.OS;
  let sendEvent: jest.SpiedFunction<
    typeof AccessibilityInfo.sendAccessibilityEvent
  >;
  let screenReader: jest.SpiedFunction<
    typeof AccessibilityInfo.isScreenReaderEnabled
  >;

  beforeEach(() => {
    // jest/testSetup.js and the rn preset already mock both, so spyOn hands
    // back those mocks with every earlier test's calls still on them
    sendEvent = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});
    sendEvent.mockClear();
    screenReader = jest
      .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
    screenReader.mockResolvedValue(false);
  });

  // A host instance holds its whole fiber graph, and a failing matcher that
  // prints one runs jest out of memory, so each call is named first.
  const sentEvents = () =>
    sendEvent.mock.calls.map(([target, type]) => {
      // a ref instance handed to the call, not a test instance a query could
      // reach, so its props are all there is to go by
      /* eslint-disable no-restricted-syntax */
      const props =
        typeof target === 'object' &&
        target !== null &&
        'props' in target &&
        typeof target.props === 'object' &&
        target.props !== null
          ? target.props
          : {};
      const testID = 'testID' in props ? props.testID : undefined;
      /* eslint-enable no-restricted-syntax */
      return `${testID}:${type}`;
    });

  const Toggle = ({
    changesOnPress = true,
    ref,
  }: {
    changesOnPress?: boolean;
    ref?: React.Ref<React.ComponentRef<typeof View>>;
  }) => {
    const [on, setOn] = React.useState(false);

    return (
      <TouchableRipple
        ref={ref}
        testID="row"
        role="switch"
        aria-checked={on}
        onPress={() => {
          if (changesOnPress) {
            setOn((value) => !value);
          }
        }}
      >
        <Text>Show FAB</Text>
      </TouchableRipple>
    );
  };

  const press = () => userEvent.press(screen.getByText('Show FAB'));
  // the screen reader query resolves after the commit
  const settle = () => act(async () => {});

  it('has TalkBack read the control again once a press changes it', async () => {
    Platform.OS = 'android';
    await render(<Toggle />);

    await press();
    await settle();

    expect(screen.getByRole('switch')).toBeChecked();
    // TalkBack only says the name on `focus` when already there
    expect(sentEvents()).toEqual(['row:viewHoverEnter']);
  });

  it('has VoiceOver read the control again once a press changes it', async () => {
    Platform.OS = 'ios';
    await render(<Toggle />);

    await press();
    await settle();

    expect(sentEvents()).toEqual(['row:focus']);
  });

  it.each([
    ['aria-selected', { 'aria-selected': true }],
    ['aria-expanded', { 'aria-expanded': true }],
    ['accessibilityState', { accessibilityState: { expanded: true } }],
  ])('reads it again when %s changes after a press', async (_, changed) => {
    Platform.OS = 'android';
    const Control = () => {
      const [on, setOn] = React.useState(false);

      return (
        <TouchableRipple
          testID="row"
          {...(on ? changed : {})}
          onPress={() => setOn(true)}
        >
          <Text>Show FAB</Text>
        </TouchableRipple>
      );
    };
    await render(<Control />);

    await press();
    await settle();

    expect(sentEvents()).toEqual(['row:viewHoverEnter']);
  });

  it('says nothing more without a screen reader', async () => {
    screenReader.mockResolvedValue(false);
    await render(<Toggle />);

    await press();
    await settle();

    expect(screen.getByRole('switch')).toBeChecked();
    expect(sentEvents()).toEqual([]);
  });

  it('says nothing more when the press changes nothing', async () => {
    await render(<Toggle changesOnPress={false} />);

    await press();
    await settle();

    expect(screen.getByRole('switch')).not.toBeChecked();
    expect(sentEvents()).toEqual([]);
  });

  it('says nothing more when the state changes without a press', async () => {
    const Controlled = ({ on }: { on: boolean }) => (
      <TouchableRipple
        testID="row"
        role="switch"
        aria-checked={on}
        onPress={() => {}}
      >
        <Text>Show FAB</Text>
      </TouchableRipple>
    );
    await render(<Controlled on={false} />);

    await screen.rerender(<Controlled on />);
    await settle();

    expect(screen.getByRole('switch')).toBeChecked();
    expect(sentEvents()).toEqual([]);
  });

  it('reads it only once for one press', async () => {
    Platform.OS = 'android';
    const Control = () => {
      const [count, setCount] = React.useState(0);

      React.useEffect(() => {
        // a second change the press didn't make, such as a follow-up update
        if (count === 1) {
          setCount(2);
        }
      }, [count]);

      return (
        <TouchableRipple
          testID="row"
          role="switch"
          aria-checked={count % 2 === 1}
          onPress={() => setCount(1)}
        >
          <Text>Show FAB</Text>
        </TouchableRipple>
      );
    };
    await render(<Control />);

    await press();
    await settle();

    expect(sentEvents()).toEqual(['row:viewHoverEnter']);
  });

  it('keeps the consumer ref', async () => {
    const ref = React.createRef<React.ComponentRef<typeof View>>();
    await render(<Toggle ref={ref} />);

    expect(ref.current).not.toBeNull();
  });
});
