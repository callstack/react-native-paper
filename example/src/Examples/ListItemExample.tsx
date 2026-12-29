import { useState } from 'react';

import {
  List,
  Divider,
  Checkbox,
  Avatar,
  IconButton,
  Switch,
} from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

const SelectableSection = () => {
  const [selected, setSelected] = useState(0);

  return (
    <List.Section title="Selected">
      {[0, 1, 2].map((index) => (
        <List.Item
          key={index}
          title="Headline"
          description="Supporting text"
          selected={index === selected}
          onPress={() => setSelected(index)}
          leading={<List.Icon icon="account-outline" />}
        />
      ))}
      <Divider />
    </List.Section>
  );
};

const songs = [
  { title: 'Golden Hour', description: 'Mira Lane' },
  { title: 'Paper Boats', description: 'The Harbor' },
  { title: 'Night Train', description: 'Not available', disabled: true },
];

const toggle = (titles: string[], title: string) =>
  titles.includes(title)
    ? titles.filter((item) => item !== title)
    : [...titles, title];

const TrailingActionsSection = () => {
  const [playing, setPlaying] = useState<string>();
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);

  return (
    <List.Section title="With trailing actions">
      {songs.map(({ title, description, disabled }) => {
        const isLiked = liked.includes(title);
        const isSaved = saved.includes(title);

        return (
          <List.Item
            key={title}
            title={title}
            description={playing === title ? 'Now playing' : description}
            selected={playing === title}
            disabled={disabled}
            onPress={() => setPlaying(title)}
            leading={<List.Icon icon="music-note" />}
            trailingActions={
              <>
                <IconButton
                  icon={isLiked ? 'heart' : 'heart-outline'}
                  aria-label={`Like ${title}`}
                  selected={isLiked}
                  onPress={() => setLiked(toggle(liked, title))}
                />
                <IconButton
                  icon={isSaved ? 'bookmark' : 'bookmark-outline'}
                  aria-label={`Save ${title}`}
                  selected={isSaved}
                  onPress={() => setSaved(toggle(saved, title))}
                />
              </>
            }
          />
        );
      })}
      <Divider />
    </List.Section>
  );
};

const ListItemExample = () => {
  return (
    <ScreenWrapper>
      <SelectableSection />

      <TrailingActionsSection />

      <List.Section title="Disabled">
        <List.Item
          title="Headline"
          description="Supporting text"
          disabled
          onPress={() => {}}
          leading={<List.Icon icon="account-outline" />}
          trailing={<List.Icon icon="chevron-right" />}
        />
        <List.Item
          title="Headline"
          description="Selected"
          selected
          disabled
          onPress={() => {}}
          leading={<List.Icon icon="account-outline" />}
          trailing={<List.Icon icon="chevron-right" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="Text-only">
        <List.Item title="Headline" />
        <List.Item title="Headline" description="Supporting text" />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
        />
        <Divider />
        <List.Item
          title="Headline"
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="With icon">
        <List.Item
          title="Headline"
          leading={<List.Icon icon="account-outline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={<List.Icon icon="account-outline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={<List.Icon icon="account-outline" />}
        />
        <Divider />
        <List.Item
          title="Headline"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="With avatar">
        <List.Item
          title="Headline"
          leading={<Avatar.Text label="A" size={40} />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={<Avatar.Text label="A" size={40} />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={<Avatar.Text label="A" size={40} />}
        />
        <Divider />
        <List.Item
          title="Headline"
          leading={<Avatar.Text label="A" size={40} />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={<Avatar.Text label="A" size={40} />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={<Avatar.Text label="A" size={40} />}
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="With image">
        <List.Item
          title="Headline"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <Divider />
        <List.Item
          title="Headline"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={
            <List.Image
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="With video">
        <List.Item
          title="Headline"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
        />
        <Divider />
        <List.Item
          title="Headline"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={
            <List.Image
              variant="video"
              source={require('../../../example/assets/images/strawberries.jpg')}
            />
          }
          trailing={<Checkbox status="checked" aria-label="Headline" />}
        />
        <Divider />
      </List.Section>

      <List.Section title="With switch">
        <List.Item title="Headline" trailing={<Switch disabled />} />
        <List.Item
          title="Headline"
          description="Supporting text"
          trailing={<Switch disabled />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          trailing={<Switch disabled />}
        />
        <Divider />
        <List.Item
          title="Headline"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Switch disabled />}
        />
        <List.Item
          title="Headline"
          description="Supporting text"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Switch disabled />}
        />
        <List.Item
          title="Headline"
          description="Supporting text that is long enough to fill up multiple lines in the item"
          leading={<List.Icon icon="account-outline" />}
          trailing={<Switch disabled />}
        />
        <Divider />
      </List.Section>
    </ScreenWrapper>
  );
};

ListItemExample.title = 'List.Item';

export default ListItemExample;
