import { Platform, PlatformColor } from 'react-native';

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import color from 'color';

import { DarkTheme, LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import {
  getAndroidRippleBackground,
  getAndroidRippleColor,
  getTouchableRippleColors,
  getWebStateLayerColor,
  multiplyAlpha,
} from '../TouchableRipple/utils';

const stateOpacity = tokens.md.sys.state.opacity;
const platformColor = PlatformColor('@android:color/system_accent1_600');

const withAlpha = (value: string, alpha: number) =>
  color(value).alpha(alpha).rgb().string();

const setReactNativeMinor = (minor: number) => {
  const constants = Platform.constants;
  jest.spyOn(Platform, 'constants', 'get').mockReturnValue({
    ...constants,
    reactNativeVersion: { major: 0, minor, patch: 0, prerelease: undefined },
  });
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('getTouchableRippleColors', () => {
  it("defaults the ripple to the theme's opaque onSurface", () => {
    expect(
      getTouchableRippleColors({ theme: LightTheme }).calculatedRippleColor
    ).toBe(LightTheme.colors.onSurface);
  });

  it('draws the iOS highlight in the ripple color at the pressed opacity', () => {
    expect(
      getTouchableRippleColors({ theme: LightTheme, rippleColor: 'red' })
    ).toMatchObject({
      calculatedUnderlayColor: 'red',
      calculatedUnderlayOpacity: stateOpacity.pressed,
    });
  });

  it('draws an underlayColor as it is', () => {
    expect(
      getTouchableRippleColors({
        theme: LightTheme,
        rippleColor: 'red',
        underlayColor: '#00000020',
      })
    ).toMatchObject({
      calculatedUnderlayColor: '#00000020',
      calculatedUnderlayOpacity: 1,
    });
  });
});

describe('multiplyAlpha', () => {
  it('sets an opaque color to the given alpha', () => {
    expect(multiplyAlpha('#123456', stateOpacity.pressed)).toBe(
      withAlpha('#123456', stateOpacity.pressed)
    );
  });

  it("multiplies into the color's own alpha", () => {
    expect(multiplyAlpha('rgba(0, 0, 0, 0.5)', 0.1)).toBe(
      withAlpha('#000000', 0.05)
    );
  });

  it('keeps a transparent color transparent', () => {
    expect(multiplyAlpha('transparent', stateOpacity.pressed)).toBe(
      withAlpha('#000000', 0)
    );
  });

  it('returns undefined for a color it cannot parse', () => {
    expect(multiplyAlpha(platformColor, 0.1)).toBeUndefined();
    expect(multiplyAlpha('var(--x)', 0.1)).toBeUndefined();
  });
});

describe('getWebStateLayerColor', () => {
  it('applies the opacity to the ripple color', () => {
    expect(
      getWebStateLayerColor({
        theme: LightTheme,
        rippleColor: '#123456',
        opacity: stateOpacity.hovered,
      })
    ).toBe(withAlpha('#123456', stateOpacity.hovered));
  });

  it('falls back to onSurface for a string it cannot parse', () => {
    expect(
      getWebStateLayerColor({
        theme: LightTheme,
        rippleColor: 'var(--x)',
        opacity: stateOpacity.pressed,
      })
    ).toBe(
      withAlpha(String(LightTheme.colors.onSurface), stateOpacity.pressed)
    );
  });

  it.each([
    ['light', LightTheme],
    ['dark', DarkTheme],
  ])(
    "falls back to the default %s theme's onSurface when the theme's is a CSS variable too",
    (_, theme) => {
      expect(
        getWebStateLayerColor({
          theme: {
            ...theme,
            colors: { ...theme.colors, onSurface: 'var(--on-surface)' },
          },
          rippleColor: 'var(--on-surface)',
          opacity: stateOpacity.pressed,
        })
      ).toBe(withAlpha(String(theme.colors.onSurface), stateOpacity.pressed));
    }
  );
});

describe('getAndroidRippleColor', () => {
  // React Native's own types allow `alpha: null`, which it treats as unset.
  it('takes a null alpha as the pressed alpha', () => {
    setReactNativeMinor(86);

    expect(
      getAndroidRippleColor({
        theme: LightTheme,
        rippleColor: '#123456',
        alpha: null,
      })
    ).toEqual({ color: '#123456', alpha: stateOpacity.pressed });
  });

  it('passes the color as it is with the pressed alpha on React Native 0.86', () => {
    setReactNativeMinor(86);

    expect(
      getAndroidRippleColor({ theme: LightTheme, rippleColor: platformColor })
    ).toEqual({ color: platformColor, alpha: stateOpacity.pressed });
  });

  it('puts the pressed opacity into a string color on React Native 0.85', () => {
    setReactNativeMinor(85);

    expect(
      getAndroidRippleColor({ theme: LightTheme, rippleColor: '#123456' })
    ).toEqual({ color: withAlpha('#123456', stateOpacity.pressed) });
  });

  it.each([
    ['light', LightTheme],
    ['dark', DarkTheme],
  ])(
    "swaps a PlatformColor for the default %s theme's onSurface on React Native 0.85",
    (_, theme) => {
      setReactNativeMinor(85);

      expect(
        getAndroidRippleColor({ theme, rippleColor: platformColor })
      ).toEqual({
        color: withAlpha(String(theme.colors.onSurface), stateOpacity.pressed),
      });
    }
  );

  it('uses the static onSurface, not the dynamic theme one, on React Native 0.85', () => {
    setReactNativeMinor(85);
    const dynamicTheme = {
      ...LightTheme,
      colors: { ...LightTheme.colors, onSurface: platformColor },
    };

    expect(
      getAndroidRippleColor({
        theme: dynamicTheme,
        rippleColor: dynamicTheme.colors.onSurface,
      })
    ).toEqual({
      color: withAlpha(
        String(LightTheme.colors.onSurface),
        stateOpacity.pressed
      ),
    });
  });
});

// Android 12 and 13 apply the ripple's alpha twice, so it's passed as its
// square root there.
describe('getAndroidRippleColor on Android 12 and 13', () => {
  const setAndroidVersion = (version: number) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version);
  };
  const unsquared = (value: string, alpha: number) =>
    withAlpha(value, Math.sqrt(alpha));

  it.each([31, 32, 33])(
    'passes the root of the pressed alpha with a PlatformColor on API %i',
    (version) => {
      setReactNativeMinor(86);
      setAndroidVersion(version);

      expect(
        getAndroidRippleColor({ theme: LightTheme, rippleColor: platformColor })
      ).toEqual({
        color: platformColor,
        alpha: Math.sqrt(stateOpacity.pressed),
      });
    }
  );

  it.each([30, 34, 36])(
    'passes the pressed alpha as it is on API %i',
    (version) => {
      setReactNativeMinor(86);
      setAndroidVersion(version);

      expect(
        getAndroidRippleColor({ theme: LightTheme, rippleColor: '#123456' })
      ).toEqual({ color: '#123456', alpha: stateOpacity.pressed });
    }
  );

  it("puts the root of a string color's whole alpha into the color", () => {
    setReactNativeMinor(86);
    setAndroidVersion(33);

    expect(
      getAndroidRippleColor({
        theme: LightTheme,
        rippleColor: 'rgba(18, 52, 86, 0.5)',
      })
    ).toEqual({
      color: unsquared('#123456', 0.5 * stateOpacity.pressed),
    });
  });

  it("takes the root of a background's own alpha", () => {
    setReactNativeMinor(86);
    setAndroidVersion(33);

    expect(
      getAndroidRippleBackground({
        theme: LightTheme,
        background: { color: 'red', alpha: 0.5, borderless: true },
      })
    ).toEqual({ color: unsquared('red', 0.5), borderless: true });
  });

  it('takes the root of the alpha in the color on React Native 0.85', () => {
    setReactNativeMinor(85);
    setAndroidVersion(33);

    expect(
      getAndroidRippleColor({ theme: LightTheme, rippleColor: platformColor })
    ).toEqual({
      color: unsquared(
        String(LightTheme.colors.onSurface),
        stateOpacity.pressed
      ),
    });
  });

  it('keeps a transparent color transparent', () => {
    setReactNativeMinor(86);
    setAndroidVersion(33);

    expect(
      getAndroidRippleColor({ theme: LightTheme, rippleColor: 'transparent' })
    ).toEqual({ color: withAlpha('transparent', 0) });
  });
});

describe('getAndroidRippleBackground', () => {
  it('fills in the pressed alpha when the background sets it to undefined', () => {
    setReactNativeMinor(86);

    expect(
      getAndroidRippleBackground({
        theme: LightTheme,
        background: { color: 'red', alpha: undefined },
      })
    ).toEqual({ color: 'red', alpha: stateOpacity.pressed });
  });

  it('fills in the pressed alpha when the background sets none', () => {
    setReactNativeMinor(86);

    expect(
      getAndroidRippleBackground({
        theme: LightTheme,
        background: { color: 'red', borderless: true },
      })
    ).toEqual({ color: 'red', borderless: true, alpha: stateOpacity.pressed });
  });

  it("keeps the background's own alpha", () => {
    setReactNativeMinor(86);

    expect(
      getAndroidRippleBackground({
        theme: LightTheme,
        background: { color: 'red', alpha: 0.3 },
      })
    ).toEqual({ color: 'red', alpha: 0.3 });
  });

  it('returns a background without a color as it is', () => {
    const background = { borderless: true };

    expect(getAndroidRippleBackground({ theme: LightTheme, background })).toBe(
      background
    );
  });
});
