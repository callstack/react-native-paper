import * as React from 'react';

import { Checkbox, Divider, List } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

const SingleSelect = () => {
  const [delivery, setDelivery] = React.useState('standard');

  return (
    <List.Section title="Single-select">
      <List.SelectionGroup
        aria-label="Delivery"
        value={delivery}
        onValueChange={setDelivery}
      >
        <List.Item
          title="Standard"
          description="3 to 5 days"
          value="standard"
          leading={<List.Icon icon="truck-outline" />}
        />
        <List.Item
          title="Express"
          description="Tomorrow"
          value="express"
          leading={<List.Icon icon="truck-fast-outline" />}
        />
        <List.Item
          title="Pickup"
          description="Not available in your area"
          value="pickup"
          disabled
          leading={<List.Icon icon="store-outline" />}
        />
      </List.SelectionGroup>
      <Divider />
    </List.Section>
  );
};

const MultiSelect = () => {
  const [toppings, setToppings] = React.useState(['olives']);

  return (
    <List.Section title="Multi-select">
      <List.SelectionGroup
        aria-label="Toppings"
        multiSelect
        value={toppings}
        onValueChange={setToppings}
      >
        {[
          { title: 'Olives', value: 'olives' },
          { title: 'Basil', value: 'basil' },
          { title: 'Mushrooms', value: 'mushrooms' },
        ].map(({ title, value }) => (
          <List.Item
            key={value}
            title={title}
            value={value}
            trailing={
              // The row is the control, so the checkbox only shows its state
              <Checkbox
                status={toppings.includes(value) ? 'checked' : 'unchecked'}
                accessible={false}
              />
            }
          />
        ))}
      </List.SelectionGroup>
      <Divider />
    </List.Section>
  );
};

const SingleSelectAccordion = () => {
  const [folder, setFolder] = React.useState('inbox');

  return (
    <List.Section title="Single-select with accordion">
      <List.SelectionGroup
        aria-label="Folder"
        value={folder}
        onValueChange={setFolder}
      >
        <List.Accordion
          title="Inbox"
          value="inbox"
          left={(props) => <List.Icon {...props} icon="inbox-outline" />}
        >
          <List.Item title="Receipts" value="receipts" />
          <List.Item title="Travel" value="travel" />
        </List.Accordion>
        <List.Item
          title="Sent"
          value="sent"
          leading={<List.Icon icon="send-outline" />}
        />
      </List.SelectionGroup>
      <Divider />
    </List.Section>
  );
};

const MultiSelectAccordion = () => {
  const [labels, setLabels] = React.useState<string[]>([]);

  return (
    <List.Section title="Multi-select with accordion">
      <List.SelectionGroup
        aria-label="Labels"
        multiSelect
        value={labels}
        onValueChange={setLabels}
      >
        <List.Accordion
          title="Work"
          description="2 labels"
          value="work"
          left={(props) => <List.Icon {...props} icon="label-outline" />}
        >
          <List.Item title="Design" value="design" />
          <List.Item title="Engineering" value="engineering" />
        </List.Accordion>
        <List.Accordion
          title="Home"
          description="1 label"
          value="home"
          left={(props) => <List.Icon {...props} icon="label-outline" />}
        >
          <List.Item title="Bills" value="bills" />
        </List.Accordion>
      </List.SelectionGroup>
    </List.Section>
  );
};

const ListSelectionGroupExample = () => {
  return (
    <ScreenWrapper>
      <SingleSelect />
      <MultiSelect />
      <SingleSelectAccordion />
      <MultiSelectAccordion />
    </ScreenWrapper>
  );
};

ListSelectionGroupExample.title = 'List.SelectionGroup';

export default ListSelectionGroupExample;
