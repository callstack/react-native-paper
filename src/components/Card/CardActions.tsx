import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import { CardSpacing } from './tokens';

export type Props = ViewProps & {
  /**
   * Items inside the `CardActions`.
   */
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * A component to show a list of actions inside a Card.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { Card, Button } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *   <Card
 *     actions={<Card.Actions>
 *       <Button mode="outlined">Cancel</Button>
 *       <Button mode="filled">Ok</Button>
 *     </Card.Actions>}
 *   />
 * );
 *
 * export default MyComponent;
 * ```
 */
const CardActions = ({ style, children, ...rest }: Props) => {
  // `theme` was removed from the props in 6.0. Drop one still passed from
  // JavaScript so that it doesn't reach the View.
  const { theme: _theme, ...viewProps } = rest as typeof rest & {
    theme?: unknown;
  };

  return (
    <View {...viewProps} style={[styles.container, style]}>
      {children}
    </View>
  );
};

CardActions.displayName = 'Card.Actions';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: CardSpacing.horizontalPadding,
    paddingTop: CardSpacing.regionGap,
    paddingBottom: CardSpacing.actionsBottomPadding,
    gap: CardSpacing.actionsGap,
  },
});

export default CardActions;
