import { Platform, PlatformColor, Pressable, Text, View } from 'react-native';
import type { ColorValue, ViewStyle } from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, userEvent } from '@testing-library/react-native';
import {
  getAnimatedStyle,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import PaperProvider from '../../core/PaperProvider';
import type { Settings } from '../../core/settings';
import { render, screen, transitionOf } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import * as Avatar from '../Avatar/Avatar';
import Searchbar from '../Searchbar';
import { SearchbarTokens } from '../Searchbar/tokens';

it('renders with placeholder', async () => {
  const tree = (
    await render(<Searchbar placeholder="Search" value="" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders with text', async () => {
  const tree = (
    await render(<Searchbar placeholder="Search" value="query" />)
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('activity indicator snapshot test', async () => {
  const tree = (await render(<Searchbar loading={true} value="" />)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders with ActivityIndicator', async () => {
  await render(<Searchbar loading={true} value="" />);

  expect(screen.getByRole('progressbar')).toBeOnTheScreen();
});

it('renders without ActivityIndicator', async () => {
  await render(<Searchbar loading={false} value="" />);

  expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
});

it('uses the trailing color for the clear icon independently of the search icon', async () => {
  await render(
    <Searchbar testID="search-bar" value="value" iconColor="purple" />
  );

  expect(
    screen.getByText('close', { includeHiddenElements: true })
  ).toHaveStyle({ color: LightTheme.colors.onSurfaceVariant });
  expect(
    screen.getByText('magnify', { includeHiddenElements: true })
  ).toHaveStyle({ color: 'purple' });
});

it('uses the MD3 color roles for the input and its placeholder', async () => {
  const tree = (
    await render(<Searchbar value="query" placeholder="Search" />)
  ).toJSON();

  // `placeholderTextColor` is an attribute, not styling: the snapshot locks it.
  expect(screen.getByRole('searchbox')).toHaveStyle({
    color: LightTheme.colors.onSurface,
  });
  expect(tree).toMatchSnapshot();
});

it('does not respond to touch on the clear icon when search has no value', async () => {
  const onClearIconPressMock = jest.fn();
  await render(
    <Searchbar
      testID="search-bar"
      value=""
      onClearIconPress={onClearIconPressMock}
    />
  );

  await userEvent.press(
    screen.getByLabelText('clear', { includeHiddenElements: true })
  );
  expect(onClearIconPressMock).not.toHaveBeenCalled();
});

it('defines onClearIconPress action and checks if it is called when close button is pressed', async () => {
  const onClearIconPressMock = jest.fn();
  await render(
    <Searchbar
      testID="search-bar"
      value="value"
      onClearIconPress={onClearIconPressMock}
    />
  );
  await userEvent.press(screen.getByLabelText('clear'));
  expect(onClearIconPressMock).toHaveBeenCalledTimes(1);
});

it('hides the clear icon when a custom right element is rendered', async () => {
  await render(
    <Searchbar
      testID="search-bar"
      value=""
      right={() => <Avatar.Text label="AB" size={30} />}
    />
  );

  expect(screen.queryByLabelText('clear')).not.toBeOnTheScreen();
});

it('renders trailing icon when mode is set to "contained"', async () => {
  await render(
    <Searchbar
      testID="search-bar"
      value={''}
      trailingIcon={'microphone'}
      trailingIconAccessibilityLabel="microphone"
      mode="contained"
    />
  );

  expect(screen.getByLabelText('microphone')).toBeOnTheScreen();
});

it('renders trailing icon with press functionality', async () => {
  const onTrailingIconPressMock = jest.fn();

  await render(
    <Searchbar
      testID="search-bar"
      value={''}
      trailingIcon={'microphone'}
      trailingIconAccessibilityLabel="microphone"
      onTrailingIconPress={onTrailingIconPressMock}
      mode="contained"
    />
  );

  await userEvent.press(screen.getByLabelText('microphone'));
  expect(onTrailingIconPressMock).toHaveBeenCalledTimes(1);
});

it('renders clear icon instead of trailing icon', async () => {
  const { rerender } = await render(
    <Searchbar
      testID="search-bar"
      value={''}
      trailingIcon={'microphone'}
      trailingIconAccessibilityLabel="microphone"
      mode="contained"
    />
  );

  expect(screen.getByLabelText('microphone')).toBeOnTheScreen();

  await rerender(
    <Searchbar
      testID="search-bar"
      value={'test'}
      trailingIcon={'microphone'}
      trailingIconAccessibilityLabel="microphone"
      mode="contained"
    />
  );

  expect(screen.queryByLabelText('microphone')).not.toBeOnTheScreen();
  expect(screen.getByLabelText('clear')).toBeOnTheScreen();
});

it('renders searchbar in "divided" mode', async () => {
  const tree = (await render(<Searchbar value={''} mode="divided" />)).toJSON();

  expect(tree).toMatchSnapshot();
});

it('forwards explicit test IDs to the input and each icon button', async () => {
  const { rerender } = await render(
    <Searchbar
      value=""
      testID="query"
      searchTestID="search-button"
      clearTestID="clear-button"
      trailingTestID="trailing-button"
      trailingIcon="microphone"
      onIconPress={jest.fn()}
    />
  );

  expect(screen.getByTestId('query')).toBe(screen.getByRole('searchbox'));
  expect(screen.getByTestId('search-button')).toBe(
    screen.getByRole('button', { name: 'search' })
  );
  expect(screen.getByTestId('trailing-button')).toBeOnTheScreen();
  expect(screen.queryAllByTestId(/^query-/)).toHaveLength(0);

  await rerender(<Searchbar value="query" clearTestID="clear-button" />);
  expect(screen.getByTestId('clear-button')).toBe(
    screen.getByRole('button', { name: 'clear' })
  );
});

it('does not assign default test IDs', async () => {
  await render(<Searchbar value="" trailingIcon="microphone" />);
  expect(screen.queryAllByTestId(/./)).toHaveLength(0);
});

it('uses the custom trailing icon color', async () => {
  await render(
    <Searchbar value="" trailingIcon="microphone" trailingIconColor="purple" />
  );
  expect(
    screen.getByText('microphone', { includeHiddenElements: true })
  ).toHaveStyle({ color: 'purple' });
});

it('uses the custom trailing icon color for the clear icon', async () => {
  await render(<Searchbar value="query" trailingIconColor="purple" />);
  expect(
    screen.getByText('close', { includeHiddenElements: true })
  ).toHaveStyle({ color: 'purple' });
});

it('applies layout styles to the outermost element', async () => {
  await render(
    <Searchbar
      value=""
      style={{
        flex: 1,
        position: 'absolute',
        top: 0,
        transform: [{ scale: 1.5 }],
      }}
    />
  );
  expect(screen.root).toHaveStyle({
    flex: 1,
    position: 'absolute',
    top: 0,
    transform: [{ scale: 1.5 }],
  });
});

it.each<ViewStyle>([{ marginHorizontal: 0 }, { marginInline: 0 }])(
  'respects custom horizontal margins %j',
  async (style) => {
    const tree = (await render(<Searchbar value="" style={style} />)).toJSON();
    expect(screen.root).toHaveStyle(style);
    expect(tree).toMatchSnapshot();
  }
);

it.each<ViewStyle>([{ height: 80 }, { flex: 1 }])(
  'fills a custom vertical layout %j',
  async (style) => {
    const tree = (await render(<Searchbar value="" style={style} />)).toJSON();
    expect(screen.root).toHaveStyle(style);
    expect(tree).toMatchSnapshot();
  }
);

it('applies Reanimated styles to the Searchbar', async () => {
  const AnimatedSearchbar = () => {
    const opacity = useSharedValue(0);
    const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

    return (
      <Searchbar
        value=""
        style={animatedStyle}
        right={() => (
          <Pressable
            accessibilityLabel="Animate Searchbar"
            onPress={() => {
              opacity.value = 1;
            }}
          >
            <Text>Animate</Text>
          </Pressable>
        )}
      />
    );
  };

  await render(<AnimatedSearchbar />);
  const root = screen.root;
  if (!root) {
    throw new Error('Searchbar did not render');
  }
  expect(getAnimatedStyle(root)).toMatchObject({ opacity: 0 });

  await userEvent.press(screen.getByLabelText('Animate Searchbar'));
  await jest.runAllTimersAsync();

  expect(getAnimatedStyle(root)).toMatchObject({ opacity: 1 });
});

it('forwards onFocus and onBlur to the input', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(<Searchbar value="" onFocus={onFocus} onBlur={onBlur} />);

  await fireEvent(screen.getByRole('searchbox'), 'focus');
  await fireEvent(screen.getByRole('searchbox'), 'blur');

  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
});

it('renders results below the Searchbar', async () => {
  await render(
    <Searchbar.Results testID="results">
      <Text>Result</Text>
    </Searchbar.Results>
  );

  expect(screen.getByText('Result')).toBeOnTheScreen();
  expect(screen.getByTestId('results')).toHaveStyle({
    borderRadius: LightTheme.shapes.corner.medium,
    marginHorizontal: SearchbarTokens.marginFocused,
  });
});

it('renders full-width square results below a divided Searchbar', async () => {
  await render(
    <Searchbar.Results mode="divided" testID="results">
      <Text>Result</Text>
    </Searchbar.Results>
  );

  expect(screen.getByTestId('results')).toHaveStyle({
    borderRadius: 0,
    marginHorizontal: undefined,
  });
});

it('lets a style margin replace the contained results margin', async () => {
  await render(
    <Searchbar.Results testID="results" style={{ marginHorizontal: 0 }}>
      <Text>Result</Text>
    </Searchbar.Results>
  );

  expect(screen.getByTestId('results')).toHaveStyle({ marginHorizontal: 0 });
});

it('shrinks its horizontal margin while the input is focused', async () => {
  await render(<Searchbar value="" />);

  expect(screen.root).toHaveStyle({
    marginHorizontal: SearchbarTokens.marginUnfocused,
  });

  await fireEvent(screen.getByRole('searchbox'), 'focus');

  expect(screen.root).toHaveStyle({
    marginHorizontal: SearchbarTokens.marginFocused,
  });
});

const getTransitionProperty = () =>
  transitionOf(screen.root).transitionProperty;

it('transitions a string container color along with the focus margin', async () => {
  await render(<Searchbar value="" />);

  expect(getTransitionProperty()).toEqual(
    expect.arrayContaining(['marginHorizontal', 'backgroundColor'])
  );
});

it('does not transition a PlatformColor container color', async () => {
  await render(
    <Searchbar
      value=""
      theme={{
        colors: { surfaceContainerHigh: PlatformColor('?attr/colorSurface') },
      }}
    />
  );

  expect(getTransitionProperty()).toContain('marginHorizontal');
  expect(getTransitionProperty()).not.toContain('backgroundColor');
});

describe('switching the container color', () => {
  const searchbarWith = (surfaceContainerHigh: ColorValue) => (
    <Searchbar value="" theme={{ colors: { surfaceContainerHigh } }} />
  );

  it('changes a PlatformColor container color to a string one at once, then transitions the next change', async () => {
    await render(searchbarWith(PlatformColor('?attr/colorSurface')));

    await screen.rerender(searchbarWith('red'));
    expect(getTransitionProperty()).toContain('marginHorizontal');
    expect(getTransitionProperty()).not.toContain('backgroundColor');

    await screen.rerender(searchbarWith('blue'));
    expect(getTransitionProperty()).toContain('backgroundColor');
  });

  it('changes a string container color to a PlatformColor at once', async () => {
    await render(searchbarWith('red'));

    await screen.rerender(searchbarWith(PlatformColor('?attr/colorSurface')));
    expect(getTransitionProperty()).toContain('marginHorizontal');
    expect(getTransitionProperty()).not.toContain('backgroundColor');
  });
});

it('keeps a custom horizontal margin instead of animating it', async () => {
  await render(<Searchbar value="" style={{ marginHorizontal: 40 }} />);

  await fireEvent(screen.getByRole('searchbox'), 'focus');

  expect(screen.root).toHaveStyle({
    marginHorizontal: 40,
  });
});

it('names its search icon as an image on web when it has no onIconPress', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');

  try {
    await render(<Searchbar value="" onChangeText={() => {}} />);

    expect(screen.getByRole('img', { name: 'search' })).toBeOnTheScreen();
  } finally {
    jest.restoreAllMocks();
  }
});

describe('with reduce motion', () => {
  // `PaperProvider` renders views of its own around the Searchbar, so the bar
  // is found from its input instead of being the root.
  const getBar = () => screen.getByRole('searchbox').parent;

  const makeSearchbar = (reduceMotion: 'on' | 'off') => (
    <PaperProvider reduceMotion={reduceMotion}>
      <Searchbar value="" />
    </PaperProvider>
  );

  it.each([
    { reduceMotion: 'off', duration: LightTheme.motion.duration.medium2 },
    { reduceMotion: 'on', duration: 0 },
  ] as const)(
    'shrinks its margin on focus in $duration ms when reduceMotion is "$reduceMotion"',
    async ({ reduceMotion, duration }) => {
      await render(makeSearchbar(reduceMotion));

      await fireEvent(screen.getByRole('searchbox'), 'focus');

      expect(getBar()).toHaveStyle({
        marginHorizontal: SearchbarTokens.marginFocused,
      });
      expect(transitionOf(getBar()).transitionDuration).toBe(duration);
    }
  );

  it('stops animating, but keeps its margin, when reduce motion turns on while focused', async () => {
    const { rerender } = await render(makeSearchbar('off'));
    await fireEvent(screen.getByRole('searchbox'), 'focus');

    await rerender(makeSearchbar('on'));

    expect(getBar()).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginFocused,
    });
    expect(transitionOf(getBar()).transitionDuration).toBe(0);

    await fireEvent(screen.getByRole('searchbox'), 'blur');

    expect(getBar()).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginUnfocused,
    });
  });
});

describe('focus on web', () => {
  // The native test renderer has no DOM: a plain `Node` class stands in for
  // DOM nodes, and the bar's View mock gets the `contains` and `focusout`
  // listener API that react-native-web's DOM node has.
  class FakeNode {}
  const insideNode = new FakeNode();
  const otherInsideNode = new FakeNode();
  const outsideNode = new FakeNode();
  let focusOutListener: ((event: { relatedTarget: unknown }) => void) | null;

  const viewMethods = [
    'contains',
    'addEventListener',
    'removeEventListener',
  ] as const;
  const originalNode = Object.getOwnPropertyDescriptor(globalThis, 'Node');
  const originalViewMethods = viewMethods.map((key) =>
    Object.getOwnPropertyDescriptor(View.prototype, key)
  );

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
    focusOutListener = null;
    Object.defineProperty(globalThis, 'Node', {
      configurable: true,
      value: FakeNode,
    });
    Object.defineProperty(View.prototype, 'contains', {
      configurable: true,
      value: (node: unknown) => node === insideNode || node === otherInsideNode,
    });
    Object.defineProperty(View.prototype, 'addEventListener', {
      configurable: true,
      value: (type: string, listener: typeof focusOutListener) => {
        if (type === 'focusout') {
          focusOutListener = listener;
        }
      },
    });
    Object.defineProperty(View.prototype, 'removeEventListener', {
      configurable: true,
      value: (type: string, listener: typeof focusOutListener) => {
        if (type === 'focusout' && focusOutListener === listener) {
          focusOutListener = null;
        }
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    const restore = [
      [globalThis, 'Node', originalNode],
      ...viewMethods.map(
        (key, index) =>
          [View.prototype, key, originalViewMethods[index]] as const
      ),
    ] as const;
    for (const [target, key, descriptor] of restore) {
      if (descriptor) {
        Object.defineProperty(target, key, descriptor);
      } else {
        Reflect.deleteProperty(target, key);
      }
    }
  });

  const focusOut = async (relatedTarget: unknown) => {
    if (!focusOutListener) {
      throw new Error('Expected the bar to listen for focusout');
    }
    const listener = focusOutListener;
    await act(() => {
      listener({ relatedTarget });
    });
  };

  it('stays expanded while focus moves between its own controls, and collapses once it leaves', async () => {
    await render(<Searchbar value="query" />);
    const input = screen.getByRole('searchbox');

    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur', { relatedTarget: insideNode });
    expect(screen.root).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginFocused,
    });

    await focusOut(otherInsideNode);
    expect(screen.root).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginFocused,
    });

    await focusOut(outsideNode);
    expect(screen.root).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginUnfocused,
    });
    expect(focusOutListener).toBeNull();
  });

  it('collapses at once when focus leaves the input for outside the bar', async () => {
    await render(<Searchbar value="query" />);
    const input = screen.getByRole('searchbox');

    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur', { relatedTarget: outsideNode });

    expect(screen.root).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginUnfocused,
    });
    expect(focusOutListener).toBeNull();
  });

  it('collapses at once when the blur event names no next target', async () => {
    await render(<Searchbar value="query" />);
    const input = screen.getByRole('searchbox');

    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur', { relatedTarget: null });

    expect(screen.root).toHaveStyle({
      marginHorizontal: SearchbarTokens.marginUnfocused,
    });
  });
});

it('collapses on blur on native, where focus never moves to its own controls', async () => {
  await render(<Searchbar value="query" />);
  const input = screen.getByRole('searchbox');

  await fireEvent(input, 'focus');
  await fireEvent(input, 'blur', { relatedTarget: {} });

  expect(screen.root).toHaveStyle({
    marginHorizontal: SearchbarTokens.marginUnfocused,
  });
});

describe('Searchbar built-in icons', () => {
  it.each(['ltr', 'rtl'] as const)(
    'draws the default search and clear icons through settings.icon in a %s layout',
    async (direction) => {
      const icon = jest.fn<NonNullable<Settings['icon']>>(() => null);
      await render(
        <PaperProvider direction={direction} settings={{ icon }}>
          <Searchbar value="query" />
        </PaperProvider>
      );

      expect(icon).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'magnify', direction })
      );
      expect(icon).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'close', direction })
      );
    }
  );

  it('uses explicit icon and clearIcon overrides instead of the built-in defaults', async () => {
    const icon = jest.fn<NonNullable<Settings['icon']>>(() => null);
    await render(
      <PaperProvider settings={{ icon }}>
        <Searchbar value="query" icon="arrow-left" clearIcon="backspace" />
      </PaperProvider>
    );

    expect(icon).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'arrow-left' })
    );
    expect(icon).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'backspace' })
    );
    expect(icon).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: 'magnify' })
    );
    expect(icon).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: 'close' })
    );
  });
});
