import * as React from 'react';
import { Linking, Platform, StyleSheet, View, Image } from 'react-native';

import { useNavigation } from '@react-navigation/native';
import {
  Appbar,
  Avatar,
  Banner,
  Button,
  Chip,
  FAB,
  IconButton,
  List,
  Tooltip,
  Card,
} from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

const MORE_ICON = Platform.OS === 'ios' ? 'dots-horizontal' : 'dots-vertical';

const DURATION_MEDIUM = 1500;
const DURATION_LONG = 3000;

const formOfTransport = [
  { title: 'Car - default delays' },
  { title: 'Airplane - default delays' },
  { title: 'Taxi - long enter delay', enterTouchDelay: DURATION_MEDIUM },
  { title: 'Train - long enter delay', enterTouchDelay: DURATION_MEDIUM },
  { title: 'Ferry - long leave delay', leaveTouchDelay: DURATION_MEDIUM },
  { title: 'Bus - long leave delay', leaveTouchDelay: DURATION_MEDIUM },
  {
    title: 'Walk - long both delays',
    enterTouchDelay: DURATION_MEDIUM,
    leaveTouchDelay: DURATION_LONG,
  },
];

const TooltipExample = () => {
  const navigation = useNavigation('TooltipExample');

  const [textAlign, setTextAlign] = React.useState('left');
  React.useLayoutEffect(() => {
    navigation.setOptions({
      header: () => (
        <Appbar.Header elevated>
          <Tooltip title="Go back" titleAsAriaLabel>
            {(props) => (
              <Appbar.BackAction
                {...props}
                onPress={() => navigation.goBack()}
              />
            )}
          </Tooltip>
          <Appbar.Content title="Tooltips" />
          <Tooltip title="Print ⌘ + P" titleAsAriaLabel>
            {(props) => (
              <Appbar.Action {...props} icon="printer" onPress={() => {}} />
            )}
          </Tooltip>
          <Tooltip title="Search" titleAsAriaLabel>
            {(props) => (
              <Appbar.Action {...props} icon="magnify" onPress={() => {}} />
            )}
          </Tooltip>
          <Tooltip title="More options" titleAsAriaLabel>
            {(props) => (
              <Appbar.Action {...props} icon={MORE_ICON} onPress={() => {}} />
            )}
          </Tooltip>
        </Appbar.Header>
      ),
    });
  });

  return (
    <>
      <ScreenWrapper>
        <Banner
          visible
          message={`A tooltip is displayed upon ${
            Platform.OS !== 'web'
              ? 'tapping and holding a screen element or component'
              : 'hovering over a screen element or component'
          }. Continuously display the tooltip as long as the user long-presses or hovers over the element.`}
        />
        <List.Section title="Icon Buttons">
          <View style={styles.iconButtonContainer}>
            {formOfTransport.map((transport, index) => (
              <Tooltip
                key={index}
                title={transport.title}
                titleAsAriaLabel
                enterTouchDelay={transport.enterTouchDelay}
                leaveTouchDelay={transport.leaveTouchDelay}
              >
                {(props) => (
                  <IconButton
                    {...props}
                    icon={transport.title.split(' ')[0].toLowerCase()}
                    onPress={() => {}}
                  />
                )}
              </Tooltip>
            ))}
          </View>
        </List.Section>
        <List.Section title="Icon toggles">
          <View style={styles.toggleRow}>
            <Tooltip title="Align left" titleAsAriaLabel>
              {(props) => (
                <IconButton
                  {...props}
                  icon="format-align-left"
                  mode="tonal"
                  selected={textAlign === 'left'}
                  onPress={() => setTextAlign('left')}
                />
              )}
            </Tooltip>
            <Tooltip title="Align center" titleAsAriaLabel>
              {(props) => (
                <IconButton
                  {...props}
                  icon="format-align-center"
                  mode="tonal"
                  selected={textAlign === 'center'}
                  onPress={() => setTextAlign('center')}
                />
              )}
            </Tooltip>
            <Tooltip title="Align right" titleAsAriaLabel>
              {(props) => (
                <IconButton
                  {...props}
                  icon="format-align-right"
                  mode="tonal"
                  selected={textAlign === 'right'}
                  disabled
                  onPress={() => setTextAlign('right')}
                />
              )}
            </Tooltip>
          </View>
        </List.Section>
        <List.Section title="Avatar">
          <View style={styles.avatarContainer}>
            <Tooltip title="Username">
              {(props) => <Avatar.Text {...props} label="U" />}
            </Tooltip>
          </View>
        </List.Section>
        <List.Section title="Chip">
          <View style={styles.chipContainer}>
            <Tooltip title="Copied">
              {(props) => (
                <Chip
                  {...props}
                  mode="outlined"
                  avatar={
                    <Image
                      source={require('../../assets/images/avatar.png')}
                      accessibilityIgnoresInvertColors
                    />
                  }
                >
                  John Doe
                </Chip>
              )}
            </Tooltip>
          </View>
        </List.Section>
        <List.Section title="Card">
          <Tooltip title="Cafeteria, 1st floor">
            {(props) => (
              <Card {...props} style={styles.cardContainer}>
                <Card.Title
                  title="Lunch break"
                  subtitle="1:00-2:00 PM"
                  left={(leftProps) => (
                    <Avatar.Icon {...leftProps} icon="food-fork-drink" />
                  )}
                />
              </Card>
            )}
          </Tooltip>
        </List.Section>
        <List.Section title="Rich tooltips">
          <View style={styles.iconButtonContainer}>
            <Tooltip.Rich
              title="Add to library"
              content="Save this item to read it later from any of your devices."
              actionsStyle={styles.richTooltipActions}
              actions={({ dismiss }) => (
                <>
                  <Button mode="text" size="extra-small" onPress={dismiss}>
                    Learn more
                  </Button>
                  <Button mode="text" size="extra-small" onPress={dismiss}>
                    Add
                  </Button>
                </>
              )}
            >
              {(props) => (
                <IconButton {...props} icon="plus" aria-label="Add" />
              )}
            </Tooltip.Rich>
            <Tooltip.Rich content="A rich tooltip with body text only — no title or actions.">
              {(props) => (
                <IconButton
                  {...props}
                  icon="information"
                  aria-label="More information"
                />
              )}
            </Tooltip.Rich>
            <Tooltip.Rich
              content="A rich tooltip without a title, with a link as its action."
              actionsStyle={styles.richTooltipActions}
              actions={({ dismiss }) => (
                <Button
                  mode="text"
                  size="extra-small"
                  onPress={() => {
                    dismiss();
                    void Linking.openURL(
                      'https://m3.material.io/components/tooltips/overview'
                    );
                  }}
                >
                  Open MD3 guidelines
                </Button>
              )}
            >
              {(props) => (
                <IconButton
                  {...props}
                  icon="help-circle-outline"
                  aria-label="Help"
                />
              )}
            </Tooltip.Rich>
          </View>
        </List.Section>
      </ScreenWrapper>
      <View style={styles.fabContainer}>
        <Tooltip title="Press Me" titleAsAriaLabel>
          {(props) => <FAB {...props} icon="plus" onPress={() => {}} />}
        </Tooltip>
      </View>
    </>
  );
};

TooltipExample.title = 'Tooltip';

export default TooltipExample;

const styles = StyleSheet.create({
  avatarContainer: {
    marginHorizontal: 16,
    width: 64,
  },
  chipContainer: {
    marginHorizontal: 16,
    alignItems: 'center',
    flexDirection: 'row',
  },
  fabContainer: {
    margin: 16,
    right: 0,
    position: 'absolute',
    bottom: 0,
  },
  cardContainer: {
    margin: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  iconButtonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  richTooltipActions: {
    marginStart: -12,
  },
});
