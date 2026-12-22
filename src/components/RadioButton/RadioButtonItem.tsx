import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  GestureResponderEvent,
  PressableAndroidRippleConfig,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';

import RadioButton from './RadioButton';
import { RadioButtonContext } from './RadioButtonGroup';
import { handlePress, isChecked } from './utils';
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import type { ThemeProp, TypescaleKey } from '../../theme/types';
import { getStateLayer } from '../../theme/utils/state';
import { useFocusRing } from '../../utils/useFocusRing';
import { useSpaceKeyPress } from '../../utils/useSpaceKeyPress';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';
import Text from '../Typography/Text';

export type Props = {
  /**
   * Value of the radio button.
   */
  value: string;
  /**
   * Label to be displayed on the item.
   */
  label: string;
  /**
   * Whether radio is disabled.
   */
  disabled?: boolean;
  /**
   * Type of background drawable to display the feedback (Android).
   * https://reactnative.dev/docs/pressable#rippleconfig
   */
  background?: PressableAndroidRippleConfig;
  /**
   * Function to execute on press. Without it, and outside a
   * `RadioButton.Group`, the row is read only: it can't be pressed, and a press
   * goes to its parent.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute on long press.
   */
  onLongPress?: (e: GestureResponderEvent) => void;
  /**
   * Accessibility label for the touchable. This is read by the screen reader when the user taps the touchable.
   */
  'aria-label'?: string;
  /**
   * Custom color for unchecked radio.
   */
  uncheckedColor?: string;
  /**
   * Custom color for radio.
   */
  color?: string;
  /**
   * Status of radio button.
   */
  status?: 'checked' | 'unchecked';
  /**
   * Whether the radio button is in an error state. When true, the control
   * uses `theme.colors.error`.
   */
  error?: boolean;
  /**
   * Additional styles for container View.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Style that is passed to Label element.
   */
  labelStyle?: StyleProp<TextStyle>;
  /**
   * @supported Available in v5.x with theme version 3
   *
   * Label text variant defines appropriate text styles for type role and its size.
   * Available variants:
   *
   *  Display: `displayLarge`, `displayMedium`, `displaySmall`
   *
   *  Headline: `headlineLarge`, `headlineMedium`, `headlineSmall`
   *
   *  Title: `titleLarge`, `titleMedium`, `titleSmall`
   *
   *  Label:  `labelLarge`, `labelMedium`, `labelSmall`
   *
   *  Body: `bodyLarge`, `bodyMedium`, `bodySmall`
   */
  labelVariant?: TypescaleKey;
  /**
   * Specifies the largest possible scale a label font can reach.
   */
  labelMaxFontSizeMultiplier?: number;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * testID to be used on tests.
   */
  testID?: string;
  /**
   * Radio button control position.
   */
  position?: 'leading' | 'trailing';
  /**
   * Sets additional distance outside of element in which a press can be detected.
   */
  hitSlop?: TouchableRippleProps['hitSlop'];
};

/**
 * RadioButton.Item allows you to press the whole row (item) instead of only the RadioButton.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { RadioButton } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [value, setValue] = React.useState('first');
 *
 *   return (
 *     <RadioButton.Group onValueChange={value => setValue(value)} value={value}>
 *       <RadioButton.Item label="First item" value="first" />
 *       <RadioButton.Item label="Second item" value="second" />
 *     </RadioButton.Group>
 *   );
 * };
 *
 * export default MyComponent;
 *```
 */
const RadioButtonItem = ({
  value,
  label,
  style,
  labelStyle,
  onPress,
  onLongPress,
  disabled,
  color,
  uncheckedColor,
  status,
  error,
  theme: themeOverrides,
  background,
  'aria-label': ariaLabel = label,
  testID,
  position = 'trailing',
  labelVariant = 'bodyLarge',
  labelMaxFontSizeMultiplier = 1.5,
  hitSlop,
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const context = React.useContext(RadioButtonContext);
  const { direction } = useLocale();
  const radioButtonProps = {
    value,
    disabled,
    status,
    color,
    theme,
    uncheckedColor,
    error,
  };
  const isLeading = position === 'leading';
  // The outer TouchableRipple is the interactable element + a11y radio; the
  // inner control is purely visual, so exclude it from the a11y tree to
  // avoid duplicate `checked` states.
  const radioButton = (
    <RadioButton
      {...radioButtonProps}
      accessible={false}
      focusable={false}
      tabIndex={-1}
    />
  );

  const textAlign =
    Platform.OS === 'web' && direction === 'rtl' ? 'right' : 'left';

  const computedStyle: TextStyle = {
    ...getStateLayer(theme, 'onSurface', disabled ? 'disabled' : 'enabled'),
    textAlign,
  };

  const checked =
    isChecked({
      contextValue: context?.value,
      status,
      value,
    }) === 'checked';

  // Rows stack edge to edge, so the ring is inward. It goes on a childless
  // overlay painted last (`'descendant'`): drawn on the row itself, it would
  // sit under the content view, and a background set through `style` would
  // hide it. Off whenever the row can't be pressed, as on TouchableRipple.
  const { target: focusTarget, ring: focusRing } = useFocusRing(
    disabled || !(onPress || context?.onValueChange || onLongPress),
    theme.colors.secondary,
    'inward',
    'descendant'
  );

  const handleRowPress =
    onPress || context?.onValueChange
      ? (event: GestureResponderEvent) =>
          handlePress({
            onPress,
            onValueChange: context?.onValueChange,
            value,
            event,
          })
      : undefined;

  // The row is the focusable radio, so it takes the Space key itself.
  const { keyHandlers: spaceKeyHandlers, onBlur: handleSpaceKeyBlur } =
    useSpaceKeyPress({ onPress: disabled ? undefined : handleRowPress });

  return (
    <TouchableRipple
      focusRing="none"
      onFocus={focusTarget.onFocus}
      onBlur={(e) => {
        handleSpaceKeyBlur(e);
        focusTarget.onBlur?.();
      }}
      {...spaceKeyHandlers}
      {...focusTarget.dataSetProps}
      style={focusTarget.style}
      // A row with nothing to call (no `onPress` and no `RadioButton.Group`)
      // is read only and gets no handler, so it never takes a press meant for
      // its parent. A live row is turned off with `disabled`, which keeps the
      // same element instead of remounting it.
      onPress={handleRowPress}
      onLongPress={onLongPress}
      aria-label={ariaLabel}
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled}
      testID={testID}
      disabled={disabled}
      background={background}
      theme={theme}
      hitSlop={hitSlop}
    >
      <View
        style={[styles.container, style]}
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
      >
        {isLeading && radioButton}
        <Text
          variant={labelVariant}
          testID={testID ? `${testID}-text` : undefined}
          style={[styles.label, computedStyle, labelStyle]}
          maxFontSizeMultiplier={labelMaxFontSizeMultiplier}
        >
          {label}
        </Text>
        {!isLeading && radioButton}
      </View>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, ...focusRing.style]}
        {...focusRing.dataSetProps}
      />
    </TouchableRipple>
  );
};

RadioButtonItem.displayName = 'RadioButton.Item';

export default RadioButtonItem;

// @component-docs ignore-next-line
export { RadioButtonItem };

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  label: {
    flexShrink: 1,
    flexGrow: 1,
  },
});
