import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';

import ConnectedButton from './ConnectedButton';
import {
  connectedButtonSizeTokens,
  type ConnectedButtonGroupSize,
} from './tokens';
import type { ConnectedButtonConfig, ConnectedButtonKeyEvent } from './types';
import { getConnectedButtonPosition } from './utils';
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import type { ThemeProp } from '../../theme/types';

type ConditionalValue<T extends string = string> =
  | {
      /**
       * Value of the currently selected button, or an array of the selected
       * values when `multiSelect` is enabled.
       */
      value: T[];
      /**
       * Allow more than one button to be selected at a time.
       */
      multiSelect: true;
      /**
       * Function to execute on selection change.
       */
      onValueChange: (value: T[]) => void;
    }
  | {
      /**
       * Value of the currently selected button, or an array of the selected
       * values when `multiSelect` is enabled.
       */
      value: T;
      /**
       * Allow more than one button to be selected at a time.
       */
      multiSelect?: false;
      /**
       * Function to execute on selection change.
       */
      onValueChange: (value: T) => void;
    };

export type Props<T extends string = string> = {
  /**
   * Buttons to display as options in the group. Each button should contain the
   * following properties:
   * - `value`: value of the button (required)
   * - `icon`: icon to display for the button
   * - `label`: label text of the button
   * - `disabled`: whether the button is disabled
   * - `aria-label`: accessibility label for the button
   * - `checkedColor`: custom color for the selected label and icon
   * - `uncheckedColor`: custom color for the unselected label and icon
   * - `showSelectedCheck`: show an optional check icon to indicate the selected state
   * - `background`: type of background drawable to display the feedback (Android)
   * - `onPress`: callback that is called when the button is pressed
   * - `labelMaxFontSizeMultiplier`: the largest possible scale a label font can reach
   * - `style`: pass additional styles for the button
   * - `labelStyle`: style for the button label
   * - `testID`: testID to be used on tests
   */
  buttons: ConnectedButtonConfig<T>[];
  /**
   * Size of the buttons, following the Material Design 3 button-group scale:
   * `'extra-small'`, `'small'`, `'medium'`, `'large'` or `'extra-large'`.
   */
  size?: ConnectedButtonGroupSize;
  /**
   * Accessible name for the group.
   */
  'aria-label'?: string;
  /**
   * `nativeID` of the element which provides the accessible name for the
   * group, such as a heading. Supported on Android and web.
   */
  'aria-labelledby'?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * testID to be used on tests.
   */
  testID?: string;
  /**
   * @optional
   */
  theme?: ThemeProp;
} & ConditionalValue<T>;

/**
 * Connected button groups let people select from a set of related options,
 * switch views or sort elements. They are the Material Design 3 successor to
 * `SegmentedButtons`: selected buttons morph to a fully-rounded shape and the
 * group supports single- and multi-select.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { SafeAreaView, StyleSheet } from 'react-native';
 * import { ConnectedButtonGroup } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [value, setValue] = React.useState('walk');
 *
 *   return (
 *     <SafeAreaView style={styles.container}>
 *       <ConnectedButtonGroup
 *         value={value}
 *         onValueChange={setValue}
 *         buttons={[
 *           { value: 'walk', label: 'Walking' },
 *           { value: 'train', label: 'Transit' },
 *           { value: 'drive', label: 'Driving' },
 *         ]}
 *       />
 *     </SafeAreaView>
 *   );
 * };
 *
 * const styles = StyleSheet.create({
 *   container: {
 *     flex: 1,
 *     alignItems: 'center',
 *   },
 * });
 *
 * export default MyComponent;
 * ```
 */
const ConnectedButtonGroup = <T extends string = string>({
  value,
  onValueChange,
  buttons,
  multiSelect,
  size = 'small',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  style,
  testID,
  theme: themeOverrides,
}: Props<T>) => {
  const theme = useInternalTheme(themeOverrides);
  const { direction } = useLocale();
  const { betweenSpace } = connectedButtonSizeTokens[size];
  const buttonRefs = React.useRef<(React.ComponentRef<typeof View> | null)[]>(
    []
  );

  // A single-select group on web follows the WAI-ARIA radio group pattern:
  // one Tab stop on the checked button, and the arrow keys move the selection.
  const rovesFocus = Platform.OS === 'web' && !multiSelect;
  const checkedIndex = buttons.findIndex(
    (item) => !item.disabled && item.value === value
  );
  const tabStopIndex =
    checkedIndex === -1
      ? buttons.findIndex((item) => !item.disabled)
      : checkedIndex;

  const handleArrowKey = (index: number, event: ConnectedButtonKeyEvent) => {
    const { key } = event.nativeEvent;
    const [previousKey, nextKey] =
      direction === 'rtl'
        ? ['ArrowRight', 'ArrowLeft']
        : ['ArrowLeft', 'ArrowRight'];
    const step =
      key === nextKey || key === 'ArrowDown'
        ? 1
        : key === previousKey || key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) {
      return;
    }

    event.preventDefault();
    for (let offset = 1; offset < buttons.length; offset++) {
      const nextIndex =
        (index + step * offset + buttons.length) % buttons.length;
      const next = buttons[nextIndex];
      if (next && !next.disabled) {
        buttonRefs.current[nextIndex]?.focus();
        // Selecting with an arrow key presses the button, as a click does.
        // React Native Web hands key events to the press callbacks for Enter
        // too, so the key event is passed the same way.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        next.onPress?.(event as unknown as GestureResponderEvent);
        // @ts-expect-error: TS doesn't preserve types after destructuring, so the type isn't inferred correctly
        onValueChange(next.value);
        return;
      }
    }
  };

  return (
    <View
      role={multiSelect ? 'group' : 'radiogroup'}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      // React Native Web resolves the logical corners and margins from its own
      // `dir`, not the page's, so without it they stay left-to-right in RTL.
      {...(Platform.OS === 'web' ? { dir: direction } : null)}
      style={[styles.row, { columnGap: betweenSpace }, style]}
      testID={testID}
    >
      {buttons.map((item, index) => {
        const position = getConnectedButtonPosition(index, buttons.length);
        const checked =
          multiSelect && Array.isArray(value)
            ? value.includes(item.value)
            : value === item.value;

        const handlePress = (event: GestureResponderEvent) => {
          item.onPress?.(event);

          const nextValue =
            multiSelect && Array.isArray(value)
              ? checked
                ? value.filter((val) => item.value !== val)
                : [...value, item.value]
              : item.value;

          // @ts-expect-error: TS doesn't preserve types after destructuring, so the type isn't inferred correctly
          onValueChange(nextValue);
        };

        return (
          <ConnectedButton
            key={`${item.value}-${index}`}
            ref={(node) => {
              buttonRefs.current[index] = node;
            }}
            tabIndex={
              rovesFocus ? (index === tabStopIndex ? 0 : -1) : undefined
            }
            onKeyDown={
              rovesFocus ? (event) => handleArrowKey(index, event) : undefined
            }
            position={position}
            size={size}
            checked={checked}
            multiSelect={Boolean(multiSelect)}
            icon={item.icon}
            label={item.label}
            disabled={item.disabled}
            showSelectedCheck={item.showSelectedCheck}
            checkedColor={item.checkedColor}
            uncheckedColor={item.uncheckedColor}
            background={item.background}
            aria-label={item['aria-label']}
            onPress={handlePress}
            labelMaxFontSizeMultiplier={item.labelMaxFontSizeMultiplier}
            style={item.style}
            labelStyle={item.labelStyle}
            testID={item.testID}
            theme={theme}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
});

export default ConnectedButtonGroup;
