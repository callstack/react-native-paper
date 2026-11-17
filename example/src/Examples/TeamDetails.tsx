import * as React from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

import { useNavigation, useRoute } from '@react-navigation/native';
import {
  Appbar,
  NavigationBar,
  Card,
  Button,
  Text,
  Chip,
  Divider,
  IconButton,
  FAB,
  PaperProvider,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colorThemes, teamResultsData } from '../../utils';
import ScreenWrapper from '../ScreenWrapper';

type RoutesState = Array<{
  key: string;
  title: string;
  focusedIcon: string;
  unfocusedIcon?: string;
  color?: string;
  badge?: boolean;
  getAccessibilityLabel?: string;
  getTestID?: string;
}>;

type Item = {
  host: string;
  guest: string;
  result: string;
  winner: string;
  favourite: boolean;
};

const Roster = () => <View />;

const News = () => {
  return (
    <>
      <ScreenWrapper>
        <ScrollView
          showsHorizontalScrollIndicator={false}
          horizontal
          style={styles.chipsContainer}
          contentContainerStyle={styles.chipsContent}
        >
          <Chip
            selected
            onPress={() => {}}
            style={styles.chip}
            showSelectedOverlay
          >
            Latest
          </Chip>
          <Chip onPress={() => {}} style={styles.chip}>
            Popular
          </Chip>
          <Chip onPress={() => {}} style={styles.chip}>
            Interviews
          </Chip>
          <Chip onPress={() => {}} style={styles.chip}>
            Transfers
          </Chip>
          <Chip onPress={() => {}} style={styles.chip}>
            League
          </Chip>
        </ScrollView>
        <View style={styles.cardContainer}>
          <Card
            style={styles.card}
            media={
              <Card.Cover source={require('../../assets/images/players.jpg')} />
            }
            header={
              <Card.Title
                title="Winter transfer window"
                titleVariant="headlineMedium"
              />
            }
            content={
              <Card.Content>
                <Text variant="bodyMedium">
                  Which soccer players are switching teams? From the Premier
                  League, La Liga and beyond, here is a list of players on the
                  move this summer.
                </Text>
              </Card.Content>
            }
            actions={
              <Card.Actions>
                <Button mode="outlined" onPress={() => {}}>
                  Share
                </Button>
                <Button mode="filled" onPress={() => {}}>
                  Read more
                </Button>
              </Card.Actions>
            }
          />
          <Card
            style={styles.card}
            media={
              <Card.Cover
                source={require('../../assets/images/players-2.jpg')}
              />
            }
            header={
              <Card.Title
                title="John Doe's injury"
                titleVariant="headlineMedium"
              />
            }
            content={
              <Card.Content>
                <Text variant="bodyMedium">
                  Medical tests show that Doe has injured the tendon in his left
                  hamstring, and in the next few days will...
                </Text>
              </Card.Content>
            }
            actions={
              <Card.Actions>
                <Button mode="outlined" onPress={() => {}}>
                  Share
                </Button>
                <Button mode="filled" onPress={() => {}}>
                  Read more
                </Button>
              </Card.Actions>
            }
          />
        </View>
      </ScreenWrapper>
      <FAB icon="magnify" onPress={() => {}} visible style={styles.fab} />
    </>
  );
};

const Results = () => {
  const renderItem = ({ item }: { item: Item }) => {
    return (
      <View style={styles.listRow}>
        <IconButton
          onPress={() => {}}
          selected={item.favourite}
          icon={item.favourite ? 'star' : 'star-outline'}
        />
        <View style={styles.teamResultRow}>
          <View>
            <Text
              variant="bodyLarge"
              style={item.winner === item.host && styles.winner}
            >
              {item.host}
            </Text>
            <Text
              variant="bodyLarge"
              style={item.winner === item.guest && styles.winner}
            >
              {item.guest}
            </Text>
          </View>
          <View style={styles.score}>
            <Text variant="bodyLarge">{item.result.split(':')[0]}</Text>
            <Text variant="bodyLarge">{item.result.split(':')[1]}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <FlatList
      data={teamResultsData}
      renderItem={renderItem}
      ItemSeparatorComponent={Divider}
    />
  );
};

const ThemeBasedOnSourceColor = () => {
  const navigation = useNavigation('TeamDetails');
  const route = useRoute('TeamDetails');

  const insets = useSafeAreaInsets();
  const [index, setIndex] = React.useState(0);

  const { sourceColor, headerTitle, darkMode } = route.params ?? {};

  const [routes] = React.useState<RoutesState>([
    {
      key: 'news',
      title: 'News',
      focusedIcon: 'newspaper-variant',
      unfocusedIcon: 'newspaper-variant-outline',
      badge: true,
    },
    {
      key: 'results',
      title: 'Results',
      focusedIcon: 'soccer-field',
    },
    {
      key: 'roster',
      title: 'Roster',
      focusedIcon: 'account-group',
      unfocusedIcon: 'account-group-outline',
    },
  ]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const theme = colorThemes[sourceColor || 'paper'];

  const systemColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colorScheme = darkMode ? 'dark' : systemColorScheme;

  return (
    <PaperProvider theme={theme[colorScheme]}>
      <View style={styles.screen}>
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />
          <Appbar.Content title={headerTitle} />
        </Appbar.Header>
        <View style={styles.scene}>
          {routes[index].key === 'news' && <News />}
          {routes[index].key === 'results' && <Results />}
          {routes[index].key === 'roster' && <Roster />}
        </View>
        <NavigationBar
          safeAreaInsets={{ bottom: insets.bottom }}
          navigationState={{ index, routes }}
          onTabPress={({ route }) => {
            const nextIndex = routes.findIndex(
              (tabRoute) => tabRoute.key === route.key
            );
            if (nextIndex !== -1 && nextIndex !== index) setIndex(nextIndex);
          }}
          labelMaxFontSizeMultiplier={2}
        />
      </View>
    </PaperProvider>
  );
};

ThemeBasedOnSourceColor.title = 'Theme Based On Source Color';

export default ThemeBasedOnSourceColor;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scene: {
    flex: 1,
  },
  winner: {
    fontWeight: '700',
  },
  listRow: {
    flexDirection: 'row',
    marginVertical: 8,
  },
  teamResultRow: {
    flex: 1,
    justifyContent: 'space-between',
    flexDirection: 'row',
  },
  score: {
    marginRight: 16,
  },
  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  card: {
    marginHorizontal: 8,
    marginBottom: 8,
  },
  cardContainer: {
    marginBottom: 80,
  },
  chipsContainer: {
    flexDirection: 'row',
  },
  chipsContent: {
    paddingLeft: 8,
    paddingVertical: 8,
  },
  chip: {
    marginRight: 8,
  },
});
