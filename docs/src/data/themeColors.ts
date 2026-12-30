export const themeColors = {
  ActivityIndicator: {
    '-': {
      borderColor: 'theme.colors.primary',
    },
  },
  Appbar: {
    default: {
      backgroundColor: 'theme.colors.surface',
    },
    elevated: {
      backgroundColor: 'theme.colors.surfaceContainer',
    },
  },
  'Appbar.Action': {
    'leading icon': {
      iconColor: 'theme.colors.onSurface',
    },
    'not leading icon': {
      iconColor: 'theme.colors.onSurfaceVariant',
    },
  },
  'Appbar.Content': {
    '-': {
      textColor: 'theme.colors.onSurface',
    },
  },
  'Appbar.Header': {
    default: {
      backgroundColor: 'theme.colors.surface',
    },
    elevated: {
      backgroundColor: 'theme.colors.surfaceContainer',
    },
  },
  Banner: {
    '-': {
      backgroundColor: 'theme.colors.surfaceContainerLow',
      textColor: 'theme.colors.onSurface',
      'action textColor': 'theme.colors.primary',
    },
  },
  Badge: {
    '-': {
      backgroundColor: 'theme.colors.error',
      textColor: 'theme.colors.onError',
    },
  },
  Button: {
    default: {
      filled: {
        backgroundColor: 'theme.colors.primary',
        textColor: 'theme.colors.onPrimary',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondaryContainer',
        textColor: 'theme.colors.onSecondaryContainer',
      },
      elevated: {
        backgroundColor: 'theme.colors.surfaceContainerLow',
        textColor: 'theme.colors.primary',
      },
      outlined: {
        textColor: 'theme.colors.onSurfaceVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
      text: {
        textColor: 'theme.colors.primary',
      },
    },
    selected: {
      filled: {
        backgroundColor: 'theme.colors.primary',
        textColor: 'theme.colors.onPrimary',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondary',
        textColor: 'theme.colors.onSecondary',
      },
      elevated: {
        backgroundColor: 'theme.colors.primary',
        textColor: 'theme.colors.onPrimary',
      },
      outlined: {
        backgroundColor: 'theme.colors.inverseSurface',
        textColor: 'theme.colors.inverseOnSurface',
      },
    },
    unselected: {
      filled: {
        backgroundColor: 'theme.colors.surfaceContainer',
        textColor: 'theme.colors.onSurfaceVariant',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondaryContainer',
        textColor: 'theme.colors.onSecondaryContainer',
      },
      elevated: {
        backgroundColor: 'theme.colors.surfaceContainerLow',
        textColor: 'theme.colors.primary',
      },
      outlined: {
        textColor: 'theme.colors.onSurfaceVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
    },
    disabled: {
      filled: {
        backgroundColor: 'theme.colors.onSurface',
        textColor: 'theme.colors.onSurface',
      },
      tonal: {
        backgroundColor: 'theme.colors.onSurface',
        textColor: 'theme.colors.onSurface',
      },
      elevated: {
        backgroundColor: 'theme.colors.onSurface',
        textColor: 'theme.colors.onSurface',
      },
      outlined: {
        textColor: 'theme.colors.onSurface',
        borderColor: 'theme.colors.outlineVariant',
      },
      text: {
        textColor: 'theme.colors.onSurface',
      },
    },
  },
  Card: {
    filled: {
      backgroundColor: 'theme.colors.surfaceContainerHighest',
    },
    elevated: {
      backgroundColor: 'theme.colors.surfaceContainerLow',
    },
    outlined: {
      backgroundColor: 'theme.colors.surface',
      borderColor: 'theme.colors.outlineVariant',
    },
  },
  Dialog: {
    '-': {
      backgroundColor: 'theme.colors.surfaceContainerHigh',
      iconColor: 'theme.colors.secondary',
      dividerColor: 'theme.colors.outlineVariant',
    },
  },
  Divider: {
    '-': {
      dividerColor: 'theme.colors.outlineVariant',
    },
  },
  'Drawer.CollapsedItem': {
    active: {
      backgroundColor: 'theme.colors.secondaryContainer',
      textColor: 'theme.colors.onSurface',
      iconColor: 'theme.colors.onSecondaryContainer',
    },
    inactive: {
      textColor: 'theme.colors.onSurfaceVariant',
      iconColor: 'theme.colors.onSurfaceVariant',
    },
  },
  'Drawer.Item': {
    active: {
      backgroundColor: 'theme.colors.secondaryContainer',
      'iconColor/textColor': 'theme.colors.onSecondaryContainer',
    },
    inactive: {
      'iconColor/textColor': 'theme.colors.onSurfaceVariant',
    },
    focused: {
      focusIndicatorColor: 'theme.colors.secondary',
      'iconColor/textColor (inactive)': 'theme.colors.onSurface',
    },
  },
  'Drawer.Section': {
    '-': {
      titleColor: 'theme.colors.onSurfaceVariant',
      dividerColor: 'theme.colors.outlineVariant',
    },
  },
  FAB: {
    disabled: {
      backgroundColor: 'theme.colors.surfaceDisabled',
      'textColor/iconColor': 'theme.colors.onSurfaceDisabled',
    },
    primary: {
      backgroundColor: 'theme.colors.primaryContainer',
      'textColor/iconColor': 'theme.colors.onPrimaryContainer',
    },
    secondary: {
      backgroundColor: 'theme.colors.secondaryContainer',
      'textColor/iconColor': 'theme.colors.onSecondaryContainer',
    },
    tertiary: {
      backgroundColor: 'theme.colors.tertiaryContainer',
      'textColor/iconColor': 'theme.colors.onTertiaryContainer',
    },
    surface: {
      backgroundColor: 'theme.colors.elevation.level3',
      'textColor/iconColor': 'theme.colors.primary',
    },
  },
  AnimatedFAB: {
    disabled: {
      backgroundColor: 'theme.colors.surfaceDisabled',
      'textColor/iconColor': 'theme.colors.onSurfaceDisabled',
    },
    primary: {
      backgroundColor: 'theme.colors.primaryContainer',
      'textColor/iconColor': 'theme.colors.onPrimaryContainer',
    },
    secondary: {
      backgroundColor: 'theme.colors.secondaryContainer',
      'textColor/iconColor': 'theme.colors.onSecondaryContainer',
    },
    tertiary: {
      backgroundColor: 'theme.colors.tertiaryContainer',
      'textColor/iconColor': 'theme.colors.onTertiaryContainer',
    },
    surface: {
      backgroundColor: 'theme.colors.elevation.level3',
      'textColor/iconColor': 'theme.colors.primary',
    },
  },
  IconButton: {
    default: {
      standard: {
        iconColor: 'theme.colors.onSurfaceVariant',
      },
      outlined: {
        iconColor: 'theme.colors.onSurfaceVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
      filled: {
        backgroundColor: 'theme.colors.primary',
        iconColor: 'theme.colors.onPrimary',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondaryContainer',
        iconColor: 'theme.colors.onSecondaryContainer',
      },
    },
    selected: {
      standard: {
        iconColor: 'theme.colors.primary',
      },
      outlined: {
        backgroundColor: 'theme.colors.inverseSurface',
        iconColor: 'theme.colors.inverseOnSurface',
      },
      filled: {
        backgroundColor: 'theme.colors.primary',
        iconColor: 'theme.colors.onPrimary',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondary',
        iconColor: 'theme.colors.onSecondary',
      },
    },
    unselected: {
      standard: {
        iconColor: 'theme.colors.onSurfaceVariant',
      },
      outlined: {
        iconColor: 'theme.colors.onSurfaceVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
      filled: {
        backgroundColor: 'theme.colors.surfaceContainer',
        iconColor: 'theme.colors.onSurfaceVariant',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondaryContainer',
        iconColor: 'theme.colors.onSecondaryContainer',
      },
    },
    disabled: {
      standard: {
        iconColor: 'theme.colors.onSurface',
      },
      outlined: {
        iconColor: 'theme.colors.onSurface',
        borderColor: 'theme.colors.outlineVariant',
      },
      filled: {
        backgroundColor: 'theme.colors.onSurface',
        iconColor: 'theme.colors.onSurface',
      },
      tonal: {
        backgroundColor: 'theme.colors.onSurface',
        iconColor: 'theme.colors.onSurface',
      },
    },
  },
  Menu: {
    standard: {
      backgroundColor: 'theme.colors.surfaceContainerLow',
    },
    vibrant: {
      backgroundColor: 'theme.colors.tertiaryContainer',
    },
    'selected item': {
      backgroundColor: 'theme.colors.tertiaryContainer',
      textColor: 'theme.colors.onTertiaryContainer',
    },
  },
  'Menu.Item': {
    default: {
      textColor: 'theme.colors.onSurface',
      iconColor: 'theme.colors.onSurfaceVariant',
      supportingColor: 'theme.colors.onSurfaceVariant',
    },
    selected: {
      backgroundColor: 'theme.colors.tertiaryContainer',
      textColor: 'theme.colors.onTertiaryContainer',
      iconColor: 'theme.colors.onTertiaryContainer',
    },
    disabled: {
      textColor: 'theme.colors.onSurface',
      iconColor: 'theme.colors.onSurfaceVariant',
      contentOpacity: 'theme.state.opacity.disabled (0.38)',
    },
    vibrant: {
      textColor: 'theme.colors.onTertiaryContainer',
      iconColor: 'theme.colors.onTertiaryContainer',
    },
    'vibrant selected': {
      backgroundColor: 'theme.colors.tertiary',
      textColor: 'theme.colors.onTertiary',
      iconColor: 'theme.colors.onTertiary',
    },
  },
  Modal: {
    '-': {
      backgroundColor: 'theme.colors.backdrop',
    },
  },
  ProgressBar: {
    '-': {
      tintColor: 'theme.colors.primary',
      trackTintColor: 'theme.colors.surfaceVariant',
    },
  },
  Searchbar: {
    '-': {
      backgroundColor: 'theme.colors.surfaceContainerHigh',
      placeholderTextColor: 'theme.colors.onSurfaceVariant',
      textColor: 'theme.colors.onSurface',
      selectionColor: 'theme.colors.primary',
      iconColor: 'theme.colors.onSurface',
      trailingIconColor: 'theme.colors.onSurfaceVariant',
      dividerColor: 'theme.colors.outline',
    },
  },
  SegmentedButtons: {
    checked: {
      '-': {
        backgroundColor: 'theme.colors.secondaryContainer',
        textColor: 'theme.colors.onSecondaryContainer',
        borderColor: 'theme.colors.primary',
      },
    },
    unchecked: {
      '-': {
        textColor: 'theme.colors.onSurface',
        borderColor: 'theme.colors.outline',
      },
    },
    disabled: {
      '-': {
        borderColor: 'theme.colors.surfaceDisabled',
        textColor: 'theme.colors.onSurfaceDisabled',
      },
    },
  },
  Snackbar: {
    '-': {
      iconColor: 'theme.colors.inverseOnSurface',
    },
  },
  SplitButton: {
    active: {
      filled: {
        backgroundColor: 'theme.colors.primary',
        textColor: 'theme.colors.onPrimary',
      },
      tonal: {
        backgroundColor: 'theme.colors.secondaryContainer',
        textColor: 'theme.colors.onSecondaryContainer',
      },
      elevated: {
        backgroundColor: 'theme.colors.surfaceContainerLow',
        textColor: 'theme.colors.primary',
      },
      outlined: {
        textColor: 'theme.colors.onSurfaceVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
    },
    disabled: {
      '-': {
        backgroundColor: 'theme.colors.onSurface',
        textColor: 'theme.colors.onSurface',
      },
      outlined: {
        backgroundColor: 'transparent',
        textColor: 'theme.colors.outlineVariant',
        borderColor: 'theme.colors.outlineVariant',
      },
    },
  },
  Surface: {
    flat: {
      backgroundColor: 'theme.colors.elevation[elevation]',
    },
    elevated: {
      backgroundColor: 'theme.colors.elevation[elevation]',
    },
  },
  Text: {
    '-': {
      textColor: 'theme.colors.onSurface',
    },
  },
  Tooltip: {
    '-': {
      backgroundColor: 'theme.colors.inverseSurface',
      textColor: 'theme.colors.inverseOnSurface',
    },
  },
  'Tooltip.Rich': {
    '-': {
      backgroundColor: 'theme.colors.surfaceContainer',
      'title textColor': 'theme.colors.onSurfaceVariant',
      textColor: 'theme.colors.onSurfaceVariant',
    },
  },
};
