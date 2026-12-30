import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { getAnimatedStyle } from 'react-native-reanimated';

import { act, fireEvent, render, screen, userEvent } from '../../test-utils';
import { red500 } from '../../theme/colors';
import { LightTheme } from '../../theme/schemes';
import ListAccordion from '../List/ListAccordion';
import ListAccordionGroup from '../List/ListAccordionGroup';
import ListIcon from '../List/ListIcon';
import ListItem from '../List/ListItem';

afterEach(() => {
  jest.restoreAllMocks();
});

const styles = StyleSheet.create({
  coloring: {
    color: red500,
  },
});

it('renders list accordion with children', async () => {
  const tree = (
    await render(
      <ListAccordion
        left={(props) => <ListIcon {...props} icon="folder" />}
        title="Expandable list item"
      >
        <ListItem title="First Item" />
      </ListAccordion>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders multiline list accordion', async () => {
  const tree = (
    await render(
      <ListAccordion
        title="Expandable list item"
        description="Describes the expandable list item"
      >
        <ListItem title="List item 1" />
      </ListAccordion>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders list accordion with left items', async () => {
  const tree = (
    await render(
      <ListAccordion
        left={(props) => <ListIcon {...props} icon="star" />}
        title="Accordion item 1"
      >
        <ListItem
          left={(props) => <ListIcon {...props} icon="thumb-up" />}
          title="List item 1"
        />
      </ListAccordion>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders expanded accordion', async () => {
  const tree = (
    await render(
      <ListAccordion title="Accordion item 1" expanded>
        <ListItem title="List item 1" />
      </ListAccordion>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders list accordion with custom title and description styles', async () => {
  const tree = (
    await render(
      <ListAccordion
        title="Accordion item 1"
        description="Describes the expandable list item"
        titleStyle={styles.coloring}
        descriptionStyle={styles.coloring}
      >
        <ListItem title="List item 1" />
      </ListAccordion>
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('indents expanded accordion children without their own left/right when the accordion has a left icon', async () => {
  await render(
    <ListAccordion
      left={(props) => <ListIcon {...props} icon="folder" />}
      title="Accordion with indented children"
      expanded
    >
      <ListItem title="Child item" testID="accordion-child" />
    </ListAccordion>
  );

  expect(screen.getByTestId('accordion-child')).toHaveStyle({
    paddingStart: 40,
  });
});

it('does not indent expanded accordion children when the accordion has no left icon', async () => {
  await render(
    <ListAccordion title="Accordion without left icon" expanded>
      <ListItem title="Child item" testID="accordion-child" />
    </ListAccordion>
  );

  expect(screen.getByTestId('accordion-child')).not.toHaveStyle({
    paddingLeft: 40,
  });
});

it.each([
  ['the leading slot', { leading: <ListIcon icon="star" /> }],
  ['the trailing slot', { trailing: <ListIcon icon="star" /> }],
])(
  'does not indent expanded accordion children that use %s',
  async (_label, slots) => {
    await render(
      <ListAccordion
        left={(props) => <ListIcon {...props} icon="folder" />}
        title="Accordion with indented children"
        expanded
      >
        <ListItem title="Child item" testID="accordion-child" {...slots} />
      </ListAccordion>
    );

    expect(screen.getByTestId('accordion-child')).not.toHaveStyle({
      paddingLeft: 40,
    });
  }
);

it('keeps the content on screen until the collapse animation ends', async () => {
  await render(
    <ListAccordion title="Accordion item 1">
      <ListItem title="List item 1" />
    </ListAccordion>
  );

  expect(screen.queryByText('List item 1')).not.toBeOnTheScreen();

  await userEvent.press(screen.getByText('Accordion item 1'));

  expect(screen.getByText('List item 1')).toBeOnTheScreen();

  await userEvent.press(screen.getByText('Accordion item 1'));

  expect(screen.getByText('List item 1')).toBeOnTheScreen();

  await act(() => {
    jest.runAllTimers();
  });

  expect(screen.queryByText('List item 1')).not.toBeOnTheScreen();
});

it('clips the content only while it animates', async () => {
  await render(
    <ListAccordion title="Accordion item 1">
      <ListItem title="List item 1" testID="accordion-child" />
    </ListAccordion>
  );

  await userEvent.press(screen.getByText('Accordion item 1'));

  // The child sits in a measuring view inside the animated wrapper
  const getWrapperStyle = () => {
    const wrapper = screen.getByTestId('accordion-child').parent?.parent;

    if (!wrapper) {
      throw new Error('Expected the animated wrapper');
    }

    return getAnimatedStyle(wrapper);
  };

  expect(getWrapperStyle()).toMatchObject({ overflow: 'hidden' });

  await act(() => {
    jest.runAllTimers();
  });

  expect(getWrapperStyle()).toMatchObject({ overflow: 'visible' });
});

const UncontrolledAccordion = () => (
  <ListAccordion title="Accordion item 1">
    <ListItem title="List item 1" />
  </ListAccordion>
);

const ControlledAccordion = () => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <ListAccordion
      title="Accordion item 1"
      expanded={expanded}
      onPress={() => setExpanded((value) => !value)}
    >
      <ListItem title="List item 1" />
    </ListAccordion>
  );
};

it.each([
  ['an uncontrolled', UncontrolledAccordion],
  ['a controlled', ControlledAccordion],
])(
  'does not log an act warning when the expand animation of %s accordion ends',
  async (_label, Accordion) => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    await render(<Accordion />);

    await userEvent.press(screen.getByText('Accordion item 1'));

    // The animation ends outside `act`, as it does when a test waits for it
    jest.runAllTimers();
    await Promise.resolve();

    expect(consoleError).not.toHaveBeenCalled();
    expect(screen.getByText('List item 1')).toBeOnTheScreen();
  }
);

describe('ListAccordion', () => {
  it('should not throw an error when id={0}', async () => {
    const ListAccordionTest = () => (
      <ListAccordionGroup>
        <ListAccordion title="Testing list" id={0}>
          <View></View>
        </ListAccordion>
      </ListAccordionGroup>
    );

    await expect(render(<ListAccordionTest />)).resolves.toBeDefined();
  });

  it('expands the accordion with id={0} when it is the controlled expandedId', async () => {
    await render(
      <ListAccordionGroup expandedId={0} onAccordionPress={() => {}}>
        <ListAccordion title="First accordion" id={0}>
          <ListItem title="First accordion item" />
        </ListAccordion>
        <ListAccordion title="Second accordion" id={1}>
          <ListItem title="Second accordion item" />
        </ListAccordion>
      </ListAccordionGroup>
    );

    expect(screen.getByText('First accordion item')).toBeOnTheScreen();
    expect(screen.queryByText('Second accordion item')).not.toBeOnTheScreen();
  });

  it('calls onPress and expands the accordion inside an uncontrolled group', async () => {
    const onPress = jest.fn();
    await render(
      <ListAccordionGroup>
        <ListAccordion title="First accordion" id="first" onPress={onPress}>
          <ListItem title="First accordion item" />
        </ListAccordion>
        <ListAccordion title="Second accordion" id="second">
          <ListItem title="Second accordion item" />
        </ListAccordion>
      </ListAccordionGroup>
    );

    await userEvent.press(screen.getByText('First accordion'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('First accordion item')).toBeOnTheScreen();

    await userEvent.press(screen.getByText('Second accordion'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Second accordion item')).toBeOnTheScreen();
  });

  it('calls both onPress and onAccordionPress inside a controlled group', async () => {
    const onPress = jest.fn();
    const onAccordionPress = jest.fn();
    await render(
      <ListAccordionGroup
        expandedId="second"
        onAccordionPress={onAccordionPress}
      >
        <ListAccordion title="First accordion" id="first" onPress={onPress}>
          <ListItem title="First accordion item" />
        </ListAccordion>
      </ListAccordionGroup>
    );

    await userEvent.press(screen.getByText('First accordion'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onAccordionPress).toHaveBeenCalledTimes(1);
    expect(onAccordionPress).toHaveBeenCalledWith('first');
    expect(onPress.mock.invocationCallOrder[0]).toBeLessThan(
      onAccordionPress.mock.invocationCallOrder[0]
    );
    expect(screen.queryByText('First accordion item')).not.toBeOnTheScreen();
  });

  it('should throw an error when id={""}', async () => {
    const ListAccordionTest = () => (
      <ListAccordionGroup>
        <ListAccordion title="Testing list" id={''}>
          <View></View>
        </ListAccordion>
      </ListAccordionGroup>
    );

    await expect(render(<ListAccordionTest />)).rejects.toThrow(
      'List.Accordion is used inside a List.AccordionGroup without specifying an id prop.'
    );
  });

  it.each([
    ['collapsed', false],
    ['expanded', true],
  ])('keeps the title on onSurface when %s', async (_label, expanded) => {
    await render(
      <ListAccordion title="Accordion item 1" expanded={expanded}>
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(screen.getByText('Accordion item 1')).toHaveStyle({
      color: LightTheme.colors.onSurface,
    });
  });

  it('hits the container heights without measuring the description', async () => {
    await render(
      <ListAccordion title="Accordion item 1" testID="list-accordion">
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(screen.getByTestId('list-accordion')).toHaveStyle({
      minHeight: 56,
      paddingVertical: 8,
    });
  });

  it('keeps the two line container height once a description is present', async () => {
    await render(
      <ListAccordion
        title="Accordion item 1"
        description="Describes the expandable list item"
        testID="list-accordion"
      >
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(screen.getByTestId('list-accordion')).toHaveStyle({
      minHeight: 72,
      paddingVertical: 8,
    });

    await fireEvent(
      screen.getByText('Describes the expandable list item'),
      'textLayout',
      { nativeEvent: { lines: [{}, {}] } }
    );

    expect(screen.getByTestId('list-accordion')).toHaveStyle({
      minHeight: 72,
      paddingVertical: 12,
    });
  });

  it('uses the expand token for the chevron', async () => {
    await render(
      <ListAccordion title="Accordion item 1">
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(
      screen.getByText('chevron-down', { includeHiddenElements: true })
    ).toHaveStyle({
      color: LightTheme.colors.onSurface,
    });
  });

  it('applies the theme override to title and description typography', async () => {
    await render(
      <ListAccordion
        title="Accordion item 1"
        description="Describes the expandable list item"
        theme={{
          fonts: { bodyLarge: { fontSize: 99 }, bodyMedium: { fontSize: 77 } },
        }}
      >
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(screen.getByText('Accordion item 1')).toHaveStyle({ fontSize: 99 });
    expect(screen.getByText('Describes the expandable list item')).toHaveStyle({
      fontSize: 77,
    });
  });

  it('renders a selected accordion on the secondary container', async () => {
    await render(
      <ListAccordion title="Accordion item 1" description="Supporting" selected>
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(screen.getByText('Accordion item 1')).toHaveStyle({
      color: LightTheme.colors.onSecondaryContainer,
    });
    expect(screen.getByText('Supporting')).toHaveStyle({
      color: LightTheme.colors.onSecondaryContainer,
    });
  });

  // The name is a regex because the icon mock renders the glyph name as text
  it('announces the expanded state to screen readers', async () => {
    await render(
      <ListAccordion title="Accordion item 1">
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    const header = screen.getByRole('button', { name: /^Accordion item 1/ });

    expect(header).toBeCollapsed();

    await userEvent.press(header);

    expect(
      screen.getByRole('button', { name: /^Accordion item 1/ })
    ).toBeExpanded();
  });

  it('announces a selected accordion to screen readers', async () => {
    await render(
      <ListAccordion title="Accordion item 1" selected>
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    expect(
      screen.getByRole('button', { name: /^Accordion item 1/ })
    ).toBeSelected();
  });

  it('announces a selected accordion with aria-pressed on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await render(
      <ListAccordion title="Accordion item 1" selected>
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    const header = screen.getByRole('button', { name: /^Accordion item 1/ });

    expect(header).toHaveProp('aria-pressed', true);
    expect(header).not.toBeSelected();
  });

  it('renders a disabled accordion header in onSurface at 38% opacity', async () => {
    await render(
      <ListAccordion
        title="Accordion item 1"
        description="Supporting"
        left={(props) => <ListIcon {...props} icon="folder" />}
        selected
        disabled
      >
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    for (const text of ['Accordion item 1', 'Supporting']) {
      expect(screen.getByText(text)).toHaveStyle({
        color: LightTheme.colors.onSurface,
      });
    }
    for (const icon of ['folder', 'chevron-down']) {
      expect(
        screen.getByText(icon, { includeHiddenElements: true })
      ).toHaveStyle({ color: LightTheme.colors.onSurface });
    }
    // The name also holds the glyph name the icon mock renders
    expect(
      screen.getByRole('button', { name: /Accordion item 1/ }).children[0]
    ).toHaveStyle({ opacity: 0.38 });
  });

  it('does not expand a disabled accordion and announces it as disabled', async () => {
    const onPress = jest.fn();
    await render(
      <ListAccordion title="Accordion item 1" onPress={onPress} disabled>
        <ListItem title="List item 1" />
      </ListAccordion>
    );

    const header = screen.getByRole('button', { name: /^Accordion item 1/ });

    expect(header).toBeDisabled();

    await userEvent.press(header);

    expect(onPress).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: /^Accordion item 1/ })
    ).toBeCollapsed();
    expect(screen.queryByText('List item 1')).not.toBeOnTheScreen();
  });
});
