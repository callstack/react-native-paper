import * as React from 'react';
import { Platform, View } from 'react-native';

import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { fireEvent, render, screen, userEvent } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import ListAccordion from '../List/ListAccordion';
import ListAccordionGroup from '../List/ListAccordionGroup';
import ListItem from '../List/ListItem';
import ListSelectionGroup from '../List/ListSelectionGroup';

afterEach(() => {
  jest.restoreAllMocks();
});

const SingleSelect = ({ initial = null }: { initial?: string | null }) => {
  const [value, setValue] = React.useState(initial);

  return (
    <ListSelectionGroup value={value} onValueChange={setValue}>
      <ListItem title="Standard" value="standard" />
      <ListItem title="Express" value="express" />
    </ListSelectionGroup>
  );
};

const MultiSelect = () => {
  const [value, setValue] = React.useState<string[]>([]);

  return (
    <ListSelectionGroup multiSelect value={value} onValueChange={setValue}>
      <ListItem title="Olives" value="olives" />
      <ListItem title="Basil" value="basil" />
    </ListSelectionGroup>
  );
};

describe('List.SelectionGroup with single select', () => {
  it('announces the group and its rows as radio buttons', async () => {
    await render(
      <ListSelectionGroup
        value="express"
        onValueChange={() => {}}
        aria-label="Delivery"
        testID="group"
      >
        <ListItem title="Standard" value="standard" />
        <ListItem title="Express" value="express" />
      </ListSelectionGroup>
    );

    expect(screen.getByTestId('group')).toHaveProp('role', 'radiogroup');
    expect(screen.getByLabelText('Delivery')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Standard' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Express' })).toBeChecked();
  });

  it('moves the selection to the pressed row', async () => {
    await render(<SingleSelect />);

    await userEvent.press(screen.getByRole('radio', { name: 'Standard' }));
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();

    await userEvent.press(screen.getByRole('radio', { name: 'Express' }));
    expect(screen.getByRole('radio', { name: 'Standard' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Express' })).toBeChecked();
  });

  it('keeps the selected row selected when it is pressed again', async () => {
    await render(<SingleSelect initial="express" />);

    await userEvent.press(screen.getByRole('radio', { name: 'Express' }));

    expect(screen.getByRole('radio', { name: 'Express' })).toBeChecked();
  });

  it('highlights only the selected row', async () => {
    await render(<SingleSelect initial="express" />);

    expect(screen.getByRole('radio', { name: 'Express' })).toHaveStyle({
      backgroundColor: LightTheme.colors.secondaryContainer,
    });
    expect(screen.getByRole('radio', { name: 'Standard' })).not.toHaveStyle({
      backgroundColor: LightTheme.colors.secondaryContainer,
    });
  });
});

describe('List.SelectionGroup with multiple select', () => {
  it('adds and removes rows from the selection', async () => {
    await render(<MultiSelect />);

    await userEvent.press(screen.getByRole('checkbox', { name: 'Olives' }));
    await userEvent.press(screen.getByRole('checkbox', { name: 'Basil' }));

    expect(screen.getByRole('checkbox', { name: 'Olives' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Basil' })).toBeChecked();

    await userEvent.press(screen.getByRole('checkbox', { name: 'Olives' }));

    expect(screen.getByRole('checkbox', { name: 'Olives' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Basil' })).toBeChecked();
  });

  it('reports the whole selection and leaves the given value unchanged', async () => {
    const onValueChange = jest.fn();
    const value = ['basil'];
    await render(
      <ListSelectionGroup
        multiSelect
        value={value}
        onValueChange={onValueChange}
      >
        <ListItem title="Olives" value="olives" />
        <ListItem title="Basil" value="basil" />
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('checkbox', { name: 'Olives' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['basil', 'olives']);

    await userEvent.press(screen.getByRole('checkbox', { name: 'Basil' }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);

    expect(value).toEqual(['basil']);
  });
});

describe('List.Item in a List.SelectionGroup', () => {
  it('stays a plain row without a value', async () => {
    const onPress = jest.fn<() => void>();
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListItem title="Standard" value="standard" />
        <ListItem title="Add an address" onPress={onPress} />
      </ListSelectionGroup>
    );

    await userEvent.press(
      screen.getByRole('button', { name: 'Add an address' })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('calls its own onPress as well as changing the selection', async () => {
    const onPress = jest.fn<() => void>();
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListItem title="Standard" value="standard" onPress={onPress} />
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('radio', { name: 'Standard' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('standard');
  });

  it('does not select a disabled row', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListItem title="Standard" value="standard" disabled />
      </ListSelectionGroup>
    );

    const row = screen.getByRole('radio', { name: 'Standard' });
    expect(row).toBeDisabled();

    await userEvent.press(row);

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps a role set by the caller', async () => {
    await render(
      <ListSelectionGroup value="standard" onValueChange={() => {}}>
        <ListItem title="Standard" value="standard" role="option" />
      </ListSelectionGroup>
    );

    expect(screen.getByRole('option', { name: 'Standard' })).toBeSelected();
  });

  it('is found through views in between', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <View>
          <ListItem title="Standard" value="standard" />
        </View>
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('radio', { name: 'Standard' }));

    expect(onValueChange).toHaveBeenCalledWith('standard');
  });

  it('selects on Space release on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const onValueChange = jest.fn();
    const space = { nativeEvent: { key: ' ' }, preventDefault: jest.fn() };
    await render(
      <ListSelectionGroup multiSelect value={[]} onValueChange={onValueChange}>
        <ListItem title="Olives" value="olives" />
      </ListSelectionGroup>
    );

    const row = screen.getByRole('checkbox', { name: 'Olives' });
    await fireEvent(row, 'keyDown', space);
    expect(space.preventDefault).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();

    await fireEvent(row, 'keyUp', space);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(['olives']);
  });

  it('calls its own key handlers as well as selecting on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const onKeyDown = jest.fn<() => void>();
    const onKeyUp = jest.fn<() => void>();
    const onValueChange = jest.fn();
    const space = { nativeEvent: { key: ' ' }, preventDefault: jest.fn() };
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListItem
          title="Standard"
          value="standard"
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        />
      </ListSelectionGroup>
    );

    const row = screen.getByRole('radio', { name: 'Standard' });
    await fireEvent(row, 'keyDown', space);
    await fireEvent(row, 'keyUp', space);

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyUp).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('standard');
  });

  it('cancels the Space press when focus leaves the row on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const onValueChange = jest.fn();
    const onBlur = jest.fn();
    const space = { nativeEvent: { key: ' ' }, preventDefault: jest.fn() };
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListItem title="Standard" value="standard" onBlur={onBlur} />
      </ListSelectionGroup>
    );

    const row = screen.getByRole('radio', { name: 'Standard' });
    await fireEvent(row, 'keyDown', space);
    await fireEvent(row, 'blur');
    await fireEvent(row, 'keyUp', space);

    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

// The expand button's name is a regex because the icon mock renders the glyph
// name as text
describe('List.Accordion in a List.SelectionGroup', () => {
  it('selects from the row without expanding', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup multiSelect value={[]} onValueChange={onValueChange}>
        <ListAccordion title="Vegetables" value="vegetables">
          <ListItem title="Carrots" value="carrots" />
        </ListAccordion>
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('checkbox', { name: 'Vegetables' }));

    expect(onValueChange).toHaveBeenCalledWith(['vegetables']);
    expect(screen.queryByText('Carrots')).not.toBeOnTheScreen();
  });

  it('expands from its trailing button without selecting', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup multiSelect value={[]} onValueChange={onValueChange}>
        <ListAccordion title="Vegetables" value="vegetables">
          <ListItem title="Carrots" value="carrots" />
        </ListAccordion>
      </ListSelectionGroup>
    );

    const expandButton = screen.getByRole('button', { name: /^Vegetables/ });
    expect(expandButton).toBeCollapsed();

    await userEvent.press(expandButton);

    expect(screen.getByRole('button', { name: /^Vegetables/ })).toBeExpanded();
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.press(screen.getByRole('checkbox', { name: 'Carrots' }));

    expect(onValueChange).toHaveBeenCalledWith(['carrots']);
  });

  it('calls onPress from the trailing button when the expanded state is controlled', async () => {
    const onPress = jest.fn<() => void>();
    await render(
      <ListSelectionGroup value={null} onValueChange={() => {}}>
        <ListAccordion
          title="Vegetables"
          value="vegetables"
          expanded={false}
          onPress={onPress}
        >
          <ListItem title="Carrots" value="carrots" />
        </ListAccordion>
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('radio', { name: 'Vegetables' }));
    expect(onPress).not.toHaveBeenCalled();

    await userEvent.press(screen.getByRole('button', { name: /^Vegetables/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('works together with a List.AccordionGroup', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListAccordionGroup>
          <ListAccordion title="Vegetables" id="1" value="vegetables">
            <ListItem title="Carrots" value="carrots" />
          </ListAccordion>
        </ListAccordionGroup>
      </ListSelectionGroup>
    );

    await userEvent.press(screen.getByRole('button', { name: /^Vegetables/ }));
    expect(screen.getByRole('radio', { name: 'Carrots' })).toBeOnTheScreen();
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.press(screen.getByRole('radio', { name: 'Vegetables' }));
    expect(onValueChange).toHaveBeenCalledWith('vegetables');
  });

  it('expands from the whole row without a value', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListAccordion title="Vegetables">
          <ListItem title="Carrots" value="carrots" />
        </ListAccordion>
      </ListSelectionGroup>
    );

    expect(screen.queryByRole('radio')).not.toBeOnTheScreen();

    await userEvent.press(screen.getByRole('button', { name: /^Vegetables/ }));

    expect(screen.getByRole('radio', { name: 'Carrots' })).toBeOnTheScreen();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disables both the row and the trailing button', async () => {
    const onValueChange = jest.fn();
    await render(
      <ListSelectionGroup value={null} onValueChange={onValueChange}>
        <ListAccordion title="Vegetables" value="vegetables" disabled>
          <ListItem title="Carrots" value="carrots" />
        </ListAccordion>
      </ListSelectionGroup>
    );

    const row = screen.getByRole('radio', { name: 'Vegetables' });
    const expandButton = screen.getByRole('button', { name: /^Vegetables/ });
    expect(row).toBeDisabled();
    expect(expandButton).toBeDisabled();

    await userEvent.press(row);
    await userEvent.press(expandButton);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByText('Carrots')).not.toBeOnTheScreen();
  });
});
