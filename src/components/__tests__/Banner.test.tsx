import * as React from 'react';
import {
  AccessibilityInfo,
  Image,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { HostInstance } from 'react-native';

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
import { act } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import PaperProvider from '../../core/PaperProvider';
import { fireEvent, render, screen, userEvent } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import { Palette } from '../../theme/tokens';
import type { Elevation, Theme } from '../../theme/types';
import Banner from '../Banner';
import type { Props as BannerProps } from '../Banner';

// mounts the banner hidden and then shows it, to test the hidden to visible change
const showBanner = async (props: Omit<BannerProps, 'visible'>) => {
  const view = await render(<Banner {...props} visible={false} />);
  await view.rerender(<Banner {...props} visible />);
  return view;
};

// a busy js thread can take the next `visible` change before the report of an
// animation that already finished on the ui thread. this holds those reports
// back until `release`
const holdAnimationReports = () => {
  const worklets = jest.requireMock<typeof import('react-native-worklets')>(
    'react-native-worklets'
  );
  const { scheduleOnRN } = worklets;
  const pending: Array<() => void> = [];
  const spy = jest
    .spyOn(worklets, 'scheduleOnRN')
    .mockImplementation((...call) => {
      pending.push(() => scheduleOnRN(...call));
    });

  return {
    // the mock delivers each report in a microtask, which the fake timers
    // hold too, so run those without moving the clock
    release: () => {
      spy.mockRestore();
      pending.splice(0).forEach((run) => run());
      jest.runAllTicks();
    },
  };
};

jest.mock('react-native-reanimated', () => {
  const ReanimatedModule = jest.requireActual<
    typeof import('react-native-reanimated')
  >('react-native-reanimated');

  return {
    __esModule: true,
    ...ReanimatedModule,
    default: ReanimatedModule.default,
    withTiming: jest.fn(ReanimatedModule.withTiming),
  };
});

it('renders hidden banner, without action buttons and without image', async () => {
  const tree = (
    await render(
      <Banner
        visible={false}
        message="Two line text string with two actions. One to two lines is preferable on mobile."
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders visible banner, without action buttons and without image', async () => {
  const tree = (
    await render(
      <Banner
        visible
        message="Two line text string with two actions. One to two lines is preferable on mobile."
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders visible banner, with action buttons and without image', async () => {
  const tree = (
    await render(
      <Banner
        visible
        actions={[
          { label: 'first', onPress: () => {} },
          { label: 'second', onPress: () => {} },
        ]}
        message="Two line text string with two actions. One to two lines is preferable on mobile."
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders visible banner, without action buttons and with image', async () => {
  const tree = (
    await render(
      <Banner
        visible
        icon={({ size }) => (
          <Image
            source={{ uri: 'https://callstack.com/images/team/Satya.png' }}
            style={{ width: size, height: size }}
            accessibilityIgnoresInvertColors
          />
        )}
        message="Two line text string with two actions. One to two lines is preferable on mobile."
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders visible banner, with action buttons and with image', async () => {
  const tree = (
    await render(
      <Banner
        visible
        icon={({ size }) => (
          <Image
            source={{ uri: 'https://callstack.com/images/team/Satya.png' }}
            style={{ width: size, height: size }}
            accessibilityIgnoresInvertColors
          />
        )}
        actions={[{ label: 'first', onPress: () => {} }]}
        message="Two line text string with two actions. One to two lines is preferable on mobile."
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

const elevations: Elevation[] = [0, 1, 2, 3, 4, 5];

elevations.forEach((elevation) =>
  it(`keeps the banner background at elevation ${elevation}`, async () => {
    await render(
      <Banner visible elevation={elevation} testID="banner" message="Text" />
    );

    expect(screen.getByTestId('banner')).toHaveStyle({
      backgroundColor: LightTheme.colors.surfaceContainerLow,
    });
  })
);

it('renders banner with a custom background color', async () => {
  await render(
    <Banner
      visible
      testID="banner"
      backgroundColor={Palette.error60}
      message="Text"
    />
  );

  expect(screen.getByTestId('banner')).toHaveStyle({
    backgroundColor: Palette.error60,
  });
});

it('render visible banner, with custom theme', async () => {
  const tree = (
    await render(
      <Banner
        visible
        theme={{
          colors: {
            onSurface: '#00f',
            surface: '#ccc',
            primary: '#043',
          },
        }}
        actions={[{ label: 'first', onPress: () => {} }]}
        message="Custom theme"
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

describe('inert when hidden', () => {
  const ACTIONS = [{ label: 'Fix it', onPress: () => {} }];
  // queries are a11y-aware by default, so opt in explicitly to tell
  // "hidden from screen readers" apart from "not in the tree at all"
  const ALL = { includeHiddenElements: true };
  const originalPlatform = Platform.OS;

  afterEach(() => {
    Platform.OS = originalPlatform;
  });

  // the wrapper that gets marked inert sits a fixed four elements above the
  // message text: message wrapper, body row, content row, then the animated
  // content itself. inert is a web-dom attribute with no public jest query,
  // so a prop assertion on this ancestor is the least bad check
  const contentElement = (text: ReturnType<typeof screen.getByText>) => {
    let node: ReturnType<typeof screen.getByText> | null = text;
    for (let i = 0; i < 4; i++) {
      node = node.parent;
      if (!node) {
        throw new Error('message is not inside the animated content');
      }
    }
    return node;
  };

  it('marks the hidden content inert on web', async () => {
    Platform.OS = 'web';

    const view = await render(
      <Banner visible actions={ACTIONS} message="Message" />
    );
    await view.rerender(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );

    // animation still in flight, so the content is mounted; web must carry
    // the attribute that drops the subtree from the a11y tree and tab order
    expect(contentElement(screen.getByText('Message', ALL))).toHaveProp(
      'inert',
      true
    );
  });

  it('leaves inert off the hidden content on native', async () => {
    Platform.OS = 'android';

    const view = await render(
      <Banner visible actions={ACTIONS} message="Message" />
    );
    await view.rerender(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );

    // native ignores the unknown prop, so it must not be passed as inert
    expect(contentElement(screen.getByText('Message', ALL))).not.toHaveProp(
      'inert',
      true
    );
  });

  it('exposes the content while visible', async () => {
    await render(<Banner visible actions={ACTIONS} message="Message" />);
    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText('Message')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fix it' })).toBeOnTheScreen();
  });

  it('keeps the content mounted but inaccessible while the hide animation is running', async () => {
    const view = await render(
      <Banner visible actions={ACTIONS} message="Message" />
    );
    await act(() => {
      jest.runAllTimers();
    });

    await view.rerender(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );

    // animation still in flight, so the content is mounted but must be dead
    // to a11y-aware queries while still being in the tree
    expect(screen.queryByText('Message')).toBeNull();
    expect(screen.getByText('Message', ALL)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Fix it' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Fix it', ...ALL })
    ).toBeOnTheScreen();
  });

  it('unmounts the content once the hide animation finishes', async () => {
    const view = await render(
      <Banner visible actions={ACTIONS} message="Message" />
    );
    await act(() => {
      jest.runAllTimers();
    });

    await view.rerender(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );
    await act(() => {
      jest.runAllTimers();
    });

    // ALL, so null means genuinely gone rather than merely hidden
    expect(screen.queryByText('Message', ALL)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Fix it', ...ALL })).toBeNull();
  });

  it('keeps the content mounted when the hide animation is interrupted', async () => {
    // a hide interrupted by a re-show reports finished:false; acting on it
    // would unmount the content while the banner is on its way back in
    const view = await render(
      <Banner visible actions={ACTIONS} message="Message" />
    );
    await act(() => {
      jest.runAllTimers();
    });

    await view.rerender(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );
    // banner comes back before the hide finishes, so the interrupted hide
    // callback lands with finished:false and must not unmount anything
    await view.rerender(<Banner visible actions={ACTIONS} message="Message" />);
    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText('Message')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fix it' })).toBeOnTheScreen();
  });

  it('measures once then unmounts the content when mounted hidden', async () => {
    await render(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );

    // the measuring pass must not be reachable either
    expect(screen.queryByText('Message')).toBeNull();
    expect(screen.getByText('Message', ALL)).toBeOnTheScreen();

    // the layout event climbs to the content's onLayout
    await fireEvent(screen.getByText('Message', ALL), 'layout', {
      nativeEvent: { layout: { height: 80, width: 320 } },
    });

    // the spacer has its height now, so the content is gone for good
    expect(screen.queryByText('Message', ALL)).toBeNull();
  });

  it('remounts the content when shown again', async () => {
    const view = await render(
      <Banner visible={false} actions={ACTIONS} message="Message" />
    );

    // finish the mount-hidden measure pass so the content really leaves
    await fireEvent(screen.getByText('Message', ALL), 'layout', {
      nativeEvent: { layout: { height: 80, width: 320 } },
    });
    expect(screen.queryByText('Message', ALL)).toBeNull();

    await view.rerender(<Banner visible actions={ACTIONS} message="Message" />);
    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText('Message')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fix it' })).toBeOnTheScreen();
  });
});

describe('actions', () => {
  let warn: jest.SpiedFunction<typeof console.warn>;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    warn.mockClear();
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('renders every action up to the two the spec allows', async () => {
    await render(
      <Banner
        visible
        actions={[
          { label: 'first', onPress: () => {} },
          { label: 'second', onPress: () => {} },
        ]}
        message="Message"
      />
    );

    expect(screen.getByRole('button', { name: 'first' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'second' })).toBeOnTheScreen();
    expect(warn).not.toHaveBeenCalled();
  });

  it('drops actions beyond the second one', async () => {
    await render(
      <Banner
        visible
        actions={[
          { label: 'first', onPress: () => {} },
          { label: 'second', onPress: () => {} },
          { label: 'third', onPress: () => {} },
        ]}
        message="Message"
      />
    );

    expect(screen.getByRole('button', { name: 'first' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'second' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'third' })).toBeNull();
  });

  it('holds on to a consumer touchableRef across re-renders', async () => {
    // a callback rebuilt every render hands the consumer null between commits
    const nodes: Array<HostInstance | null> = [];
    const touchableRef = (node: HostInstance | null) => {
      nodes.push(node);
    };

    const view = await render(
      <Banner
        visible
        actions={[{ label: 'first', onPress: () => {}, touchableRef }]}
        message="Message"
      />
    );

    expect(nodes).toHaveLength(1);
    expect(nodes[0]).not.toBeNull();

    await view.rerender(
      <Banner
        visible
        actions={[{ label: 'first', onPress: () => {}, touchableRef }]}
        message="Message"
      />
    );

    expect(nodes).toHaveLength(1);
  });

  it('runs the cleanup a consumer touchableRef returns when the action unmounts', async () => {
    const cleanup = jest.fn<() => void>();
    const touchableRef = jest.fn<(node: HostInstance | null) => () => void>(
      () => cleanup
    );
    const actions = [{ label: 'first', onPress: () => {}, touchableRef }];

    const view = await render(
      <Banner visible actions={actions} message="Message" />
    );
    await view.rerender(
      <Banner visible={false} actions={actions} message="Message" />
    );
    await act(() => {
      jest.runAllTimers();
    });

    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(touchableRef).not.toHaveBeenCalledWith(null);
  });

  it('keeps the same button when its label changes', async () => {
    // a remounted button would drop native keyboard focus
    const touchableRef = jest.fn<(node: HostInstance | null) => void>();
    const toggle = (label: string) => ({
      label,
      onPress: () => {},
      touchableRef,
    });
    const view = await render(
      <Banner
        visible
        actions={[toggle('Set custom theme')]}
        message="Message"
      />
    );
    const button = screen.getByRole('button', { name: 'Set custom theme' });

    await view.rerender(
      <Banner
        visible
        actions={[toggle('Set default theme')]}
        message="Message"
      />
    );

    expect(screen.getByRole('button', { name: 'Set default theme' })).toBe(
      button
    );
    // a remount would also hand the ref null, then a new node
    expect(touchableRef).toHaveBeenCalledTimes(1);
  });

  it('warns when given more actions than it can render', async () => {
    await render(
      <Banner
        visible
        actions={[
          { label: 'first', onPress: () => {} },
          { label: 'second', onPress: () => {} },
          { label: 'third', onPress: () => {} },
        ]}
        message="Message"
      />
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Banner supports a maximum of 2 actions')
    );
  });
});

describe('live region', () => {
  const ALL = { includeHiddenElements: true };
  const originalPlatform = Platform.OS;

  // the preset runs as ios, which has no live region and announces by hand
  beforeEach(() => {
    Platform.OS = 'android';
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
  });

  // the announcer empties itself first and fills on a later task, so the text
  // is never there on the render pass itself
  const flush = () =>
    act(() => {
      jest.advanceTimersByTime(1);
    });

  const show = async (props: Omit<BannerProps, 'visible'>) => {
    const view = await showBanner(props);
    await flush();
    return view;
  };

  // the region is a plain View. role queries skip a View that isn't
  // `accessible`, and `accessible` would make it a tab stop on android, so it
  // is reached from what it announces: the copy of the text after the message
  const isAnnounced = (text: string) => screen.queryAllByText(text).length > 1;

  const regionOf = (text: string) => {
    const copy = screen.queryAllByText(text).at(1);
    if (!copy?.parent) {
      throw new Error(`"${text}" is not announced`);
    }
    return copy.parent;
  };

  it('is a polite status region by default', async () => {
    await show({ message: 'Message' });

    const region = regionOf('Message');
    expect(region).toHaveProp('role', 'status');
    expect(region).toHaveProp('aria-live', 'polite');
    // the prop android reads: rn maps `aria-live` to it only on a View, and
    // the jest View mock passes props through unmapped
    expect(region).toHaveProp('accessibilityLiveRegion', 'polite');
  });

  it('is an assertive alert region when urgent', async () => {
    await show({ message: 'Message', urgent: true });

    const region = regionOf('Message');
    expect(region).toHaveProp('role', 'alert');
    expect(region).toHaveProp('aria-live', 'assertive');
    expect(region).toHaveProp('accessibilityLiveRegion', 'assertive');
  });

  it('is the same region on web', async () => {
    Platform.OS = 'web';

    await show({ message: 'Message', urgent: true });

    const region = regionOf('Message');
    expect(region).toHaveProp('role', 'alert');
    expect(region).toHaveProp('aria-live', 'assertive');
  });

  it('is no keyboard tab stop on android', async () => {
    await show({ message: 'Message' });

    expect(regionOf('Message')).not.toHaveProp('accessible', true);
    expect(regionOf('Message')).not.toHaveProp('focusable', true);
  });

  it('announces nothing while the banner is hidden', async () => {
    await render(<Banner visible={false} message="Message" />);
    await flush();

    expect(isAnnounced('Message')).toBe(false);
  });

  it('announces a banner that mounts visible', async () => {
    await render(<Banner visible message="Message" />);
    await flush();

    expect(isAnnounced('Message')).toBe(true);
  });

  it('announces the message when the banner is shown', async () => {
    await show({ message: 'Your payment failed' });

    expect(isAnnounced('Your payment failed')).toBe(true);
  });

  it('announces again every time the banner is shown', async () => {
    const view = await show({ message: 'Message' });
    expect(isAnnounced('Message')).toBe(true);

    await view.rerender(<Banner visible={false} message="Message" />);
    // finish the hide so the content really unmounts, which the bug needed
    await act(() => {
      jest.runAllTimers();
    });
    expect(screen.queryByText('Message', ALL)).toBeNull();

    await view.rerender(<Banner visible message="Message" />);
    await flush();
    expect(isAnnounced('Message')).toBe(true);
  });

  it('announces an unchanged message again on every show', async () => {
    const view = await render(<Banner visible={false} message="Same text" />);

    for (let i = 0; i < 2; i++) {
      await view.rerender(<Banner visible message="Same text" />);
      await flush();
      expect(isAnnounced('Same text')).toBe(true);

      await view.rerender(<Banner visible={false} message="Same text" />);
      await act(() => {
        jest.runAllTimers();
      });
      expect(screen.queryByText('Same text', ALL)).toBeNull();
    }
  });

  it('does not announce a message that changes while visible', async () => {
    const view = await show({ message: 'First' });
    await act(() => {
      jest.runAllTimers();
    });
    expect(isAnnounced('First')).toBe(false);

    await view.rerender(<Banner visible message="Second" />);
    await flush();

    expect(isAnnounced('Second')).toBe(false);
  });

  it('switches the region but does not refill it when urgency changes while visible', async () => {
    const view = await show({ message: 'Message' });
    await act(() => {
      jest.runAllTimers();
    });
    expect(isAnnounced('Message')).toBe(false);

    await view.rerender(<Banner visible urgent message="Message" />);
    await flush();

    expect(isAnnounced('Message')).toBe(false);
  });

  it('drops the text again so it is not a second copy of the message', async () => {
    await show({ message: 'Message' });
    expect(isAnnounced('Message')).toBe(true);

    await act(() => {
      jest.runAllTimers();
    });

    expect(isAnnounced('Message')).toBe(false);
    expect(screen.getByText('Message')).toBeOnTheScreen();
  });

  it('carries the message only, so the actions and the content never re-announce it', async () => {
    // status/alert imply aria-atomic, so anything inside the region is
    // re-announced whenever it changes - keep everything else out of it
    await show({
      actions: [{ label: 'Fix it', onPress: () => {} }],
      message: 'Message',
      content: <Text>Extra</Text>,
    });

    const region = regionOf('Message');
    expect(region).toHaveTextContent('Message', { exact: true });
    expect(region).not.toContainElement(screen.getByText('Extra'));
    expect(region).not.toContainElement(
      screen.getByRole('button', { name: 'Fix it' })
    );
  });

  it('leaves the region off the message and its text', async () => {
    // the message is a focus target now, not a region
    await render(<Banner visible message="Message" />);

    const text = screen.getByText('Message');
    expect(text).not.toHaveProp('aria-live');
    expect(text).not.toHaveProp('role');
  });

  it('is left out on ios, which announces by hand instead', async () => {
    Platform.OS = 'ios';

    await show({ message: 'Message' });

    expect(isAnnounced('Message')).toBe(false);
  });

  // what the migration guide tells tests that used `getByRole('alert')`
  it.each(['ios', 'android', 'web'] as const)(
    'is not found by role queries on %s, so tests find the message by text',
    async (os) => {
      Platform.OS = os;

      await show({ message: 'Your payment failed', urgent: true });

      expect(screen.queryByRole('alert', ALL)).toBeNull();
      expect(screen.queryByRole('status', ALL)).toBeNull();
      expect(screen.getAllByText('Your payment failed')[0]).toBeOnTheScreen();
    }
  );
});

describe('icon', () => {
  it('hides a decorative icon from screen readers', async () => {
    // an unlabelled icon reads as a bare "image"
    await render(<Banner visible icon="camera" message="Message" />);

    // nothing anywhere in the tree announces itself as an image...
    expect(screen.queryByRole('img')).toBeNull();
    expect(
      screen.queryByRole('img', { includeHiddenElements: true })
    ).toBeNull();

    // ...and the wrapper around the icon is explicitly hidden. the wrapper
    // has no role or label to query on, since decorative means exactly
    // that it stays nameless, so the only handle is walking to it from the
    // icon itself; on native the inner icon also hides itself, which is
    // why the queries above alone would not notice this prop going away
    const wrapper = screen.getByText('camera', {
      includeHiddenElements: true,
    }).parent;
    expect(wrapper).toHaveProp('aria-hidden', true);
  });

  it('exposes the icon when it is given a label', async () => {
    await render(
      <Banner
        visible
        icon="camera"
        iconAccessibilityLabel="Payment failed"
        message="Message"
      />
    );

    expect(
      screen.getByRole('img', { name: 'Payment failed' })
    ).toBeOnTheScreen();
  });
});

describe('message focus', () => {
  const originalPlatform = Platform.OS;

  afterEach(() => {
    Platform.OS = originalPlatform;
  });

  it('lets the message take programmatic focus on web', async () => {
    Platform.OS = 'web';

    await render(<Banner visible message="Message" />);

    // -1: a focus target for the rescue, never a tab stop
    expect(screen.getByText('Message')).toHaveProp('tabIndex', -1);
  });

  it.each(['ios', 'android'] as const)(
    'leaves the message out of the tab order on %s',
    async (os) => {
      Platform.OS = os;

      await render(<Banner visible message="Message" />);

      const text = screen.getByText('Message');
      expect(text).not.toHaveProp('tabIndex');
      expect(text).not.toHaveProp('focusable', true);
      const wrapper = text.parent;
      expect(wrapper).not.toHaveProp('tabIndex');
      expect(wrapper).not.toHaveProp('accessible', true);
      expect(wrapper).not.toHaveProp('focusable', true);
    }
  );
});

describe('content', () => {
  it('renders the content with the message, outside its text', async () => {
    await render(
      <Banner visible message="Message" content={<View testID="extra" />} />
    );

    expect(screen.getByTestId('extra')).toBeOnTheScreen();
    expect(screen.getByText('Message')).not.toContainElement(
      screen.getByTestId('extra')
    );
  });

  // #4178: a TextInput inside the message Text lost focus on every keystroke
  // on ios
  it('keeps a field in the content, with its value and focus, while typing', async () => {
    const onBlur = jest.fn();
    const EmailBanner = () => {
      const [email, setEmail] = React.useState('');
      return (
        <Banner
          visible
          message="Confirm your email"
          content={
            <TextInput
              aria-label="Email"
              value={email}
              onChangeText={setEmail}
              onBlur={onBlur}
            />
          }
        />
      );
    };
    await render(<EmailBanner />);

    const field = screen.getByLabelText('Email');
    await userEvent.type(field, 'ada@example.com', { skipBlur: true });

    // the same field, not a remounted one that would have lost focus
    expect(screen.getByLabelText('Email')).toBe(field);
    expect(field).toHaveDisplayValue('ada@example.com');
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('renders string content as text of its own', async () => {
    await render(
      <Banner
        visible
        message="Confirm your email"
        content="Sent to ada@example.com"
      />
    );

    expect(screen.getByText('Sent to ada@example.com')).toBeOnTheScreen();
    expect(screen.getByText('Confirm your email')).not.toContainElement(
      screen.getByText('Sent to ada@example.com')
    );
  });

  it('ignores children', async () => {
    await render(
      // @ts-expect-error: `children` is no longer a prop, so this is what
      // javascript code from 5.x still passes
      <Banner visible message="Message">
        Old message
      </Banner>
    );

    expect(screen.getByText('Message')).toBeOnTheScreen();
    expect(
      screen.queryByText('Old message', { includeHiddenElements: true })
    ).toBeNull();
  });

  it('hides the content with the rest of the banner', async () => {
    const view = await render(
      <Banner visible message="Message" content={<View testID="extra" />} />
    );

    await view.rerender(
      <Banner
        visible={false}
        message="Message"
        content={<View testID="extra" />}
      />
    );

    // the hide animation is running: still in the tree, out of reach
    expect(screen.queryByTestId('extra')).toBeNull();
    expect(
      screen.getByTestId('extra', { includeHiddenElements: true })
    ).toBeOnTheScreen();

    await act(() => {
      jest.runAllTimers();
    });

    expect(
      screen.queryByTestId('extra', { includeHiddenElements: true })
    ).toBeNull();
  });
});

describe('announcements', () => {
  const originalPlatform = Platform.OS;
  let announce: jest.SpiedFunction<
    typeof AccessibilityInfo.announceForAccessibilityWithOptions
  >;

  beforeEach(() => {
    Platform.OS = 'ios';
    // the rn jest preset already mocks AccessibilityInfo, so spyOn hands back
    // that mock with every earlier test's calls still on it
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    announce.mockClear();
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
    announce.mockRestore();
  });

  it('announces on ios when mounted visible', async () => {
    await render(<Banner visible message="Something went wrong" />);

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Something went wrong', {
      queue: true,
    });
  });

  it('announces on ios once the banner is shown', async () => {
    const view = await render(<Banner visible={false} message="Quiet" />);

    expect(announce).not.toHaveBeenCalled();

    await view.rerender(<Banner visible message="Quiet" />);
    expect(announce).toHaveBeenCalledTimes(1);
    // polite by default: queue behind whatever the screen reader is saying
    expect(announce).toHaveBeenCalledWith('Quiet', { queue: true });
  });

  it('announces on ios once per show', async () => {
    const view = await render(<Banner visible message="Again" />);

    // mounted visible: 1, then each hidden to visible adds exactly one
    expect(announce).toHaveBeenCalledTimes(1);
    for (const expected of [2, 3]) {
      await view.rerender(<Banner visible={false} message="Again" />);
      await act(() => {
        jest.runAllTimers();
      });
      await view.rerender(<Banner visible message="Again" />);
      expect(announce).toHaveBeenCalledTimes(expected);
    }
  });

  it('does not announce again on ios when the message changes while visible', async () => {
    const view = await showBanner({ message: 'First' });
    expect(announce).toHaveBeenCalledTimes(1);

    await view.rerender(<Banner visible message="Second" />);

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('does not announce again when an unrelated prop changes', async () => {
    const view = await showBanner({ message: 'Same' });
    expect(announce).toHaveBeenCalledTimes(1);

    await view.rerender(<Banner visible elevation={3} message="Same" />);

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('interrupts the screen reader on ios when urgent', async () => {
    await showBanner({ urgent: true, message: 'Your payment failed' });

    expect(announce).toHaveBeenCalledWith('Your payment failed', {
      queue: false,
    });
  });

  it('does not announce again on ios when urgency changes while visible', async () => {
    const view = await showBanner({ message: 'Same message' });
    expect(announce).toHaveBeenCalledTimes(1);

    await view.rerender(<Banner visible urgent message="Same message" />);

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('announces the message and not the content on ios', async () => {
    await showBanner({
      message: 'Confirm your email',
      content: <Text>Sent to ada@example.com</Text>,
    });

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Confirm your email', {
      queue: true,
    });
  });

  it('leaves announcing to the live region off ios', async () => {
    Platform.OS = 'android';

    await showBanner({ message: 'Handled by the live region' });

    expect(announce).not.toHaveBeenCalled();
  });
});

describe('focus rescue', () => {
  const originalPlatform = Platform.OS;
  let sendEvent: jest.SpiedFunction<
    typeof AccessibilityInfo.sendAccessibilityEvent
  >;
  let screenReader: jest.SpiedFunction<
    typeof AccessibilityInfo.isScreenReaderEnabled
  >;
  let onPress: jest.Mock<(event: unknown) => void>;

  beforeEach(() => {
    // jest/testSetup.js and the rn preset already mock both, so spyOn hands
    // back those mocks with every earlier test's calls still on them
    sendEvent = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});
    sendEvent.mockClear();
    screenReader = jest
      .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
      .mockResolvedValue(false);
    onPress = jest.fn();
  });

  afterEach(() => {
    Platform.OS = originalPlatform;
    screenReader.mockResolvedValue(false);
  });

  // an action's testID lands on the host the rescue has to land on. the
  // buttons are keyed by index, so a host keeps its place when the action in
  // that place changes, and the testID it carries now names what it shows now
  const retry = () => ({ label: 'Retry', onPress, testID: 'retry' });
  const dismiss = () => ({ label: 'Dismiss', onPress, testID: 'dismiss' });
  const ACTION_NAMES: Record<string, string> = {
    retry: 'Retry',
    dismiss: 'Dismiss',
  };

  // the screen reader query resolves after mount
  const settle = () => act(async () => {});

  const press = (name: string) =>
    userEvent.press(screen.getByRole('button', { name }));

  // a host instance holds its whole fiber graph, and a failing matcher that
  // prints one runs jest out of memory, so targets are named before asserting.
  // the actions are named by their testID; the message has no public handle,
  // so what it renders is the only tell
  const nameOf = (target: unknown) => {
    if (target == null) {
      return 'nothing';
    }
    // a ref instance handed to the focus call, not a test instance that a
    // query could reach, so its current props are all there is to go by
    /* eslint-disable no-restricted-syntax */
    const props =
      typeof target === 'object' &&
      'props' in target &&
      typeof target.props === 'object' &&
      target.props !== null
        ? target.props
        : {};
    const testID =
      'testID' in props && typeof props.testID === 'string'
        ? props.testID
        : undefined;
    const rendersMessage = 'children' in props && props.children === 'Message';
    /* eslint-enable no-restricted-syntax */
    if (testID && testID in ACTION_NAMES) {
      return ACTION_NAMES[testID];
    }
    return rendersMessage ? 'Message' : 'something else';
  };

  const rescues = () =>
    sendEvent.mock.calls.map(([target, event]) => `${nameOf(target)} ${event}`);

  describe.each(['ios', 'android'] as const)('on %s', (os) => {
    beforeEach(() => {
      Platform.OS = os;
    });

    it('moves the screen reader to the action now where the removed one was', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual(['Dismiss focus']);

      // still inside the window, but the press was used up by the rescue, so
      // a later commit must not pull the screen reader back again
      await view.rerender(
        <Banner visible elevation={3} actions={[dismiss()]} message="Message" />
      );
      expect(rescues()).toEqual(['Dismiss focus']);
    });

    it('reads an action again when its label changes after the press', async () => {
      screenReader.mockResolvedValue(true);
      const toggle = (label: string) => ({ label, onPress, testID: 'retry' });
      const view = await render(
        <Banner
          visible
          actions={[toggle('Set custom theme')]}
          message="Message"
        />
      );
      await settle();

      await press('Set custom theme');
      await view.rerender(
        <Banner
          visible
          actions={[toggle('Set default theme')]}
          message="Message"
        />
      );

      // the same button, so the screen reader is still on it, but it says
      // nothing about the new label by itself
      expect(rescues()).toEqual(['Retry focus']);
    });

    it('moves the screen reader to the previous action when the last one goes', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Dismiss');
      await view.rerender(
        <Banner visible actions={[retry()]} message="Message" />
      );

      expect(rescues()).toEqual(['Retry focus']);
    });

    it('moves the screen reader to the message when no action is left', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry()]} message="Message" />
      );
      await settle();

      await press('Retry');
      await view.rerender(<Banner visible message="Message" />);

      expect(rescues()).toEqual(['Message focus']);
    });

    it('leaves focus alone without a screen reader', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual([]);
    });

    it('follows the screen reader being turned on later', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      // the last subscription is this banner's, every earlier one is from a
      // banner that is already unmounted
      const listener = jest
        .mocked(AccessibilityInfo.addEventListener)
        .mock.calls.filter(([event]) => event === 'screenReaderChanged')
        .at(-1)?.[1];
      await act(() => {
        listener?.(true);
      });

      await press('Retry');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual(['Dismiss focus']);
    });

    it('leaves focus alone when the removed action was not pressed', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual([]);
    });

    it('leaves focus alone when the action goes long after the press', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      // past the one second a removal still counts as caused by the press
      // (performance.now is faked along with the timers)
      await act(() => {
        jest.advanceTimersByTime(1001);
      });
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual([]);
    });

    it('still moves the screen reader just inside the press window', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      // onPress runs at the end of userEvent.press, so this is 999 ms after it
      await act(() => {
        jest.advanceTimersByTime(999);
      });
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(rescues()).toEqual(['Dismiss focus']);
    });

    it('leaves focus alone when the banner hides', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      await view.rerender(
        <Banner
          visible={false}
          actions={[retry(), dismiss()]}
          message="Message"
        />
      );

      expect(rescues()).toEqual([]);
    });

    it('leaves focus alone when the banner comes back without actions', async () => {
      screenReader.mockResolvedValue(true);
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );
      await settle();

      await press('Retry');
      await view.rerender(
        <Banner
          visible={false}
          actions={[retry(), dismiss()]}
          message="Message"
        />
      );
      // still inside the press window, so a press kept across the hide
      // would look like the action going and pull the screen reader along
      await view.rerender(<Banner visible actions={[]} message="Message" />);

      expect(rescues()).toEqual([]);
    });

    it('still calls the consumer onPress', async () => {
      await render(<Banner visible actions={[retry()]} message="Message" />);

      await press('Retry');

      expect(onPress).toHaveBeenCalledTimes(1);
      // the press event is handed through, not swallowed by the wrapper
      expect(onPress).toHaveBeenCalledWith(
        expect.objectContaining({ nativeEvent: expect.anything() })
      );
    });

    it('stops listening for the screen reader once unmounted', async () => {
      const view = await render(<Banner visible message="Message" />);
      const { calls, results } = jest.mocked(
        AccessibilityInfo.addEventListener
      ).mock;
      // the last subscription is this banner's
      const subscription =
        results[
          calls.findLastIndex(([event]) => event === 'screenReaderChanged')
        ]?.value;

      // the preset mock's return type is untyped, so narrow it by hand
      const remove =
        typeof subscription === 'object' &&
        subscription !== null &&
        'remove' in subscription
          ? subscription.remove
          : undefined;

      await view.unmount();

      expect(remove).toHaveBeenCalledTimes(1);
    });
  });

  describe('on web', () => {
    class FakeElement {
      isConnected = true;
      focus = jest.fn();
      // whether this element sits inside the banner's own content
      inBanner: boolean;

      constructor(inBanner = false) {
        this.inBanner = inBanner;
      }
    }

    // just enough of the dom for the hide path, as in useOverlayFocus.test.
    // the banner's own host views stand in for its dom nodes: anything with
    // a contains method counts as an element, and a host View contains
    // exactly the fake elements flagged as inside the banner
    class FakeHTMLElement {
      static [Symbol.hasInstance](value: unknown) {
        return (
          value instanceof FakeElement ||
          (typeof value === 'object' && value !== null && 'contains' in value)
        );
      }
    }

    // a fake element, or the banner host that a focus call last landed on
    let activeElement: unknown = null;

    beforeAll(() => {
      Object.defineProperty(View.prototype, 'contains', {
        configurable: true,
        value: (element: unknown) =>
          element instanceof FakeElement && element.inBanner,
      });
      Object.defineProperty(global, 'HTMLElement', {
        configurable: true,
        value: FakeHTMLElement,
      });
      Object.defineProperty(global, 'document', {
        configurable: true,
        value: {
          get activeElement() {
            return activeElement;
          },
        },
      });
    });

    afterAll(() => {
      delete (global as { document?: unknown }).document;
      delete (global as { HTMLElement?: unknown }).HTMLElement;
      Reflect.deleteProperty(View.prototype, 'contains');
    });

    // every native mock host shares one focus mock, so the instance each call
    // was made on is what tells the targets apart
    let focus: jest.SpiedFunction<typeof Text.prototype.focus>;
    // the actions the browser won't focus, as it won't a disabled one
    let unfocusable: Set<string>;

    beforeEach(() => {
      Platform.OS = 'web';
      activeElement = null;
      unfocusable = new Set();
      focus = jest.spyOn(Text.prototype, 'focus');
      focus.mockClear();
      // what the dom does with the call: focus moves, unless it can't
      focus.mockImplementation(function (this: unknown) {
        if (!unfocusable.has(nameOf(this))) {
          activeElement = this;
        }
      });
    });

    const focused = () => focus.mock.contexts.map(nameOf);

    // Button puts onFocus and onBlur on its outer Surface, not on the
    // pressable that has the button role (that one has pressability's own).
    // so fire on the button's parent: fireEvent walks up from there to the
    // nearest handler, which is the Surface's
    const surfaceOf = (name: string) => {
      const node = screen.getByRole('button', { name }).parent;
      if (!node) {
        throw new Error(`no element above ${name}`);
      }
      return node;
    };

    const focusAction = (name: string) => fireEvent(surfaceOf(name), 'focus');

    it('moves focus to the action now where the removed one was', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );

      await focusAction('Retry');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(focused()).toEqual(['Dismiss']);
      // web follows dom focus, never the native screen reader call
      expect(rescues()).toEqual([]);
    });

    it('follows the focused action to the button it moved to', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );

      // the action before it goes, so the second button, which had focus,
      // unmounts and the first one shows Dismiss now
      await focusAction('Dismiss');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(focused()).toEqual(['Dismiss']);
    });

    it('keeps track of the focused action after its label changes', async () => {
      const toggle = (label: string) => ({ label, onPress, testID: 'retry' });
      const view = await render(
        <Banner
          visible
          actions={[toggle('Set custom theme')]}
          message="Message"
        />
      );

      await focusAction('Set custom theme');
      await view.rerender(
        <Banner
          visible
          actions={[toggle('Set default theme')]}
          message="Message"
        />
      );
      // the same button, still focused, so nothing fired a new focus event
      focus.mockClear();
      await view.rerender(<Banner visible message="Message" />);

      expect(focused()).toEqual(['Message']);
    });

    it('moves focus to the message when the action in its place cannot take it', async () => {
      unfocusable.add('Dismiss');
      const disabledDismiss = { ...dismiss(), disabled: true };
      const view = await render(
        <Banner
          visible
          actions={[retry(), disabledDismiss]}
          message="Message"
        />
      );

      await focusAction('Retry');
      await view.rerender(
        <Banner visible actions={[disabledDismiss]} message="Message" />
      );

      expect(focused()).toEqual(['Dismiss', 'Message']);
    });

    it('does not pull focus back later for an action that could not take it', async () => {
      unfocusable.add('Dismiss');
      const disabledDismiss = { ...dismiss(), disabled: true };
      const view = await render(
        <Banner
          visible
          actions={[retry(), disabledDismiss]}
          message="Message"
        />
      );

      await focusAction('Retry');
      await view.rerender(
        <Banner visible actions={[disabledDismiss]} message="Message" />
      );
      // the user moves on, then the disabled action goes too
      activeElement = new FakeElement();
      focus.mockClear();
      await view.rerender(<Banner visible message="Message" />);

      expect(focused()).toEqual([]);
    });

    it('moves focus to the message when no action is left', async () => {
      const view = await render(
        <Banner visible actions={[retry()]} message="Message" />
      );

      await focusAction('Retry');
      await view.rerender(<Banner visible message="Message" />);

      expect(focused()).toEqual(['Message']);
    });

    it('leaves focus alone when no action had it', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );

      // a press alone is not keyboard focus
      await press('Retry');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(focused()).toEqual([]);
    });

    it('leaves focus alone once the action lost it', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );

      await focusAction('Retry');
      await fireEvent(surfaceOf('Retry'), 'blur');
      await view.rerender(
        <Banner visible actions={[dismiss()]} message="Message" />
      );

      expect(focused()).toEqual([]);
    });

    it('leaves focus alone when the banner comes back without actions', async () => {
      const view = await render(
        <Banner visible actions={[retry(), dismiss()]} message="Message" />
      );

      await focusAction('Retry');
      await view.rerender(
        <Banner
          visible={false}
          actions={[retry(), dismiss()]}
          message="Message"
        />
      );
      // a focus kept across the hide would look like the action going and
      // pull focus to the message
      await view.rerender(<Banner visible actions={[]} message="Message" />);

      expect(focused()).toEqual([]);
      expect(rescues()).toEqual([]);
    });

    it('gives focus back to where it was before the banner showed', async () => {
      const opener = new FakeElement();
      activeElement = opener;
      const view = await render(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );
      await view.rerender(
        <Banner visible actions={[retry()]} message="Message" />
      );

      await focusAction('Retry');
      // the dom side of that focus, which is what the hide reads
      activeElement = new FakeElement(true);
      await view.rerender(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );

      expect(opener.focus).toHaveBeenCalledTimes(1);
    });

    it('gives focus back on hide when reduceMotion is "on"', async () => {
      const opener = new FakeElement();
      activeElement = opener;
      const makeBanner = (visible: boolean) => (
        <PaperProvider reduceMotion="on">
          <Banner visible={visible} actions={[retry()]} message="Message" />
        </PaperProvider>
      );
      const view = await render(makeBanner(false));
      await view.rerender(makeBanner(true));

      await focusAction('Retry');
      activeElement = new FakeElement(true);
      await view.rerender(makeBanner(false));
      await act(() => {
        jest.runAllTimers();
      });

      expect(opener.focus).toHaveBeenCalledTimes(1);
    });

    it('leaves focus alone on hide when it is not in the banner', async () => {
      const opener = new FakeElement();
      activeElement = opener;
      const view = await render(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );
      await view.rerender(
        <Banner visible actions={[retry()]} message="Message" />
      );

      // focus never went into the banner, so whatever has it keeps it
      await view.rerender(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );

      expect(opener.focus).not.toHaveBeenCalled();
    });

    it('gives focus back on hide after a rescue moved it to the message', async () => {
      const opener = new FakeElement();
      activeElement = opener;
      const view = await render(
        <Banner visible={false} actions={[retry()]} message="Retrying" />
      );
      await view.rerender(
        <Banner visible actions={[retry()]} message="Retrying" />
      );

      // the last action goes, so focus is rescued to the message, which no
      // action tracker knows about
      await focusAction('Retry');
      await view.rerender(<Banner visible message="Retrying" />);
      activeElement = new FakeElement(true);

      await view.rerender(<Banner visible={false} message="Retrying" />);

      expect(opener.focus).toHaveBeenCalledTimes(1);
    });

    it('does not remember an element inside the banner as the one to go back to', async () => {
      // a re-show while focus is still inside, such as mid-hide
      const inside = new FakeElement(true);
      activeElement = inside;
      const view = await render(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );
      await view.rerender(
        <Banner visible actions={[retry()]} message="Message" />
      );

      await view.rerender(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );

      // giving focus back to it would put it into the now inert content
      expect(inside.focus).not.toHaveBeenCalled();
    });

    it('gives focus back to the element that had it when the banner showed', async () => {
      const opener = new FakeElement();
      const elsewhere = new FakeElement();
      activeElement = opener;
      const view = await render(<Banner visible={false} message="First" />);
      await view.rerender(<Banner visible message="First" />);

      // the user moves on, and the banner re-renders while still visible
      activeElement = elsewhere;
      await view.rerender(<Banner visible message="Second" />);
      activeElement = new FakeElement(true);

      await view.rerender(<Banner visible={false} message="Second" />);

      expect(opener.focus).toHaveBeenCalledTimes(1);
      expect(elsewhere.focus).not.toHaveBeenCalled();
    });

    it('does not give focus back to an element that left the document', async () => {
      const opener = new FakeElement();
      activeElement = opener;
      const view = await render(
        <Banner visible actions={[retry()]} message="Message" />
      );

      await focusAction('Retry');
      activeElement = new FakeElement(true);
      opener.isConnected = false;
      await view.rerender(
        <Banner visible={false} actions={[retry()]} message="Message" />
      );

      expect(opener.focus).not.toHaveBeenCalled();
    });

    it('still calls the consumer onFocus and onBlur', async () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      await render(
        <Banner
          visible
          actions={[{ ...retry(), onFocus, onBlur }]}
          message="Message"
        />
      );

      await focusAction('Retry');
      await fireEvent(surfaceOf('Retry'), 'blur');

      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });
  });
});

describe('animations', () => {
  let showCallback: (() => void) | undefined,
    hideCallback: (() => void) | undefined;

  beforeEach(() => {
    showCallback = jest.fn();
    hideCallback = jest.fn();
  });

  afterAll(() => {
    showCallback = undefined;
    hideCallback = undefined;
  });

  describe('when component is rendered hidden', () => {
    it('will not fire any callback on mount', async () => {
      await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible={false}
          message="Text"
        />
      );

      expect(showCallback).not.toHaveBeenCalled();
      expect(hideCallback).not.toHaveBeenCalled();

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).not.toHaveBeenCalled();
      expect(hideCallback).not.toHaveBeenCalled();
    });

    it('should fire onShowAnimationFinished upon opening', async () => {
      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible={false}
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);

      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );
      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(1);
      expect(hideCallback).toHaveBeenCalledTimes(0);
    });
  });

  describe('when component is rendered visible', () => {
    it('will not fire any callback on mount', async () => {
      await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );

      expect(showCallback).not.toHaveBeenCalled();
      expect(hideCallback).not.toHaveBeenCalled();

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).not.toHaveBeenCalled();
      expect(hideCallback).not.toHaveBeenCalled();
    });

    it('should fire onHideAnimationFinished upon closing', async () => {
      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);

      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible={false}
          message="Text"
        />
      );
      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(1);
    });

    it('keeps the content when a finished hide reports back after the next show', async () => {
      const reports = holdAnimationReports();

      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );
      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible={false}
          message="Text"
        />
      );
      await act(() => {
        jest.runAllTimers();
      });
      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );
      await act(() => {
        reports.release();
      });

      expect(screen.getByText('Text')).toBeOnTheScreen();
      expect(hideCallback).not.toHaveBeenCalled();
    });

    it('drops the report of a finished show that arrives after the next hide', async () => {
      const reports = holdAnimationReports();

      const view = await showBanner({
        onShowAnimationFinished: showCallback,
        onHideAnimationFinished: hideCallback,
        message: 'Text',
      });
      await act(() => {
        jest.runAllTimers();
      });
      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible={false}
          message="Text"
        />
      );
      await act(() => {
        reports.release();
      });

      expect(showCallback).not.toHaveBeenCalled();
    });

    const banner = (visible: boolean) => (
      <Banner
        onShowAnimationFinished={showCallback}
        onHideAnimationFinished={hideCallback}
        visible={visible}
        message="Text"
      />
    );

    it('reports one hide when a hide, a show and a hide all report late', async () => {
      const reports = holdAnimationReports();
      const view = await render(banner(true));
      await view.rerender(banner(false));
      await act(() => {
        jest.runAllTimers();
      });
      await view.rerender(banner(true));
      await view.rerender(banner(false));
      await act(() => {
        jest.runAllTimers();
      });
      await act(() => {
        reports.release();
      });

      expect(
        screen.queryByText('Text', { includeHiddenElements: true })
      ).toBeNull();
      expect(hideCallback).toHaveBeenCalledTimes(1);
    });

    it('reports one show when a show, a hide and a show all report late', async () => {
      const reports = holdAnimationReports();
      const view = await render(banner(false));
      await view.rerender(banner(true));
      await act(() => {
        jest.runAllTimers();
      });
      await view.rerender(banner(false));
      await view.rerender(banner(true));
      await act(() => {
        jest.runAllTimers();
      });
      await act(() => {
        reports.release();
      });

      expect(screen.getByText('Text')).toBeOnTheScreen();
      expect(showCallback).toHaveBeenCalledTimes(1);
    });
  });

  describe('when the theme changes while the component is mounted', () => {
    const themeWithSurface = (surface: string): Theme => ({
      ...LightTheme,
      colors: { ...LightTheme.colors, surface },
      motion: {
        ...LightTheme.motion,
        easing: {
          ...LightTheme.motion.easing,
          standardDecelerate: [...LightTheme.motion.easing.standardDecelerate],
          standardAccelerate: [...LightTheme.motion.easing.standardAccelerate],
        },
      },
    });

    it('should not cause another open/close animation', async () => {
      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          theme={themeWithSurface('white')}
          visible={false}
          message="Text"
        />
      );

      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          theme={themeWithSurface('white')}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(1);

      await view.rerender(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          theme={themeWithSurface('black')}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(1);
      expect(hideCallback).not.toHaveBeenCalled();
    });
  });

  describe('when the callbacks change while the component is mounted', () => {
    it('should not cause another open/close animation', async () => {
      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);

      const nextShowCallback = jest.fn();
      const nextHideCallback = jest.fn();

      await view.rerender(
        <Banner
          onShowAnimationFinished={nextShowCallback}
          onHideAnimationFinished={nextHideCallback}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);
      expect(nextShowCallback).toHaveBeenCalledTimes(0);
      expect(nextHideCallback).toHaveBeenCalledTimes(0);
    });

    it('should use the new callbacks upon opening/closing', async () => {
      const view = await render(
        <Banner
          onShowAnimationFinished={showCallback}
          onHideAnimationFinished={hideCallback}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);

      const nextShowCallback = jest.fn();
      const nextHideCallback = jest.fn();

      await view.rerender(
        <Banner
          onShowAnimationFinished={nextShowCallback}
          onHideAnimationFinished={nextHideCallback}
          visible
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);
      expect(nextShowCallback).toHaveBeenCalledTimes(0);
      expect(nextHideCallback).toHaveBeenCalledTimes(0);

      await view.rerender(
        <Banner
          onShowAnimationFinished={nextShowCallback}
          onHideAnimationFinished={nextHideCallback}
          visible={false}
          message="Text"
        />
      );

      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledTimes(0);
      expect(hideCallback).toHaveBeenCalledTimes(0);
      expect(nextShowCallback).toHaveBeenCalledTimes(0);
      expect(nextHideCallback).toHaveBeenCalledTimes(1);
    });
  });

  describe('with reduce motion', () => {
    it.each([
      { reduceMotion: 'off', show: 250, hide: 200 },
      { reduceMotion: 'on', show: 0, hide: 0 },
    ] as const)(
      'should open in $show ms and close in $hide ms when reduceMotion is "$reduceMotion"',
      async ({ reduceMotion, show, hide }) => {
        const withTiming = jest.mocked(Reanimated.withTiming);
        const makeBanner = (visible: boolean) => (
          <PaperProvider reduceMotion={reduceMotion}>
            <Banner visible={visible} message="Text" />
          </PaperProvider>
        );

        const view = await render(makeBanner(false));
        withTiming.mockClear();

        await view.rerender(makeBanner(true));
        await view.rerender(makeBanner(false));

        expect(
          withTiming.mock.calls.map(([, config]) => config?.duration)
        ).toEqual([show, hide]);
      }
    );

    it('still finishes the show and the hide when reduceMotion is "on"', async () => {
      const makeBanner = (visible: boolean) => (
        <PaperProvider reduceMotion="on">
          <Banner
            onShowAnimationFinished={showCallback}
            onHideAnimationFinished={hideCallback}
            visible={visible}
            actions={[{ label: 'Fix it', onPress: () => {} }]}
            message="Message"
          />
        </PaperProvider>
      );

      const view = await render(makeBanner(false));
      await view.rerender(makeBanner(true));
      await act(() => {
        jest.runAllTimers();
      });
      expect(showCallback).toHaveBeenCalledWith({ finished: true });

      await view.rerender(makeBanner(false));
      await act(() => {
        jest.runAllTimers();
      });

      // a 0 ms hide is still a finished one, so the content leaves the tree
      expect(hideCallback).toHaveBeenCalledWith({ finished: true });
      const ALL = { includeHiddenElements: true };
      expect(screen.queryByText('Message', ALL)).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Fix it', ...ALL })
      ).toBeNull();
    });

    it.each([
      { state: 'visible', visible: true },
      { state: 'hidden', visible: false },
    ])(
      'should not call the callbacks of a $state banner again when the OS setting changes',
      async ({ visible }) => {
        const addEventListener = jest.mocked(
          AccessibilityInfo.addEventListener
        );
        const reduceMotionListeners = () =>
          addEventListener.mock.calls
            .filter(([eventName]) => eventName === 'reduceMotionChanged')
            .map(([, listener]) => listener);
        addEventListener.mockClear();

        const makeBanner = (isVisible: boolean) => (
          <PaperProvider>
            <Banner
              onShowAnimationFinished={showCallback}
              onHideAnimationFinished={hideCallback}
              visible={isVisible}
              message="Text"
            />
          </PaperProvider>
        );

        // the callbacks don't fire on mount, so get to the state through a
        // real transition that fires one of them
        const view = await render(makeBanner(!visible));
        await view.rerender(makeBanner(visible));
        await act(() => {
          jest.runAllTimers();
        });
        expect(showCallback).toHaveBeenCalledTimes(visible ? 1 : 0);
        expect(hideCallback).toHaveBeenCalledTimes(visible ? 0 : 1);
        expect(reduceMotionListeners()).not.toHaveLength(0);

        for (const enabled of [true, false]) {
          await act(() => {
            reduceMotionListeners().forEach((listener) => listener(enabled));
          });
          await act(() => {
            jest.runAllTimers();
          });
        }

        expect(showCallback).toHaveBeenCalledTimes(visible ? 1 : 0);
        expect(hideCallback).toHaveBeenCalledTimes(visible ? 0 : 1);
      }
    );
  });
});

describe('interrupted animations', () => {
  // reanimated's timing runs against the fake timers under jest, and a new
  // animation started on the same shared value cancels the running one, which
  // reports through the very same callback with finished:false. that is what
  // drives the negative path here: without Banner's finished check, every
  // test below calls the consumer callback it says must stay silent.
  it('does not fire onHideAnimationFinished when hide is interrupted', async () => {
    const onHideAnimationFinished = jest.fn();
    const onShowAnimationFinished = jest.fn();

    const view = await render(
      <Banner
        visible
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );
    await act(() => {
      jest.runAllTimers();
    });

    // start hiding...
    await view.rerender(
      <Banner
        visible={false}
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );

    // ...and re-show while the hide animation is still running
    await view.rerender(
      <Banner
        visible
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );
    await act(() => {
      jest.runAllTimers();
    });

    expect(onHideAnimationFinished).not.toHaveBeenCalled();
    // the show that took over does finish, exactly once
    expect(onShowAnimationFinished).toHaveBeenCalledTimes(1);
    // the interrupted hide must also not unmount the content coming back in
    expect(screen.getByText('Text')).toBeOnTheScreen();
  });

  it('does not fire onShowAnimationFinished when show is interrupted', async () => {
    const onHideAnimationFinished = jest.fn();
    const onShowAnimationFinished = jest.fn();

    const view = await render(
      <Banner
        visible
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );
    await act(() => {
      jest.runAllTimers();
    });

    // let one full show/hide cycle complete, so the next show really runs
    await view.rerender(
      <Banner
        visible={false}
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );
    await act(() => {
      jest.runAllTimers();
    });
    onShowAnimationFinished.mockClear();
    onHideAnimationFinished.mockClear();

    // start showing...
    await view.rerender(
      <Banner
        visible
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );

    // ...and hide again while the show animation is still running
    await view.rerender(
      <Banner
        visible={false}
        onShowAnimationFinished={onShowAnimationFinished}
        onHideAnimationFinished={onHideAnimationFinished}
        message="Text"
      />
    );
    await act(() => {
      jest.runAllTimers();
    });

    expect(onShowAnimationFinished).not.toHaveBeenCalled();
    // the hide that took over does finish, exactly once
    expect(onHideAnimationFinished).toHaveBeenCalledTimes(1);
  });
});
