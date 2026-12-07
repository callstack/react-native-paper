import { Platform, PlatformColor, Pressable, processColor } from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, userEvent } from '@testing-library/react-native';
import color from 'color';

import PaperProvider from '../../core/PaperProvider';
import { render, screen, transitionOf } from '../../test-utils';
import { DarkTheme, LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import Chip from '../Chip/Chip';
import { getChipColors } from '../Chip/helpers';
import TouchableRipple from '../TouchableRipple/TouchableRipple.native';

const stateOpacity = tokens.md.sys.state.opacity;

it('renders chip with onPress', async () => {
  const tree = (
    await render(<Chip onPress={() => {}}>Example Chip</Chip>)
  ).toJSON();

  expect(tree).toMatchSnapshot();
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

it('does not mark a chip without a touch handler as disabled', async () => {
  await render(<Chip testID="plain-chip">Plain chip</Chip>);

  expect(screen.getByTestId('plain-chip')).not.toBeDisabled();
});

it('does not announce a chip without a touch handler as a button', async () => {
  const onWrapPress = jest.fn<(e: GestureResponderEvent) => void>();
  await render(
    <Pressable onPress={onWrapPress}>
      <Chip>Info</Chip>
    </Pressable>
  );

  expect(screen.queryByRole('button')).not.toBeOnTheScreen();

  await userEvent.press(screen.getByText('Info'));

  expect(onWrapPress).toHaveBeenCalledTimes(1);
});

// With no handler the chip renders a plain view and is no longer a button. iOS
// and Android still report a selection whatever the role, so it stays.
it('still reports the selection of a selected chip without a touch handler', async () => {
  await render(
    <Chip selected testID="plain-selected-chip">
      Info
    </Chip>
  );

  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  expect(screen.getByTestId('plain-selected-chip')).toBeSelected();
});

it('reports the selected state of a chip with a touch handler', async () => {
  await render(
    <Chip selected onPress={() => {}}>
      Selected chip
    </Chip>
  );

  expect(screen.getByRole('button', { selected: true })).toBeOnTheScreen();
});

it('renders disabled chip when the disabled prop is passed', async () => {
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
      textColor: LightTheme.colors.onSecondaryContainer,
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
      iconColor: LightTheme.colors.onSecondaryContainer,
    });
  });

  it('should return correct theme color, for theme version 3, outlined mode', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
      })
    ).toMatchObject({
      iconColor: LightTheme.colors.onSurfaceVariant,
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
      backgroundColor: LightTheme.colors.secondaryContainer,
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
      borderColor: color('purple').alpha(0.29).rgb().string(),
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

describe('close affordance', () => {
  it('is not rendered without onClose', async () => {
    await render(<Chip onPress={() => {}}>Example</Chip>);

    expect(screen.queryByLabelText('Close')).not.toBeOnTheScreen();
  });
});

describe('hitSlop', () => {
  it('expands a pressable chip to a 48dp tall target', async () => {
    await render(
      <Chip onPress={() => {}} testID="chip">
        Example
      </Chip>
    );

    expect(screen.getByTestId('chip')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
      left: 0,
      right: 0,
    });
  });

  it.each([
    { when: 'it has no touch handler', props: {} },
    { when: 'it only has onClose', props: { onClose: () => {} } },
    { when: 'it is disabled', props: { onPress: () => {}, disabled: true } },
  ])('adds no slop to the chip body when $when', async ({ props }) => {
    await render(
      <Chip {...props} testID="chip">
        Example
      </Chip>
    );

    expect(screen.getByTestId('chip')).not.toHaveProp('hitSlop');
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

  it('forwards aria-checked and accessibilityState to the interactive node', async () => {
    await render(
      <Chip
        selected
        role="checkbox"
        aria-checked={true}
        accessibilityState={{ checked: true }}
        testID="chip"
      >
        Checked Chip
      </Chip>
    );

    expect(screen.getByRole('checkbox', { checked: true })).toBeOnTheScreen();
  });

  it('derives aria-checked from accessibilityState.checked when aria-checked is omitted', async () => {
    await render(
      <Chip role="radio" accessibilityState={{ checked: false }} testID="chip">
        Unchecked Chip
      </Chip>
    );

    expect(screen.getByRole('radio', { checked: false })).toBeOnTheScreen();
  });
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
