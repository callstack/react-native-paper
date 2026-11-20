import { Platform, PlatformColor, processColor, Text } from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, userEvent } from '@testing-library/react-native';

import PaperProvider from '../../core/PaperProvider';
import { ownFocusEvent, render, screen, transitionOf } from '../../test-utils';
import { DarkTheme, LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import * as Avatar from '../Avatar/Avatar';
import Chip from '../Chip/Chip';
import { getChipColors } from '../Chip/utils';
import TouchableRipple from '../TouchableRipple/TouchableRipple.native';

const stateOpacity = tokens.md.sys.state.opacity;

it('renders chip with onPress', async () => {
  const tree = (
    await render(<Chip onPress={() => {}}>Example Chip</Chip>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('exposes the label as the accessible name of the chip button', async () => {
  await render(<Chip onPress={() => {}}>Example Chip</Chip>);

  expect(
    screen.getByRole('button', { name: 'Example Chip' })
  ).toBeOnTheScreen();
});

it('exposes the accessible name for non-string children', async () => {
  await render(
    <Chip onPress={() => {}}>
      <Text>Example Chip</Text>
    </Chip>
  );

  expect(
    screen.getByRole('button', { name: 'Example Chip' })
  ).toBeOnTheScreen();
});

it('prefers an explicit aria-label over the derived one', async () => {
  await render(
    <Chip onPress={() => {}} aria-label="Custom label">
      Example Chip
    </Chip>
  );

  expect(
    screen.getByRole('button', { name: 'Custom label' })
  ).toBeOnTheScreen();
});

it('renders chip with icon', async () => {
  const tree = (
    await render(<Chip icon="information">Example Chip</Chip>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders chip with close button', async () => {
  const tree = (
    await render(
      <Chip icon="information" onClose={() => {}}>
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders chip with custom close button', async () => {
  const tree = (
    await render(
      <Chip icon="information" onClose={() => {}} closeIcon="arrow-down">
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders chip with a generic trailing icon', async () => {
  const tree = (
    await render(
      <Chip icon="information" trailingIcon="menu-down">
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('calls onTrailingIconPress when the trailing icon is pressed', async () => {
  const onTrailingIconPress = jest.fn();
  const onClose = jest.fn();
  await render(
    <Chip
      trailingIcon="menu-down"
      onTrailingIconPress={onTrailingIconPress}
      trailingIconAccessibilityLabel="Show more options"
      onClose={onClose}
      trailingIconTestID="chip-trailing-icon"
    >
      Example Chip
    </Chip>
  );

  await userEvent.press(screen.getByTestId('chip-trailing-icon'));

  expect(onTrailingIconPress).toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

it('prefers trailingIcon over the close icon when both trailingIcon and onClose are specified', async () => {
  const tree = (
    await render(
      <Chip trailingIcon="menu-down" onClose={() => {}}>
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders a trailing icon without a handler as a decorative view', async () => {
  await render(
    <Chip
      onPress={() => {}}
      trailingIcon="menu-down"
      trailingIconTestID="chip-trailing-icon"
    >
      Example Chip
    </Chip>
  );

  expect(screen.queryByRole('button', { name: 'Trailing icon' })).toBeNull();
  expect(screen.getByTestId('chip-trailing-icon')).toBeOnTheScreen();
});

it('lets touches through a decorative trailing icon to the chip body', async () => {
  await render(
    <Chip
      onPress={() => {}}
      trailingIcon="menu-down"
      trailingIconTestID="chip-trailing-icon"
    >
      Example Chip
    </Chip>
  );

  expect(screen.getByTestId('chip-trailing-icon').parent).toHaveProp(
    'pointerEvents',
    'none'
  );
});

it('drops the hover elevation of an elevated chip that stops being pressable while hovered', async () => {
  const pressable = (
    <Chip elevated onPress={() => {}} testID="chip">
      Example Chip
    </Chip>
  );
  const { rerender } = await render(pressable);
  const resting = JSON.stringify(screen.toJSON());

  await fireEvent(screen.getByTestId('chip'), 'hoverIn');
  expect(JSON.stringify(screen.toJSON())).not.toBe(resting);

  await rerender(
    <Chip elevated testID="chip">
      Example Chip
    </Chip>
  );
  await rerender(pressable);

  expect(JSON.stringify(screen.toJSON())).toBe(resting);
});

describe('keyboard focus fill (web)', () => {
  const original = Platform.OS;
  beforeEach(() => {
    Platform.OS = 'web';
  });
  afterEach(() => {
    Platform.OS = original;
  });

  const { rippleColor } = getChipColors({
    theme: LightTheme,
    isOutlined: true,
  });

  it('fills the chip body on keyboard focus and clears it on blur', async () => {
    await render(
      <Chip onPress={() => {}} testID="chip">
        Example Chip
      </Chip>
    );

    await fireEvent(screen.getByTestId('chip'), 'focus', ownFocusEvent());
    expect(screen.getByTestId('chip')).toHaveStyle({
      backgroundColor: rippleColor,
    });

    await fireEvent(screen.getByTestId('chip'), 'blur');
    expect(screen.getByTestId('chip')).not.toHaveStyle({
      backgroundColor: rippleColor,
    });
  });

  it('clears the fill when the chip is disabled while focused', async () => {
    const { rerender } = await render(
      <Chip onPress={() => {}} testID="chip">
        Example Chip
      </Chip>
    );

    await fireEvent(screen.getByTestId('chip'), 'focus', ownFocusEvent());
    expect(screen.getByTestId('chip')).toHaveStyle({
      backgroundColor: rippleColor,
    });

    await rerender(
      <Chip disabled onPress={() => {}} testID="chip">
        Example Chip
      </Chip>
    );
    await rerender(
      <Chip onPress={() => {}} testID="chip">
        Example Chip
      </Chip>
    );

    expect(screen.getByTestId('chip')).not.toHaveStyle({
      backgroundColor: rippleColor,
    });
  });
});

it('renders outlined disabled chip', async () => {
  const tree = (
    await render(
      <Chip mode="outlined" disabled>
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders selected chip', async () => {
  const tree = (await render(<Chip selected>Example Chip</Chip>)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders chip with avatar', async () => {
  const tree = (
    await render(
      <Chip avatar={<Avatar.Text label="XD" size={24} />}>Example Chip</Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders selected chip with avatar and a check overlay', async () => {
  const tree = (
    await render(
      <Chip selected avatar={<Avatar.Text label="XD" size={24} />}>
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('prefers icon over avatar when both are specified', async () => {
  const tree = (
    await render(
      <Chip icon="information" avatar={<Avatar.Text label="XD" size={24} />}>
        Example Chip
      </Chip>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('does not announce a chip without a touch handler as disabled', async () => {
  await render(<Chip testID="static-chip">Static chip</Chip>);

  expect(screen.getByTestId('static-chip')).not.toBeDisabled();
});

it('disables only a chip that is explicitly disabled', async () => {
  await render(
    <Chip disabled onPress={() => {}} testID="disabled-chip">
      Disabled chip
    </Chip>
  );

  expect(screen.getByTestId('disabled-chip')).toBeDisabled();
});

it('renders active chip if only onLongPress handler is passed', async () => {
  await render(
    <Chip onLongPress={() => {}} testID="active-chip">
      Active chip
    </Chip>
  );

  expect(screen.getByTestId('active-chip')).toBeEnabled();
});

it('applies disabled opacity to the close button', async () => {
  await render(
    <Chip
      disabled
      onClose={() => {}}
      testID="disabled-chip"
      closeIconTestID="disabled-chip-close"
    >
      Disabled chip
    </Chip>
  );

  expect(screen.getByTestId('disabled-chip-close')).toHaveStyle({
    opacity: 0.38,
  });
});

it('overlays the close button on top of the chip so its ripple spans behind it', async () => {
  await render(
    <Chip onPress={() => {}} onClose={() => {}} closeIconTestID="chip-close">
      Removable chip
    </Chip>
  );

  expect(screen.getByTestId('chip-close').parent).toHaveStyle({
    bottom: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  });
});

it('clips the ripple to custom chip border radius', async () => {
  await render(
    <Chip onPress={() => {}} testID="rounded-chip" borderRadius={16}>
      Rounded chip
    </Chip>
  );

  expect(screen.getByTestId('rounded-chip')).toHaveStyle({
    borderRadius: 16,
    overflow: 'hidden',
  });
});

it('renders close button with a circular state layer', async () => {
  await render(
    <Chip onClose={() => {}} closeIconTestID="chip-close">
      Removable chip
    </Chip>
  );

  expect(screen.getByTestId('chip-close')).toHaveStyle({
    borderRadius: 16,
    overflow: 'hidden',
  });
});

it('renders chip with zero border radius', async () => {
  await render(
    <Chip testID="active-chip" theme={{ shapes: { corner: { small: 0 } } }}>
      Active chip
    </Chip>
  );

  expect(screen.getByTestId('active-chip')).toHaveStyle({
    borderRadius: 0,
  });
});

describe('getChipColors - text color', () => {
  it('should return correct disabled color, for theme version 3', () => {
    expect(
      getChipColors({
        disabled: true,
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      textColor: LightTheme.colors.onSurface,
      contentOpacity: stateOpacity.disabled,
    });
  });

  it('should return correct theme color, for theme version 3, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      textColor: LightTheme.colors.onSurfaceVariant,
    });
  });

  it('should return correct theme color, for theme version 3, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      textColor: LightTheme.colors.onSurfaceVariant,
    });
  });

  it('should return custom color, for theme version 3', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        selectedColor: 'purple',
        isOutlined: false,
      })
    ).toMatchObject({
      textColor: 'purple',
    });
  });
});

describe('getChipColors - icon color', () => {
  it('should return correct disabled color, for theme version 3', () => {
    expect(
      getChipColors({
        disabled: true,
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.onSurface,
      contentOpacity: stateOpacity.disabled,
    });
  });

  it('should return correct theme color, for theme version 3, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.primary,
    });
  });

  it('should return correct theme color, for theme version 3, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.primary,
    });
  });

  it('should return custom color, for theme version 3', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        selectedColor: 'purple',
        isOutlined: false,
      })
    ).toMatchObject({
      iconColor: 'purple',
    });
  });
});

describe('getChipColor - selected background color', () => {
  it('should return custom color, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        customBackgroundColor: 'purple',
        isOutlined: true,
        selected: true,
      })
    ).toMatchObject({
      backgroundColor: 'purple',
    });
  });

  it('should return custom color, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        customBackgroundColor: 'purple',
        isOutlined: false,
        selected: true,
      })
    ).toMatchObject({
      backgroundColor: 'purple',
    });
  });

  it('should return theme color, for theme version 3, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
        selected: true,
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.secondaryContainer,
    });
  });
});

describe('getChipColor - background color', () => {
  it('should return theme color, for theme version 3, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.surface,
    });
  });

  it('should return theme color, for theme version 3, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      backgroundColor: LightTheme.colors.surfaceContainerLow,
    });
  });

  it('uses the precomputed state layer color for disabled filled chips', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        isOutlined: false,
      })
    ).toMatchObject({
      backgroundColor: theme.colors.stateLayerPressed,
    });
  });

  it('keeps the filled look for a disabled selected outlined chip', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        selected: true,
        isOutlined: true,
      })
    ).toMatchObject({
      backgroundColor: theme.colors.stateLayerPressed,
    });
  });

  it('stays unfilled for a disabled unselected outlined chip', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        selected: false,
        isOutlined: true,
      })
    ).toMatchObject({
      backgroundColor: 'transparent',
    });
  });
});

describe('getChipColor - ripple color', () => {
  it('uses the precomputed state layer color', () => {
    const theme = {
      ...LightTheme,
      colors: {
        ...LightTheme.colors,
        stateLayerPressed: 'rgba(29, 27, 32, 0.1)',
      },
    };

    expect(
      getChipColors({
        theme,
        isOutlined: true,
      })
    ).toMatchObject({
      rippleColor: 'rgba(29, 27, 32, 0.1)',
      avatarOverlayColor: 'rgba(29, 27, 32, 0.1)',
    });
  });
});

describe('getChipColor - border color', () => {
  it('should return correct disabled color, for theme version 3', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        disabled: true,
        isOutlined: false,
      })
    ).toMatchObject({
      borderColor: 'transparent',
    });
  });

  it('should return custom color, for theme version 3', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        selectedColor: 'purple',
        isOutlined: false,
      })
    ).toMatchObject({
      borderColor: 'transparent',
    });
  });

  it('should return theme color, for theme version 3', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      borderColor: 'transparent',
    });
  });

  it('should return custom color, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        selectedColor: 'purple',
        isOutlined: true,
      })
    ).toMatchObject({
      borderColor: 'purple',
    });
  });

  it('uses the tokenized outline color for disabled outlined chips', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        isOutlined: true,
      })
    ).toMatchObject({
      borderColor: theme.colors.outlineVariant,
    });
  });

  it('should return theme color, light mode, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      borderColor: LightTheme.colors.outlineVariant,
    });
  });

  it('should return theme color, dark mode, outlined mode', () => {
    expect(
      getChipColors({
        theme: DarkTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      borderColor: DarkTheme.colors.outlineVariant,
    });
  });

  it('should return theme background color, light mode, flat mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      borderColor: 'transparent',
    });
  });

  it('should return theme background color, dark mode, flat mode', () => {
    expect(
      getChipColors({
        theme: DarkTheme,
        isOutlined: false,
      })
    ).toMatchObject({
      borderColor: 'transparent',
    });
  });
});

describe('with reduce motion', () => {
  // The chip's container is the touchable's parent.
  const elevationTransitionDuration = () => {
    const { parent } = screen.getByTestId('chip');
    if (!parent) {
      throw new Error('Expected the touchable to be inside the container.');
    }
    return transitionOf(parent).transitionDuration;
  };

  it.each([
    { reduceMotion: 'off', rest: 150, pressed: 200 },
    { reduceMotion: 'on', rest: 0, pressed: 0 },
  ] as const)(
    'moves its elevation in $rest ms, and $pressed ms while pressed, when reduceMotion is "$reduceMotion"',
    async ({ reduceMotion, rest, pressed }) => {
      await render(
        <PaperProvider reduceMotion={reduceMotion}>
          <Chip elevated onPress={() => {}} testID="chip">
            Example Chip
          </Chip>
        </PaperProvider>
      );
      expect(elevationTransitionDuration()).toBe(rest);

      await fireEvent(screen.getByTestId('chip'), 'pressIn');
      expect(elevationTransitionDuration()).toBe(pressed);
    }
  );
});

describe('on Android', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // React Native 0.85 and older throw for a ripple color that isn't a number
  // once processed, as a `PlatformColor` from the dynamic themes isn't.
  it('gives a background with a PlatformColor the default ripple color on React Native 0.85', async () => {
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
      <Chip
        testID="chip"
        background={{
          color: PlatformColor('@android:color/system_accent1_600'),
        }}
        onPress={() => {}}
      >
        Example Chip
      </Chip>
    );

    expect(screen.getByTestId('chip')).toHaveProp(
      'nativeBackgroundAndroid',
      expect.objectContaining({
        type: 'RippleAndroid',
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
