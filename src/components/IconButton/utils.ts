import type { ColorValue } from 'react-native';

import { IconButtonTokens } from './tokens';
import type { ColorSet, Mode, Shape, Size, Width } from './tokens';
import { tokens } from '../../theme/tokens';
import type { InternalTheme } from '../../theme/types';
import { resolveCornerRadius } from '../../theme/utils/shape';
import type { ShapeToken } from '../../theme/utils/shape';
import { describeValue } from '../../utils/describeValue';

const stateOpacity = tokens.md.sys.state.opacity;

export type IconButtonColors = {
  iconColor: ColorValue;
  iconOpacity: number;
  backgroundColor: ColorValue | undefined;
  backgroundOpacity: number;
  borderColor: ColorValue;
  borderWidth: number;
};

export type IconButtonDimensions = {
  width: number;
  height: number;
  iconSize: number;
  outlineWidth: number;
  restingRadius: number;
  pressedRadius: number;
};

const has = <T extends object>(record: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(record, key);

/**
 * `mode` and `size` come from JavaScript or a cast past the types in apps that
 * still pass a 5.x value, which the token lookups can't take. Fall back to the
 * default instead of crashing in render.
 */
export const resolveMode = (mode: unknown): Mode =>
  has(IconButtonTokens.modes, mode) ? mode : 'standard';

export const resolveSize = (size: unknown): Size =>
  has(IconButtonTokens.sizes, size) ? size : 'small';

const REMOVED_MODES: Record<string, Mode> = {
  contained: 'filled',
  'contained-tonal': 'tonal',
};

/**
 * Development warnings for a `mode` or `size` that `resolveMode` and
 * `resolveSize` replaced. Each one names the prop and what to pass instead.
 */
export const getInvalidPropWarnings = (
  mode: unknown,
  size: unknown
): string[] => {
  const warnings: string[] = [];

  if (!has(IconButtonTokens.modes, mode)) {
    warnings.push(
      has(REMOVED_MODES, mode)
        ? `IconButton: \`mode="${mode}"\` was removed in 6.x, use \`mode="${REMOVED_MODES[mode]}"\` instead. Falling back to \`mode="standard"\`.`
        : `IconButton: unknown \`mode\` ${describeValue(mode)}. Falling back to \`mode="standard"\`.`
    );
  }

  if (!has(IconButtonTokens.sizes, size)) {
    warnings.push(
      typeof size === 'number' && Number.isFinite(size) && size > 0
        ? `IconButton: \`size={${size}}\` was removed in 6.x, \`size\` is a named scale now. Pass the glyph size as \`iconSize={${size}}\` and pick a named \`size\`. Falling back to \`size="small"\`.`
        : `IconButton: unknown \`size\` ${describeValue(size)}. Falling back to \`size="small"\`.`
    );
  }

  return warnings;
};

const colorSetFor = (mode: Mode, selected: boolean | undefined): ColorSet => {
  if (selected === true) {
    return IconButtonTokens.modes[mode].selected;
  }
  if (selected === false) {
    return IconButtonTokens.modes[mode].unselected;
  }
  return IconButtonTokens.modes[mode].default;
};

const hasDisabledContainer = (
  mode: Mode,
  selected: boolean | undefined
): boolean => {
  if (mode === 'filled' || mode === 'tonal') {
    return true;
  }
  return mode === 'outlined' && selected === true;
};

/**
 * Resolve container, icon, and outline colors for an icon button.
 *
 * A disabled button always takes the disabled icon color, whatever
 * `customIconColor` says.
 *
 * `selected` is a tri-state: `undefined` is the default (non-toggle)
 * appearance; `true`/`false` are the toggle-ON / toggle-OFF color sets.
 */
export const getIconButtonColor = ({
  theme,
  disabled,
  mode = 'standard',
  selected,
  customIconColor,
  customContainerColor,
  outlineWidth = 0,
}: {
  theme: InternalTheme;
  disabled?: boolean;
  mode?: Mode;
  selected?: boolean;
  customIconColor?: ColorValue;
  customContainerColor?: ColorValue;
  outlineWidth?: number;
}): IconButtonColors => {
  const iconOpacity = disabled ? stateOpacity.disabled : stateOpacity.enabled;
  const usesDisabledContainer =
    Boolean(disabled) && hasDisabledContainer(mode, selected);

  if (usesDisabledContainer) {
    return {
      iconColor: theme.colors[IconButtonTokens.disabled.icon],
      iconOpacity,
      backgroundColor: theme.colors[IconButtonTokens.disabled.container],
      backgroundOpacity: IconButtonTokens.disabled.containerOpacity,
      borderColor: theme.colors[IconButtonTokens.disabled.outline],
      borderWidth: 0,
    };
  }

  const set = colorSetFor(mode, selected);

  return {
    iconColor: disabled
      ? theme.colors[IconButtonTokens.disabled.icon]
      : (customIconColor ?? theme.colors[set.icon]),
    iconOpacity,
    backgroundColor:
      customContainerColor ??
      (set.container ? theme.colors[set.container] : undefined),
    backgroundOpacity: stateOpacity.enabled,
    borderColor: theme.colors[set.outline ?? 'outlineVariant'],
    borderWidth: set.outline ? outlineWidth : 0,
  };
};

/**
 * Resting container shape. Toggle-ON inverts round↔square; pressed uses
 * the shared pressed shape (same for round and square).
 */
export const resolveShapeToken = ({
  size = 'small',
  shape = 'round',
  selected,
  pressed = false,
}: {
  size?: Size;
  shape?: Shape;
  selected?: boolean;
  pressed?: boolean;
}): ShapeToken => {
  const spec = IconButtonTokens.sizes[size];
  if (pressed) {
    return spec.pressedShape;
  }
  const inverted = selected === true;
  if (shape === 'round') {
    return inverted ? spec.squareShape : 'full';
  }
  return inverted ? 'full' : spec.squareShape;
};

export const getDimensions = ({
  theme,
  size = 'small',
  width = 'default',
  shape = 'round',
  selected,
  iconSize,
}: {
  theme: InternalTheme;
  size?: Size;
  width?: Width;
  shape?: Shape;
  selected?: boolean;
  iconSize?: number;
}): IconButtonDimensions => {
  const spec = IconButtonTokens.sizes[size];
  const padding = spec.widths[width];
  const resolvedIcon = iconSize ?? spec.icon;
  const height = spec.containerHeight;
  // From the spec icon, not `iconSize`: the container keeps the scale of its
  // `size` and a `default` width stays square when the glyph is resized.
  const containerWidth = spec.icon + padding.leading + padding.trailing;

  const restingToken = resolveShapeToken({
    size,
    shape,
    selected,
    pressed: false,
  });
  const pressedToken = resolveShapeToken({
    size,
    shape,
    selected,
    pressed: true,
  });

  const roundRadius = height / 2;
  const resolveRadius = (token: ShapeToken) =>
    token === 'full' ? roundRadius : resolveCornerRadius(theme, token);

  return {
    width: containerWidth,
    height,
    iconSize: resolvedIcon,
    outlineWidth: spec.outlineWidth,
    restingRadius: resolveRadius(restingToken),
    pressedRadius: resolveRadius(pressedToken),
  };
};
