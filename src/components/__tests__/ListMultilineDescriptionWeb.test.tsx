import { Text } from 'react-native';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act } from '@testing-library/react-native';

import { render, screen } from '../../test-utils';
// The bare specifier resolves to .native under the jest preset, so the web file
// needs the extension or it never runs. There is no DOM here, so the few DOM
// APIs the hook reads are faked below.
import { useMultilineDescription } from '../List/useMultilineDescription.tsx';

class FakeElement {
  offsetHeight = 0;
  lineHeight = '20px';
  fontSize = '14px';
  // A scaled container shrinks the transformed box, not the layout height.
  getBoundingClientRect = () => ({ height: 0 });
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: () => void;
  observe = jest.fn<(node: FakeElement) => void>();
  disconnect = jest.fn<() => void>();

  constructor(callback: () => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
}

let current: FakeElement | null = null;
const getElementById = jest.fn<(id: string) => FakeElement | null>(
  () => current
);

const define = (target: object, key: string, value: unknown) =>
  Object.defineProperty(target, key, {
    value,
    configurable: true,
    writable: true,
  });

const Probe = ({
  hasDescriptionText = true,
}: {
  hasDescriptionText?: boolean;
}) => {
  const { isMultiline, descriptionProps } =
    useMultilineDescription(hasDescriptionText);

  return (
    <Text testID="description" nativeID={descriptionProps.nativeID}>
      {isMultiline ? 'multiline' : 'single line'}
    </Text>
  );
};

const element = (offsetHeight: number) => {
  const node = new FakeElement();
  node.offsetHeight = offsetHeight;
  return node;
};

const reflow = async (node: FakeElement, offsetHeight: number) => {
  node.offsetHeight = offsetHeight;
  const observer = FakeResizeObserver.instances.find((instance) =>
    instance.observe.mock.calls.some(([observed]) => observed === node)
  );

  await act(() => {
    observer?.callback();
  });
};

describe('useMultilineDescription (web)', () => {
  beforeEach(() => {
    current = null;
    FakeResizeObserver.instances = [];
    define(globalThis, 'HTMLElement', FakeElement);
    define(globalThis, 'ResizeObserver', FakeResizeObserver);
    define(globalThis, 'document', { getElementById });
    define(globalThis, 'getComputedStyle', (node: FakeElement) => ({
      lineHeight: node.lineHeight,
      fontSize: node.fontSize,
    }));
  });

  afterEach(() => {
    getElementById.mockClear();
  });

  it('finds the description by the nativeID it gives the Text', async () => {
    current = element(20);
    await render(<Probe />);

    const [[id]] = getElementById.mock.calls;

    expect(screen.getByTestId('description')).toHaveProp('nativeID', id);
  });

  it('keeps a description on one line at two-line spacing', async () => {
    current = element(20);
    await render(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');
  });

  it('detects a description that wraps to more lines', async () => {
    current = element(40);
    await render(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('multiline');
  });

  it('measures the layout height, so a scaled-in container still counts', async () => {
    // getBoundingClientRect reports 0, as inside a Menu scaling in from 0.
    current = element(40);
    await render(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('multiline');
  });

  it('falls back to 1.2 times the font size for `line-height: normal`', async () => {
    current = element(17);
    current.lineHeight = 'normal';
    await render(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');

    await reflow(current, 34);

    expect(screen.getByTestId('description')).toHaveTextContent('multiline');
  });

  it('measures a hidden description once it is laid out', async () => {
    current = element(0);
    await render(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');

    await reflow(current, 40);

    expect(screen.getByTestId('description')).toHaveTextContent('multiline');
  });

  it('re-measures when the description reflows', async () => {
    current = element(40);
    await render(<Probe />);

    await reflow(current, 20);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');
  });

  it('does not measure a custom description', async () => {
    current = element(40);
    await render(<Probe hasDescriptionText={false} />);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');
    expect(getElementById).not.toHaveBeenCalled();
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it('measures a description Text that replaced a custom description', async () => {
    const { rerender } = await render(<Probe hasDescriptionText={false} />);

    current = element(40);
    await rerender(<Probe />);

    expect(screen.getByTestId('description')).toHaveTextContent('multiline');
    expect(FakeResizeObserver.instances[0].observe).toHaveBeenCalledWith(
      current
    );
  });

  it('drops the three-line state when the description Text goes away', async () => {
    current = element(40);
    const { rerender } = await render(<Probe />);

    await rerender(<Probe hasDescriptionText={false} />);

    expect(screen.getByTestId('description')).toHaveTextContent('single line');
    expect(FakeResizeObserver.instances[0].disconnect).toHaveBeenCalled();
  });

  it('stops observing when the row unmounts', async () => {
    current = element(40);
    const { unmount } = await render(<Probe />);

    await unmount();

    expect(FakeResizeObserver.instances[0].disconnect).toHaveBeenCalled();
  });
});
