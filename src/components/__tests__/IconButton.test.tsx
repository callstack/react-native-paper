import { useState } from 'react';
import {
  Platform,
  PlatformColor,
  StyleSheet,
  processColor,
} from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import color from 'color';

import PaperProvider from '../../core/PaperProvider';
import {
  fireEvent,
  render,
  screen,
  transitionOf,
  userEvent,
} from '../../test-utils';
import { pink500 } from '../../theme/colors';
import { LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import { toSpringCurve } from '../../theme/tokens/sys/motion';
import Appbar from '../Appbar';
import IconButton from '../IconButton/IconButton';
import { IconButtonTokens } from '../IconButton/tokens';
import {
  getDimensions,
  getIconButtonColor,
  resolveShapeToken,
} from '../IconButton/utils';
import TextInput from '../TextInput';
import TouchableRipple from '../TouchableRipple/TouchableRipple.native';
import * as rippleUtils from '../TouchableRipple/utils';

const stateOpacity = tokens.md.sys.state.opacity;
const theme = LightTheme;

const styles = StyleSheet.create({
  scaled: {
    transform: [{ scale: 1 }],
  },
  customBackground: {
    backgroundColor: pink500,
  },
});

it('renders icon button by default', async () => {
  const tree = (await render(<IconButton icon="camera" />)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders filled icon button', async () => {
  const tree = (
    await render(<IconButton icon="camera" mode="filled" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders tonal icon button', async () => {
  const tree = (
    await render(<IconButton icon="camera" mode="tonal" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders outlined icon button', async () => {
  const tree = (
    await render(<IconButton icon="camera" mode="outlined" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders extra-large icon button', async () => {
  const tree = (
    await render(<IconButton icon="camera" size="extra-large" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders icon button with color', async () => {
  const tree = (
    await render(<IconButton icon="camera" iconColor={pink500} />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders disabled icon button', async () => {
  const tree = (await render(<IconButton icon="camera" disabled />)).toJSON();

  expect(tree).toMatchSnapshot();
});

// A touch in the slop goes to the view that owns it, so a disabled button with
// a slop would take touches meant for its neighbors
it('ignores a caller-supplied hitSlop while disabled', async () => {
  await render(
    <IconButton
      icon="camera"
      disabled
      onPress={() => {}}
      hitSlop={2}
      testID="icon-button"
    />
  );

  expect(screen.getByTestId('icon-button')).not.toHaveProp('hitSlop');
});

it('renders icon change animated', async () => {
  const tree = (await render(<IconButton icon="camera" animated />)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders a square icon button', async () => {
  const tree = (
    await render(
      <IconButton
        icon="camera"
        testID="icon-button"
        shape="square"
        onPress={() => {}}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('applies a static transform from style', async () => {
  const tree = (
    await render(
      <IconButton icon="camera" testID="icon-button" style={styles.scaled} />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('calls onPress', async () => {
  const onPress = jest.fn();
  const user = userEvent.setup();

  await render(
    <IconButton icon="camera" testID="icon-button" onPress={onPress} />
  );
  await user.press(screen.getByTestId('icon-button'));

  expect(onPress).toHaveBeenCalledTimes(1);
});

it.each([true, false])(
  'announces the toggle state %s with aria-checked on native',
  async (selected) => {
    await render(
      <IconButton icon="camera" selected={selected} onPress={() => {}} />
    );

    expect(screen.getByRole('button')).toHaveProp(
      'accessibilityState',
      expect.objectContaining({ checked: selected })
    );
    expect(screen.getByRole('button')).not.toBeSelected();
  }
);

it('does not claim a toggle state without `selected`', async () => {
  await render(<IconButton icon="camera" onPress={() => {}} />);

  expect(screen.getByRole('button')).not.toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: expect.any(Boolean) })
  );
});

it('does not expose a selected state when it is not a toggle', async () => {
  await render(<IconButton icon="camera" onPress={() => {}} />);

  expect(screen.getByRole('button')).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ selected: undefined })
  );
});

it('uses a square resting shape when a round button is selected', async () => {
  await render(
    <IconButton
      icon="camera"
      testID="icon-button"
      selected
      onPress={() => {}}
    />
  );

  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: theme.shapes.corner.medium,
  });
});

it('keeps the inverted resting shape after a tap that selects the button', async () => {
  const ToggleIconButton = () => {
    const [selected, setSelected] = useState(false);

    return (
      <IconButton
        icon="camera"
        testID="icon-button"
        selected={selected}
        onPress={() => setSelected((value) => !value)}
      />
    );
  };
  const user = userEvent.setup();

  await render(<ToggleIconButton />);
  await user.press(screen.getByTestId('icon-button'));

  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: theme.shapes.corner.medium,
  });

  await user.press(screen.getByTestId('icon-button'));

  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: getDimensions({ theme }).restingRadius,
  });
});

it('morphs to the pressed shape with only onLongPress', async () => {
  await render(
    <IconButton icon="camera" testID="icon-button" onLongPress={() => {}} />
  );

  await fireEvent(screen.getByTestId('icon-button'), 'pressIn');

  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: getDimensions({ theme }).pressedRadius,
  });
});

it('drops the pressed shape when the handler is removed mid-press', async () => {
  const { rerender } = await render(
    <IconButton icon="camera" testID="icon-button" onPress={() => {}} />
  );

  await fireEvent(screen.getByTestId('icon-button'), 'pressIn');
  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: getDimensions({ theme }).pressedRadius,
  });

  await rerender(<IconButton icon="camera" testID="icon-button" />);
  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: getDimensions({ theme }).restingRadius,
  });

  // Back with a handler, the shape is at rest, not stuck pressed.
  await rerender(
    <IconButton icon="camera" testID="icon-button" onPress={() => {}} />
  );
  expect(screen.getByTestId('icon-button')).toHaveStyle({
    borderRadius: getDimensions({ theme }).restingRadius,
  });
});

it('is a plain view, not a disabled button, without touch handlers', async () => {
  await render(<IconButton icon="camera" testID="icon-button" />);

  expect(screen.getByTestId('icon-button')).not.toBeDisabled();
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});

it('keeps touchable content centered with custom container style', async () => {
  await render(
    <IconButton
      icon="delete"
      onPress={() => {}}
      style={styles.customBackground}
    />
  );
  expect(screen.getByRole('button')).toHaveStyle({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  });
});

it('keeps handler-less content centered with custom container style', async () => {
  await render(
    <IconButton
      icon="delete"
      testID="icon-button"
      style={styles.customBackground}
    />
  );
  expect(screen.getByTestId('icon-button')).toHaveStyle({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  });
});

describe('getIconButtonColor - icon color', () => {
  it('should return custom icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        customIconColor: 'purple',
      })
    ).toMatchObject({
      iconColor: 'purple',
    });
  });

  it('should return disabled icon color', () => {
    expect(
      getIconButtonColor({
        theme: LightTheme,
        disabled: true,
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.onSurface,
      iconOpacity: stateOpacity.disabled,
    });
  });

  it('should let the disabled color outrank an explicit icon color', () => {
    // a disabled icon reads as disabled whatever color it was given
    expect(
      getIconButtonColor({
        theme: LightTheme,
        disabled: true,
        customIconColor: 'purple',
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.onSurface,
      iconOpacity: stateOpacity.disabled,
    });
  });

  it.each(['filled', 'tonal'] as const)(
    'should let the disabled container outrank an explicit container color in %s mode',
    (mode) => {
      expect(
        getIconButtonColor({
          theme: LightTheme,
          mode,
          disabled: true,
          customContainerColor: 'purple',
        })
      ).toMatchObject({
        backgroundColor: LightTheme.colors.onSurface,
        backgroundOpacity: IconButtonTokens.disabled.containerOpacity,
      });
    }
  );

  it('should return filled default icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'filled',
      })
    ).toMatchObject({
      iconColor: theme.colors.onPrimary,
    });
  });

  it('should return filled selected icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'filled',
        selected: true,
      })
    ).toMatchObject({
      iconColor: theme.colors.onPrimary,
    });
  });

  it('should return filled unselected icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'filled',
        selected: false,
      })
    ).toMatchObject({
      iconColor: theme.colors.onSurfaceVariant,
    });
  });

  it('should return tonal default icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'tonal',
      })
    ).toMatchObject({
      iconColor: theme.colors.onSecondaryContainer,
    });
  });

  it('should return tonal selected icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'tonal',
        selected: true,
      })
    ).toMatchObject({
      iconColor: theme.colors.onSecondary,
    });
  });

  it('should return outlined selected icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'outlined',
        selected: true,
      })
    ).toMatchObject({
      iconColor: theme.colors.inverseOnSurface,
    });
  });

  it('should return standard selected icon color', () => {
    expect(
      getIconButtonColor({
        theme,
        selected: true,
      })
    ).toMatchObject({
      iconColor: theme.colors.primary,
    });
  });

  it('should return standard default icon color', () => {
    expect(
      getIconButtonColor({
        theme,
      })
    ).toMatchObject({
      iconColor: theme.colors.onSurfaceVariant,
    });
  });
});

describe('getIconButtonColor - background color', () => {
  it('should return custom background color', () => {
    expect(
      getIconButtonColor({
        theme,
        customContainerColor: 'purple',
      })
    ).toMatchObject({
      backgroundColor: 'purple',
    });
  });

  (['filled', 'tonal'] as const).forEach((mode) =>
    it(`should use 0.10 container opacity when disabled in ${mode} mode`, () => {
      expect(
        getIconButtonColor({
          theme,
          mode,
          disabled: true,
        })
      ).toMatchObject({
        backgroundColor: theme.colors.onSurface,
        backgroundOpacity: 0.1,
      });
    })
  );

  it('should return filled default container color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'filled',
      })
    ).toMatchObject({
      backgroundColor: theme.colors.primary,
    });
  });

  it('should return filled unselected container color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'filled',
        selected: false,
      })
    ).toMatchObject({
      backgroundColor: theme.colors.surfaceContainer,
    });
  });

  it('should return tonal default container color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'tonal',
      })
    ).toMatchObject({
      backgroundColor: theme.colors.secondaryContainer,
    });
  });

  it('should return tonal selected container color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'tonal',
        selected: true,
      })
    ).toMatchObject({
      backgroundColor: theme.colors.secondary,
    });
  });

  it('should return outlined selected container color', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'outlined',
        selected: true,
      })
    ).toMatchObject({
      backgroundColor: theme.colors.inverseSurface,
      borderWidth: 0,
    });
  });

  it('should return undefined container for standard mode', () => {
    expect(
      getIconButtonColor({
        theme,
      })
    ).toMatchObject({
      backgroundColor: undefined,
    });
  });
});

describe('getIconButtonColor - border color', () => {
  it('should return outline variant when disabled', () => {
    expect(
      getIconButtonColor({
        theme,
        disabled: true,
      })
    ).toMatchObject({
      borderColor: theme.colors.outlineVariant,
    });
  });

  it('should return outline variant for outlined mode', () => {
    expect(
      getIconButtonColor({
        theme,
        mode: 'outlined',
        outlineWidth: 1,
      })
    ).toMatchObject({
      borderColor: theme.colors.outlineVariant,
      borderWidth: 1,
    });
  });
});

describe('resolveShapeToken', () => {
  it('keeps a round button full until it is selected', () => {
    expect(resolveShapeToken({ shape: 'round' })).toBe('full');
    expect(resolveShapeToken({ shape: 'round', selected: false })).toBe('full');
    expect(resolveShapeToken({ shape: 'round', selected: true })).toBe(
      'medium'
    );
  });

  it('inverts a square button to full when selected', () => {
    expect(resolveShapeToken({ shape: 'square' })).toBe('medium');
    expect(resolveShapeToken({ shape: 'square', selected: true })).toBe('full');
  });

  it('uses the shared pressed shape for round and square', () => {
    expect(resolveShapeToken({ shape: 'round', pressed: true })).toBe('small');
    expect(resolveShapeToken({ shape: 'square', pressed: true })).toBe('small');
    expect(
      resolveShapeToken({ shape: 'round', selected: true, pressed: true })
    ).toBe('small');
  });
});

describe('getDimensions', () => {
  it('returns small default size', () => {
    expect(getDimensions({ theme })).toMatchObject({
      width: 40,
      height: 40,
      iconSize: 24,
      restingRadius: 20,
    });
  });

  it('returns the square resting radius when a round button is selected', () => {
    expect(getDimensions({ theme, selected: true })).toMatchObject({
      restingRadius: theme.shapes.corner.medium,
    });
  });

  it('returns extra-small narrow size', () => {
    expect(
      getDimensions({ theme, size: 'extra-small', width: 'narrow' })
    ).toMatchObject({
      width: 28,
      height: 32,
      iconSize: 20,
    });
  });

  it('keeps a default width square when `iconSize` changes the glyph', () => {
    expect(getDimensions({ theme, iconSize: 32 })).toMatchObject({
      width: 40,
      height: 40,
      iconSize: 32,
    });
  });

  it('returns extra-large wide size', () => {
    expect(
      getDimensions({ theme, size: 'extra-large', width: 'wide' })
    ).toMatchObject({
      width: 184,
      height: 136,
      iconSize: 40,
    });
  });
});

describe('toggle state on web', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is announced with aria-pressed, which fits a button', async () => {
    await render(
      <IconButton
        icon="heart"
        aria-label="Favorite"
        selected
        onPress={() => {}}
      />
    );

    const button = screen.getByRole('button', { name: 'Favorite' });
    expect(button).toHaveProp('aria-pressed', true);
    expect(button).not.toHaveProp('aria-selected');
  });
});

describe('hitSlop', () => {
  it('keeps the 48dp default when a forwarded hitSlop is undefined', async () => {
    await render(
      <IconButton
        icon="camera"
        onPress={() => {}}
        hitSlop={undefined}
        testID="icon-button"
      />
    );

    expect(screen.getByTestId('icon-button')).toHaveProp('hitSlop', {
      top: 4,
      bottom: 4,
      left: 4,
      right: 4,
    });
  });

  it('takes `0` as an opt out', async () => {
    await render(
      <IconButton
        icon="camera"
        onPress={() => {}}
        hitSlop={0}
        testID="icon-button"
      />
    );

    expect(screen.getByTestId('icon-button')).toHaveProp('hitSlop', 0);
  });
});

describe('without a touch handler', () => {
  describe.each(['ios', 'android'] as const)('on %s', (os) => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', os);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('keeps its label but is no image', async () => {
      await render(<IconButton icon="heart" aria-label="Favorite" />);

      expect(screen.getByLabelText('Favorite')).toBeOnTheScreen();
      expect(screen.queryByRole('img')).not.toBeOnTheScreen();
    });
  });

  // On web the dropped role renders role="presentation", which can't carry a
  // name, so the label would sit on an element that may not be announced
  describe('on web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('is an image named by its label', async () => {
      await render(<IconButton icon="heart" aria-label="Favorite" />);

      expect(screen.getByRole('img', { name: 'Favorite' })).toBeOnTheScreen();
    });

    it('stays a button with a touch handler', async () => {
      await render(
        <IconButton icon="heart" aria-label="Favorite" onPress={() => {}} />
      );

      expect(
        screen.getByRole('button', { name: 'Favorite' })
      ).toBeOnTheScreen();
    });

    it('stays a disabled button when disabled', async () => {
      await render(<IconButton icon="heart" aria-label="Favorite" disabled />);

      expect(screen.getByRole('button', { name: 'Favorite' })).toBeDisabled();
    });

    it.each(['onLongPress', 'onPressIn', 'onPressOut'] as const)(
      'stays a button with only %s',
      async (name) => {
        await render(
          <IconButton
            icon="heart"
            aria-label="Favorite"
            {...{ [name]: () => {} }}
          />
        );

        expect(
          screen.getByRole('button', { name: 'Favorite' })
        ).toBeOnTheScreen();
      }
    );

    it('stays a button while it reports a toggle state', async () => {
      await render(
        <IconButton icon="heart" aria-label="Favorite" aria-pressed={false} />
      );

      expect(
        screen.getByRole('button', { name: 'Favorite' })
      ).toBeOnTheScreen();
    });

    it('treats an explicit button role like the default', async () => {
      await render(
        <IconButton icon="heart" aria-label="Favorite" role="button" />
      );

      expect(screen.getByRole('img', { name: 'Favorite' })).toBeOnTheScreen();
    });
  });
});

describe('state layer', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('follows the icon color, not the surface color', async () => {
    const spy = jest.spyOn(rippleUtils, 'getTouchableRippleColors');

    await render(
      <IconButton
        icon="camera"
        mode="filled"
        testID="icon-button"
        onPress={() => {}}
      />
    );

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        rippleColor: theme.colors.onPrimary,
      })
    );
  });

  it('follows a custom icon color', async () => {
    const spy = jest.spyOn(rippleUtils, 'getTouchableRippleColors');

    await render(
      <IconButton
        icon="camera"
        iconColor="#123456"
        testID="icon-button"
        onPress={() => {}}
      />
    );

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        rippleColor: '#123456',
      })
    );
  });

  // React Native 0.85 and older throw for a ripple color that isn't a number
  // once processed, as a `PlatformColor` from the dynamic themes isn't.
  it('falls back to the default ripple for a PlatformColor ripple color on Android with React Native 0.85', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.replaceProperty(TouchableRipple, 'supported', true);
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
    const constants = Platform.constants;
    jest.spyOn(Platform, 'constants', 'get').mockReturnValue({
      ...constants,
      reactNativeVersion: {
        major: 0,
        minor: 85,
        patch: 0,
        prerelease: undefined,
      },
    });

    await render(
      <IconButton
        icon="camera"
        testID="icon-button"
        rippleColor={PlatformColor('@android:color/system_accent1_600')}
        onPress={() => {}}
      />
    );

    expect(screen.getByTestId('icon-button')).toHaveProp(
      'nativeForegroundAndroid',
      expect.objectContaining({
        color: processColor(
          color(tokens.md.ref.palette.neutral10)
            .alpha(stateOpacity.pressed)
            .rgb()
            .string()
        ),
      })
    );
  });
});

describe('shape morph', () => {
  const springDuration = toSpringCurve(
    theme.motion.spring.fast.spatial
  ).duration;

  // The touchable sits in the clip, which carries the radius transition.
  const transitionDuration = () => {
    const clip = screen.getByTestId('icon-button').parent;

    if (!clip) {
      throw new Error('Expected the touchable to be wrapped in the clip view.');
    }

    return transitionOf(clip).transitionDuration;
  };

  it('runs on the fast spatial spring', async () => {
    await render(
      <IconButton icon="camera" testID="icon-button" onPress={() => {}} />
    );

    expect(transitionDuration()).toBe(springDuration);
  });

  it('snaps under reduce motion', async () => {
    await render(
      <PaperProvider reduceMotion="on">
        <IconButton icon="camera" testID="icon-button" onPress={() => {}} />
      </PaperProvider>
    );

    expect(transitionDuration()).toBe(0);
  });

  it('morphs the touchable inside the outline in step with the outline', async () => {
    const { pressedRadius, outlineWidth } = getDimensions({
      theme,
      size: 'extra-large',
    });

    await render(
      <IconButton
        icon="camera"
        mode="outlined"
        size="extra-large"
        testID="icon-button"
        onPress={() => {}}
      />
    );
    const touchable = screen.getByTestId('icon-button');
    const clip = touchable.parent;

    if (!clip) {
      throw new Error('Expected the touchable to be wrapped in the clip view.');
    }

    expect(transitionOf(touchable)).toEqual(transitionOf(clip));

    await fireEvent(touchable, 'pressIn');

    expect(transitionOf(touchable)).toEqual(transitionOf(clip));
    expect(clip).toHaveStyle({ borderRadius: pressedRadius });
    expect(touchable).toHaveStyle({
      borderRadius: pressedRadius - outlineWidth,
    });
  });

  it('snaps the touchable corner too under reduce motion', async () => {
    await render(
      <PaperProvider reduceMotion="on">
        <IconButton
          icon="camera"
          mode="outlined"
          testID="icon-button"
          onPress={() => {}}
        />
      </PaperProvider>
    );

    expect(
      transitionOf(screen.getByTestId('icon-button')).transitionDuration
    ).toBe(0);
  });
});

describe('inner corner', () => {
  it('is the container corner less the outline on the touchable', async () => {
    const { restingRadius, outlineWidth } = getDimensions({
      theme,
      size: 'extra-large',
    });

    await render(
      <IconButton
        icon="camera"
        mode="outlined"
        size="extra-large"
        testID="icon-button"
        onPress={() => {}}
      />
    );

    expect(outlineWidth).toBeGreaterThan(0);
    expect(screen.getByTestId('icon-button')).toHaveStyle({
      borderRadius: restingRadius - outlineWidth,
    });
  });

  it('is the container corner without an outline', async () => {
    const { restingRadius } = getDimensions({ theme, size: 'extra-large' });

    await render(
      <IconButton
        icon="camera"
        mode="filled"
        size="extra-large"
        testID="icon-button"
        onPress={() => {}}
      />
    );

    expect(screen.getByTestId('icon-button')).toHaveStyle({
      borderRadius: restingRadius,
    });
  });
});

describe('loading', () => {
  it('marks the button busy and hides the indicator', async () => {
    await render(
      <IconButton
        icon="camera"
        aria-label="Upload"
        loading
        onPress={() => {}}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Upload', busy: true })
    ).toBeOnTheScreen();
    // Not even a hidden element: one would still be a keyboard stop on Android.
    expect(
      screen.queryByRole('progressbar', { includeHiddenElements: true })
    ).not.toBeOnTheScreen();
  });

  it('does not disable the button', async () => {
    const onPress = jest.fn<() => void>();

    await render(
      <IconButton icon="camera" aria-label="Upload" loading onPress={onPress} />
    );
    await userEvent.press(screen.getByRole('button', { name: 'Upload' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  describe('on Android', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('passes busy as false, not undefined, once loading ends', async () => {
      const { rerender } = await render(
        <IconButton
          icon="camera"
          aria-label="Upload"
          testID="icon-button"
          loading
          onPress={() => {}}
        />
      );

      expect(screen.getByTestId('icon-button')).toHaveProp(
        'accessibilityState',
        expect.objectContaining({ busy: true })
      );

      await rerender(
        <IconButton
          icon="camera"
          aria-label="Upload"
          testID="icon-button"
          onPress={() => {}}
        />
      );

      expect(screen.getByTestId('icon-button')).toHaveProp(
        'accessibilityState',
        expect.objectContaining({ busy: false })
      );
    });
  });

  it('lets a given aria-busy mark a button that is not loading', async () => {
    await render(
      <IconButton
        icon="camera"
        aria-label="Upload"
        aria-busy
        onPress={() => {}}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Upload', busy: true })
    ).toBeOnTheScreen();
  });
});

describe('removed 5.x prop values', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const warnSpy = () =>
    jest.spyOn(console, 'warn').mockImplementation(() => {});

  const renderedTree = async (element: React.ReactElement) =>
    (await render(element)).toJSON();

  it.each([
    ['contained', 'filled'],
    ['contained-tonal', 'tonal'],
  ])(
    'renders mode="%s" as the default mode and warns about mode="%s"',
    async (oldMode, newMode) => {
      const warn = warnSpy();
      const fallback = await renderedTree(
        <IconButton
          icon="plus"
          aria-label="Add"
          // @ts-expect-error: a removed 5.x mode, passed from JavaScript
          mode={oldMode}
          onPress={() => {}}
        />
      );
      const standard = await renderedTree(
        <IconButton
          icon="plus"
          aria-label="Add"
          mode="standard"
          onPress={() => {}}
        />
      );

      expect(JSON.stringify(fallback)).toBe(JSON.stringify(standard));
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        `IconButton: \`mode="${oldMode}"\` was removed in 6.x, use \`mode="${newMode}"\` instead. Falling back to \`mode="standard"\`.`
      );
    }
  );

  it('renders a numeric size as the default size and points to iconSize', async () => {
    const warn = warnSpy();
    const fallback = await renderedTree(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: a removed 5.x numeric size, passed from JavaScript
        size={24}
        onPress={() => {}}
      />
    );
    const small = await renderedTree(
      <IconButton
        icon="plus"
        aria-label="Add"
        size="small"
        onPress={() => {}}
      />
    );

    expect(JSON.stringify(fallback)).toBe(JSON.stringify(small));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'IconButton: `size={24}` was removed in 6.x, `size` is a named scale now. Pass the glyph size as `iconSize={24}` and pick a named `size`. Falling back to `size="small"`.'
    );
  });

  it('does not take an Object property name for a mode or a size', async () => {
    const warn = warnSpy();

    await render(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: not a mode
        mode="toString"
        // @ts-expect-error: not a size
        size="constructor"
        onPress={() => {}}
      />
    );

    expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledWith(
      'IconButton: unknown `mode` "toString". Falling back to `mode="standard"`.'
    );
    expect(warn).toHaveBeenCalledWith(
      'IconButton: unknown `size` "constructor". Falling back to `size="small"`.'
    );
  });

  it('does not warn for a current mode and size', async () => {
    const warn = warnSpy();

    await render(
      <IconButton
        icon="plus"
        aria-label="Add"
        mode="tonal"
        size="large"
        onPress={() => {}}
      />
    );

    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once for a value that stays the same across renders', async () => {
    const warn = warnSpy();
    const renderButton = (testID: string) => (
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: a removed 5.x mode, passed from JavaScript
        mode="contained"
        testID={testID}
        onPress={() => {}}
      />
    );
    const { rerender } = await render(renderButton('first'));

    // A different element, so the button renders again with the same mode.
    await rerender(renderButton('second'));

    expect(screen.getByTestId('second')).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('warns again when the value changes', async () => {
    const warn = warnSpy();
    const { rerender } = await render(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: a removed 5.x mode, passed from JavaScript
        mode="contained"
        onPress={() => {}}
      />
    );

    await rerender(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: a removed 5.x mode, passed from JavaScript
        mode="contained-tonal"
        onPress={() => {}}
      />
    );

    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('warns without throwing for a value that can not be stringified', async () => {
    const warn = warnSpy();
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    await render(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: not a size
        size={circular}
        onPress={() => {}}
      />
    );

    expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledWith(
      'IconButton: unknown `size` [object Object]. Falling back to `size="small"`.'
    );
  });

  it('does not point to iconSize for a number that is no size', async () => {
    const warn = warnSpy();

    await render(
      <IconButton
        icon="plus"
        aria-label="Add"
        // @ts-expect-error: not a size
        size={NaN}
        onPress={() => {}}
      />
    );

    expect(warn).toHaveBeenCalledWith(
      'IconButton: unknown `size` NaN. Falling back to `size="small"`.'
    );
  });

  it('renders Appbar.Action with a numeric size', async () => {
    const warn = warnSpy();

    await render(
      <Appbar>
        <Appbar.Action
          icon="magnify"
          aria-label="Search"
          // @ts-expect-error: a removed 5.x numeric size, passed from JavaScript
          size={24}
          onPress={() => {}}
        />
      </Appbar>
    );

    expect(screen.getByRole('button', { name: 'Search' })).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('`size={24}` was removed in 6.x')
    );
  });

  it('renders TextInput.Icon with a numeric size', async () => {
    const warn = warnSpy();

    await render(
      <TextInput
        label="Search"
        startAccessory={(props) => (
          <TextInput.Icon
            {...props}
            icon="magnify"
            // @ts-expect-error: a removed 5.x numeric size, passed from JavaScript
            size={20}
          />
        )}
      />
    );

    expect(screen.getByLabelText('Search')).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('`size={20}` was removed in 6.x')
    );
  });
});
