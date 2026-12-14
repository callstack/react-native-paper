import type { ColorValue } from 'react-native';

import { ChipTokens } from './tokens';
import { tokens } from '../../theme/tokens';
import { getRoleColor } from '../../theme/tokens/sys/color';
import type { ColorRole, InternalTheme } from '../../theme/types';
import { multiplyAlpha } from '../TouchableRipple/utils';

const stateOpacity = tokens.md.sys.state.opacity;

const getColorLayer = (
  theme: InternalTheme,
  role: ColorRole,
  opacity: number,
  value: ColorValue = theme.colors[role]
): string =>
  multiplyAlpha(value, opacity) ??
  multiplyAlpha(
    getRoleColor(tokens.md.ref.palette, {
      mode: theme.dark ? 'dark' : 'light',
      role,
    }),
    opacity
  ) ??
  'transparent';

type BaseProps = {
  theme: InternalTheme;
  isOutlined: boolean;
  selected?: boolean;
  disabled?: boolean;
  elevated?: boolean;
};

export type ChipColors = {
  borderColor: ColorValue;
  textColor: ColorValue;
  iconColor: ColorValue;
  trailingIconColor: ColorValue;
  contentOpacity: number;
  backgroundColor: ColorValue;
  rippleColor: ColorValue;
  focusedColor: ColorValue;
  avatarSelectedBackgroundColor: ColorValue;
  avatarSelectedCheckColor: ColorValue;
};

const getContainerColor = ({
  theme,
  isOutlined,
  selected,
  disabled,
  elevated,
  customBackgroundColor,
}: BaseProps & {
  customBackgroundColor?: ColorValue;
}) => {
  if (disabled) {
    // A disabled selected chip keeps its filled look (no outline); only a
    // disabled unselected outlined chip stays unfilled.
    return isOutlined && !selected
      ? 'transparent'
      : getColorLayer(theme, 'onSurface', stateOpacity.disabledContainer);
  }

  if (customBackgroundColor !== undefined) {
    return customBackgroundColor;
  }

  if (selected) {
    return theme.colors[ChipTokens.selectedContainerColor];
  }

  if (isOutlined) {
    return theme.colors[ChipTokens.outlinedContainerColor];
  }

  return elevated
    ? theme.colors[ChipTokens.elevatedContainerColor]
    : theme.colors[ChipTokens.flatContainerColor];
};

const getBorderColor = ({
  theme,
  isOutlined,
  selected,
  disabled,
  selectedColor,
}: BaseProps & {
  selectedColor?: ColorValue;
}) => {
  if (!isOutlined || selected) {
    return 'transparent';
  }

  if (disabled) {
    return getColorLayer(theme, 'onSurface', stateOpacity.disabledContainer);
  }

  if (selectedColor !== undefined) {
    return selectedColor;
  }

  return theme.colors[ChipTokens.outlineColor];
};

const resolveColor = (
  {
    theme,
    disabled,
    selected,
  }: Pick<BaseProps, 'theme' | 'disabled' | 'selected'>,
  selectedColor: ColorValue | undefined,
  selectedToken: ColorRole,
  defaultToken: ColorRole
): ColorValue => {
  if (disabled) {
    return theme.colors[ChipTokens.disabledColor];
  }

  if (selectedColor !== undefined) {
    return selectedColor;
  }

  return theme.colors[selected ? selectedToken : defaultToken];
};

export const getChipColors = ({
  isOutlined,
  theme,
  selected,
  selectedColor,
  customBackgroundColor,
  disabled,
  elevated,
}: BaseProps & {
  customBackgroundColor?: ColorValue;
  disabled?: boolean;
  selectedColor?: ColorValue;
}): ChipColors => {
  const baseChipColorProps = {
    theme,
    isOutlined,
    selected,
    disabled,
    elevated,
  };

  const contentOpacity = disabled ? ChipTokens.disabledContentOpacity : 1;
  const stateLayerRole = selected
    ? ChipTokens.selectedLabelColor
    : ChipTokens.labelColor;
  const stateLayerValue = selectedColor ?? theme.colors[stateLayerRole];

  return {
    borderColor: getBorderColor({
      ...baseChipColorProps,
      selectedColor,
    }),
    textColor: resolveColor(
      baseChipColorProps,
      selectedColor,
      ChipTokens.selectedLabelColor,
      ChipTokens.labelColor
    ),
    iconColor: resolveColor(
      baseChipColorProps,
      selectedColor,
      ChipTokens.selectedIconColor,
      ChipTokens.leadingIconColor
    ),
    trailingIconColor: resolveColor(
      baseChipColorProps,
      selectedColor,
      ChipTokens.selectedTrailingIconColor,
      ChipTokens.trailingIconColor
    ),
    contentOpacity,
    backgroundColor: getContainerColor({
      ...baseChipColorProps,
      customBackgroundColor,
    }),
    rippleColor: stateLayerValue,
    focusedColor: getColorLayer(
      theme,
      stateLayerRole,
      stateOpacity.focused,
      stateLayerValue
    ),
    avatarSelectedBackgroundColor:
      theme.colors[ChipTokens.avatarSelectedBackgroundColor],
    avatarSelectedCheckColor: theme.colors[ChipTokens.avatarSelectedCheckColor],
  };
};
