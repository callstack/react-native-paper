import {
  Platform,
  PlatformColor,
  Pressable,
  processColor,
  Text,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, userEvent } from '@testing-library/react-native';
import color from 'color';

import { LocaleProvider } from '../../core/locale';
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

const onSurfaceAt = (theme: typeof LightTheme, alpha: number) =>
  color(String(theme.colors.onSurface)).alpha(alpha).rgb().string();

describe('keyboard focus fill (web)', () => {
  const original = Platform.OS;
  beforeEach(() => {
    Platform.OS = 'web';
  });
  afterEach(() => {
    Platform.OS = original;
  });

  const { focusedColor } = getChipColors({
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
      backgroundColor: focusedColor,
    });

    await fireEvent(screen.getByTestId('chip'), 'blur');
    expect(screen.getByTestId('chip')).not.toHaveStyle({
      backgroundColor: focusedColor,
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
      backgroundColor: focusedColor,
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
      backgroundColor: focusedColor,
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

it('prefers icon over avatar when both are specified', async () => {
  await render(
    <Chip icon="information" avatar={<Avatar.Text label="XD" size={24} />}>
      Example Chip
    </Chip>
  );

  expect(screen.queryByLabelText('XD')).not.toBeOnTheScreen();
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

describe('close icon button', () => {
  it('is not rendered without onClose', async () => {
    await render(<Chip onPress={() => {}}>Example</Chip>);

    expect(screen.queryByLabelText('Close')).not.toBeOnTheScreen();
  });

  it('calls onClose on a chip without onPress', async () => {
    const onClose = jest.fn();
    await render(<Chip onClose={onClose}>Example</Chip>);

    await userEvent.press(screen.getByLabelText('Close'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables the close button of a disabled chip', async () => {
    const onClose = jest.fn();
    const onPress = jest.fn();
    await render(
      <Chip disabled onPress={onPress} onClose={onClose}>
        Example
      </Chip>
    );

    const closeButton = screen.getByLabelText('Close');
    expect(closeButton).toBeDisabled();

    await userEvent.press(closeButton);

    expect(onClose).not.toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('trailing icon', () => {
  it('calls onTrailingIconPress when the trailing icon is pressed', async () => {
    const onPress = jest.fn();
    const onTrailingIconPress = jest.fn();
    await render(
      <Chip
        onPress={onPress}
        trailingIcon="menu-down"
        onTrailingIconPress={onTrailingIconPress}
        trailingIconAccessibilityLabel="Sort options"
      >
        Sort
      </Chip>
    );

    await userEvent.press(screen.getByRole('button', { name: 'Sort options' }));

    expect(onTrailingIconPress).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('labels the trailing icon button "More options" by default', async () => {
    await render(
      <Chip trailingIcon="menu-down" onTrailingIconPress={() => {}}>
        Sort
      </Chip>
    );

    expect(
      screen.getByRole('button', { name: 'More options' })
    ).toBeOnTheScreen();
  });

  it('disables the trailing icon button of a disabled chip', async () => {
    const onTrailingIconPress = jest.fn();
    await render(
      <Chip
        disabled
        trailingIcon="menu-down"
        onTrailingIconPress={onTrailingIconPress}
      >
        Sort
      </Chip>
    );

    const trailingButton = screen.getByLabelText('More options');
    expect(trailingButton).toBeDisabled();

    await userEvent.press(trailingButton);

    expect(onTrailingIconPress).not.toHaveBeenCalled();
  });

  it('prefers trailingIcon over the close icon when both trailingIcon and onClose are specified', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const onClose = jest.fn();
    const onTrailingIconPress = jest.fn();
    await render(
      <Chip
        onClose={onClose}
        trailingIcon="menu-down"
        onTrailingIconPress={onTrailingIconPress}
      >
        Sort
      </Chip>
    );

    expect(screen.queryByLabelText('Close')).not.toBeOnTheScreen();

    await userEvent.press(screen.getByLabelText('More options'));

    expect(onTrailingIconPress).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('both `trailingIcon` and `onClose`')
    );
    warn.mockRestore();
  });

  it('renders a trailing icon without a handler as a decorative view', async () => {
    await render(
      <Chip
        onPress={() => {}}
        trailingIcon="menu-down"
        trailingIconTestID="chip-trailing"
      >
        Sort
      </Chip>
    );

    expect(screen.queryByLabelText('More options')).not.toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(
      screen.getByTestId('chip-trailing', { includeHiddenElements: true })
    ).not.toBeVisible();
  });

  it('lets touches through a decorative trailing icon to the chip body', async () => {
    await render(
      <Chip
        onPress={() => {}}
        trailingIcon="menu-down"
        trailingIconTestID="chip-trailing"
      >
        Sort
      </Chip>
    );

    expect(
      screen.getByTestId('chip-trailing', { includeHiddenElements: true })
    ).toHaveStyle({ pointerEvents: 'none' });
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
    end: 0,
    top: 0,
  });
});

const parentOf = (testID: string) => {
  const { parent } = screen.getByTestId(testID);

  if (!parent) {
    throw new Error(`Expected ${testID} to have a parent.`);
  }

  return parent;
};

describe('close button hitSlop', () => {
  const renderRemovable = () =>
    render(
      <Chip onClose={() => {}} closeIconTestID="chip-close">
        Removable chip
      </Chip>
    );

  it('is vertical only until the close button is laid out', async () => {
    await renderRemovable();

    expect(screen.getByTestId('chip-close')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
    });
  });

  it.each([
    { edge: 'end', x: 120, side: 'right' },
    { edge: 'start', x: 1, side: 'left' },
  ])('extends past the $edge edge once laid out', async ({ x, side }) => {
    await renderRemovable();

    await fireEvent(parentOf('chip-close'), 'layout', {
      nativeEvent: { layout: { x, y: 0, width: 32, height: 32 } },
    });

    expect(screen.getByTestId('chip-close')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
      [side]: 8,
    });
  });
});

describe('direction', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lays the chip out in the Paper direction on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    await render(
      <LocaleProvider direction="rtl">
        <Chip testID="chip">Example</Chip>
      </LocaleProvider>
    );

    expect(parentOf('chip')).toHaveProp('dir', 'rtl');
  });

  it('puts the close button slop on the outer side on web when the direction changes', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    const removable = (direction: 'ltr' | 'rtl') => (
      <LocaleProvider direction={direction}>
        <Chip onClose={() => {}} closeIconTestID="close">
          Example
        </Chip>
      </LocaleProvider>
    );

    await render(removable('ltr'));

    expect(screen.getByTestId('close')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
      right: 8,
    });

    // No layout event: react-native-web sends none when the close button
    // moves to the other edge without resizing.
    await screen.rerender(removable('rtl'));

    expect(screen.getByTestId('close')).toHaveProp('hitSlop', {
      top: 8,
      bottom: 8,
      left: 8,
    });
  });

  it('does not mirror for the locale direction on native', async () => {
    await render(
      <LocaleProvider direction="rtl">
        <Chip onClose={() => {}} closeIconTestID="close">
          Example
        </Chip>
      </LocaleProvider>
    );

    expect(parentOf('close')).toHaveStyle({ end: 0 });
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

it('keeps the trailing touch target a 32dp circle in a taller chip', async () => {
  await render(
    <Chip
      onClose={() => {}}
      closeIconTestID="chip-close"
      textStyle={{ paddingVertical: 20 }}
    >
      Tall chip
    </Chip>
  );

  expect(screen.getByTestId('chip-close')).toHaveStyle({
    height: 32,
    borderRadius: 16,
  });
  expect(screen.getByTestId('chip-close').parent).toHaveStyle({
    width: 32,
    justifyContent: 'center',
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

  it('uses onSurface at 12% for disabled filled chips', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        isOutlined: false,
      })
    ).toMatchObject({
      backgroundColor: onSurfaceAt(theme, 0.12),
    });
  });

  it('ignores a custom backgroundColor on a disabled chip', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        isOutlined: false,
        customBackgroundColor: 'tomato',
      })
    ).toMatchObject({
      backgroundColor: onSurfaceAt(theme, 0.12),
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
      backgroundColor: onSurfaceAt(theme, 0.12),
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

describe('getChipColors - ripple and focus colors', () => {
  it.each<[string, boolean, 'onSurfaceVariant' | 'onSecondaryContainer']>([
    ['unselected', false, 'onSurfaceVariant'],
    ['selected', true, 'onSecondaryContainer'],
  ])('follow the content color of an %s chip', (_, selected, role) => {
    const colors = getChipColors({
      theme: LightTheme,
      isOutlined: true,
      selected,
    });

    // The ripple is opaque: `TouchableRipple` applies the pressed opacity.
    expect(colors.rippleColor).toBe(LightTheme.colors[role]);
    expect(colors.focusedColor).toBe(
      color(String(LightTheme.colors[role]))
        .alpha(stateOpacity.focused)
        .rgb()
        .string()
    );
  });

  it('follows a custom selectedColor', () => {
    expect(
      getChipColors({
        theme: LightTheme,
        isOutlined: true,
        selectedColor: 'rgb(255, 0, 0)',
      })
    ).toMatchObject({
      rippleColor: 'rgb(255, 0, 0)',
      focusedColor: 'rgba(255, 0, 0, 0.1)',
    });
  });

  it('falls back to the default theme color for a PlatformColor', () => {
    const theme = {
      ...LightTheme,
      colors: {
        ...LightTheme.colors,
        onSurface: PlatformColor('label'),
        onSurfaceVariant: PlatformColor('label'),
      },
    };

    expect(
      getChipColors({ theme, isOutlined: true, disabled: true, selected: true })
    ).toMatchObject({
      backgroundColor: onSurfaceAt(LightTheme, 0.12),
    });
    expect(getChipColors({ theme, isOutlined: true })).toMatchObject({
      focusedColor: color(String(LightTheme.colors.onSurfaceVariant))
        .alpha(stateOpacity.focused)
        .rgb()
        .string(),
    });
  });
});

describe('getChipColors - selected avatar', () => {
  it.each([
    ['light', LightTheme],
    ['dark', DarkTheme],
  ])(
    'replaces the avatar with onSecondary on onSecondaryContainer in the %s theme',
    (_, theme) => {
      [false, true].forEach((disabled) => {
        expect(
          getChipColors({ theme, isOutlined: true, selected: true, disabled })
        ).toMatchObject({
          avatarSelectedBackgroundColor: theme.colors.onSecondaryContainer,
          avatarSelectedCheckColor: theme.colors.onSecondary,
        });
      });
    }
  );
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

  it('uses onSurface at 12% for the outline of disabled outlined chips', () => {
    const theme = LightTheme;

    expect(
      getChipColors({
        theme,
        disabled: true,
        isOutlined: true,
      })
    ).toMatchObject({
      borderColor: onSurfaceAt(theme, 0.12),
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
    { reduceMotion: 'off', duration: 150 },
    { reduceMotion: 'on', duration: 0 },
  ] as const)(
    'moves its elevation in $duration ms when reduceMotion is "$reduceMotion"',
    async ({ reduceMotion, duration }) => {
      await render(
        <PaperProvider reduceMotion={reduceMotion}>
          <Chip elevated onPress={() => {}} testID="chip">
            Example Chip
          </Chip>
        </PaperProvider>
      );
      expect(elevationTransitionDuration()).toBe(duration);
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
