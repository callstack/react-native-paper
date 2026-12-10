import * as React from 'react';
import { Dimensions, Image, Platform, StyleSheet, View } from 'react-native';

import { Banner, FAB, Palette, TextInput, useTheme } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

const PHOTOS = Array.from({ length: 24 }).map(
  (_, i) => `https://unsplash.it/300/300/?random&__id=${i}`
);

const BannerExample = () => {
  const [visible, setVisible] = React.useState<boolean>(true);
  const [useCustomTheme, setUseCustomTheme] = React.useState<boolean>(false);
  const [urgent, setUrgent] = React.useState<boolean>(false);
  const [emailVisible, setEmailVisible] = React.useState<boolean>(false);
  const [email, setEmail] = React.useState<string>('');
  const defaultTheme = useTheme();

  const customTheme = {
    ...defaultTheme,
    colors: {
      ...defaultTheme.colors,
      onSurface: Palette.tertiary100,
      surfaceContainerLow: Palette.tertiary50,
      primary: Palette.tertiary10,
    },
  };

  return (
    <View style={styles.container}>
      <Banner
        urgent={urgent}
        message={
          urgent
            ? 'Urgent: this message interrupts the screen reader.'
            : 'Two line text string with two actions. One to two lines is preferable on mobile.'
        }
        actions={[
          {
            label: `Set ${useCustomTheme ? 'default' : 'custom'} theme`,
            onPress: () => setUseCustomTheme(!useCustomTheme),
          },
          {
            label: 'Fix it',
            onPress: () => setVisible(false),
          },
        ]}
        icon={require('../../assets/images/email-icon.png')}
        visible={visible}
        onShowAnimationFinished={() =>
          console.log('Completed opening animation')
        }
        onHideAnimationFinished={() =>
          console.log('Completed closing animation')
        }
        theme={useCustomTheme ? customTheme : defaultTheme}
      />
      <Banner
        visible={emailVisible}
        message="Confirm your email to keep getting receipts."
        content={
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        }
        actions={[
          {
            label: 'Confirm',
            onPress: () => setEmailVisible(false),
          },
        ]}
      />
      <ScreenWrapper>
        <View style={styles.grid}>
          {PHOTOS.map((uri) => (
            <View key={uri} style={styles.item}>
              <Image
                source={{ uri }}
                resizeMode="cover"
                style={styles.photo}
                accessibilityIgnoresInvertColors
              />
            </View>
          ))}
        </View>
      </ScreenWrapper>
      <FAB
        icon="email"
        aria-label={emailVisible ? 'Hide email banner' : 'Show email banner'}
        style={styles.emailFab}
        onPress={() => setEmailVisible(!emailVisible)}
      />
      <FAB
        icon="eye"
        aria-label={visible ? 'Hide banner' : 'Show banner'}
        style={styles.fab}
        onPress={() => setVisible(!visible)}
      />
      <FAB
        icon="alert"
        aria-label={urgent ? 'Make banner not urgent' : 'Make banner urgent'}
        style={styles.urgentFab}
        onPress={() => setUrgent(!urgent)}
      />
    </View>
  );
};

BannerExample.title = 'Banner';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  ...Platform.select({
    web: {
      grid: {
        // there is no 'grid' type in RN :(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        display: 'grid' as 'none',
        gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
        gridRowGap: '8px',
        gridColumnGap: '8px',
        padding: 8,
      },
      item: {
        width: '100%',
        height: 150,
      },
    },
    default: {
      grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 4,
      },
      item: {
        height: Dimensions.get('window').width / 2,
        width: '50%',
        padding: 4,
      },
    },
  }),
  photo: {
    flex: 1,
  },
  fab: {
    alignSelf: 'center',
    position: 'absolute',
    bottom: 0,
    margin: 16,
  },
  emailFab: {
    alignSelf: 'flex-start',
    position: 'absolute',
    bottom: 0,
    margin: 16,
  },
  urgentFab: {
    alignSelf: 'flex-end',
    position: 'absolute',
    bottom: 0,
    margin: 16,
  },
});

export default BannerExample;
