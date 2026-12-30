import * as React from 'react';
import { Platform, View } from 'react-native';

import { afterEach, expect, it, jest } from '@jest/globals';
import { fireEvent, userEvent } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import PaperProvider from '../../core/PaperProvider';
import { render, screen } from '../../test-utils';
import FAB from '../FAB';

jest.mock('react-native-reanimated', () => {
  const ReanimatedModule = jest.requireActual<
    typeof import('react-native-reanimated')
  >('react-native-reanimated');

  return {
    __esModule: true,
    ...ReanimatedModule,
    default: ReanimatedModule.default,
    measure: jest.fn(),
    withSpring: jest.fn(ReanimatedModule.withSpring),
  };
});

afterEach(() => {
  jest.mocked(Reanimated.measure).mockReset();
  jest.restoreAllMocks();
});

it('renders extended FAB expanded', async () => {
  const tree = (
    await render(<FAB.Extended icon="plus" label="New message" expanded />)
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('expands to fit the measured label width', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  jest.mocked(Reanimated.measure).mockReturnValue({
    x: 0,
    y: 0,
    width: 80,
    height: 20,
    pageX: 0,
    pageY: 0,
  });

  const ref = React.createRef<React.ComponentRef<typeof View>>();
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      style={{}}
      ref={ref}
    />
  );
  await jest.runAllTimersAsync();

  if (!ref.current) {
    throw new Error('Expected FAB ref to be attached');
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const animatedComponent = ref.current as unknown as {
    props: Record<string, unknown>;
  };
  expect(Reanimated.getAnimatedStyle(animatedComponent)).toMatchObject({
    width: 144,
  });
});

it('renders extended FAB collapsed', async () => {
  const tree = (
    await render(
      <FAB.Extended icon="plus" label="New message" expanded={false} />
    )
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders extended FAB not visible', async () => {
  const tree = (
    await render(
      <FAB.Extended icon="plus" label="New message" expanded visible={false} />
    )
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders extended FAB medium size', async () => {
  const tree = (
    await render(
      <FAB.Extended icon="plus" label="New message" expanded size="medium" />
    )
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders extended FAB large size', async () => {
  const tree = (
    await render(
      <FAB.Extended icon="plus" label="New message" expanded size="large" />
    )
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders extended FAB transitioning to collapsed', async () => {
  const { rerender, toJSON } = await render(
    <FAB.Extended icon="plus" label="New message" expanded />
  );
  await rerender(
    <FAB.Extended icon="plus" label="New message" expanded={false} />
  );
  expect(toJSON()).toMatchSnapshot();
});

it('keeps the expand and collapse springs on with reduceMotion="off" whatever the device setting', async () => {
  const { rerender } = await render(
    <PaperProvider reduceMotion="off">
      <FAB.Extended icon="plus" label="New message" expanded />
    </PaperProvider>
  );
  await jest.runAllTimersAsync();
  jest.mocked(Reanimated.withSpring).mockClear();

  await rerender(
    <PaperProvider reduceMotion="off">
      <FAB.Extended icon="plus" label="New message" expanded={false} />
    </PaperProvider>
  );
  await jest.runAllTimersAsync();
  await rerender(
    <PaperProvider reduceMotion="off">
      <FAB.Extended icon="plus" label="New message" expanded />
    </PaperProvider>
  );
  await jest.runAllTimersAsync();

  expect(
    jest
      .mocked(Reanimated.withSpring)
      .mock.calls.map(([, config]) => config?.reduceMotion)
  ).toEqual([
    Reanimated.ReduceMotion.Never,
    Reanimated.ReduceMotion.Never,
    Reanimated.ReduceMotion.Never,
    Reanimated.ReduceMotion.Never,
  ]);
});

it('uses label as default aria-label', async () => {
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      testID="extended-fab"
    />
  );

  expect(screen.getByLabelText('New message')).toBeOnTheScreen();
});

it('respects explicit aria-label', async () => {
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      aria-label="Create new message"
      testID="extended-fab"
    />
  );

  expect(screen.getByLabelText('Create new message')).toBeOnTheScreen();
});

it('calls onPress when pressed', async () => {
  const user = userEvent.setup();
  const onPress = jest.fn();
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      onPress={onPress}
      testID="extended-fab"
    />
  );
  await user.press(screen.getByRole('button', { name: 'New message' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('forwards event object to onPress', async () => {
  const onPress = jest.fn();
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      onPress={onPress}
      testID="extended-fab"
    />
  );
  await fireEvent(
    screen.getByRole('button', { name: 'New message' }),
    'onPress',
    {
      key: 'value',
    }
  );
  expect(onPress).toHaveBeenCalledWith({ key: 'value' });
});

it('calls onLongPress and onPressOut when long pressed', async () => {
  const user = userEvent.setup();
  const onLongPress = jest.fn();
  const onPressOut = jest.fn();
  await render(
    <FAB.Extended
      icon="plus"
      label="New message"
      expanded
      onLongPress={onLongPress}
      onPressOut={onPressOut}
      delayLongPress={300}
    />
  );
  await user.longPress(screen.getByRole('button', { name: 'New message' }), {
    duration: 400,
  });
  expect(onLongPress).toHaveBeenCalledTimes(1);
  expect(onPressOut).toHaveBeenCalledTimes(1);
});

it('renders with a removed variant and warns about the one to use', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

  await render(
    <FAB.Extended
      icon="plus"
      label="Compose"
      expanded
      // @ts-expect-error: a removed 6.0 alpha variant, passed from JavaScript
      variant="tonalPrimary"
      onPress={() => {}}
    />
  );

  expect(screen.getByRole('button', { name: 'Compose' })).toBeOnTheScreen();
  expect(warn).toHaveBeenCalledWith(
    'FAB: `variant="tonalPrimary"` was removed in 6.x, use `variant="primaryContainer"` instead. Falling back to `variant="primaryContainer"`.'
  );
});

it('renders with a removed size and warns about the one to use', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

  await render(
    <FAB.Extended
      icon="plus"
      label="Compose"
      expanded
      // @ts-expect-error: a removed 5.x size, passed from JavaScript
      size="small"
      onPress={() => {}}
    />
  );

  expect(screen.getByRole('button', { name: 'Compose' })).toBeOnTheScreen();
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('`size="small"` was removed in 6.x')
  );
});
