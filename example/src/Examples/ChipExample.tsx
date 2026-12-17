import * as React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import color from 'color';
import { Chip, List, Menu, Palette, Snackbar } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

const filters = ['All', 'Unread', 'Starred'];
const sortOrders = ['Newest', 'Oldest', 'Name'];

const ChipExample = () => {
  const [selectedFilter, setSelectedFilter] = React.useState(filters[0]);
  const [sortOrder, setSortOrder] = React.useState(sortOrders[0]);
  const [sortMenuVisible, setSortMenuVisible] = React.useState(false);
  const [sorted, setSorted] = React.useState(false);
  const [snackbarProperties, setSnackbarProperties] = React.useState({
    visible: false,
    text: '',
  });
  const customColor = Palette.error50;

  return (
    <>
      <ScreenWrapper>
        <List.Section title="Filter chips">
          <View style={styles.row}>
            {filters.map((filter) => (
              <Chip
                key={filter}
                selected={selectedFilter === filter}
                onPress={() => setSelectedFilter(filter)}
                style={styles.chip}
              >
                {filter}
              </Chip>
            ))}
            <Chip icon="tag" selected onPress={() => {}} style={styles.chip}>
              With icon
            </Chip>
            <Chip
              selected
              showSelectedCheck={false}
              onPress={() => {}}
              style={styles.chip}
            >
              No check
            </Chip>
            <Chip disabled style={styles.chip}>
              Disabled
            </Chip>
          </View>
        </List.Section>

        <List.Section title="Assist chips">
          <View style={styles.row}>
            <Chip icon="information" onPress={() => {}} style={styles.chip}>
              Outlined
            </Chip>
            <Chip
              icon="calendar"
              mode="flat"
              onPress={() => {}}
              style={styles.chip}
            >
              Flat
            </Chip>
            <Chip
              icon="map-marker"
              elevated
              mode="flat"
              onPress={() => {}}
              style={styles.chip}
            >
              Elevated
            </Chip>
            <Chip onPress={() => {}} style={styles.chip}>
              No icon
            </Chip>
          </View>
        </List.Section>

        <List.Section title="Input chips">
          <View style={styles.row}>
            <Chip
              avatar={
                <Image
                  source={require('../../assets/images/avatar.png')}
                  style={styles.avatar}
                  accessibilityIgnoresInvertColors
                />
              }
              onPress={() => {}}
              style={styles.chip}
            >
              Avatar
            </Chip>
            <Chip
              selected
              avatar={
                <Image
                  source={require('../../assets/images/avatar.png')}
                  style={styles.avatar}
                  accessibilityIgnoresInvertColors
                />
              }
              onPress={() => {}}
              style={styles.chip}
            >
              Selected avatar
            </Chip>
            <Chip
              icon="file-document"
              onPress={() => {}}
              onClose={() =>
                setSnackbarProperties({
                  visible: true,
                  text: 'Close button pressed',
                })
              }
              style={styles.chip}
            >
              Removable
            </Chip>
            <Menu
              visible={sortMenuVisible}
              onDismiss={() => setSortMenuVisible(false)}
              anchorPosition="bottom"
              anchor={
                <Chip
                  selected={sorted}
                  onPress={() => setSorted((value) => !value)}
                  trailingIcon="menu-down"
                  onTrailingIconPress={() => setSortMenuVisible(true)}
                  trailingIconAccessibilityLabel="Sort options"
                  style={styles.chip}
                >
                  {`Sort: ${sortOrder}`}
                </Chip>
              }
            >
              {sortOrders.map((order) => (
                <Menu.Item
                  key={order}
                  title={order}
                  onPress={() => {
                    setSortOrder(order);
                    setSorted(true);
                    setSortMenuVisible(false);
                  }}
                />
              ))}
            </Menu>
          </View>
        </List.Section>

        <List.Section title="Suggestion chips">
          <View style={styles.row}>
            <Chip onPress={() => {}} style={styles.chip}>
              Outlined
            </Chip>
            <Chip mode="flat" onPress={() => {}} style={styles.chip}>
              Flat
            </Chip>
            <Chip elevated mode="flat" onPress={() => {}} style={styles.chip}>
              Elevated
            </Chip>
            <Chip icon="lightbulb" onPress={() => {}} style={styles.chip}>
              With icon
            </Chip>
          </View>
        </List.Section>

        <List.Section title="Custom styling">
          <View style={styles.row}>
            <Chip
              mode="flat"
              selected
              icon="palette"
              onPress={() => {}}
              selectedColor={customColor}
              backgroundColor={color(customColor).alpha(0.2).rgb().string()}
              style={styles.customChip}
            >
              Custom color
            </Chip>
            <Chip
              onPress={() => {}}
              style={styles.customChip}
              textStyle={styles.tiny}
            >
              With custom size
            </Chip>
            <Chip
              onPress={() => {}}
              borderRadius={16}
              style={styles.customChip}
            >
              Rounded
            </Chip>
            <Chip onPress={() => {}} style={styles.fullWidthChip}>
              Full width chip
            </Chip>
          </View>
        </List.Section>
      </ScreenWrapper>
      <Snackbar
        visible={snackbarProperties.visible}
        onDismiss={() => setSnackbarProperties({ visible: false, text: '' })}
        message={snackbarProperties.text}
        duration={Snackbar.DURATION_SHORT}
      />
    </>
  );
};

ChipExample.title = 'Chip';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  chip: {
    margin: 4,
  },
  customChip: {
    margin: 4,
    alignSelf: 'flex-start',
  },
  tiny: {
    lineHeight: 19,
    paddingVertical: 0,
  },
  avatar: {
    width: 24,
    height: 24,
  },
  fullWidthChip: {
    flex: 1,
    margin: 4,
    alignSelf: 'flex-start',
  },
});

export default ChipExample;
