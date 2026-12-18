import * as React from 'react';
import {
  AccessibilityInfo,
  PixelRatio,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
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
import { userEvent } from '@testing-library/react-native';
import { getAnimatedStyle } from 'react-native-reanimated';

import { LocaleProvider } from '../../../core/locale';
import PaperProvider from '../../../core/PaperProvider';
import { render, screen, within } from '../../../test-utils';
import { LightTheme } from '../../../theme/schemes';
import Checkbox from '../../Checkbox';
import type { DataTableColumn } from '../../DataTable/columns';
import DataTable from '../../DataTable/DataTable';
import * as utils from '../../DataTable/utils';
import IconButton from '../../IconButton/IconButton';

const columns: readonly DataTableColumn[] = [
  { key: 'name', flex: 2 },
  { key: 'calories', numeric: true },
];

const tableColumns: readonly DataTableColumn[] = [
  { key: 'name' },
  { key: 'calories', numeric: true },
];

const Table = ({
  children,
  ...props
}: Partial<React.ComponentProps<typeof DataTable>> = {}) => (
  <DataTable
    aria-label="Nutrition"
    columns={tableColumns}
    rowCount={6}
    {...props}
  >
    <DataTable.Header>
      <DataTable.Title
        column="name"
        onPress={() => {}}
        sortDirection="ascending"
      >
        Dessert
      </DataTable.Title>
      <DataTable.Title column="calories">Calories</DataTable.Title>
    </DataTable.Header>
    {children ?? (
      <DataTable.Row testID="row" index={2}>
        <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        <DataTable.Cell column="calories">159</DataTable.Cell>
      </DataTable.Row>
    )}
  </DataTable>
);

// Cells of a row-focused table are hidden from the accessibility tree on
// purpose, so layout assertions have to look past that.
const hidden = { includeHiddenElements: true };

// The text node inside a cell carries the clamping and the alignment. It has
// no testID of its own - components no longer derive one from their parent -
// so reach it through the cell.
const cellText = (testID: string) =>
  within(screen.getByTestId(testID, hidden)).getByText(/\S/);

// The sort indicator is hidden from the accessibility tree and has no testID
// of its own, so reach it as the first child of its title.
const sortIndicator = (testID: string) => {
  // eslint-disable-next-line testing-library/no-node-access -- the indicator is hidden and has no testID, and only its animated style is under test.
  const [indicator] = screen.getByTestId(testID).children;

  if (indicator == null || typeof indicator === 'string') {
    throw new Error(`${testID} renders no sort indicator`);
  }

  return indicator;
};

// A table reads the font scale from the window; a title or cell outside one
// reads it from PixelRatio.
const mockFontScale = (fontScale: number) => {
  jest.mocked(useWindowDimensions).mockReturnValue({
    fontScale,
    width: 750,
    height: 1334,
    scale: 2,
  });
  jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(fontScale);
};

afterEach(() => {
  Platform.OS = 'ios';
  mockFontScale(1);
});

describe('DataTable', () => {
  it('names itself as a table', async () => {
    await render(<Table testID="table" />);

    const table = screen.getByTestId('table');

    expect(table).toHaveProp('role', 'table');
  });

  it('exposes row and column counts on the web', async () => {
    Platform.OS = 'web';

    await render(<Table testID="table" columns={columns} />);

    const table = screen.getByTestId('table');

    // Six data rows plus the header row.
    expect(table).toHaveProp('aria-rowcount', 7);
    expect(table).toHaveProp('aria-colcount', 2);
  });

  it('does not name the container on native, where it would swallow the rows', async () => {
    await render(<Table testID="table" />);

    const table = screen.getByTestId('table');

    // A container with an accessibility label becomes a single screen-reader
    // stop on Android, hiding every row inside it.
    expect(table).not.toHaveProp('aria-label');
    expect(table).not.toHaveProp('accessibilityLabel');
  });

  it('names the container on the web, where the role makes it meaningful', async () => {
    Platform.OS = 'web';

    await render(<Table testID="table" />);

    const table = screen.getByTestId('table');

    expect(table).toHaveProp('aria-label', 'Nutrition');
  });

  it('renders a pagination next to the table on the web, where a table holds only rows', async () => {
    Platform.OS = 'web';

    await render(
      <Table testID="wrapper" style={{ margin: 4 }}>
        <DataTable.Row index={0}>
          <DataTable.Cell column="name">Cupcake</DataTable.Cell>
          <DataTable.Cell column="calories">356</DataTable.Cell>
        </DataTable.Row>
        <DataTable.Pagination
          testID="pager"
          page={0}
          numberOfPages={3}
          onPageChange={() => {}}
        />
      </Table>
    );

    const wrapper = screen.getByTestId('wrapper');
    const table = within(wrapper).getByLabelText('Nutrition');

    expect(wrapper).not.toHaveProp('role');
    expect(wrapper).toHaveStyle({ margin: 4 });
    expect(table).toHaveProp('role', 'table');
    expect(table).toHaveProp('aria-rowcount', 7);
    expect(within(table).queryByTestId('pager')).toBeNull();
    expect(within(wrapper).getByTestId('pager')).toBeOnTheScreen();
  });

  it('keeps every aria prop on the table when a pagination moves next to it on the web', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable
        testID="wrapper"
        aria-label="Orders"
        aria-labelledby="orders-heading"
        aria-describedby="orders-note"
      >
        <DataTable.Pagination
          page={0}
          numberOfPages={3}
          onPageChange={() => {}}
        />
      </DataTable>
    );

    const wrapper = screen.getByTestId('wrapper');
    const table = within(wrapper).getByLabelText('Orders');

    expect(table).toHaveProp('role', 'table');
    expect(table).toHaveProp('aria-labelledby', 'orders-heading');
    expect(table).toHaveProp('aria-describedby', 'orders-note');
    expect(wrapper).not.toHaveProp('aria-labelledby');
    expect(wrapper).not.toHaveProp('aria-describedby');
  });

  it('hides the pagination with the table when a pagination moves next to it on the web', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable testID="wrapper" aria-label="Orders" aria-hidden>
        <DataTable.Pagination
          page={0}
          numberOfPages={3}
          onPageChange={() => {}}
        />
      </DataTable>
    );

    const wrapper = screen.getByTestId('wrapper', {
      includeHiddenElements: true,
    });
    const table = within(wrapper).getByLabelText('Orders', {
      includeHiddenElements: true,
    });

    expect(wrapper).toHaveProp('aria-hidden', true);
    expect(table).not.toHaveProp('aria-hidden');
  });

  it('keeps a pagination inside the table on native', async () => {
    await render(
      <Table testID="table">
        <DataTable.Pagination
          testID="pager"
          page={0}
          numberOfPages={3}
          onPageChange={() => {}}
        />
      </Table>
    );

    const table = screen.getByTestId('table');

    expect(table).toHaveProp('role', 'table');
    expect(within(table).getByTestId('pager')).toBeOnTheScreen();
  });

  it('keeps a column title that took over an index when the previous one unmounts', async () => {
    const TitledTable = ({ first }: { first: boolean }) => (
      <DataTable columns={tableColumns}>
        <DataTable.Header>
          {first ? (
            <DataTable.Title column="name">Dessert</DataTable.Title>
          ) : null}
          <DataTable.Title column="name">Treat</DataTable.Title>
          <DataTable.Title column="calories">Calories</DataTable.Title>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell column="name">Cupcake</DataTable.Cell>
          <DataTable.Cell column="calories">356</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    const view = await render(<TitledTable first />);

    await view.rerender(<TitledTable first={false} />);

    expect(
      screen.getByRole('row', { name: 'Treat, Cupcake, Calories, 356' })
    ).toBeOnTheScreen();
  });

  it('falls back to the earlier column title when the later one unmounts', async () => {
    const TitledTable = ({ second }: { second: boolean }) => (
      <DataTable columns={tableColumns}>
        <DataTable.Header>
          <DataTable.Title column="name">Dessert</DataTable.Title>
          {second ? (
            <DataTable.Title column="name">Treat</DataTable.Title>
          ) : null}
          <DataTable.Title column="calories">Calories</DataTable.Title>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell column="name">Cupcake</DataTable.Cell>
          <DataTable.Cell column="calories">356</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    const view = await render(<TitledTable second />);

    expect(
      screen.getByRole('row', { name: 'Treat, Cupcake, Calories, 356' })
    ).toBeOnTheScreen();

    await view.rerender(<TitledTable second={false} />);

    expect(
      screen.getByRole('row', { name: 'Dessert, Cupcake, Calories, 356' })
    ).toBeOnTheScreen();
  });

  it('keeps grid attributes off native, where they mean nothing', async () => {
    await render(<Table testID="table" columns={columns} />);

    expect(screen.getByTestId('table')).not.toHaveProp('aria-rowcount');
  });
});

describe('DataTable.Row', () => {
  it('announces a row as one item naming every column', async () => {
    await render(<Table />);

    expect(
      screen.getByRole('row', {
        name: 'Dessert, Frozen yogurt, Calories, 159, row 3 of 6',
      })
    ).toBeOnTheScreen();
  });

  it('names a cell a consumer component renders, not just an inline one', async () => {
    const CaloriesCell = ({ value }: { value: number }) => (
      <DataTable.Cell column="calories">{value}</DataTable.Cell>
    );

    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <CaloriesCell value={159} />
        </DataTable.Row>
      </Table>
    );

    expect(
      screen.getByRole('row', {
        name: 'Dessert, Frozen yogurt, Calories, 159, row 3 of 6',
      })
    ).toBeOnTheScreen();
  });

  it('keeps text outside a cell reachable instead of hiding it with the row', async () => {
    await render(
      <Table>
        <DataTable.Row testID="row" index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
          <Text>Updated today</Text>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('row')).not.toHaveProp('accessible', true);
    expect(screen.getByText('Updated today')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dessert, Frozen yogurt')).toBeOnTheScreen();
  });

  it('keeps a cell holding an array of controls out of the row label', async () => {
    const actions = ['Edit', 'Delete'];

    await render(
      <Table>
        <DataTable.Row testID="row" index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories" aria-label="Actions">
            {actions.map((action) => (
              <IconButton
                key={action}
                icon="pencil"
                aria-label={action}
                onPress={() => {}}
              />
            ))}
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // A `map` result is an array, not one element, and must not pass as text.
    expect(screen.getByTestId('row')).not.toHaveProp('accessible', true);
    expect(screen.getByRole('button', { name: 'Edit' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeOnTheScreen();
  });

  it('keeps content next to a cell in a fragment reachable', async () => {
    await render(
      <Table>
        <DataTable.Row testID="row" index={2}>
          <>
            <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
            <Text>Updated today</Text>
          </>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('row')).not.toHaveProp('accessible', true);
    expect(screen.getByText('Updated today')).toBeOnTheScreen();
  });

  it('announces a row of cells in a fragment as one item', async () => {
    await render(
      <Table>
        <DataTable.Row index={2}>
          <>
            <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
            <DataTable.Cell column="calories">159</DataTable.Cell>
          </>
        </DataTable.Row>
      </Table>
    );

    expect(
      screen.getByRole('row', {
        name: 'Dessert, Frozen yogurt, Calories, 159, row 3 of 6',
      })
    ).toBeOnTheScreen();
  });

  it('reads a cell of text and numbers next to each other as one value', async () => {
    const calories = 159;

    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories">{calories} kcal</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(
      screen.getByRole('row', {
        name: 'Dessert, Frozen yogurt, Calories, 159 kcal, row 3 of 6',
      })
    ).toBeOnTheScreen();
  });

  it('keeps a component that renders no cell reachable', async () => {
    const Note = () => <Text>Updated today</Text>;

    await render(
      <Table>
        <DataTable.Row testID="row" index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <Note />
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('row')).not.toHaveProp('accessible', true);
    expect(screen.getByText('Updated today')).toBeOnTheScreen();
  });

  it('does not repeat the column name when a cell carries its own label', async () => {
    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories" aria-label="One fifty nine">
            159
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // Not "Calories, One fifty nine" - the label is already complete.
    expect(
      screen.getByRole('row', {
        name: 'Dessert, Frozen yogurt, One fifty nine, row 3 of 6',
      })
    ).toBeOnTheScreen();
  });

  it('does not report a read-only row as disabled', async () => {
    await render(<Table />);

    expect(
      screen.getByRole('row', { name: /Frozen yogurt/ })
    ).not.toBeDisabled();
  });

  it('announces a pressable row as a button so it reads as activatable', async () => {
    await render(
      <Table>
        <DataTable.Row index={2} onPress={() => {}}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories" numeric>
            159
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(
      screen.getByRole('button', { name: /Frozen yogurt/ })
    ).toBeOnTheScreen();
  });

  it('keeps a pressable row out of the tab order on the web', async () => {
    Platform.OS = 'web';

    const onPress = jest.fn<() => void>();

    await render(
      <Table>
        <DataTable.Row testID="row" index={2} onPress={onPress}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    const row = screen.getByTestId('row');

    // A table row cannot also be a button, so it must not be a Tab stop that
    // announces itself as a plain row. A click still presses it.
    expect(row).toHaveProp('role', 'row');
    expect(row).toHaveProp('tabIndex', -1);

    await userEvent.press(row);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('lets a consumer put a pressable row back in the tab order', async () => {
    Platform.OS = 'web';

    await render(
      <Table>
        <DataTable.Row testID="row" index={2} onPress={() => {}} tabIndex={0}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('row')).toHaveProp('tabIndex', 0);
  });

  it('leaves the position out when the row has no index', async () => {
    await render(
      <DataTable columns={[{ key: 'name' }]}>
        <DataTable.Header>
          <DataTable.Title column="name">Dessert</DataTable.Title>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(
      screen.getByRole('row', { name: 'Dessert, Frozen yogurt' })
    ).toBeOnTheScreen();
  });

  it('leaves the total out when the table has no row count', async () => {
    await render(
      <DataTable columns={[{ key: 'name' }]}>
        <DataTable.Row index={0}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(
      screen.getByRole('row', { name: 'Frozen yogurt, row 1' })
    ).toBeOnTheScreen();
  });

  it('numbers rows against the whole set when only a page is rendered', async () => {
    Platform.OS = 'web';

    await render(<Table />);

    // Row index 2 of the data set, 1-based, offset by the header row.
    expect(screen.getByTestId('row')).toHaveProp('aria-rowindex', 4);
  });

  it('does not offset rows when the table has no header', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable testID="table" rowCount={6} hasHeader={false}>
        <DataTable.Row testID="row" index={2}>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('table')).toHaveProp('aria-rowcount', 6);
    expect(screen.getByTestId('row')).toHaveProp('aria-rowindex', 3);
  });

  it('warns about a row with no index in a table with a row count', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <DataTable rowCount={1}>
        <DataTable.Row>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`index`'));
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });

  it('lets a control inside a pressable row keep its own stop', async () => {
    await render(
      <Table>
        <DataTable.Row index={2} testID="row" onPress={() => {}}>
          <DataTable.Cell column="name">
            <Checkbox
              status="checked"
              testID="row-checkbox"
              aria-label="Pick"
            />
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // Left unset, the row would default to being one accessibility element
    // and the checkbox would be out of reach.
    expect(screen.getByTestId('row')).toHaveProp('accessible', false);
    expect(screen.getByTestId('row-checkbox')).toBeOnTheScreen();
  });
});

describe('DataTable.Title sort announcement', () => {
  let announce: jest.SpiedFunction<
    typeof AccessibilityInfo.announceForAccessibility
  >;

  beforeEach(() => {
    // The React Native preset already mocks AccessibilityInfo, so the spy
    // starts with earlier tests' calls on it.
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => {});
    announce.mockClear();
  });

  afterEach(() => {
    announce.mockRestore();
  });

  const SortedTable = ({
    sortedBy,
    direction,
    labels,
  }: {
    sortedBy: 'name' | 'calories';
    direction: 'ascending' | 'descending';
    labels?: React.ComponentProps<typeof DataTable.Title>['labels'];
  }) => (
    <DataTable columns={tableColumns}>
      <DataTable.Header>
        <DataTable.Title
          column="name"
          onPress={() => {}}
          sortDirection={sortedBy === 'name' ? direction : undefined}
          labels={labels}
        >
          Dessert
        </DataTable.Title>
        <DataTable.Title
          column="calories"
          onPress={() => {}}
          sortDirection={sortedBy === 'calories' ? direction : undefined}
          labels={labels}
        >
          Calories
        </DataTable.Title>
      </DataTable.Header>
    </DataTable>
  );

  it('does not announce the sort a table mounts with', async () => {
    await render(<SortedTable sortedBy="name" direction="ascending" />);

    expect(announce).not.toHaveBeenCalled();
  });

  it('announces a new direction once, with the column name', async () => {
    const view = await render(
      <SortedTable sortedBy="name" direction="ascending" />
    );

    await view.rerender(<SortedTable sortedBy="name" direction="descending" />);

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Dessert, sorted descending');
  });

  it('announces only the column that gained the sort', async () => {
    const view = await render(
      <SortedTable sortedBy="name" direction="ascending" />
    );

    await view.rerender(
      <SortedTable sortedBy="calories" direction="ascending" />
    );

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Calories, sorted ascending');
  });

  it('announces with localized wording', async () => {
    const labels = {
      ascending: 'rosnąco',
      descending: 'malejąco',
    };
    const view = await render(
      <SortedTable sortedBy="name" direction="ascending" labels={labels} />
    );

    await view.rerender(
      <SortedTable sortedBy="name" direction="descending" labels={labels} />
    );

    expect(announce).toHaveBeenCalledWith('Dessert, malejąco');
  });

  it('leaves the announcement to the screen reader on the web', async () => {
    Platform.OS = 'web';

    const view = await render(
      <SortedTable sortedBy="name" direction="ascending" />
    );

    await view.rerender(<SortedTable sortedBy="name" direction="descending" />);

    expect(announce).not.toHaveBeenCalled();
  });
});

describe('DataTable.Cell', () => {
  it('falls back to per-cell focus when a cell is interactive', async () => {
    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name" onPress={() => {}}>
            Frozen yogurt
          </DataTable.Cell>
          <DataTable.Cell column="calories" numeric>
            159
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // The row must not swallow the pressable cell.
    expect(screen.queryByRole('row', { name: /Frozen yogurt/ })).toBeNull();
    expect(
      screen.getByRole('cell', { name: 'Dessert, Frozen yogurt' })
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('cell', { name: 'Calories, 159' })
    ).toBeOnTheScreen();
  });

  it('does not collapse a row whose cell holds an element, even when labelled', async () => {
    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories" aria-label="Selected">
            <Checkbox
              status="unchecked"
              onPress={() => {}}
              testID="row-checkbox"
              aria-label="Pick"
            />
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // An element owns its own semantics and may be interactive, so collapsing
    // the row would put it out of reach.
    expect(screen.queryByRole('row', { name: /Frozen yogurt/ })).toBeNull();
    expect(screen.getByTestId('row-checkbox')).toBeOnTheScreen();
  });

  it('does not wrap element content in an accessibility element of its own', async () => {
    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row index={2}>
          <DataTable.Cell column="name" testID="cell" aria-label="Selected">
            <Checkbox
              status="checked"
              testID="row-checkbox"
              aria-label="Pick"
            />
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // Making the cell accessible would swallow the checkbox's own state.
    expect(screen.getByTestId('cell')).not.toHaveProp('accessible', true);
    expect(screen.getByTestId('row-checkbox')).toBeOnTheScreen();
  });

  it('does not name a cell after its column when it holds a control', async () => {
    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name" testID="cell">
            <Checkbox
              status="checked"
              testID="row-checkbox"
              aria-label="Pick"
            />
          </DataTable.Cell>
          <DataTable.Cell column="calories" numeric>
            159
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // Not "Dessert" - the column name on the container would bury the
    // checkbox's own role and state behind it.
    expect(screen.getByTestId('cell')).not.toHaveProp('aria-label');
    expect(screen.getByTestId('row-checkbox')).toBeOnTheScreen();
  });

  it('treats a cell label as the complete name, not a value to decorate', async () => {
    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row index={2}>
          <DataTable.Cell column="name" aria-label="Ninety nine">
            99
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    // Not "Dessert, Ninety nine" - an explicit label replaces the composed one.
    expect(screen.getByRole('cell', { name: 'Ninety nine' })).toBeOnTheScreen();
  });

  it('gives one stop per cell under nativeFocusMode="cell"', async () => {
    await render(<Table nativeFocusMode="cell" />);

    expect(screen.queryByRole('row', { name: /Frozen yogurt/ })).toBeNull();
    expect(
      screen.getByRole('cell', { name: 'Dessert, Frozen yogurt' })
    ).toBeOnTheScreen();
  });

  it('numbers columns on the web', async () => {
    Platform.OS = 'web';

    await render(
      <Table>
        <DataTable.Row index={2}>
          <DataTable.Cell column="name" testID="first">
            Frozen yogurt
          </DataTable.Cell>
          <DataTable.Cell column="calories" testID="second" numeric>
            159
          </DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('first')).toHaveProp('aria-colindex', 1);
    expect(screen.getByTestId('second')).toHaveProp('aria-colindex', 2);
    expect(screen.getByTestId('second')).toHaveProp('role', 'cell');
    // The roles already say which column a cell is in; repeating it in the
    // name would make linear reading twice as long.
    expect(screen.getByTestId('first')).not.toHaveProp('aria-label');
  });

  it('renders element content verbatim, without a text container', async () => {
    const tree = (
      await render(
        <DataTable.Cell testID="table-cell">
          <Checkbox
            status="checked"
            testID="table-cell-checkbox"
            aria-label="Select row"
          />
        </DataTable.Cell>
      )
    ).toJSON();

    expect(screen.getByTestId('table-cell-checkbox')).toBeOnTheScreen();
    expect(tree).toMatchSnapshot();
  });

  it('lets essential data wrap as soon as text is enlarged at all', async () => {
    // Android's display-size setting narrows the layout without moving the
    // font scale much, so content truncates well before 2x.
    mockFontScale(1.15);

    await render(
      <DataTable.Cell testID="small-bump">Frozen yogurt</DataTable.Cell>
    );

    expect(cellText('small-bump')).not.toHaveProp('numberOfLines');
  });

  it('honours an explicit limit when text is enlarged', async () => {
    // Asking for 2 lines means 2 lines. Quietly granting more at large scale
    // would override an instruction the consumer gave deliberately.
    mockFontScale(2);

    await render(
      <DataTable.Cell testID="pinned" numberOfLines={2}>
        Frozen yogurt
      </DataTable.Cell>
    );

    expect(cellText('pinned')).toHaveProp('numberOfLines', 2);
  });

  it('clamps to one line by default and honours an explicit limit', async () => {
    await render(
      <>
        <DataTable.Cell testID="clamped">Frozen yogurt</DataTable.Cell>
        <DataTable.Cell testID="wrapping" numberOfLines={0}>
          Frozen yogurt
        </DataTable.Cell>
      </>
    );

    expect(cellText('clamped')).toHaveProp('numberOfLines', 1);
    expect(cellText('wrapping')).not.toHaveProp('numberOfLines');
  });
});

describe('DataTable.Title', () => {
  it('does not present an unsortable column as a control', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title testID="title">Calories</DataTable.Title>
      </DataTable.Header>
    );

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('title')).not.toBeDisabled();
  });

  it('makes every column header its own stop on native', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title testID="plain">Calories per piece</DataTable.Title>
      </DataTable.Header>
    );

    // Otherwise the header's text is absorbed by whatever ancestor happens to
    // be focusable, and the columns are read as one run-on stop.
    expect(screen.getByTestId('plain')).toHaveProp('accessible', true);
  });

  it('keeps an unsortable column header out of the Android keyboard order', async () => {
    Platform.OS = 'android';

    await render(
      <DataTable.Header>
        <DataTable.Title testID="plain">Fat (g)</DataTable.Title>
      </DataTable.Header>
    );

    // On Android `accessible` also makes a view keyboard focusable, so a
    // hardware keyboard would stop on a header with nothing to activate.
    // TalkBack still reads it as one stop.
    const title = screen.getByTestId('plain');
    expect(title).toHaveProp('accessible', false);
    expect(title).toHaveProp('screenReaderFocusable', true);
  });

  it('keeps a sortable column header in the Android keyboard order', async () => {
    Platform.OS = 'android';

    await render(
      <DataTable.Header>
        <DataTable.Title onPress={() => {}} sortDirection="ascending">
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    expect(
      screen.getByRole('button', { name: 'Dessert, sorted ascending' })
    ).toHaveProp('accessible', true);
  });

  it('renders element content outside a text container', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title testID="title" numberOfLines={1}>
          <Checkbox
            status="checked"
            testID="select-all"
            aria-label="Select all"
          />
        </DataTable.Title>
      </DataTable.Header>
    );

    // Inside a Text the checkbox is inlined into the text: Android clips it to
    // `numberOfLines` and iOS exposes it as an attachment, not a checkbox.
    let node = screen.getByTestId('select-all').parent;
    while (node && node !== screen.getByTestId('title')) {
      expect(node.type).not.toBe('Text');
      node = node.parent;
    }

    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeChecked();
  });

  it('lets a control inside a column header keep its own stop', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title testID="title">
          <Checkbox
            status="checked"
            testID="select-all"
            aria-label="Select all"
          />
        </DataTable.Title>
      </DataTable.Header>
    );

    // Made one accessibility element, the header would swallow the checkbox.
    expect(screen.getByTestId('title')).not.toHaveProp('accessible', true);
    expect(screen.getByTestId('select-all')).toBeOnTheScreen();
  });

  it('announces a sortable column and its sort state', async () => {
    await render(<Table />);

    expect(
      screen.getByRole('button', { name: 'Dessert, sorted ascending' })
    ).toBeOnTheScreen();
  });

  it('takes localized sort wording', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title
          onPress={() => {}}
          sortDirection="descending"
          labels={{
            ascending: 'rosnąco',
            descending: 'malejąco',
          }}
        >
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    expect(
      screen.getByRole('button', { name: 'Dessert, malejąco' })
    ).toBeOnTheScreen();
  });

  it('keeps the default wording for a direction it is not given', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title
          onPress={() => {}}
          sortDirection="ascending"
          labels={{ descending: 'malejąco' }}
        >
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    expect(
      screen.getByRole('button', { name: 'Dessert, sorted ascending' })
    ).toBeOnTheScreen();
  });

  it('exposes sort state and column semantics on the web', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable.Header>
        <DataTable.Title
          testID="sortable"
          column={0}
          onPress={() => {}}
          sortDirection="ascending"
        >
          Dessert
        </DataTable.Title>
        <DataTable.Title testID="plain" column={1} numeric>
          Calories
        </DataTable.Title>
      </DataTable.Header>
    );

    const sortable = screen.getByTestId('sortable');

    expect(sortable).toHaveProp('role', 'columnheader');
    expect(sortable).toHaveProp('aria-sort', 'ascending');
    expect(sortable).toHaveProp('aria-colindex', 1);

    const plain = screen.getByTestId('plain');

    expect(plain).toHaveProp('aria-colindex', 2);
    // An unsortable column advertises no sort state at all.
    expect(plain).not.toHaveProp('aria-sort');
  });

  it('advertises a sortable but unsorted column on the web', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable.Header>
        <DataTable.Title testID="title" onPress={() => {}}>
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    expect(screen.getByTestId('title')).toHaveProp('aria-sort', 'none');
  });

  it('puts a button inside a sortable column header on the web', async () => {
    Platform.OS = 'web';

    const onPress = jest.fn();

    await render(
      <DataTable.Header>
        <DataTable.Title
          testID="title"
          aria-label="Sort by dessert"
          onPress={onPress}
          sortDirection="ascending"
        >
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    const header = screen.getByTestId('title');
    const button = within(header).getByRole('button', {
      name: 'Sort by dessert',
    });

    expect(header).toHaveProp('role', 'columnheader');
    expect(header).not.toHaveProp('aria-label');

    await userEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps a sortable title one button on native', async () => {
    await render(
      <DataTable.Header>
        <DataTable.Title testID="title" onPress={() => {}}>
          Dessert
        </DataTable.Title>
      </DataTable.Header>
    );

    // Native has no column-header role, so the title itself is the control.
    expect(screen.getByTestId('title')).toHaveProp('role', 'button');
  });

  it('rotates the sort indicator when the direction changes', async () => {
    const view = await render(
      <DataTable.Title
        testID="title"
        onPress={() => {}}
        sortDirection="ascending"
      >
        Calories
      </DataTable.Title>
    );

    await view.rerender(
      <DataTable.Title
        testID="title"
        onPress={() => {}}
        sortDirection="descending"
      >
        Calories
      </DataTable.Title>
    );

    expect(getAnimatedStyle(sortIndicator('title'))).toMatchObject({
      transform: [{ rotate: '180deg' }],
      transitionProperty: 'transform',
      transitionDuration: LightTheme.motion.duration.short3,
    });
  });

  it('skips the rotation under reduced motion', async () => {
    await render(
      <PaperProvider reduceMotion="on">
        <DataTable.Title
          testID="title"
          onPress={() => {}}
          sortDirection="ascending"
        >
          Calories
        </DataTable.Title>
      </PaperProvider>
    );

    expect(getAnimatedStyle(sortIndicator('title'))).toMatchObject({
      transitionDuration: 0,
    });
  });

  it.each(['onLongPress', 'onPressIn', 'onPressOut'] as const)(
    'is an enabled control with only %s, takes the press and calls it',
    async (name) => {
      const handler = jest.fn<(e: GestureResponderEvent) => void>();
      const parent = jest.fn<(e: GestureResponderEvent) => void>();
      await render(
        <Pressable onPress={parent}>
          <DataTable.Title {...{ [name]: handler }}>Dessert</DataTable.Title>
        </Pressable>
      );

      expect(screen.getByText('Dessert')).not.toBeDisabled();

      if (name === 'onLongPress') {
        await userEvent.longPress(screen.getByText('Dessert'));
      } else {
        await userEvent.press(screen.getByText('Dessert'));
      }

      expect(handler).toHaveBeenCalledTimes(1);
      expect(parent).not.toHaveBeenCalled();
    }
  );

  it.each([
    { when: 'without a touch handler', props: {} },
    { when: 'when disabled', props: { onPress: () => {}, disabled: true } },
  ])('takes no touches outside its bounds $when', async ({ props }) => {
    await render(
      <DataTable.Title testID="title" hitSlop={16} {...props}>
        Dessert
      </DataTable.Title>
    );

    expect(screen.getByTestId('title')).not.toHaveProp('hitSlop');
  });

  it('is reported as enabled with a touch handler, even with aria-disabled', async () => {
    await render(
      <DataTable.Title testID="title" onPress={() => {}} aria-disabled>
        Dessert
      </DataTable.Title>
    );

    expect(screen.getByTestId('title')).not.toBeDisabled();
  });

  it('is not disabled when no press handler is passed', async () => {
    await render(<DataTable.Title>Dessert</DataTable.Title>);

    expect(screen.getByText('Dessert')).not.toBeDisabled();
  });

  it('lets a press reach the parent when no press handler is passed', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    await render(
      <Pressable onPress={onPress}>
        <DataTable.Title>Dessert</DataTable.Title>
      </Pressable>
    );

    await userEvent.press(screen.getByText('Dessert'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('calls onPress when the title is pressed', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    await render(<DataTable.Title onPress={onPress}>Dessert</DataTable.Title>);

    await userEvent.press(screen.getByText('Dessert'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled when the disabled prop is passed', async () => {
    const onPress = jest.fn<(e: GestureResponderEvent) => void>();
    await render(
      <DataTable.Title disabled onPress={onPress}>
        Dessert
      </DataTable.Title>
    );

    expect(screen.getByText('Dessert')).toBeDisabled();

    await userEvent.press(screen.getByText('Dessert'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('stays a disabled control when only the disabled prop is passed', async () => {
    await render(<DataTable.Title disabled>Dessert</DataTable.Title>);

    expect(screen.getByText('Dessert')).toBeDisabled();
  });

  it('drops a button role when no press handler is passed', async () => {
    await render(<DataTable.Title role="button">Dessert</DataTable.Title>);

    expect(screen.queryByRole('button')).not.toBeOnTheScreen();

    // hiding the element instead would silence the title text
    expect(screen.getByText('Dessert')).toBeOnTheScreen();
  });

  it('keeps a button role carrying a state when no press handler is passed', async () => {
    // a toggle reports a state of its own, so the role reporting it stays: a
    // state a presentational element carries goes unannounced
    await render(
      <DataTable.Title role="button" aria-checked>
        Dessert
      </DataTable.Title>
    );

    expect(screen.getByRole('button')).toHaveProp('aria-checked', true);
  });
});

describe('DataTable column contract', () => {
  it('shares width and alignment from a single definition', async () => {
    await render(
      <DataTable columns={columns}>
        <DataTable.Header>
          <DataTable.Title testID="title" column="name">
            Dessert
          </DataTable.Title>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell testID="cell" column="name">
            Frozen yogurt
          </DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('title')).toHaveStyle({ flex: 2 });
    expect(screen.getByTestId('cell', hidden)).toHaveStyle({ flex: 2 });
  });

  it('lets an explicit style win over the shared definition', async () => {
    await render(
      <DataTable columns={columns}>
        <DataTable.Row>
          <DataTable.Cell testID="cell" column="name" style={{ flex: 5 }}>
            Frozen yogurt
          </DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('cell', hidden)).toHaveStyle({ flex: 5 });
  });

  it('resolves cells by key, not by their place among siblings', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable columns={tableColumns}>
        <DataTable.Row>
          <>
            <DataTable.Cell testID="first" column="name">
              Frozen yogurt
            </DataTable.Cell>
            <DataTable.Cell testID="second" column="calories">
              159
            </DataTable.Cell>
          </>
        </DataTable.Row>
      </DataTable>
    );

    // A fragment is one child to its row, so a positional guess would put
    // both cells in the first column.
    expect(screen.getByTestId('first')).toHaveProp('aria-colindex', 1);
    expect(screen.getByTestId('second')).toHaveProp('aria-colindex', 2);
    expect(cellText('second')).toHaveStyle({ textAlign: 'right' });
  });

  it('warns about a cell that names no column of the table', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <DataTable columns={columns}>
        <DataTable.Row>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="fat">6</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`column`'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"fat"'));

    warn.mockRestore();
  });

  it('names cells from a title a consumer component renders', async () => {
    const SortTitle = (props: React.ComponentProps<typeof DataTable.Title>) => (
      <DataTable.Title onPress={() => {}} {...props} />
    );

    await render(
      <DataTable columns={tableColumns} nativeFocusMode="cell">
        <DataTable.Header>
          <SortTitle column="name">Dessert</SortTitle>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(
      screen.getByRole('cell', { name: 'Dessert, Frozen yogurt' })
    ).toBeOnTheScreen();
  });

  it('names a cell from an explicit label when the header is not text', async () => {
    await render(
      <DataTable columns={[{ key: 'selected' }]} nativeFocusMode="cell">
        <DataTable.Header>
          <DataTable.Title column="selected" aria-label="Selected">
            <Checkbox status="checked" aria-label="Select all" />
          </DataTable.Title>
        </DataTable.Header>
        <DataTable.Row>
          <DataTable.Cell column="selected">Yes</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(
      screen.getByRole('cell', { name: 'Selected, Yes' })
    ).toBeOnTheScreen();
  });

  it('keeps declared widths when columns must not shrink', async () => {
    await render(
      <DataTable columns={[{ key: 'name', width: 120 }]} layout="fixed">
        <DataTable.Row>
          <DataTable.Cell testID="cell" column="name">
            Frozen yogurt
          </DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('cell', hidden)).toHaveStyle({
      width: 120,
      flexShrink: 0,
    });
  });

  it('lays out fluid tables at full width and fixed ones at content width', async () => {
    await render(
      <>
        <DataTable testID="fluid">
          <DataTable.Row>
            <DataTable.Cell>Frozen yogurt</DataTable.Cell>
          </DataTable.Row>
        </DataTable>
        <DataTable
          testID="fixed"
          columns={[{ key: 'name', width: 120 }]}
          layout="fixed"
        >
          <DataTable.Row>
            <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          </DataTable.Row>
        </DataTable>
      </>
    );

    expect(screen.getByTestId('fluid')).toHaveStyle({ width: '100%' });
    expect(screen.getByTestId('fixed')).not.toHaveStyle({ width: '100%' });
  });

  it('warns when a fixed column has no width to hold', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const fixedColumns: readonly DataTableColumn[] = [{ key: 'name', flex: 2 }];

    const FixedTable = ({ name }: { name: string }) => (
      <DataTable columns={fixedColumns} layout="fixed">
        <DataTable.Row>
          <DataTable.Cell column="name">{name}</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    const view = await render(<FixedTable name="Frozen yogurt" />);

    // A re-render with the same columns, such as a page change, stays quiet.
    await view.rerender(<FixedTable name="Cupcake" />);

    const fixedWarnings = warn.mock.calls.filter(([message]) =>
      String(message).includes('layout="fixed"')
    );

    expect(fixedWarnings).toHaveLength(1);

    warn.mockRestore();
  });
});

describe('DataTable metrics', () => {
  it('separates rows and the header with the divider color role', async () => {
    await render(
      <DataTable>
        <DataTable.Header testID="header">
          <DataTable.Title>Dessert</DataTable.Title>
        </DataTable.Header>
        <DataTable.Row testID="row">
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    // The same role `Divider` uses, in both themes.
    expect(screen.getByTestId('header')).toHaveStyle({
      borderBottomColor: LightTheme.colors.outlineVariant,
    });
    expect(screen.getByTestId('row')).toHaveStyle({
      borderBottomColor: LightTheme.colors.outlineVariant,
    });
  });

  it('keeps rows at a touch-target height with room for wrapped content', async () => {
    await render(
      <DataTable>
        <DataTable.Row testID="row">
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('row')).toHaveStyle({
      minHeight: 48,
      paddingHorizontal: 16,
      paddingVertical: 4,
    });
  });
});

describe('DataTable alignment', () => {
  it('aligns start and numeric columns against the writing direction', async () => {
    await render(
      <>
        <DataTable.Cell testID="start">Frozen yogurt</DataTable.Cell>
        <DataTable.Cell testID="numeric" numeric>
          159
        </DataTable.Cell>
        <DataTable.Cell testID="center" align="center">
          6
        </DataTable.Cell>
      </>
    );

    expect(screen.getByTestId('start')).toHaveStyle({
      justifyContent: 'flex-start',
    });
    expect(cellText('start')).toHaveStyle({
      textAlign: 'left',
    });
    expect(screen.getByTestId('numeric')).toHaveStyle({
      justifyContent: 'flex-end',
    });
    expect(cellText('numeric')).toHaveStyle({
      textAlign: 'right',
      // Tabular figures keep digits lined up between rows.
      fontVariant: ['tabular-nums'],
    });
    expect(cellText('center')).toHaveStyle({
      textAlign: 'center',
    });
  });

  it('keeps physical text alignment in right-to-left layouts on native', async () => {
    await render(
      <LocaleProvider direction="rtl">
        <DataTable.Cell testID="start">Frozen yogurt</DataTable.Cell>
        <DataTable.Cell testID="numeric" numeric>
          159
        </DataTable.Cell>
      </LocaleProvider>
    );

    // iOS and Android mirror `left` and `right` in RTL layouts themselves, so
    // mapping them here too would flip the alignment twice.
    expect(cellText('start')).toHaveStyle({
      textAlign: 'left',
    });
    expect(cellText('numeric')).toHaveStyle({
      textAlign: 'right',
    });
    // `justifyContent` is logical, so it resolves against the direction on its
    // own and must not be mirrored here too.
    expect(screen.getByTestId('numeric')).toHaveStyle({
      justifyContent: 'flex-end',
    });
  });

  it('mirrors text alignment in right-to-left layouts on the web', async () => {
    Platform.OS = 'web';

    await render(
      <LocaleProvider direction="rtl">
        <DataTable.Cell testID="start">Frozen yogurt</DataTable.Cell>
        <DataTable.Cell testID="numeric" numeric>
          159
        </DataTable.Cell>
      </LocaleProvider>
    );

    expect(cellText('start')).toHaveStyle({
      textAlign: 'right',
    });
    expect(cellText('numeric')).toHaveStyle({
      textAlign: 'left',
    });
  });

  it('treats `numeric` as the data and `align` as the position', async () => {
    await render(
      <>
        <DataTable.Cell testID="default" numeric>
          159
        </DataTable.Cell>
        <DataTable.Cell testID="centered" numeric align="center">
          159
        </DataTable.Cell>
        <DataTable.Cell testID="text" align="end">
          Shipped
        </DataTable.Cell>
      </>
    );

    // Numbers land at the end of the column unless told otherwise.
    expect(screen.getByTestId('default')).toHaveStyle({
      justifyContent: 'flex-end',
    });

    // A centred column of numbers still gets lined-up digits.
    expect(screen.getByTestId('centered')).toHaveStyle({
      justifyContent: 'center',
    });
    expect(cellText('centered')).toHaveStyle({
      fontVariant: ['tabular-nums'],
    });

    // Non-numeric content can still be end-aligned, without tabular figures.
    expect(screen.getByTestId('text')).toHaveStyle({
      justifyContent: 'flex-end',
    });
    expect(cellText('text')).not.toHaveStyle({
      fontVariant: ['tabular-nums'],
    });
  });

  it('takes `numeric` from the shared column definition', async () => {
    await render(
      <DataTable columns={columns}>
        <DataTable.Row>
          <DataTable.Cell testID="cell" column="calories">
            159
          </DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('cell', hidden)).toHaveStyle({
      justifyContent: 'flex-end',
    });
  });
});

// Snapshots complement the assertions above rather than replacing them: those
// state the contract, these catch structural drift nobody thought to assert.
// Fixtures are kept minimal on purpose - a snapshot too long to read in review
// is a rubber stamp, which is how `aria-disabled="true"` survived in the old
// 2828-line file.
describe('DataTable snapshots', () => {
  it('renders a table', async () => {
    const tree = (
      await render(
        <DataTable
          aria-label="Nutrition"
          columns={[{ key: 'name' }]}
          rowCount={6}
        >
          <DataTable.Header>
            <DataTable.Title column="name">Dessert</DataTable.Title>
          </DataTable.Header>
          <DataTable.Row index={2}>
            <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          </DataTable.Row>
        </DataTable>
      )
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('renders a sortable title', async () => {
    const tree = (
      await render(
        <DataTable.Title onPress={() => {}} sortDirection="descending">
          Dessert
        </DataTable.Title>
      )
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('renders a static title', async () => {
    const tree = (
      await render(<DataTable.Title numeric>Calories</DataTable.Title>)
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('renders a pressable row', async () => {
    const tree = (
      await render(
        <DataTable.Row onPress={() => {}}>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      )
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('renders a cell', async () => {
    const tree = (
      await render(<DataTable.Cell numeric>159</DataTable.Cell>)
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('renders pagination', async () => {
    const tree = (
      await render(
        <DataTable.Pagination
          page={0}
          numberOfPages={3}
          onPageChange={() => {}}
          label="1-2 of 6"
        />
      )
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });
});

describe('DataTable Android keyboard order', () => {
  // On Android `accessible` also makes a view keyboard focusable, so a
  // hardware keyboard would stop on parts with nothing to activate.
  // `screenReaderFocusable` keeps each one TalkBack stop while keys skip it.
  beforeEach(() => {
    Platform.OS = 'android';
  });

  it('keeps a read-only row out of it', async () => {
    await render(<Table />);

    const row = screen.getByLabelText(
      'Dessert, Frozen yogurt, Calories, 159, row 3 of 6'
    );
    expect(row).toHaveProp('role', 'row');
    expect(row).not.toHaveProp('accessible', true);
    expect(row).toHaveProp('screenReaderFocusable', true);
  });

  it('keeps a read-only cell out of it', async () => {
    await render(<Table nativeFocusMode="cell" />);

    const cell = screen.getByLabelText('Dessert, Frozen yogurt');
    expect(cell).toHaveProp('role', 'cell');
    expect(cell).not.toHaveProp('accessible', true);
    expect(cell).toHaveProp('screenReaderFocusable', true);
  });

  it('keeps a pressable row in it', async () => {
    await render(
      <DataTable>
        <DataTable.Row onPress={() => {}} testID="row">
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('row')).toHaveProp('accessible', true);
    expect(screen.getByTestId('row')).not.toHaveProp('focusable', false);
  });

  it('keeps a pressable row in it when its content is not in cells', async () => {
    await render(
      <DataTable>
        <DataTable.Row onPress={() => {}} testID="row">
          <Text>Frozen yogurt</Text>
        </DataTable.Row>
      </DataTable>
    );

    // No cell registers, which must not leave the row waiting for one.
    expect(screen.getByTestId('row')).toHaveProp('focusable', true);
  });

  it('reaches a pressable row holding a control through the control', async () => {
    await render(
      <DataTable>
        <DataTable.Row onPress={() => {}} testID="row">
          <DataTable.Cell>
            <Checkbox status="checked" testID="pick" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    // A focusable row around a focusable control is skipped by keyboard focus
    // in right-to-left layouts, as Android orders focus by position.
    expect(screen.getByTestId('row')).toHaveProp('focusable', false);
  });

  it('reaches a pressable row holding a control through the control under nativeFocusMode="cell"', async () => {
    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="row" index={2}>
          <DataTable.Cell column="name">
            <Checkbox status="checked" testID="pick" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    const row = screen.getByTestId('row');

    expect(row).toHaveProp('focusable', false);
    expect(row).toHaveProp('accessible', false);
    expect(row).not.toHaveProp('aria-label');
    expect(screen.getByTestId('pick')).toBeOnTheScreen();
    expect(screen.getByLabelText('Calories, 159')).toHaveProp(
      'screenReaderFocusable',
      true
    );
  });

  it('reaches a pressable row holding wrapped, arrayed, fragment, or interactive control cells under nativeFocusMode="cell"', async () => {
    const SelectCell = () => (
      <DataTable.Cell column="name">
        <Checkbox status="checked" aria-label="Pick wrapped" />
      </DataTable.Cell>
    );
    const actions = ['Edit', 'Delete'];

    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="wrapped-row" index={0}>
          <SelectCell />
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
        <DataTable.Row onPress={() => {}} testID="array-row" index={1}>
          <DataTable.Cell column="name">
            {actions.map((action) => (
              <IconButton
                key={action}
                icon="pencil"
                aria-label={action}
                onPress={() => {}}
              />
            ))}
          </DataTable.Cell>
          <DataTable.Cell column="calories">262</DataTable.Cell>
        </DataTable.Row>
        <DataTable.Row onPress={() => {}} testID="fragment-row" index={2}>
          <>
            <DataTable.Cell column="name">
              <Checkbox status="unchecked" aria-label="Pick fragment" />
            </DataTable.Cell>
            <DataTable.Cell column="calories">356</DataTable.Cell>
          </>
        </DataTable.Row>
        <DataTable.Row
          onPress={() => {}}
          testID="interactive-cell-row"
          index={3}
        >
          <DataTable.Cell column="name" onPress={() => {}}>
            Frozen yogurt
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('wrapped-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('array-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('fragment-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('interactive-cell-row')).toHaveProp(
      'focusable',
      false
    );
  });

  it('keeps a text-only pressable row in it under nativeFocusMode="cell"', async () => {
    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="row" index={2}>
          <DataTable.Cell column="name">Frozen yogurt</DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    const row = screen.getByTestId('row');

    expect(row).toHaveProp('focusable', true);
    expect(row).toHaveProp('accessible', false);
    expect(screen.getByLabelText('Dessert, Frozen yogurt')).toHaveProp(
      'screenReaderFocusable',
      true
    );
  });

  it('updates keyboard focusability when control cells change under nativeFocusMode="cell"', async () => {
    const DynamicRow = ({
      mode,
    }: {
      mode: 'control' | 'text' | 'extra-control';
    }) => (
      <DataTable nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="row">
          <DataTable.Cell>
            {mode === 'control' ? (
              <Checkbox status="checked" aria-label="Pick" />
            ) : (
              'Frozen yogurt'
            )}
          </DataTable.Cell>
          <DataTable.Cell>159</DataTable.Cell>
          {mode === 'extra-control' ? (
            <DataTable.Cell>
              <IconButton icon="pencil" aria-label="Edit" onPress={() => {}} />
            </DataTable.Cell>
          ) : null}
        </DataTable.Row>
      </DataTable>
    );

    const view = await render(<DynamicRow mode="control" />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', false);

    await view.rerender(<DynamicRow mode="text" />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', true);

    await view.rerender(<DynamicRow mode="extra-control" />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', false);

    await view.rerender(<DynamicRow mode="text" />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', true);
  });

  it('keeps a cell-mode row with a control unfocusable when onPress is added later', async () => {
    const DynamicPressableRow = ({
      pressable,
      withControl,
    }: {
      pressable: boolean;
      withControl: boolean;
    }) => (
      <Table nativeFocusMode="cell">
        <DataTable.Row
          onPress={pressable ? () => {} : undefined}
          testID="row"
          index={0}
        >
          <DataTable.Cell column="name">
            {withControl ? (
              <Checkbox status="checked" aria-label="Pick" />
            ) : (
              'Frozen yogurt'
            )}
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    const view = await render(
      <DynamicPressableRow pressable={false} withControl />
    );
    expect(screen.getByTestId('row')).not.toHaveProp('focusable');

    await view.rerender(<DynamicPressableRow pressable withControl />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', false);

    await view.rerender(
      <DynamicPressableRow pressable={false} withControl={false} />
    );
    expect(screen.getByTestId('row')).not.toHaveProp('focusable');

    await view.rerender(<DynamicPressableRow pressable withControl={false} />);
    expect(screen.getByTestId('row')).toHaveProp('focusable', true);
  });

  it('keeps a pressable row without cells in it under nativeFocusMode="cell"', async () => {
    await render(
      <DataTable nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="row">
          <Text>Frozen yogurt</Text>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('row')).toHaveProp('focusable', true);
  });

  it('keeps a cell-mode pressable row with a control out of it in RTL and with onLongPress', async () => {
    await render(
      <LocaleProvider direction="rtl">
        <Table nativeFocusMode="cell">
          <DataTable.Row onLongPress={() => {}} testID="row" index={0}>
            <DataTable.Cell column="name" aria-label="Selected">
              <Checkbox status="checked" aria-label="Pick" />
            </DataTable.Cell>
            <DataTable.Cell column="calories">159</DataTable.Cell>
          </DataTable.Row>
        </Table>
      </LocaleProvider>
    );

    expect(screen.getByTestId('row')).toHaveProp('focusable', false);
  });

  it('keeps focusable consistent when toggling nativeFocusMode between row and cell', async () => {
    const SwitchableTable = ({
      nativeFocusMode,
    }: {
      nativeFocusMode: 'row' | 'cell';
    }) => (
      <Table nativeFocusMode={nativeFocusMode}>
        <DataTable.Row onPress={() => {}} testID="control-row" index={0}>
          <DataTable.Cell column="name">
            <Checkbox status="checked" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
        <DataTable.Row onPress={() => {}} testID="text-row" index={1}>
          <DataTable.Cell column="name">Cupcake</DataTable.Cell>
          <DataTable.Cell column="calories">356</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    const view = await render(<SwitchableTable nativeFocusMode="row" />);
    expect(screen.getByTestId('control-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('text-row')).toHaveProp('focusable', true);
    expect(screen.getByTestId('text-row')).toHaveProp('accessible', true);

    await view.rerender(<SwitchableTable nativeFocusMode="cell" />);
    expect(screen.getByTestId('control-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('text-row')).toHaveProp('focusable', true);
    expect(screen.getByTestId('text-row')).toHaveProp('accessible', false);

    await view.rerender(<SwitchableTable nativeFocusMode="row" />);
    expect(screen.getByTestId('control-row')).toHaveProp('focusable', false);
    expect(screen.getByTestId('text-row')).toHaveProp('focusable', true);
    expect(screen.getByTestId('text-row')).toHaveProp('accessible', true);
  });

  it('keeps a pressable row with accessible={false} and a control out of it', async () => {
    await render(
      <DataTable>
        <DataTable.Row onPress={() => {}} accessible={false} testID="row">
          <DataTable.Cell>
            <Checkbox status="checked" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell>Frozen yogurt</DataTable.Cell>
        </DataTable.Row>
      </DataTable>
    );

    expect(screen.getByTestId('row')).toHaveProp('focusable', false);
  });

  it('does not disable focusable on ios or web for pressable rows under nativeFocusMode="cell"', async () => {
    Platform.OS = 'ios';

    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="ios-row" index={0}>
          <DataTable.Cell column="name">
            <Checkbox status="checked" testID="ios-pick" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('ios-row')).toHaveProp('accessible', false);
    expect(screen.getByTestId('ios-row')).not.toHaveProp('focusable', false);
    expect(screen.getByTestId('ios-pick')).toBeOnTheScreen();

    Platform.OS = 'web';

    await render(
      <Table nativeFocusMode="cell">
        <DataTable.Row onPress={() => {}} testID="web-row" index={0}>
          <DataTable.Cell column="name">
            <Checkbox status="checked" testID="web-pick" aria-label="Pick" />
          </DataTable.Cell>
          <DataTable.Cell column="calories">159</DataTable.Cell>
        </DataTable.Row>
      </Table>
    );

    expect(screen.getByTestId('web-row')).toHaveProp('role', 'row');
    expect(screen.getByTestId('web-row')).toHaveProp('tabIndex', -1);
    expect(screen.getByTestId('web-row')).not.toHaveProp('focusable', false);
    expect(screen.getByTestId('web-pick')).toBeOnTheScreen();
  });

  it('keeps the pagination texts out of it', async () => {
    await render(
      <DataTable.Pagination
        page={0}
        numberOfPages={3}
        onPageChange={() => {}}
        label="1-2 of 6"
        numberOfItemsPerPageList={[2, 4]}
        numberOfItemsPerPage={2}
        onItemsPerPageChange={() => {}}
        selectPageDropdownLabel="Rows per page"
      />
    );

    expect(screen.getByText('1-2 of 6')).not.toHaveProp('accessible', true);
    expect(screen.getByText('Rows per page')).not.toHaveProp(
      'accessible',
      true
    );
  });
});

describe('DataTable.Pagination', () => {
  it('does not name its containers on native, where they would swallow the controls', async () => {
    await render(
      <DataTable.Pagination
        testID="pager"
        page={0}
        numberOfPages={3}
        onPageChange={() => {}}
        label="1-2 of 6"
        numberOfItemsPerPageList={[2, 4]}
        numberOfItemsPerPage={2}
        onItemsPerPageChange={() => {}}
        selectPageDropdownLabel="Rows per page"
      />
    );

    // Same bug as the table container: an accessibility label on a view makes
    // it one screen-reader stop on Android, hiding the buttons inside it.
    expect(screen.getByTestId('pager')).not.toHaveProp('aria-label');
    expect(screen.queryByLabelText('Options Select')).toBeNull();
  });

  it('names the pagination region on the web', async () => {
    Platform.OS = 'web';

    await render(
      <DataTable.Pagination
        testID="pager"
        page={0}
        numberOfPages={3}
        onPageChange={() => {}}
      />
    );

    const pager = screen.getByTestId('pager');

    expect(pager).toHaveProp('role', 'group');
    expect(pager).toHaveProp('aria-label', 'Pagination');
  });

  it('makes its text labels their own stops on native', async () => {
    await render(
      <DataTable.Pagination
        page={0}
        numberOfPages={3}
        onPageChange={() => {}}
        label="1-2 of 6"
        numberOfItemsPerPageList={[2, 4]}
        numberOfItemsPerPage={2}
        onItemsPerPageChange={() => {}}
        selectPageDropdownLabel="Rows per page"
      />
    );

    // Unclaimed text is merged into whatever ancestor is focusable, which on
    // native is the enclosing scroll view - the whole screen.
    expect(screen.getByText('Rows per page')).toHaveProp('accessible', true);
    expect(screen.getByText('1-2 of 6')).toHaveProp('accessible', true);
  });

  it('gives every control a human name', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        label="11-20 of 150"
        showFastPaginationControls
      />
    );

    expect(screen.getByLabelText('First page')).toBeOnTheScreen();
    expect(screen.getByLabelText('Previous page')).toBeOnTheScreen();
    expect(screen.getByLabelText('Next page')).toBeOnTheScreen();
    expect(screen.getByLabelText('Last page')).toBeOnTheScreen();
  });

  it('takes localized wording for every control', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        label="11-20 of 150"
        showFastPaginationControls
        labels={{
          firstPage: 'Pierwsza strona',
          lastPage: 'Ostatnia strona',
        }}
      />
    );

    expect(screen.getByLabelText('Pierwsza strona')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ostatnia strona')).toBeOnTheScreen();
    // Untouched entries keep their defaults.
    expect(screen.getByLabelText('Next page')).toBeOnTheScreen();
  });

  it('names the page position when there is no visible range', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
      />
    );

    // Text content, not a name on an empty element: the web and Android drop
    // a name on an element with nothing in it.
    expect(screen.getByText('Page 4 of 15')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Page 4 of 15')).toBeNull();
  });

  it('keeps the page position a screen reader stop on iOS', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
      />
    );

    expect(screen.getByText('Page 4 of 15')).toHaveProp('accessible', true);
  });

  it('reads the given name as the page position when there is no visible range', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        aria-label="Strona 4 z 15"
      />
    );

    expect(screen.getByText('Strona 4 z 15')).toBeOnTheScreen();
    expect(screen.queryByText('Page 4 of 15')).toBeNull();
  });

  it('lets the visible range speak for itself', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        label="11-20 of 150"
      />
    );

    expect(screen.queryByText('Page 4 of 15')).toBeNull();
    expect(screen.getByText('11-20 of 150')).toBeOnTheScreen();
  });

  it('renders the rows-per-page selector only when it can work', async () => {
    const view = await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        label="11-20 of 150"
      />
    );

    expect(
      screen.queryByRole('button', { name: 'Rows per page, 2' })
    ).toBeNull();

    await view.rerender(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        label="11-20 of 150"
        numberOfItemsPerPageList={[2, 4, 6]}
        numberOfItemsPerPage={2}
        onItemsPerPageChange={() => {}}
        selectPageDropdownLabel="Rows per page"
      />
    );

    expect(
      screen.getByRole('button', { name: 'Rows per page, 2' })
    ).toBeOnTheScreen();
    expect(screen.getByText('Rows per page')).toBeOnTheScreen();
  });

  it('announces the selected page size and that it opens a menu', async () => {
    await render(
      <DataTable.Pagination
        page={3}
        numberOfPages={15}
        onPageChange={() => {}}
        numberOfItemsPerPageList={[2, 4, 6]}
        numberOfItemsPerPage={2}
        onItemsPerPageChange={() => {}}
        selectPageDropdownLabel="Rows per page"
      />
    );

    expect(
      screen.getByRole('button', { name: 'Rows per page, 2', expanded: false })
    ).toBeOnTheScreen();
  });
});

describe('DataTable.Row on the web', () => {
  // The warning fires once per app, so the tests that expect none run first.
  const renderRows = (props: { tabIndex?: 0; disabled?: boolean } = {}) =>
    render(
      <Table>
        {[0, 1].map((index) => (
          <DataTable.Row
            key={index}
            index={index}
            onPress={() => {}}
            {...props}
          >
            <DataTable.Cell column="name">Order {index}</DataTable.Cell>
          </DataTable.Row>
        ))}
      </Table>
    );

  const mockTabbable = (value: boolean) =>
    jest.spyOn(utils, 'hasTabbableDescendant').mockReturnValue(value);

  const unreachableRowWarnings = () =>
    jest
      .mocked(console.warn)
      .mock.calls.filter(([message]) =>
        String(message).includes('holds nothing keyboard users can reach')
      );

  beforeEach(() => {
    Platform.OS = 'web';
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not warn about a pressable row holding a control', async () => {
    mockTabbable(true);

    await renderRows();

    expect(unreachableRowWarnings()).toHaveLength(0);
  });

  it('does not warn about a disabled row or one with its own tabIndex', async () => {
    mockTabbable(false);

    await renderRows({ disabled: true });
    await renderRows({ tabIndex: 0 });

    expect(unreachableRowWarnings()).toHaveLength(0);
  });

  it('does not warn on native', async () => {
    Platform.OS = 'ios';
    mockTabbable(false);

    await renderRows();

    expect(unreachableRowWarnings()).toHaveLength(0);
  });

  it('warns once about pressable rows with nothing to Tab to', async () => {
    mockTabbable(false);

    await renderRows();
    await renderRows();

    expect(unreachableRowWarnings()).toHaveLength(1);
  });
});
