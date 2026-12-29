import {
  Appearance,
  AccessibilityInfo,
  Platform,
  Text,
  View,
} from 'react-native';
import type { ColorSchemeName } from 'react-native';

import {
  beforeEach,
  describe,
  expect,
  it,
  jest as mockJest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';

import { useReduceMotion } from '../../theme/accessibility/ReduceMotionContext';
import { DarkTheme, DynamicLightTheme, LightTheme } from '../../theme/schemes';
import type { Theme, ThemeProp } from '../../theme/types';
import PaperProvider from '../PaperProvider';
import { useTheme, withTheme } from '../theming';

declare module 'react-native' {
  namespace Appearance {
    //@ts-ignore
    // eslint-disable-next-line jest/no-export
    export type AppearancePreferences = {
      colorScheme: ColorSchemeName;
    };
    // eslint-disable-next-line jest/no-export
    export const __internalListeners: Array<
      (options: { colorScheme: 'dark' }) => {}
    >;

    // eslint-disable-next-line jest/no-export
    export function removeChangeListener(): void;
  }
}

const getMockedAccessibilityInfo = () =>
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  AccessibilityInfo as typeof AccessibilityInfo & {
    removeEventListener(): void;
    __internalListeners: Array<(enabled: boolean) => void>;
  };

const mockAppearance = () => {
  mockJest.mock('react-native/Libraries/Utilities/Appearance', () => {
    const realApp = mockJest.requireActual<typeof Appearance>(
      'react-native/Libraries/Utilities/Appearance'
    );

    const listeners: Array<
      (options: { colorScheme: ColorSchemeName }) => void
    > = [];

    return {
      ...realApp,
      addChangeListener: mockJest.fn(
        (cb: (options: { colorScheme: ColorSchemeName }) => void) => {
          listeners.push(cb);
        }
      ),
      removeChangeListener: mockJest.fn(
        (cb: (options: { colorScheme: ColorSchemeName }) => void) => {
          listeners.push(cb);
        }
      ),
      getColorScheme: mockJest.fn(() => {
        return 'light';
      }),
      __internalListeners: listeners,
    };
  });
};

const mockAccessibilityInfo = () => {
  mockJest.mock(
    'react-native/Libraries/Components/AccessibilityInfo/AccessibilityInfo',
    () => {
      const realApp = mockJest.requireActual<{
        default: typeof AccessibilityInfo;
      }>(
        'react-native/Libraries/Components/AccessibilityInfo/AccessibilityInfo'
      );

      const listeners: Array<(enabled: boolean) => void> = [];
      return {
        __esModule: true,
        default: {
          realApp,
          addEventListener: mockJest.fn(
            (_event, cb: (enabled: boolean) => void) => {
              listeners.push(cb);
            }
          ),
          removeEventListener: mockJest.fn((cb: (enabled: boolean) => void) => {
            listeners.push(cb);
          }),
          isReduceMotionEnabled: mockJest.fn(() => Promise.resolve(undefined)),
          __internalListeners: listeners,
        },
      };
    }
  );
};

const FakeChild = () => {
  const theme = useTheme();
  // `theme` isn't a View prop. A spread skips the excess prop check, so the
  // tests can still read it back from the View.
  return <View testID="provider-child-view" {...{ theme }} />;
};

const ReduceMotionProbe = () => {
  const reduceMotion = useReduceMotion();
  return <Text>{`reduceMotion: ${reduceMotion}`}</Text>;
};

type ThemeReaderProps = {
  onTheme: (theme: Theme) => void;
};

const UseThemeReader = ({ onTheme }: ThemeReaderProps) => {
  onTheme(useTheme());
  return null;
};

const UseThemeOverridesReader = ({ onTheme }: ThemeReaderProps) => {
  onTheme(useTheme<Theme>({ colors: { secondary: 'blue' } }));
  return null;
};

const WithThemeReader = withTheme(
  ({ onTheme, theme }: ThemeReaderProps & { theme: Theme }) => {
    onTheme(theme);
    return null;
  }
);

const createProvider = (theme?: ThemeProp) => {
  return (
    <PaperProvider theme={theme} reduceMotion="off">
      <FakeChild />
    </PaperProvider>
  );
};

const defaultPlatform = Platform.OS;

describe('PaperProvider', () => {
  beforeEach(() => {
    mockJest.resetModules();
    Platform.OS = defaultPlatform;
  });

  it('handles theme change', async () => {
    mockAppearance();
    await render(createProvider());
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      LightTheme
    );
    await act(() => Appearance.__internalListeners[0]({ colorScheme: 'dark' }));
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      DarkTheme
    );
  });

  it.each([
    { label: 'without a theme', theme: undefined },
    { label: 'with a custom theme', theme: DarkTheme },
  ])(
    'follows the OS reduce-motion setting in "auto" mode $label',
    async ({ theme }) => {
      mockAppearance();
      mockAccessibilityInfo();

      await render(
        <PaperProvider theme={theme} reduceMotion="auto">
          <ReduceMotionProbe />
        </PaperProvider>
      );

      expect(AccessibilityInfo.addEventListener).toHaveBeenCalled();
      expect(screen.getByText('reduceMotion: false')).toBeOnTheScreen();

      await act(() =>
        getMockedAccessibilityInfo().__internalListeners[0](true)
      );
      expect(screen.getByText('reduceMotion: true')).toBeOnTheScreen();

      await act(() =>
        getMockedAccessibilityInfo().__internalListeners[0](false)
      );
      expect(screen.getByText('reduceMotion: false')).toBeOnTheScreen();
    }
  );

  it('follows the OS reduce-motion setting from its first answer when reduceMotion is not set', async () => {
    mockAppearance();
    mockAccessibilityInfo();
    mockJest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockResolvedValue(true);

    await render(
      <PaperProvider>
        <ReduceMotionProbe />
      </PaperProvider>
    );

    expect(await screen.findByText('reduceMotion: true')).toBeOnTheScreen();
  });

  it('exposes the resolved reduce-motion boolean via useReduceMotion to children', async () => {
    mockAppearance();
    mockAccessibilityInfo();

    const { rerender } = await render(
      <PaperProvider reduceMotion="on">
        <ReduceMotionProbe />
      </PaperProvider>
    );
    expect(screen.getByText('reduceMotion: true')).toBeOnTheScreen();

    await rerender(
      <PaperProvider reduceMotion="off">
        <ReduceMotionProbe />
      </PaperProvider>
    );
    expect(screen.getByText('reduceMotion: false')).toBeOnTheScreen();
  });

  it('removes the AccessibilityInfo listener when reduceMotion switches from "auto" to "off"', async () => {
    mockAppearance();
    mockAccessibilityInfo();

    const { rerender } = await render(
      <PaperProvider reduceMotion="auto">
        <FakeChild />
      </PaperProvider>
    );

    expect(AccessibilityInfo.addEventListener).toHaveBeenCalledTimes(1);
    expect(
      getMockedAccessibilityInfo().removeEventListener
    ).not.toHaveBeenCalled();

    await rerender(
      <PaperProvider reduceMotion="off">
        <FakeChild />
      </PaperProvider>
    );

    expect(
      getMockedAccessibilityInfo().removeEventListener
    ).toHaveBeenCalledTimes(1);
  });

  it('does not subscribe to AccessibilityInfo when reduceMotion is "off"', async () => {
    mockAppearance();
    mockAccessibilityInfo();
    await render(
      <PaperProvider theme={DarkTheme} reduceMotion="off">
        <ReduceMotionProbe />
      </PaperProvider>
    );

    expect(AccessibilityInfo.addEventListener).not.toHaveBeenCalled();
    expect(screen.getByText('reduceMotion: false')).toBeOnTheScreen();
  });

  it('reduces motion when reduceMotion is "on" without subscribing to AccessibilityInfo', async () => {
    mockAppearance();
    mockAccessibilityInfo();
    await render(
      <PaperProvider reduceMotion="on">
        <ReduceMotionProbe />
      </PaperProvider>
    );

    expect(AccessibilityInfo.addEventListener).not.toHaveBeenCalled();
    expect(screen.getByText('reduceMotion: true')).toBeOnTheScreen();
  });

  it('keeps the same theme object when the OS reduce-motion setting changes', async () => {
    mockAppearance();
    mockAccessibilityInfo();
    const onTheme = mockJest.fn<(theme: Theme) => void>();

    await render(
      <PaperProvider>
        <UseThemeReader onTheme={onTheme} />
      </PaperProvider>
    );
    const themeBefore = onTheme.mock.lastCall?.[0];

    await act(() => getMockedAccessibilityInfo().__internalListeners[0](true));

    expect(onTheme.mock.lastCall?.[0]).toBe(themeBefore);
  });

  it('DynamicLightTheme falls back to LightTheme on non-Android platforms', () => {
    Platform.OS = 'ios';
    expect(DynamicLightTheme.colors).toStrictEqual(LightTheme.colors);
  });

  it('should set Appearance listeners, if there is no theme', async () => {
    mockAppearance();
    await render(createProvider());

    expect(Appearance.addChangeListener).toHaveBeenCalled();
    await act(() => Appearance.__internalListeners[0]({ colorScheme: 'dark' }));
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      DarkTheme
    );
  });

  it('should not set Appearance listeners, if the theme is passed', async () => {
    mockAppearance();
    await render(createProvider(LightTheme));

    expect(Appearance.addChangeListener).not.toHaveBeenCalled();
    expect(Appearance.removeChangeListener).not.toHaveBeenCalled();
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      LightTheme
    );
  });

  it('uses default theme, if Appearance module is not defined', async () => {
    mockJest.mock('react-native/Libraries/Utilities/Appearance', () => {
      return null;
    });
    await render(createProvider());
    expect(Appearance).toEqual(null);
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      LightTheme
    );
  });

  it.each([
    {
      label: 'default theme',
      theme: LightTheme,
      colorScheme: 'light',
    },
    {
      label: 'dark theme',
      theme: DarkTheme,
      colorScheme: 'dark',
    },
  ] satisfies Array<{
    label: string;
    theme: ThemeProp;
    colorScheme: ColorSchemeName;
  }>)(
    'provides $label for $colorScheme color scheme',
    async ({ theme, colorScheme }) => {
      mockAppearance();
      mockJest.mocked(Appearance.getColorScheme).mockReturnValue(colorScheme);
      await render(createProvider());
      expect(
        // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
        screen.getByTestId('provider-child-view').props.theme
      ).toStrictEqual(theme);
    }
  );

  it('uses provided custom theme', async () => {
    mockAppearance();
    const customTheme: ThemeProp = {
      ...LightTheme,
      colors: {
        ...LightTheme.colors,
        primary: 'tomato',
      },
    };
    await render(createProvider(customTheme));
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
    expect(screen.getByTestId('provider-child-view').props.theme).toStrictEqual(
      customTheme
    );
  });

  it.each([
    {
      label: 'useTheme()',
      Reader: UseThemeReader,
      secondary: LightTheme.colors.secondary,
    },
    {
      label: 'useTheme(overrides)',
      Reader: UseThemeOverridesReader,
      secondary: 'blue',
    },
    {
      label: 'withTheme',
      Reader: WithThemeReader,
      secondary: LightTheme.colors.secondary,
    },
  ])(
    'drops prototype keys from a theme parsed from JSON, read with $label',
    async ({ Reader, secondary }) => {
      const theme: ThemeProp = JSON.parse(
        '{"__proto__": {"polluted": "yes"}, "colors": {"__proto__": {"polluted": "yes"}, "primary": "red"}}'
      );
      const onTheme = mockJest.fn<(theme: Theme) => void>();

      await render(
        <PaperProvider theme={theme} reduceMotion="off">
          <Reader onTheme={onTheme} />
        </PaperProvider>
      );

      expect(onTheme).toHaveBeenCalled();
      const [received] = onTheme.mock.calls[0];
      for (const value of [received, received.colors]) {
        expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
        expect(Object.prototype.hasOwnProperty.call(value, '__proto__')).toBe(
          false
        );
        expect(value).not.toHaveProperty('polluted');
      }
      expect(received.colors.primary).toBe('red');
      expect(received.colors.secondary).toBe(secondary);
      expect(received.colors.tertiary).toBe(LightTheme.colors.tertiary);
      expect(received.fonts).toEqual(LightTheme.fonts);
      expect({}).not.toHaveProperty('polluted');
    }
  );

  it('drops nested prototype keys from a theme parsed from JSON', async () => {
    const theme: ThemeProp = JSON.parse(
      '{"fonts": {"bodyMedium": {"__proto__": {"polluted": "yes"}, "fontSize": 20}}}'
    );
    const onTheme = mockJest.fn<(theme: Theme) => void>();

    await render(
      <PaperProvider theme={theme} reduceMotion="off">
        <UseThemeOverridesReader onTheme={onTheme} />
      </PaperProvider>
    );

    expect(onTheme).toHaveBeenCalled();
    const [received] = onTheme.mock.calls[0];
    const { bodyMedium } = received.fonts;
    expect(Object.getPrototypeOf(bodyMedium)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(bodyMedium, '__proto__')).toBe(
      false
    );
    expect(bodyMedium).not.toHaveProperty('polluted');
    expect(bodyMedium.fontSize).toBe(20);
    expect(received.colors.secondary).toBe('blue');
  });

  it.each([
    { label: 'useTheme()', Reader: UseThemeReader },
    { label: 'useTheme(overrides)', Reader: UseThemeOverridesReader },
  ])(
    'drops prototype keys from a theme color shaped like a PlatformColor, read with $label',
    async ({ Reader }) => {
      const theme: ThemeProp = JSON.parse(
        '{"colors": {"primary": {"semantic": ["label"], "__proto__": {"polluted": "yes"}}}}'
      );
      const onTheme = mockJest.fn<(theme: Theme) => void>();

      await render(
        <PaperProvider theme={theme} reduceMotion="off">
          <Reader onTheme={onTheme} />
        </PaperProvider>
      );

      expect(onTheme).toHaveBeenCalled();
      const [received] = onTheme.mock.calls[0];
      const { primary } = received.colors;
      expect(Object.getPrototypeOf(primary)).toBe(Object.prototype);
      expect(Object.prototype.hasOwnProperty.call(primary, '__proto__')).toBe(
        false
      );
      expect(primary).not.toHaveProperty('polluted');
      expect(primary).toEqual({ semantic: ['label'] });
    }
  );
});
