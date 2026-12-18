import type { ColorValue } from 'react-native';

import {
  connectedButtonSizeTokens,
  type ConnectedButtonGroupSize,
} from './tokens';
import {
  connectedButtonPositions,
  type ConnectedButtonPosition,
} from './types';
import { tokens } from '../../theme/tokens';
import type { InternalTheme } from '../../theme/types';
import { resolveCornerRadius, type ShapeToken } from '../../theme/utils/shape';

const stateOpacity = tokens.md.sys.state.opacity;

/**
 * The MD3 disabled container is `onSurface` composited at 12% opacity.
 * @see https://m3.material.io/foundations/interaction/states/state-layers
 */
const DISABLED_CONTAINER_OPACITY = 0.12;

export const getConnectedButtonPosition = (
  index: number,
  count: number
): ConnectedButtonPosition => {
  if (count <= 1) {
    return connectedButtonPositions.single;
  }
  if (index === 0) {
    return connectedButtonPositions.first;
  }
  if (index === count - 1) {
    return connectedButtonPositions.last;
  }
  return connectedButtonPositions.middle;
};

/**
 * Which of a button's two sides morph with selection and press.
 */
export const morphingCorners: Record<
  ConnectedButtonPosition,
  { start: boolean; end: boolean }
> = {
  single: { start: false, end: false },
  first: { start: false, end: true },
  middle: { start: true, end: true },
  last: { start: true, end: false },
};

export const getConnectedButtonSizeStyle = ({
  size,
  theme,
}: {
  size: ConnectedButtonGroupSize;
  theme: InternalTheme;
}) => {
  const sizeTokens = connectedButtonSizeTokens[size];

  const pillRadius = sizeTokens.containerHeight / 2;
  const resolve = (token: ShapeToken) =>
    token === 'full' ? pillRadius : resolveCornerRadius(theme, token);

  return {
    ...sizeTokens,
    outerRadius: resolve(sizeTokens.outerShape),
    innerRadius: resolve(sizeTokens.innerShape),
    pressedRadius: resolve(sizeTokens.pressedShape),
  };
};

const getContainerColor = ({
  theme,
  selected,
  disabled,
}: {
  theme: InternalTheme;
  selected: boolean;
  disabled?: boolean;
}): ColorValue => {
  const { colors } = theme;

  if (disabled) {
    return colors.onSurface;
  }

  return selected ? colors.secondaryContainer : colors.surfaceContainer;
};

const getContentColor = ({
  theme,
  selected,
  disabled,
  checkedColor,
  uncheckedColor,
}: {
  theme: InternalTheme;
  selected: boolean;
  disabled?: boolean;
  checkedColor?: string;
  uncheckedColor?: string;
}): ColorValue => {
  const { colors } = theme;

  if (disabled) {
    return colors.onSurface;
  }
  if (selected) {
    return checkedColor ?? colors.onSecondaryContainer;
  }
  return uncheckedColor ?? colors.onSurfaceVariant;
};

type ConnectedButtonColors = {
  containerColor: ColorValue;
  containerOpacity: number;
  contentColor: ColorValue;
  contentOpacity: number;
};

export const getConnectedButtonColors = ({
  theme,
  selected,
  disabled,
  checkedColor,
  uncheckedColor,
}: {
  theme: InternalTheme;
  selected: boolean;
  disabled?: boolean;
  checkedColor?: string;
  uncheckedColor?: string;
}): ConnectedButtonColors => {
  const containerColor = getContainerColor({ theme, selected, disabled });
  const contentColor = getContentColor({
    theme,
    selected,
    disabled,
    checkedColor,
    uncheckedColor,
  });
  // Opacity is applied as a style instead of blending it into the color so
  // that PlatformColor values (Android dynamic themes) keep working.
  const containerOpacity = disabled
    ? DISABLED_CONTAINER_OPACITY
    : stateOpacity.enabled;
  const contentOpacity = disabled
    ? stateOpacity.disabled
    : stateOpacity.enabled;

  return { containerColor, containerOpacity, contentColor, contentOpacity };
};

export const getTestID = (testID: string | undefined, suffix: string) =>
  testID ? `${testID}-${suffix}` : undefined;
