import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import { CardSpacing } from './tokens';
import type { ThemeProp } from '../../theme/types';

export type Props = ViewProps & {
  /**
   * Items inside the `CardActions`.
   */
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * @deprecated `Card.Actions` no longer reads the theme: it no longer sets
   * the mode of its buttons. Set the theme on the buttons themselves.
   */
  theme?: ThemeProp;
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
const CardActions = ({ style, children, theme: _theme, ...rest }: Props) => (
  <View {...rest} style={[styles.container, style]}>
    {children}
  </View>
);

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
