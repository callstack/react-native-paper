import {
  Platform,
  PlatformColor,
  StyleSheet,
  processColor,
} from 'react-native';

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';

import { LocaleProvider } from '../../core/locale';
import PaperProvider from '../../core/PaperProvider';
import { act, render, screen, transitionOf } from '../../test-utils';
import { ReduceMotionContext } from '../../theme/accessibility/ReduceMotionContext';
import { pink500, white } from '../../theme/colors';
import { LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import { shadow } from '../../theme/tokens/sys/elevation';
import { toSpringCurve } from '../../theme/tokens/sys/motion';
import Button from '../Button/Button';
import { Tokens } from '../Button/tokens';
import {
  getButtonColors,
  getButtonContentBoxStyle,
  getButtonHitSlop,
  getButtonPressedRadius,
  getButtonShapeRadius,
  getButtonSizeStyle,
  getButtonTransitionDuration,
} from '../Button/utils';
import type { ButtonLabelVariant, ButtonSize } from '../Button/utils';
import TouchableRipple from '../TouchableRipple/TouchableRipple.native';

const stateOpacity = tokens.md.sys.state.opacity;

afterEach(() => {
  jest.restoreAllMocks();
});

const styles = StyleSheet.create({
  scaled: {
    transform: [{ scale: 1.5 }],
  },
});

// The content row has no test ID, so it is reached from its label.
const parentOf = (
  element: ReturnType<typeof screen.getByTestId>,
  describeChild: string
) => {
  const { parent } = element;

  if (!parent) {
    throw new Error(
      `Expected ${describeChild} to be wrapped in a parent view.`
    );
  }

  return parent;
};

const labelOf = (label: string) => screen.getByText(label);
const contentOf = (label: string) =>
  parentOf(labelOf(label), `the "${label}" label`);

it('renders filled button by default', async () => {
  const tree = (await render(<Button>Filled Button</Button>)).toJSON();

  expect(tree).toMatchSnapshot();
});

it.each<[boolean, 'toBeExpanded' | 'toBeCollapsed']>([
  [true, 'toBeExpanded'],
  [false, 'toBeCollapsed'],
])(
  'exposes aria-expanded=%s on the interactive button',
  async (expanded, matcher) => {
    await render(
      <Button aria-expanded={expanded} onPress={() => {}}>
        Show details
      </Button>
    );

    expect(screen.getByRole('button', { name: 'Show details' }))[matcher]();
  }
);

it('renders text button with mode', async () => {
  const tree = (
    await render(<Button mode="text">Text Button</Button>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders outlined button with mode', async () => {
  const tree = (
    await render(<Button mode="outlined">Outlined Button</Button>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders button with icon', async () => {
  const tree = (
    await render(<Button icon="camera">Icon Button</Button>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('swaps the icon to the trailing edge under RTL', async () => {
  await render(
    <Button icon="camera" iconPosition="leading">
      Icon
    </Button>
  );
  expect(contentOf('Icon')).toHaveStyle({
    flexDirection: 'row',
  });

  await render(
    <LocaleProvider direction="rtl">
      <Button icon="camera" iconPosition="leading">
        Icon
      </Button>
    </LocaleProvider>
  );
  // The content direction flips, so a "leading" icon sits on the right in RTL.
  expect(contentOf('Icon')).toHaveStyle({
    flexDirection: 'row-reverse',
  });
});

it('leaves the RTL mirroring to the browser on web', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');

  await render(
    <LocaleProvider direction="rtl">
      <Button icon="camera" iconPosition="leading">
        Leading
      </Button>
      <Button icon="camera" iconPosition="trailing">
        Trailing
      </Button>
    </LocaleProvider>
  );

  expect(contentOf('Leading')).toHaveStyle({ flexDirection: 'row' });
  expect(contentOf('Trailing')).toHaveStyle({ flexDirection: 'row-reverse' });
});

it('renders the icon at the size set by iconSize', async () => {
  const renderIcon = jest.fn(() => null);

  await render(
    <Button icon={renderIcon} iconSize={24}>
      Icon Button
    </Button>
  );

  expect(renderIcon).toHaveBeenCalledWith(
    expect.objectContaining({ size: 24 })
  );
});

it('renders the loading indicator at the size set by iconSize', async () => {
  const tree = (
    await render(
      <Button loading iconSize={24}>
        Loading Button
      </Button>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders loading button', async () => {
  const tree = (await render(<Button loading>Loading Button</Button>)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders disabled button', async () => {
  const tree = (
    await render(<Button disabled>Disabled Button</Button>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('does not mark a button without a touch handler as disabled', async () => {
  await render(<Button testID="plain-button">Plain button</Button>);

  expect(screen.getByTestId('plain-button')).not.toBeDisabled();
});

it('drops the button role when neither a touch handler nor a state is passed', async () => {
  await render(<Button>Plain button</Button>);

  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});

// A toggle reports its state, so it stays the control that state belongs to
// even when the handler is missing: the role would otherwise go and leave the
// checked state on an element that isn't a control.
it('keeps the button role and the checked state on a handler-less toggle', async () => {
  await render(
    <Button mode="outlined" selected>
      Toggle
    </Button>
  );

  const toggle = screen.getByRole('button');

  expect(toggle).toHaveProp('aria-checked', true);
  expect(toggle).not.toBeDisabled();
});

it('keeps the button role and the pressed state of a handler-less web toggle', async () => {
  // the web build reports `selected` with `aria-pressed`, which used to end up on
  // a `role="none"` element: no platform announces a state a presentational
  // element carries
  jest.replaceProperty(Platform, 'OS', 'web');

  await render(
    <Button mode="outlined" selected>
      Toggle
    </Button>
  );

  const toggle = screen.getByRole('button');

  expect(toggle).toHaveProp('aria-pressed', true);
  expect(toggle).not.toBeDisabled();
});

it('still reports the checked state of a selected toggle with a touch handler', async () => {
  await render(
    <Button mode="outlined" selected onPress={() => {}}>
      Toggle
    </Button>
  );

  const toggle = screen.getByRole('button');

  expect(toggle).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: true })
  );
  expect(toggle).toBeEnabled();
});

it('renders disabled button when the disabled prop is passed', async () => {
  await render(
    <Button disabled onPress={() => {}} testID="disabled-button">
      Disabled button
    </Button>
  );

  expect(screen.getByTestId('disabled-button')).toBeDisabled();
});

it('renders active button if only onLongPress handler is passed', async () => {
  await render(
    <Button onLongPress={() => {}} testID="active-button">
      Active button
    </Button>
  );

  expect(screen.getByTestId('active-button')).toBeEnabled();
});

const createResponderEvent = () => ({
  persist: () => {},
  nativeEvent: { timestamp: Date.now() },
  currentTarget: {
    measure: (callback: any) => {
      callback(0, 0, 100, 100, 0, 0);
    },
  },
});

it('suppresses onPressIn when touch is terminated before unstable_pressDelay', async () => {
  const onPressIn = jest.fn();
  const onPress = jest.fn();

  await render(
    <Button
      testID="delay-button"
      unstable_pressDelay={100}
      onPressIn={onPressIn}
      onPress={onPress}
    >
      Delay Button
    </Button>
  );

  const button = screen.getByTestId('delay-button');

  await fireEvent(button, 'responderGrant', createResponderEvent());
  await act(() => {
    jest.advanceTimersByTime(50);
  });
  await fireEvent(button, 'responderTerminate', createResponderEvent());
  await act(() => {
    jest.advanceTimersByTime(100);
  });

  expect(onPressIn).not.toHaveBeenCalled();
  expect(onPress).not.toHaveBeenCalled();
});

it('triggers onPressIn after unstable_pressDelay when touch is not terminated', async () => {
  const onPressIn = jest.fn();
  const onPress = jest.fn();

  await render(
    <Button
      testID="delay-button"
      unstable_pressDelay={100}
      onPressIn={onPressIn}
      onPress={onPress}
    >
      Delay Button
    </Button>
  );

  const button = screen.getByTestId('delay-button');

  await fireEvent(button, 'responderGrant', createResponderEvent());
  expect(onPressIn).not.toHaveBeenCalled();

  await act(() => {
    jest.advanceTimersByTime(100);
  });

  expect(onPressIn).toHaveBeenCalledTimes(1);

  await fireEvent(button, 'responderRelease', createResponderEvent());
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('triggers onPress for fast taps shorter than unstable_pressDelay', async () => {
  const onPressIn = jest.fn();
  const onPress = jest.fn();

  await render(
    <Button
      testID="delay-button"
      unstable_pressDelay={100}
      onPressIn={onPressIn}
      onPress={onPress}
    >
      Delay Button
    </Button>
  );

  const button = screen.getByTestId('delay-button');

  await fireEvent(button, 'responderGrant', createResponderEvent());
  await act(() => {
    jest.advanceTimersByTime(60);
  });
  expect(onPressIn).not.toHaveBeenCalled();

  await fireEvent(button, 'responderRelease', createResponderEvent());
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(onPressIn).toHaveBeenCalledTimes(1);
});

it('applies a custom label color', async () => {
  await render(<Button textColor={pink500}>Custom Button</Button>);

  expect(screen.getByText('Custom Button')).toHaveStyle({ color: pink500 });
});

it('applies a custom container color', async () => {
  await render(<Button buttonColor={pink500}>Custom Button</Button>);

  expect(screen.root).toHaveStyle({ backgroundColor: pink500 });
});

it.each([false, true])(
  'applies custom colors to a toggle with selected=%s',
  async (selected) => {
    await render(
      <Button buttonColor={pink500} textColor={white} selected={selected}>
        Custom toggle
      </Button>
    );

    expect(screen.root).toHaveStyle({ backgroundColor: pink500 });
    expect(screen.getByText('Custom toggle')).toHaveStyle({ color: white });
  }
);

it('paints the container color only on the container', async () => {
  const translucent = 'rgba(0, 0, 0, 0.5)';

  await render(
    <Button buttonColor={translucent} onPress={() => {}} testID="button">
      Translucent
    </Button>
  );

  expect(screen.root).toHaveStyle({ backgroundColor: translucent });
  expect(parentOf(screen.getByTestId('button'), 'the touchable')).toHaveStyle({
    backgroundColor: undefined,
  });
});

it('exposes the accessibility label', async () => {
  await render(
    <Button aria-label="label" onPress={() => {}}>
      Button
    </Button>
  );

  expect(screen.getByRole('button', { name: 'label' })).toBeOnTheScreen();
});

it('exposes the accessibility hint', async () => {
  await render(
    <Button accessibilityHint="hint" onPress={() => {}}>
      Button
    </Button>
  );

  expect(screen.getByRole('button')).toHaveProp('accessibilityHint', 'hint');
});

it('should execute onPressIn', async () => {
  const onPressInMock = jest.fn();
  const onPress = jest.fn();

  await render(
    <Button onPress={onPress} onPressIn={onPressInMock} testID="button">
      {null}
    </Button>
  );
  await fireEvent(screen.getByTestId('button'), 'onPressIn');
  expect(onPressInMock).toHaveBeenCalledTimes(1);
});

it('should execute onPressOut', async () => {
  const onPressOutMock = jest.fn();
  const onPress = jest.fn();

  await render(
    <Button onPress={onPress} onPressOut={onPressOutMock} testID="button">
      {null}
    </Button>
  );
  await fireEvent(screen.getByTestId('button'), 'onPressOut');
  expect(onPressOutMock).toHaveBeenCalledTimes(1);
});

describe('icon position', () => {
  it('places the icon before the label by default', async () => {
    await render(
      <Button testID="button" mode="outlined" icon="camera">
        Press me
      </Button>
    );

    expect(contentOf('Press me')).toHaveStyle({
      flexDirection: 'row',
    });
  });

  it('places the icon after the label when iconPosition is "trailing"', async () => {
    await render(
      <Button
        testID="button"
        mode="outlined"
        icon="chevron-right"
        iconPosition="trailing"
      >
        Next
      </Button>
    );

    expect(contentOf('Next')).toHaveStyle({
      flexDirection: 'row-reverse',
    });
  });
});

describe('getButtonColors - background color', () => {
  const customButtonColor = '#111111';

  it('should return custom color no matter what is the theme version, when not disabled', () => {
    expect(
      getButtonColors({
        customButtonColor,
        theme: LightTheme,
        disabled: false,
        mode: 'text',
      })
    ).toMatchObject({ backgroundColor: customButtonColor });
  });

  (['outlined', 'text'] as const).forEach((mode) =>
    it(`should return correct disabled color, for theme version 3, ${mode} mode`, () => {
      expect(
        getButtonColors({
          customButtonColor,
          theme: LightTheme,
          mode,
          disabled: true,
        })
      ).toMatchObject({ backgroundColor: 'transparent' });
    })
  );

  (['filled', 'tonal', 'elevated'] as const).forEach((mode) =>
    it(`should return correct disabled color, for theme version 3, ${mode} mode`, () => {
      return expect(
        getButtonColors({
          customButtonColor,
          theme: LightTheme,
          mode,
          disabled: true,
        })
      ).toMatchObject({
        backgroundColor: LightTheme.colors.onSurface,
        backgroundOpacity: stateOpacity.pressed,
      });
    })
  );

  it('should return correct theme color, for theme version 3, elevated mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'elevated',
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.surfaceContainerLow,
    });
  });

  it('should return correct theme color, for theme version 3, filled mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'filled',
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.primary,
    });
  });

  it('should return correct theme color, for theme version 3, tonal mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'tonal',
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.secondaryContainer,
    });
  });

  (['text', 'outlined'] as const).forEach((mode) =>
    it(`should return transparent color, for theme version 3, ${mode} mode`, () => {
      return expect(
        getButtonColors({
          theme: LightTheme,
          mode,
        })
      ).toMatchObject({
        backgroundColor: 'transparent',
      });
    })
  );
});

describe('getButtonColors - text color', () => {
  const customLabelColor = '#313131';

  it('should return custom text color no matter what is the theme version, when not disabled', () => {
    expect(
      getButtonColors({
        customLabelColor,
        theme: LightTheme,
        disabled: false,
        mode: 'text',
      })
    ).toMatchObject({ labelColor: customLabelColor });
  });

  it('should return correct disabled text color, for theme version 3, no matter what the mode is', () => {
    expect(
      getButtonColors({
        customLabelColor,
        theme: LightTheme,
        disabled: true,
        mode: 'text',
      })
    ).toMatchObject({
      labelColor: LightTheme.colors.onSurface,
      labelOpacity: stateOpacity.disabled,
    });
  });

  (['filled', 'tonal', 'elevated'] as const).forEach((mode) =>
    it(`should return correct text color for dark prop, for theme version 3, ${mode} mode`, () => {
      expect(
        getButtonColors({
          theme: LightTheme,
          mode,
          dark: true,
        })
      ).toMatchObject({
        labelColor: white,
      });
    })
  );

  (['text', 'elevated'] as const).forEach((mode) =>
    it(`should return correct theme text color, for theme version 3, ${mode} mode`, () => {
      expect(
        getButtonColors({
          theme: LightTheme,
          mode,
        })
      ).toMatchObject({
        labelColor: LightTheme.colors.primary,
      });
    })
  );

  it('should return onSurfaceVariant label color, for theme version 3, outlined mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
      })
    ).toMatchObject({
      labelColor: LightTheme.colors.onSurfaceVariant,
    });
  });

  it('should return correct theme text color, for theme version 3, filled mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'filled',
      })
    ).toMatchObject({
      labelColor: LightTheme.colors.onPrimary,
    });
  });

  it('should return correct theme text color, for theme version 3, tonal mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'tonal',
      })
    ).toMatchObject({
      labelColor: LightTheme.colors.onSecondaryContainer,
    });
  });
});

describe('getButtonColors - border color', () => {
  it('should return correct border color, for theme version 3, when disabled, outlined mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        disabled: true,
        mode: 'outlined',
      })
    ).toMatchObject({
      borderColor: LightTheme.colors.outlineVariant,
    });
  });

  it('should return correct border color, for theme version 3, outlined mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
      })
    ).toMatchObject({
      borderColor: LightTheme.colors.outlineVariant,
    });
  });

  (['text', 'filled', 'tonal', 'elevated'] as const).forEach((mode) =>
    it(`should return transparent border, for theme version 3, ${mode} mode`, () => {
      expect(
        getButtonColors({
          theme: LightTheme,
          mode,
        })
      ).toMatchObject({
        borderColor: 'transparent',
      });
    })
  );
});

describe('getButtonColors - border width', () => {
  it('should return correct border width, for theme version 3, outlined mode', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
      })
    ).toMatchObject({
      borderWidth: 1,
    });
  });

  (['text', 'filled', 'tonal', 'elevated'] as const).forEach((mode) =>
    it(`should return correct border width, for ${mode} mode`, () => {
      expect(
        getButtonColors({
          theme: LightTheme,
          mode,
        })
      ).toMatchObject({
        borderWidth: 0,
      });
    })
  );
});

it('keeps the label color ripple on Android when a `background` is passed', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.replaceProperty(TouchableRipple, 'supported', true);
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);

  await render(
    <Button
      onPress={() => {}}
      testID="button"
      // @ts-expect-error: `background` was removed from the props, but a
      // JavaScript app can still pass it.
      background={{ color: 'red' }}
    >
      Save
    </Button>
  );

  const touchable = screen.getByTestId('button');
  expect(touchable).toHaveProp(
    'nativeForegroundAndroid',
    expect.objectContaining({
      type: 'RippleAndroid',
      color: processColor(LightTheme.colors.onPrimary),
      alpha: stateOpacity.pressed,
    })
  );
  expect(touchable).not.toHaveProp('nativeBackgroundAndroid');
});

it('renders with a label color the ripple cannot parse', async () => {
  await render(
    <Button textColor="var(--label)" onPress={() => {}}>
      Custom property
    </Button>
  );

  expect(screen.getByText('Custom property')).toHaveStyle({
    color: 'var(--label)',
  });
});

const sizeMetrics: [
  size: ButtonSize,
  minHeight: number,
  paddingStart: number,
  paddingEnd: number,
  iconSize: number,
  iconGap: number,
  outlineWidth: number,
  labelVariant: ButtonLabelVariant,
][] = [
  ['extra-small', 32, 12, 12, 20, 4, 1, 'labelLarge'],
  ['small', 40, 16, 16, 20, 8, 1, 'labelLarge'],
  ['medium', 56, 24, 24, 24, 8, 1, 'titleMedium'],
  ['large', 96, 48, 48, 32, 12, 2, 'headlineSmall'],
  ['extra-large', 136, 64, 64, 40, 16, 3, 'headlineLarge'],
];

describe('getButtonSizeStyle', () => {
  it.each(sizeMetrics)(
    'returns expected metrics for %s',
    (
      size,
      minHeight,
      paddingStart,
      paddingEnd,
      iconSize,
      iconGap,
      outlineWidth,
      labelVariant
    ) => {
      expect(getButtonSizeStyle(size)).toEqual({
        minHeight,
        paddingStart,
        paddingEnd,
        iconSize,
        iconGap,
        outlineWidth,
        labelVariant,
      });
    }
  );
});

describe('getButtonHitSlop', () => {
  it.each(sizeMetrics)(
    'brings the %s touch target to at least 48dp tall',
    (size, minHeight) => {
      const slop = getButtonHitSlop(size);

      expect(minHeight + (slop?.top ?? 0) + (slop?.bottom ?? 0)).toBe(
        Math.max(48, minHeight)
      );
    }
  );

  // Width comes off the 64dp minimum, which already clears the target.
  it.each(['extra-small', 'small'] as const)(
    'leaves the %s width alone',
    (size) => {
      expect(getButtonHitSlop(size)).toMatchObject({ left: 0, right: 0 });
    }
  );
});

describe('size prop', () => {
  (
    [
      ['extra-small', 14],
      ['small', 14],
      ['medium', 16],
      ['large', 24],
      ['extra-large', 32],
    ] as const
  ).forEach(([size, expectedFontSize]) =>
    it(`applies the ${size} typescale to the label`, async () => {
      await render(
        <Button size={size} testID="button">
          X
        </Button>
      );
      expect(labelOf('X')).toHaveStyle({
        fontSize: expectedFontSize,
      });
    })
  );
});

const shapeRadii: [size: ButtonSize, round: number, square: number][] = [
  ['extra-small', 9999, 12],
  ['small', 9999, 12],
  ['medium', 9999, 16],
  ['large', 9999, 28],
  ['extra-large', 9999, 28],
];

describe('getButtonShapeRadius', () => {
  it.each(shapeRadii)(
    'returns expected radii for size=%s',
    (size, round, square) => {
      const theme = LightTheme;
      expect(getButtonShapeRadius({ size, shape: 'round', theme })).toBe(round);
      expect(getButtonShapeRadius({ size, shape: 'square', theme })).toBe(
        square
      );
    }
  );
});

// The pressed corner tightens with the size, per the MD3 corner table.
const pressedRadii: [size: ButtonSize, pressed: number][] = [
  ['extra-small', 8],
  ['small', 8],
  ['medium', 12],
  ['large', 16],
  ['extra-large', 16],
];

describe('getButtonPressedRadius', () => {
  it.each(pressedRadii)(
    'returns the pressed radius for size=%s',
    (size, pressed) => {
      expect(getButtonPressedRadius({ size, theme: LightTheme })).toBe(pressed);
    }
  );
});

describe('getButtonTransitionDuration', () => {
  const theme = LightTheme;
  const opaque = theme.colors.primary;

  it('cross-fades between two opaque containers', () => {
    expect(
      getButtonTransitionDuration({
        theme,
        pressed: false,
        reduceMotion: false,
        containerColor: opaque,
        previousContainerColor: theme.colors.secondaryContainer,
      })
    ).toBe(theme.motion.duration.short3);
  });

  it('uses the longer duration while pressed', () => {
    expect(
      getButtonTransitionDuration({
        theme,
        pressed: true,
        reduceMotion: false,
        containerColor: opaque,
        previousContainerColor: opaque,
      })
    ).toBe(theme.motion.duration.short4);
  });

  it.each([false, true])(
    'snaps under reduce motion (pressed: %s)',
    (pressed) => {
      expect(
        getButtonTransitionDuration({
          theme,
          pressed,
          reduceMotion: true,
          containerColor: opaque,
          previousContainerColor: theme.colors.secondaryContainer,
        })
      ).toBe(0);
    }
  );

  it('snaps when the container becomes transparent', () => {
    expect(
      getButtonTransitionDuration({
        theme,
        pressed: false,
        reduceMotion: false,
        containerColor: 'transparent',
        previousContainerColor: opaque,
      })
    ).toBe(0);
  });

  it('snaps when the container was transparent', () => {
    expect(
      getButtonTransitionDuration({
        theme,
        pressed: false,
        reduceMotion: false,
        containerColor: opaque,
        previousContainerColor: 'transparent',
      })
    ).toBe(0);
  });

  it.each([
    ['to', PlatformColor('?attr/colorPrimary'), opaque],
    ['from', opaque, PlatformColor('?attr/colorPrimary')],
  ])(
    'snaps when the container changes %s a PlatformColor',
    (_, containerColor, previousContainerColor) => {
      expect(
        getButtonTransitionDuration({
          theme,
          pressed: false,
          reduceMotion: false,
          containerColor,
          previousContainerColor,
        })
      ).toBe(0);
    }
  );
});

describe('shape prop', () => {
  it('applies the round (full-pill) radius', async () => {
    await render(
      <Button testID="button" shape="round">
        X
      </Button>
    );
    // Half the small container height (40dp) is the real pill radius.
    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: 20,
    });
  });

  it('applies the square radius (default size)', async () => {
    await render(
      <Button testID="button" shape="square">
        X
      </Button>
    );
    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: 12,
    });
  });
});

describe('selected prop', () => {
  it.each([true, false])(
    'announces the toggle state %s with aria-checked on native',
    async (selected) => {
      await render(
        <Button selected={selected} onPress={() => {}}>
          X
        </Button>
      );

      expect(screen.getByRole('button')).toHaveProp(
        'accessibilityState',
        expect.objectContaining({ checked: selected })
      );
      expect(screen.getByRole('button')).not.toBeSelected();
    }
  );

  it('announces the toggle state with aria-pressed on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    await render(
      <Button testID="button" selected onPress={() => {}}>
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveProp('aria-pressed', true);
    expect(screen.getByTestId('button')).not.toHaveProp('aria-selected');
  });

  it('flips a round button into the square radius when selected', async () => {
    await render(
      <Button testID="button" size="large" shape="round" selected>
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: 28,
    });
  });

  it('flips a square button into the round radius when selected', async () => {
    await render(
      <Button testID="button" shape="square" selected>
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: 20,
    });
  });

  it('drops the outline when an outlined toggle is selected', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
        selected: true,
      })
    ).toMatchObject({
      borderColor: 'transparent',
      borderWidth: 0,
    });
  });

  it('fills a disabled selected outlined toggle instead of the outline', () => {
    expect(
      getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
        selected: true,
        disabled: true,
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.onSurface,
      backgroundOpacity: stateOpacity.pressed,
      borderColor: 'transparent',
      borderWidth: 0,
    });
  });

  // MD3 gives the text style no toggle, so `selected` is inert there.
  it('ignores `selected` entirely on a text button', async () => {
    const plain = getButtonColors({ theme: LightTheme, mode: 'text' });

    expect(
      getButtonColors({ theme: LightTheme, mode: 'text', selected: false })
    ).toMatchObject(plain);
    expect(
      getButtonColors({ theme: LightTheme, mode: 'text', selected: true })
    ).toMatchObject(plain);

    await render(
      <Button
        testID="button"
        mode="text"
        shape="round"
        selected
        onPress={() => {}}
      >
        X
      </Button>
    );
    // No shape flip: a round text button stays the pill, 40 / 2 = 20.
    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: 20,
    });
    // And no toggle state is announced.
    expect(screen.getByTestId('button')).not.toHaveProp(
      'accessibilityState',
      expect.objectContaining({ checked: expect.any(Boolean) })
    );
  });

  it('leaves a plain button untouched when `selected` is omitted', () => {
    expect(
      getButtonColors({ theme: LightTheme, mode: 'filled' })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.primary,
      labelColor: LightTheme.colors.onPrimary,
    });
  });
});

describe('toggle colors', () => {
  // From the MD3 {Filled,Elevated,Tonal,Outlined}ButtonTokens Unselected*/
  // Selected* sets.
  type Role = keyof (typeof LightTheme)['colors'];
  // `null` = the spec leaves the container unfilled.
  const toggleColors: [
    mode: 'filled' | 'tonal' | 'elevated' | 'outlined',
    unselectedContainer: Role | null,
    unselectedLabel: Role,
    selectedContainer: Role,
    selectedLabel: Role,
  ][] = [
    ['filled', 'surfaceContainer', 'onSurfaceVariant', 'primary', 'onPrimary'],
    [
      'tonal',
      'secondaryContainer',
      'onSecondaryContainer',
      'secondary',
      'onSecondary',
    ],
    ['elevated', 'surfaceContainerLow', 'primary', 'primary', 'onPrimary'],
    [
      'outlined',
      null,
      'onSurfaceVariant',
      'inverseSurface',
      'inverseOnSurface',
    ],
  ];

  it.each(toggleColors)(
    '%s toggle uses the spec roles for both states',
    (mode, uContainer, uLabel, sContainer, sLabel) => {
      const theme = LightTheme;

      expect(getButtonColors({ theme, mode, selected: false })).toMatchObject({
        backgroundColor:
          uContainer === null ? 'transparent' : theme.colors[uContainer],
        labelColor: theme.colors[uLabel],
      });

      expect(getButtonColors({ theme, mode, selected: true })).toMatchObject({
        backgroundColor: theme.colors[sContainer],
        labelColor: theme.colors[sLabel],
      });
    }
  );

  it('an unselected toggle differs from the same mode as a plain button', () => {
    const theme = LightTheme;
    const plain = getButtonColors({ theme, mode: 'filled' });
    const unselected = getButtonColors({
      theme,
      mode: 'filled',
      selected: false,
    });

    expect(unselected.backgroundColor).not.toBe(plain.backgroundColor);
    expect(unselected.labelColor).not.toBe(plain.labelColor);
  });

  it('lets `dark` pick the label on a custom container color', async () => {
    await render(
      <Button buttonColor="#1B1B1F" dark selected={false}>
        Custom
      </Button>
    );

    expect(screen.getByText('Custom')).toHaveStyle({ color: white });
  });

  it('keeps the toggle label on the toggle container color', async () => {
    await render(
      <Button dark selected={false}>
        Theme
      </Button>
    );

    expect(screen.getByText('Theme')).toHaveStyle({
      color: LightTheme.colors.onSurfaceVariant,
    });
  });

  it('ignores the toggle table when disabled', () => {
    const theme = LightTheme;

    expect(
      getButtonColors({ theme, mode: 'filled', selected: true, disabled: true })
    ).toMatchObject({
      backgroundColor: theme.colors.onSurface,
      labelColor: theme.colors.onSurface,
    });
  });
});

it('gives an elevated button a resting shadow, and other modes none', async () => {
  // Level 1 at rest, drawn by `Surface`.
  const [spotShadow] = shadow(1, LightTheme.colors.shadow);

  await render(
    <Button mode="elevated" testID="elevated">
      Elevated
    </Button>
  );
  expect(screen.root).toHaveStyle(spotShadow);

  await render(
    <Button mode="filled" testID="filled">
      Filled
    </Button>
  );
  expect(screen.root).toHaveStyle({
    shadowOpacity: 0,
  });
});

it.each([true, false])(
  'keeps an elevated button at level 1 while pressed (animateShape: %s)',
  async (animateShape) => {
    const [spotShadow] = shadow(1, LightTheme.colors.shadow);

    await render(
      <Button
        mode="elevated"
        animateShape={animateShape}
        onPress={() => {}}
        testID="button"
      >
        Elevated
      </Button>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');

    expect(screen.root).toHaveStyle(spotShadow);
  }
);

it('drops the shadow when an elevated button is disabled', async () => {
  await render(
    <Button mode="elevated" disabled testID="elevated">
      Elevated
    </Button>
  );

  expect(screen.root).toHaveStyle({
    shadowOpacity: 0,
  });
});

it('forwards `style` to the shadow host', async () => {
  await render(
    <Button mode="elevated" icon="camera" style={styles.scaled} testID="button">
      Elevated button
    </Button>
  );

  expect(screen.root).toHaveStyle(styles.scaled);
});

describe('container height', () => {
  const MODES = ['filled', 'tonal', 'elevated', 'outlined', 'text'] as const;

  // The content box plus the outline drawn around it must add up to the token
  // metrics, or the outline grows the container.
  const boxOf = (size: ButtonSize, borderWidth: number) => {
    const content = getButtonContentBoxStyle(
      getButtonSizeStyle(size),
      borderWidth
    );
    return {
      height: content.minHeight + borderWidth * 2,
      leading: content.paddingStart + borderWidth,
    };
  };

  it.each(MODES)('keeps %s on the token height', (mode) => {
    const { borderWidth } = getButtonColors({ theme: LightTheme, mode });

    expect(boxOf('small', borderWidth)).toEqual({
      height: Tokens.sizes.small.containerHeight,
      leading: Tokens.sizes.small.leadingSpace,
    });
  });

  it.each(sizeMetrics)(
    'insets the %s outline so the box stays on the token metrics',
    (size) => {
      const { borderWidth } = getButtonColors({
        theme: LightTheme,
        mode: 'outlined',
        size,
      });

      expect(boxOf(size, borderWidth)).toEqual({
        height: Tokens.sizes[size].containerHeight,
        leading: Tokens.sizes[size].leadingSpace,
      });
    }
  );

  it('keeps an outlined toggle the same size in both states', () => {
    const widthWhen = (selected: boolean) =>
      getButtonColors({ theme: LightTheme, mode: 'outlined', selected })
        .borderWidth;

    // Selecting drops the outline; without the inset this shrank by 2dp.
    expect(boxOf('small', widthWhen(true))).toEqual(
      boxOf('small', widthWhen(false))
    );
  });
});

describe('touch target', () => {
  it('leaves the outer view unclipped for the expanded target', async () => {
    await render(
      <Button onPress={() => {}} testID="button">
        X
      </Button>
    );

    // The slop expands past the container, so a clipping ancestor would make
    // it inert.
    expect(screen.root).not.toHaveStyle({ overflow: 'hidden' });
  });

  it('still clips the ripple to the container radius', async () => {
    await render(
      <Button onPress={() => {}} size="small" shape="round" testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveStyle({
      overflow: 'hidden',
      borderRadius: Tokens.sizes.small.containerHeight / 2,
    });
  });

  // Inside the outline, the ripple has to round a border width tighter, or
  // the background shows through at the corners.
  it.each(sizeMetrics)(
    'insets the %s ripple radius by the outline width',
    async (size) => {
      await render(
        <Button
          mode="outlined"
          onPress={() => {}}
          size={size}
          shape="square"
          testID="button"
        >
          X
        </Button>
      );

      expect(screen.getByTestId('button')).toHaveStyle({
        borderRadius:
          getButtonShapeRadius({ size, shape: 'square', theme: LightTheme }) -
          Tokens.sizes[size].outlinedOutlineWidth,
      });
    }
  );

  it('leaves the ripple radius alone when there is no outline', async () => {
    await render(
      <Button mode="filled" onPress={() => {}} shape="square" testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: getButtonShapeRadius({
        size: 'small',
        shape: 'square',
        theme: LightTheme,
      }),
    });
  });

  it('expands a 32dp target to 48dp', async () => {
    await render(
      <Button onPress={() => {}} size="extra-small" testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
      left: 0,
      right: 0,
    });
  });

  it('adds no slop to a target taller than 48dp', async () => {
    await render(
      <Button onPress={() => {}} size="medium" testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).not.toHaveProp('hitSlop');
  });

  it('lets a caller hitSlop win', async () => {
    await render(
      <Button onPress={() => {}} hitSlop={12} testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveProp('hitSlop', 12);
  });

  it('takes `0` as an opt out', async () => {
    await render(
      <Button onPress={() => {}} hitSlop={0} testID="button">
        X
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveProp('hitSlop', 0);
  });
});

describe('shape morph animation', () => {
  // `filled` has no outline, so the touchable's radius is the container's.
  it('moves the corner to corner.small while pressed', async () => {
    await render(
      <Button shape="round" size="small" onPress={() => {}} testID="button">
        {null}
      </Button>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: LightTheme.shapes.corner.small,
    });
  });

  it('returns to the resting pill radius on press out', async () => {
    await render(
      <Button shape="round" size="small" onPress={() => {}} testID="button">
        {null}
      </Button>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    await fireEvent(screen.getByTestId('button'), 'onPressOut');
    // small round resting radius = minHeight (40) / 2 = 20
    expect(screen.getByTestId('button')).toHaveStyle({ borderRadius: 20 });
  });

  it('reads the pressed corner from the size tokens', async () => {
    await render(
      <Button shape="round" size="large" onPress={() => {}} testID="button">
        {null}
      </Button>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    // A large button presses to `large` (16dp), not the small sizes' 8dp.
    expect(screen.getByTestId('button')).toHaveStyle({
      borderRadius: LightTheme.shapes.corner.large,
    });
  });

  it('skips the press morph under reduce motion', async () => {
    await render(
      <ReduceMotionContext.Provider value={true}>
        <Button shape="round" size="small" onPress={() => {}} testID="button">
          {null}
        </Button>
      </ReduceMotionContext.Provider>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    expect(screen.getByTestId('button')).toHaveStyle({ borderRadius: 20 });
  });

  it('does not morph when animateShape is false', async () => {
    await render(
      <Button
        shape="round"
        size="small"
        animateShape={false}
        onPress={() => {}}
        testID="button"
      >
        {null}
      </Button>
    );
    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    expect(screen.getByTestId('button')).toHaveStyle({ borderRadius: 20 });
  });

  it('morphs the ripple inside the outline in step with the outline', async () => {
    await render(
      <Button mode="outlined" size="large" onPress={() => {}} testID="button">
        {null}
      </Button>
    );
    const touchable = screen.getByTestId('button');
    const clip = parentOf(touchable, 'the touchable');

    expect(transitionOf(touchable)).toEqual(transitionOf(clip));

    await fireEvent(touchable, 'onPressIn');

    expect(transitionOf(touchable)).toEqual(transitionOf(clip));
    expect(clip).toHaveStyle({ borderRadius: LightTheme.shapes.corner.large });
    expect(touchable).toHaveStyle({
      borderRadius:
        LightTheme.shapes.corner.large -
        Tokens.sizes.large.outlinedOutlineWidth,
    });
  });

  it('snaps the corner when animateShape is false', async () => {
    await render(
      <Button
        mode="outlined"
        animateShape={false}
        onPress={() => {}}
        testID="button"
      >
        {null}
      </Button>
    );
    const touchable = screen.getByTestId('button');

    expect(transitionOf(touchable).transitionDuration).toBe(0);
    expect(
      transitionOf(parentOf(touchable, 'the touchable')).transitionDuration
    ).toBe(0);
  });

  it('still changes the shape when animateShape is false and selected flips', async () => {
    await render(
      <Button shape="square" size="large" animateShape={false} testID="button">
        {null}
      </Button>
    );
    await screen.rerender(
      <Button
        shape="square"
        size="large"
        animateShape={false}
        selected
        testID="button"
      >
        {null}
      </Button>
    );

    expect(screen.getByTestId('button')).toHaveStyle({ borderRadius: 48 });
  });
});

describe('with reduce motion', () => {
  const { short3, short4 } = LightTheme.motion.duration;
  const shapeDuration = toSpringCurve(
    LightTheme.motion.spring.fast.spatial
  ).duration;

  // The touchable sits in the clip, which sits in the container.
  const containerOf = () =>
    parentOf(
      parentOf(screen.getByTestId('button'), 'the touchable'),
      'the clip'
    );

  // The container transitions its background and three shadow properties,
  // then its corner.
  const containerTransitionDuration = () =>
    transitionOf(containerOf()).transitionDuration;

  const renderButton = (reduceMotion: 'on' | 'off') =>
    render(
      <PaperProvider reduceMotion={reduceMotion}>
        <Button mode="elevated" onPress={() => {}} testID="button">
          Go
        </Button>
      </PaperProvider>
    );

  it('transitions the container and morphs its corner when reduceMotion is "off"', async () => {
    await renderButton('off');
    expect(containerTransitionDuration()).toEqual([
      short3,
      short3,
      short3,
      short3,
      shapeDuration,
    ]);

    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    expect(containerTransitionDuration()).toEqual([
      short4,
      short4,
      short4,
      short4,
      shapeDuration,
    ]);
  });

  it('snaps the container and its corner when reduceMotion is "on"', async () => {
    await renderButton('on');
    expect(containerTransitionDuration()).toEqual([0, 0, 0, 0, 0]);

    await fireEvent(screen.getByTestId('button'), 'onPressIn');
    expect(containerTransitionDuration()).toEqual([0, 0, 0, 0, 0]);
  });
});
