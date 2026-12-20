import * as React from 'react';
import { StyleSheet } from 'react-native';

import { Button, Card, Checkbox, DataTable, Text } from 'react-native-paper';
import type { DataTableColumn } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

type ItemsState = Array<{
  key: number;
  name: string;
  calories: number;
  fat: number;
}>;

// Declared once, outside the component: every title and cell reads its width
// and alignment from here, and the reference has to stay stable.
const columns: readonly DataTableColumn[] = [
  { key: 'selected', width: 48 },
  { key: 'name', flex: 2 },
  { key: 'calories', numeric: true },
  { key: 'fat', numeric: true },
];

const orderColumns: readonly DataTableColumn[] = [
  { key: 'order', flex: 2 },
  { key: 'items', numeric: true },
  { key: 'total', numeric: true },
];

const orders = [
  { key: 1041, items: 3, total: 18.5 },
  { key: 1042, items: 1, total: 4.2 },
  { key: 1043, items: 5, total: 31.0 },
  { key: 1044, items: 2, total: 9.8 },
  { key: 1045, items: 4, total: 22.4 },
];

const ordersPerPage = 2;

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

// Each order number is a button, so on iOS and Android the order rows are read
// cell by cell. The total row holds only text and is read as one item.
const OrdersTable = () => {
  const [page, setPage] = React.useState(0);
  const [opened, setOpened] = React.useState<number | null>(null);
  const from = page * ordersPerPage;
  const to = Math.min(from + ordersPerPage, orders.length);
  const sum = orders.reduce((total, order) => total + order.total, 0);

  return (
    <Card
      style={styles.card}
      content={
        <>
          <Card.Content>
            <Text variant="bodyMedium" aria-live="polite">
              {opened == null
                ? 'Press an order to open it.'
                : `Opened order #${opened}.`}
            </Text>
          </Card.Content>
          <DataTable
            aria-label="Orders"
            columns={orderColumns}
            rowCount={orders.length + 1}
          >
            <DataTable.Header>
              <DataTable.Title column="order">Order</DataTable.Title>
              <DataTable.Title column="items">Items</DataTable.Title>
              <DataTable.Title column="total">Total</DataTable.Title>
            </DataTable.Header>

            {orders.slice(from, to).map((order, i) => (
              // The row is no button on the web, so the order number is one that
              // keyboard and screen reader users can reach.
              <DataTable.Row
                key={order.key}
                index={from + i}
                onPress={() => setOpened(order.key)}
              >
                <DataTable.Cell column="order">
                  <Button
                    mode="text"
                    size="small"
                    onPress={() => setOpened(order.key)}
                    aria-label={`Open order #${order.key}`}
                    contentStyle={styles.orderButton}
                  >
                    {`#${order.key}`}
                  </Button>
                </DataTable.Cell>
                <DataTable.Cell column="items">{order.items}</DataTable.Cell>
                <DataTable.Cell column="total">
                  {formatPrice(order.total)}
                </DataTable.Cell>
              </DataTable.Row>
            ))}

            {/* A static row: no ripple, no focus, read by screen readers only. */}
            <DataTable.Row index={orders.length}>
              <DataTable.Cell column="order">All orders</DataTable.Cell>
              <DataTable.Cell column="items">
                {orders.reduce((count, order) => count + order.items, 0)}
              </DataTable.Cell>
              <DataTable.Cell column="total">{formatPrice(sum)}</DataTable.Cell>
            </DataTable.Row>

            {/* No `label`: screen readers read "Page 1 of 3" instead. */}
            <DataTable.Pagination
              page={page}
              numberOfPages={Math.ceil(orders.length / ordersPerPage)}
              onPageChange={setPage}
            />
          </DataTable>
        </>
      }
    />
  );
};

const DataTableExample = () => {
  const [sortAscending, setSortAscending] = React.useState<boolean>(true);
  const [page, setPage] = React.useState<number>(0);
  const [selected, setSelected] = React.useState<ReadonlySet<number>>(
    () => new Set()
  );
  const [items] = React.useState<ItemsState>([
    {
      key: 1,
      name: 'Cupcake',
      calories: 356,
      fat: 16,
    },
    {
      key: 2,
      name: 'Eclair',
      calories: 262,
      fat: 16,
    },
    {
      key: 3,
      name: 'Frozen yogurt',
      calories: 159,
      fat: 6,
    },
    {
      key: 4,
      name: 'Gingerbread',
      calories: 305,
      fat: 3.7,
    },
    {
      key: 5,
      name: 'Ice cream sandwich',
      calories: 237,
      fat: 9,
    },
    {
      key: 6,
      name: 'Jelly Bean',
      calories: 375,
      fat: 0,
    },
  ]);
  const [numberOfItemsPerPageList] = React.useState([2, 3, 4, 200]);
  const [itemsPerPage, onItemsPerPageChange] = React.useState(
    numberOfItemsPerPageList[0]
  );
  const sortedItems = items
    .slice()
    .sort((item1, item2) =>
      sortAscending
        ? item1.name.localeCompare(item2.name)
        : item2.name.localeCompare(item1.name)
    );
  const from = page * itemsPerPage;
  const to = Math.min((page + 1) * itemsPerPage, items.length);

  React.useEffect(() => {
    setPage(0);
  }, [itemsPerPage]);

  const toggle = (key: number) =>
    setSelected((previous) => {
      const next = new Set(previous);

      if (!next.delete(key)) {
        next.add(key);
      }

      return next;
    });

  const allSelected = selected.size === items.length;

  const toggleAll = () =>
    setSelected(
      allSelected ? new Set() : new Set(items.map((item) => item.key))
    );

  return (
    <ScreenWrapper contentContainerStyle={styles.content}>
      <Card
        content={
          <DataTable
            aria-label="Nutrition"
            columns={columns}
            rowCount={sortedItems.length}
          >
            <DataTable.Header>
              <DataTable.Title column="selected" aria-label="Selected">
                <Checkbox
                  status={
                    allSelected
                      ? 'checked'
                      : selected.size > 0
                        ? 'indeterminate'
                        : 'unchecked'
                  }
                  onPress={toggleAll}
                  aria-label="Select all"
                />
              </DataTable.Title>
              <DataTable.Title
                column="name"
                sortDirection={sortAscending ? 'ascending' : 'descending'}
                onPress={() => setSortAscending(!sortAscending)}
              >
                Dessert
              </DataTable.Title>
              <DataTable.Title column="calories">Calories</DataTable.Title>
              <DataTable.Title column="fat">Fat (g)</DataTable.Title>
            </DataTable.Header>

            {sortedItems.slice(from, to).map((item, i) => (
              // The row is a pointer shortcut. On the web it is no Tab stop, so
              // the checkbox is how keyboard and screen reader users select it.
              <DataTable.Row
                key={item.key}
                index={from + i}
                onPress={() => toggle(item.key)}
              >
                <DataTable.Cell column="selected">
                  <Checkbox
                    status={selected.has(item.key) ? 'checked' : 'unchecked'}
                    onPress={() => toggle(item.key)}
                    aria-label={`Select ${item.name}`}
                  />
                </DataTable.Cell>
                <DataTable.Cell column="name">{item.name}</DataTable.Cell>
                <DataTable.Cell column="calories">
                  {item.calories}
                </DataTable.Cell>
                <DataTable.Cell column="fat">{item.fat}</DataTable.Cell>
              </DataTable.Row>
            ))}

            <DataTable.Pagination
              page={page}
              numberOfPages={Math.ceil(sortedItems.length / itemsPerPage)}
              onPageChange={(page) => setPage(page)}
              label={`${from + 1}-${to} of ${sortedItems.length}`}
              numberOfItemsPerPageList={numberOfItemsPerPageList}
              numberOfItemsPerPage={itemsPerPage}
              onItemsPerPageChange={onItemsPerPageChange}
              showFastPaginationControls
              selectPageDropdownLabel={'Rows per page'}
            />
          </DataTable>
        }
      />
      <OrdersTable />
    </ScreenWrapper>
  );
};

DataTableExample.title = 'Data Table';

const styles = StyleSheet.create({
  content: {
    padding: 8,
  },
  card: {
    marginTop: 16,
  },
  // `Button` keeps its label to one line, so the order number needs the room
  // its side padding would take at the largest text sizes.
  orderButton: {
    paddingStart: 0,
    paddingEnd: 0,
  },
});

export default DataTableExample;
