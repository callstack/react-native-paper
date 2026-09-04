import {
  DynamicColorIOS,
  Platform,
  PlatformColor,
  Pressable,
  type ColorValue,
} from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { userEvent } from '@testing-library/react-native';
import {
  getAnimatedStyle,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import PaperProvider from '../../core/PaperProvider';
import { render, screen, transitionOf } from '../../test-utils';
import { DarkTheme, LightTheme } from '../../theme/schemes';
import type { Elevation, Theme } from '../../theme/types';
import Banner from '../Banner';
import Button from '../Button/Button';
import Chip from '../Chip/Chip';
import Menu from '../Menu/Menu';
import Surface from '../Surface';

const SPOT_SHADOW_OPACITY = 0.19;
const AMBIENT_SHADOW_OPACITY = 0.039;

const AnimatedSurface = () => {
  const opacity = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <>
      <Pressable
        testID="animate-surface"
        onPress={() => {
          opacity.value = 1;
        }}
      />
      <Surface testID="animated-surface" style={animatedStyle}>
        {null}
      </Surface>
    </>
  );
};

const AnimatedVisualSurface = () => {
  const borderRadius = useSharedValue(4);

  return (
    <>
      <Pressable
        testID="animate-visual-props"
        onPress={() => {
          borderRadius.value = 8;
        }}
      />
      <Surface
        mode="flat"
        testID="animated-visual-surface"
        backgroundColor="red"
        borderRadius={borderRadius}
      >
        {null}
      </Surface>
    </>
  );
};

// The Android dynamic theme picks its colors when it loads, and Jest loads the
// fallback of the other platforms, so load it as on Android 14.
const loadAndroidDynamicTheme = (
  scheme: 'DynamicLightTheme' | 'DynamicDarkTheme'
) => {
  let theme: Theme = LightTheme;
  jest.isolateModules(() => {
    const {
      Platform: AndroidPlatform,
    }: typeof import('react-native') = require('react-native');
    jest.replaceProperty(AndroidPlatform, 'OS', 'android');
    jest.spyOn(AndroidPlatform, 'Version', 'get').mockReturnValue(34);
    const schemes: typeof import('../../theme/schemes/DynamicTheme.android') = require('../../theme/schemes/DynamicTheme.android');
    theme = schemes[scheme];
  });
  return theme;
};

const SharedElevationSurface = () => {
  const elevation = useSharedValue<Elevation>(0);

  return (
    <>
      <Pressable
        testID="raise-surface"
        onPress={() => {
          elevation.value = 2;
        }}
      />
      <Surface testID="shared-elevation-surface" elevation={elevation}>
        {null}
      </Surface>
    </>
  );
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Surface', () => {
  it('updates styles when a Reanimated shared value changes', async () => {
    await render(<AnimatedSurface />);

    const surface = screen.getByTestId('animated-surface');
    expect(getAnimatedStyle(surface)).toMatchObject({ opacity: 0 });

    await userEvent.press(screen.getByTestId('animate-surface'));
    await jest.runAllTimersAsync();

    expect(getAnimatedStyle(surface)).toMatchObject({ opacity: 1 });
  });

  describe('with reduce motion', () => {
    it.each([
      { reduceMotion: 'off', duration: 150 },
      { reduceMotion: 'on', duration: 0 },
    ] as const)(
      'transitions its background and elevation in $duration ms when reduceMotion is "$reduceMotion"',
      async ({ reduceMotion, duration }) => {
        await render(
          <PaperProvider reduceMotion={reduceMotion}>
            <Surface testID="surface-test">{null}</Surface>
          </PaperProvider>
        );

        expect(
          getAnimatedStyle(screen.getByTestId('surface-test'))
        ).toMatchObject({ transitionDuration: duration });
      }
    );
  });

  describe('on iOS', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'ios');
    });

    it('should render Surface with appropriate bg color but without shadow, if mode is set to "flat"', async () => {
      await render(
        <Surface mode="flat" elevation={5} testID={'surface-test'}>
          {null}
        </Surface>
      );

      // @ts-expect-error
      expect(screen.getByTestId('surface-test')).not.toHaveStyle({
        shadowOpacity: expect.any(Number),
      });
      expect(screen.getByTestId('surface-test')).toHaveStyle({
        backgroundColor: LightTheme.colors.surfaceContainerHighest,
      });
    });

    it('should render a spot shadow if mode is elevated', async () => {
      await render(
        <Surface elevation={5} testID={'surface-test'}>
          {null}
        </Surface>
      );

      expect(screen.getByTestId('surface-test')).toHaveStyle({
        shadowOpacity: SPOT_SHADOW_OPACITY,
      });
    });

    it('applies background and shape props in flat mode', async () => {
      const backgroundColor = 'rgba(1, 2, 3, 0.5)';
      await render(
        <Surface
          mode="flat"
          testID="surface-test"
          backgroundColor={backgroundColor}
          borderRadius={4}
          borderTopLeftRadius={8}
        >
          {null}
        </Surface>
      );

      expect(screen.getByTestId('surface-test')).toHaveStyle({
        backgroundColor,
        borderRadius: 4,
        borderTopLeftRadius: 8,
      });
    });

    it('updates the animated corner radius', async () => {
      await render(<AnimatedVisualSurface />);

      const surface = screen.getByTestId('animated-visual-surface');

      expect(getAnimatedStyle(surface)).toMatchObject({
        borderRadius: 4,
      });

      await userEvent.press(screen.getByTestId('animate-visual-props'));
      await jest.runAllTimersAsync();

      expect(getAnimatedStyle(surface)).toMatchObject({
        borderRadius: 8,
      });
    });

    it('does not transition a DynamicColorIOS background', async () => {
      await render(
        <Surface
          testID="surface-test"
          backgroundColor={DynamicColorIOS({ light: 'white', dark: 'black' })}
        >
          {null}
        </Surface>
      );

      expect(
        getAnimatedStyle(screen.getByTestId('surface-test'))
      ).toMatchObject({
        transitionProperty: expect.not.arrayContaining(['backgroundColor']),
      });
    });
  });

  describe('on Android', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android');
    });

    it('should render Surface with appropriate bg color but without shadow, if mode is set to "flat"', async () => {
      await render(
        <Surface mode="flat" elevation={5} testID="surface-container">
          {null}
        </Surface>
      );

      // @ts-expect-error
      expect(screen.getByTestId('surface-container')).not.toHaveStyle({
        elevation: expect.any(Number),
      });
      expect(screen.getByTestId('surface-container')).toHaveStyle({
        backgroundColor: LightTheme.colors.surfaceContainerHighest,
      });
    });

    it('should render the dp value for the elevation level, if mode is elevated', async () => {
      await render(
        <Surface elevation={5} testID="surface-container">
          {null}
        </Surface>
      );

      expect(screen.getByTestId('surface-container')).toHaveStyle({
        elevation: 12,
      });
    });

    it('updates shared elevation without rerendering the Surface', async () => {
      await render(<SharedElevationSurface />);
      const surface = screen.getByTestId('shared-elevation-surface');

      expect(getAnimatedStyle(surface)).toMatchObject({
        backgroundColor: LightTheme.colors.elevation.level0,
        elevation: 0,
      });

      await userEvent.press(screen.getByTestId('raise-surface'));
      await jest.runAllTimersAsync();

      expect(getAnimatedStyle(surface)).toMatchObject({
        backgroundColor: LightTheme.colors.elevation.level2,
        elevation: 3,
      });
    });

    it('does not transition a PlatformColor background', async () => {
      await render(
        <Surface
          testID="surface-container"
          backgroundColor={PlatformColor('systemBlue')}
        >
          {null}
        </Surface>
      );

      expect(
        getAnimatedStyle(screen.getByTestId('surface-container'))
      ).toMatchObject({
        transitionProperty: expect.not.arrayContaining(['backgroundColor']),
      });
    });

    describe('when the background changes', () => {
      const surfaceWith = (backgroundColor: ColorValue) => (
        <Surface testID="surface-container" backgroundColor={backgroundColor}>
          {null}
        </Surface>
      );
      const transitionedProperties = () =>
        transitionOf(screen.getByTestId('surface-container'))
          .transitionProperty;

      it('changes a PlatformColor background to a string one at once, then transitions the next change', async () => {
        await render(surfaceWith(PlatformColor('systemBlue')));

        await screen.rerender(surfaceWith('red'));
        expect(transitionedProperties()).not.toContain('backgroundColor');

        await screen.rerender(surfaceWith('blue'));
        expect(transitionedProperties()).toContain('backgroundColor');
      });

      it('changes a string background to a PlatformColor at once', async () => {
        await render(surfaceWith('red'));

        await screen.rerender(surfaceWith(PlatformColor('systemBlue')));
        expect(transitionedProperties()).not.toContain('backgroundColor');
      });

      it('transitions a string background to another string', async () => {
        await render(surfaceWith('red'));

        await screen.rerender(surfaceWith('blue'));
        expect(transitionedProperties()).toContain('backgroundColor');
      });
    });

    describe('when the theme switches from DynamicLightTheme to LightTheme', () => {
      let DynamicLightTheme: Theme;

      beforeEach(() => {
        DynamicLightTheme = loadAndroidDynamicTheme('DynamicLightTheme');
      });

      it('changes the background of a selected, elevated Chip at once', async () => {
        const chipWith = (theme: Theme) => (
          <PaperProvider theme={theme}>
            <Chip selected elevated onPress={() => {}} testID="chip">
              Europe
            </Chip>
          </PaperProvider>
        );

        await render(chipWith(DynamicLightTheme));

        await screen.rerender(chipWith(LightTheme));
        // The chip's container is the touchable's parent.
        const chipSurface = screen.getByTestId('chip').parent;
        expect(chipSurface).toHaveStyle({
          backgroundColor: LightTheme.colors.secondaryContainer,
        });
        expect(transitionOf(chipSurface).transitionProperty).not.toContain(
          'backgroundColor'
        );
      });

      it('changes the background of a visible Menu and a Banner at once', async () => {
        const menuAndBannerWith = (theme: Theme) => (
          <PaperProvider theme={theme}>
            <Banner visible testID="banner">
              Text
            </Banner>
            <Menu
              visible
              onDismiss={() => {}}
              anchor={<Button mode="outlined">Open menu</Button>}
              testID="menu"
            >
              <Menu.Item onPress={() => {}} title="Undo" />
            </Menu>
          </PaperProvider>
        );

        await render(menuAndBannerWith(DynamicLightTheme));

        await screen.rerender(menuAndBannerWith(LightTheme));
        const menu = screen.getByTestId('menu');
        const banner = screen.getByTestId('banner');
        expect(menu).toHaveStyle({
          backgroundColor: LightTheme.colors.surfaceContainer,
        });
        expect(transitionOf(menu).transitionProperty).not.toContain(
          'backgroundColor'
        );
        expect(banner).toHaveStyle({
          backgroundColor: LightTheme.colors.surfaceContainerLow,
        });
        expect(transitionOf(banner).transitionProperty).not.toContain(
          'backgroundColor'
        );
      });
    });

    describe('when the theme switches from DynamicDarkTheme to DarkTheme', () => {
      let DynamicDarkTheme: Theme;

      beforeEach(() => {
        DynamicDarkTheme = loadAndroidDynamicTheme('DynamicDarkTheme');
      });

      it('changes the background of a visible Banner at once', async () => {
        const bannerWith = (theme: Theme) => (
          <PaperProvider theme={theme}>
            <Banner visible testID="banner">
              Text
            </Banner>
          </PaperProvider>
        );

        await render(bannerWith(DynamicDarkTheme));

        await screen.rerender(bannerWith(DarkTheme));
        const banner = screen.getByTestId('banner');
        expect(banner).toHaveStyle({
          backgroundColor: DarkTheme.colors.surfaceContainerLow,
        });
        expect(transitionOf(banner).transitionProperty).not.toContain(
          'backgroundColor'
        );
      });
    });
  });

  describe('on Web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('should render both shadows in one box shadow, if mode is elevated', async () => {
      await render(
        <Surface elevation={5} testID="surface-container">
          {null}
        </Surface>
      );

      expect(screen.getByTestId('surface-container')).toHaveStyle({
        boxShadow:
          `0px 6.75px 19.22px rgba(0, 0, 0, ${SPOT_SHADOW_OPACITY}), ` +
          `0px 0px 6px rgba(0, 0, 0, ${AMBIENT_SHADOW_OPACITY})`,
      });
    });
  });
});
