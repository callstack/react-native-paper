import * as React from 'react';
import {
  I18nManager,
  Platform,
  StyleSheet,
  TextInput as NativeTextInput,
  View,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getAnimatedStyle } from 'react-native-reanimated';
import type { TestInstance } from 'test-renderer';

import PaperProvider from '../../core/PaperProvider';
import { act, fireEvent, render, screen, userEvent } from '../../test-utils';
import { LightTheme } from '../../theme/schemes';
import { tokens } from '../../theme/tokens';
import TextInput from '../TextInput';
import {
  ACTIVE_LABEL_FONT_SIZE,
  FILLED_ACTIVE_LABEL_TOP_POSITION,
  FILLED_INACTIVE_LABEL_TOP_POSITION,
  FILLED_LABEL_START_OFFSET_WITH_ACCESSORY,
  INACTIVE_LABEL_FONT_SIZE,
  LABEL_START_OFFSET_WITHOUT_ACCESSORY,
  OUTLINED_ACTIVE_LABEL_TOP_POSITION,
  OUTLINED_INACTIVE_LABEL_TOP_POSITION,
  OUTLINED_LABEL_START_OFFSET_WITH_ACCESSORY,
  OUTLINED_LABEL_TRANSLATE_DISTANCE_WITHOUT_ACCESSORY,
} from '../TextInput/constants';
import type {
  TextInputRenderProps,
  TextInputHandles,
} from '../TextInput/TextInput';
import type { TextInputAccessoryProps } from '../TextInput/TextInputIcon';

const stateOpacity = tokens.md.sys.state.opacity;

const styles = StyleSheet.create({
  textInputStyle: {
    fontSize: 40,
    letterSpacing: 9,
  },
});

const defaultI18nIsRTL = I18nManager.isRTL;
const includeHiddenElements = { includeHiddenElements: true };

const getOuterTextInputPressable = (root: TestInstance | null) => {
  const [pressable] =
    // eslint-disable-next-line no-restricted-syntax -- TODO: replace non-accessible outer Pressable lookup with a public behavior assertion.
    root?.queryAll(
      (instance) =>
        // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
        instance.props.role === 'none' && instance.props.accessible === false,
      { includeSelf: true }
    ) ?? [];

  if (!pressable) {
    throw new Error('Expected outer TextInput Pressable');
  }

  return pressable;
};

const getLabelWrapper = (label: string) => {
  const wrapper = screen.getByText(label, includeHiddenElements).parent;

  if (!wrapper) {
    throw new Error('Expected label wrapper');
  }

  return wrapper;
};

const getConstantsOriginal = I18nManager.getConstants.bind(I18nManager);

beforeAll(() => {
  jest.spyOn(I18nManager, 'getConstants').mockImplementation(() => ({
    ...getConstantsOriginal(),
    isRTL: I18nManager.isRTL,
  }));
});

afterAll(() => {
  jest.restoreAllMocks();
});

afterEach(() => {
  I18nManager.isRTL = defaultI18nIsRTL;
});

function firstIndexOfTestIdInTree(tree: unknown, testID: string): number {
  const serialized = JSON.stringify(tree);
  const match = new RegExp(`"testID":\\s*"${testID}"`).exec(serialized);
  return match ? match.index : -1;
}

/** Locates a Text node whose children are serialized as a one-element JSON string array. */
function firstIndexOfTextChildArrayInTree(tree: unknown, text: string): number {
  return JSON.stringify(tree).indexOf(JSON.stringify([text]));
}

it('renders filled TextInput with label and value', async () => {
  const tree = (
    await render(
      <TextInput label="Email" value="a@b.co" onChangeText={() => {}} />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders outlined TextInput with label and value', async () => {
  const tree = (
    await render(
      <TextInput
        variant="outlined"
        label="Password"
        value="secret"
        onChangeText={() => {}}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders filled TextInput with TextInput.Icon accessories', async () => {
  const tree = (
    await render(
      <TextInput
        label="Search"
        value="q"
        onChangeText={() => {}}
        startAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="magnify" iconColor="#49454F" />
        )}
        endAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="close" iconColor="#49454F" />
        )}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders outlined TextInput with TextInput.Icon accessories', async () => {
  const tree = (
    await render(
      <TextInput
        variant="outlined"
        label="Search"
        value="q"
        onChangeText={() => {}}
        startAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="magnify" iconColor="#49454F" />
        )}
        endAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="close" iconColor="#49454F" />
        )}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders filled TextInput with TextInput.Icon accessories when error is true', async () => {
  const tree = (
    await render(
      <TextInput
        label="Search"
        value="q"
        onChangeText={() => {}}
        error
        startAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="magnify" />
        )}
        endAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon
            {...props}
            icon="close"
            aria-label="Clear"
            onPress={() => {}}
          />
        )}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('renders outlined TextInput with TextInput.Icon accessories when error is true', async () => {
  const tree = (
    await render(
      <TextInput
        variant="outlined"
        label="Search"
        value="q"
        onChangeText={() => {}}
        error
        startAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="magnify" />
        )}
        endAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon
            {...props}
            icon="close"
            aria-label="Clear"
            onPress={() => {}}
          />
        )}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('fires onPress on TextInput.Icon end accessory', async () => {
  const user = userEvent.setup();
  const onClear = jest.fn<(event: GestureResponderEvent) => void>();
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon {...props} icon="magnify" />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          onPress={onClear}
          aria-label="Clear"
        />
      )}
    />
  );

  await user.press(screen.getByRole('button', { name: 'Clear' }));

  expect(onClear).toHaveBeenCalledTimes(1);
});

it('disables TextInput.Icon when the field is disabled', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      disabled
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="magnify"
          aria-label="Search"
          onPress={() => {}}
        />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
        />
      )}
    />
  );

  const buttons = screen.getAllByRole('button');
  expect(buttons[0]).toBeDisabled();
  expect(buttons[1]).toBeDisabled();
});

it('does not expose a handler-less TextInput.Icon as a control when the field is disabled', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      disabled
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon {...props} icon="magnify" testID="decorative" />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
          testID="clear"
        />
      )}
    />
  );

  const decorative = screen.getByTestId('decorative', includeHiddenElements);
  expect(decorative).toHaveProp('role', 'none');
  expect(decorative).not.toBeDisabled();

  // control: a real handler still gets disabled
  const clear = screen.getByTestId('clear');
  expect(clear).toHaveProp('role', 'button');
  expect(clear).toBeDisabled();
});

it('dims a disabled TextInput with TextInput.Icon accessories exactly once', async () => {
  // The snapshot pins the opacity values: the accessory wrapper carries the
  // disabled dim for the decorative icon, whose IconButton stays enabled, and
  // IconButton carries it for the interactive one, whose wrapper is cancelled.
  // Both firing multiplies the dim to 0.14.
  const tree = (
    await render(
      <TextInput
        label="Search"
        value="x"
        onChangeText={() => {}}
        disabled
        startAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon {...props} icon="magnify" />
        )}
        endAccessory={(props: TextInputAccessoryProps) => (
          <TextInput.Icon
            {...props}
            icon="close"
            aria-label="Clear"
            onPress={() => {}}
          />
        )}
      />
    )
  ).toJSON();

  expect(tree).toMatchSnapshot();
});

it('keeps the start icon on onSurfaceVariant and turns only the end icon to the error color', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      error
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon {...props} icon="magnify" />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
        />
      )}
    />
  );

  expect(screen.getByText('magnify', includeHiddenElements)).toHaveStyle({
    color: LightTheme.colors.onSurfaceVariant,
  });
  expect(screen.getByText('close', includeHiddenElements)).toHaveStyle({
    color: LightTheme.colors.error,
  });
});

it('colors the end icon of a TextInput nested in a start accessory as an error', async () => {
  await render(
    <TextInput
      label="Phone"
      value="x"
      onChangeText={() => {}}
      startAccessory={() => (
        <TextInput
          label="Search"
          value="y"
          onChangeText={() => {}}
          error
          endAccessory={(props: TextInputAccessoryProps) => (
            <TextInput.Icon
              {...props}
              icon="close"
              aria-label="Clear"
              onPress={() => {}}
            />
          )}
        />
      )}
    />
  );

  expect(screen.getByText('close', includeHiddenElements)).toHaveStyle({
    color: LightTheme.colors.error,
  });
});

it('colors a TextInput.Icon outside a TextInput as an error', async () => {
  await render(
    <TextInput.Icon
      icon="magnify"
      error
      disabled={false}
      multiline={false}
      style={{}}
    />
  );

  expect(screen.getByText('magnify', includeHiddenElements)).toHaveStyle({
    color: LightTheme.colors.error,
  });
});

it('uses the disabled color for every TextInput.Icon of a disabled field with an error', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      disabled
      error
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon {...props} icon="magnify" />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
        />
      )}
    />
  );

  for (const icon of ['magnify', 'close']) {
    expect(screen.getByText(icon, includeHiddenElements)).toHaveStyle({
      color: LightTheme.colors.onSurface,
    });
  }
});

it('uses the disabled color over iconColor for every TextInput.Icon of a disabled field', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      disabled
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon {...props} icon="magnify" iconColor="#6750A4" />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          iconColor="#6750A4"
          aria-label="Clear"
          onPress={() => {}}
        />
      )}
    />
  );

  for (const icon of ['magnify', 'close']) {
    expect(screen.getByText(icon, includeHiddenElements)).toHaveStyle({
      color: LightTheme.colors.onSurface,
    });
  }
});

it('disables a TextInput.Icon that only has onLongPress when the field is disabled', async () => {
  const onLongPress = jest.fn<(e: GestureResponderEvent) => void>();
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      disabled
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onLongPress={onLongPress}
          testID="long"
        />
      )}
    />
  );

  // onLongPress alone still makes this a control; keying off onPress would
  // leave it live
  const long = screen.getByTestId('long');
  expect(long).toHaveProp('role', 'button');
  expect(long).toBeDisabled();

  await userEvent.longPress(long);
  expect(onLongPress).not.toHaveBeenCalled();
});

it('does not disable TextInput.Icon when the field is read-only (editable false)', async () => {
  await render(
    <TextInput
      label="Search"
      value="x"
      onChangeText={() => {}}
      editable={false}
      startAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="magnify"
          aria-label="Search"
          onPress={() => {}}
        />
      )}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
        />
      )}
    />
  );

  const buttons = screen.getAllByRole('button');
  expect(buttons[0]).toBeEnabled();
  expect(buttons[1]).toBeEnabled();
});

it('renders supporting text below the field', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      supportingText="Use a valid address"
    />
  );

  expect(
    screen.getByText('Use a valid address', includeHiddenElements)
  ).toBeOnTheScreen();
});

it('marks the input invalid and describes the error supporting text', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      supportingText="Invalid"
      error
      testID="tf-input"
    />
  );

  const input = screen.getByLabelText('Email');
  expect(input).toHaveProp('aria-invalid', true);
  expect(input).toHaveProp('accessibilityHint', 'Invalid');
});

it('marks the input invalid when error is true without supporting text', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      error
      testID="tf-input"
    />
  );

  const input = screen.getByLabelText('Email');
  expect(input).toHaveProp('aria-invalid', true);
  expect(input).not.toHaveProp('accessibilityHint');
});

it('describes helper supporting text without including it in the field name', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      supportingText="Optional"
      testID="tf-input"
    />
  );

  expect(screen.getByLabelText('Email')).toHaveProp(
    'accessibilityHint',
    'Optional'
  );
  expect(screen.getByText('Optional', includeHiddenElements)).not.toHaveProp(
    'aria-live'
  );
});

it('keeps supporting text separate when label is omitted', async () => {
  await render(
    <TextInput
      value=""
      onChangeText={() => {}}
      supportingText="Helper only"
      testID="tf-input"
    />
  );

  expect(screen.getByTestId('tf-input')).not.toHaveProp('aria-label');
  expect(
    screen.getByText('Helper only', includeHiddenElements)
  ).toBeOnTheScreen();
});

it('does not mark the input as aria-disabled when editable is false (read-only)', async () => {
  await render(
    <TextInput
      label="Email"
      value="x"
      onChangeText={() => {}}
      editable={false}
      testID="tf-input"
    />
  );

  expect(screen.getByLabelText('Email')).toHaveProp('aria-disabled', false);
});

it('marks the input as aria-disabled when disabled is true', async () => {
  await render(
    <TextInput
      label="Email"
      value="x"
      onChangeText={() => {}}
      disabled
      testID="tf-input"
    />
  );

  expect(screen.getByLabelText('Email')).toBeDisabled();
});

it('renders the input via render with merged props', async () => {
  const renderInput = jest.fn((props: TextInputRenderProps) => (
    <NativeTextInput {...props} testID="custom-input" />
  ));

  await render(
    <TextInput
      label="Pin"
      value="12"
      onChangeText={() => {}}
      render={renderInput}
    />
  );

  expect(screen.getByTestId('custom-input')).toBeOnTheScreen();
  expect(renderInput).toHaveBeenCalled();
  const merged = renderInput.mock.calls[0]?.[0];
  if (!merged) {
    throw new Error('Expected the custom input renderer to be called.');
  }
  expect(merged['aria-label']).toBe('Pin');
  expect(merged.value).toBe('12');
});

it('does not apply disabled opacity to the TextInput when editable is false (filled)', async () => {
  await render(
    <TextInput
      label="Email"
      value="x"
      onChangeText={() => {}}
      editable={false}
      testID="tf-input-ro"
    />
  );

  expect(screen.getByTestId('tf-input-ro')).not.toHaveStyle({
    opacity: stateOpacity.disabled,
  });
});

it('does not apply disabled opacity to the TextInput when editable is false (outlined)', async () => {
  await render(
    <TextInput
      variant="outlined"
      label="Email"
      value="x"
      onChangeText={() => {}}
      editable={false}
      testID="tf-input-ro-out"
    />
  );

  expect(screen.getByTestId('tf-input-ro-out')).not.toHaveStyle({
    opacity: stateOpacity.disabled,
  });
});

it('applies disabled opacity to the TextInput when disabled is true (filled)', async () => {
  await render(
    <TextInput
      label="Email"
      value="x"
      onChangeText={() => {}}
      disabled
      testID="tf-input-dis"
    />
  );

  expect(screen.getByTestId('tf-input-dis')).toHaveStyle({
    opacity: stateOpacity.disabled,
  });
});

it('applies disabled opacity to the TextInput when disabled is true (outlined)', async () => {
  await render(
    <TextInput
      variant="outlined"
      label="Email"
      value="x"
      onChangeText={() => {}}
      disabled
      testID="tf-input-dis-out"
    />
  );

  expect(screen.getByTestId('tf-input-dis-out')).toHaveStyle({
    opacity: stateOpacity.disabled,
  });
});

it('forwards TextInput props such as testID', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      testID="email-input"
    />
  );

  expect(screen.getByTestId('email-input')).toBeOnTheScreen();
});

/* TextInput peels these before spreading onto TextInput (see TextInput.tsx).
 * Custom layout / sub-component styling props are intentionally not supported. */
it('does not pass TextInput-only props through to TextInput', async () => {
  await render(
    <TextInput
      variant="outlined"
      label="Email"
      value=""
      onChangeText={() => {}}
      error
      disabled
      testID="tf-native"
    />
  );

  const input = screen.getByTestId('tf-native');
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.variant).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.theme).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.startAccessory).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.endAccessory).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.label).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.supportingText).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.prefix).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.suffix).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.counter).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.error).toBeUndefined();
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.disabled).toBeUndefined();
});

it('shows a character counter when counter is true and maxLength is set (filled)', async () => {
  await render(
    <TextInput
      label="Bio"
      value="hello"
      onChangeText={() => {}}
      counter
      maxLength={100}
    />
  );

  expect(screen.getByText('5/100', includeHiddenElements)).toBeOnTheScreen();
  expect(
    screen.queryByText('0/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
});

it('shows a character counter when counter is true and maxLength is set (outlined)', async () => {
  await render(
    <TextInput
      variant="outlined"
      label="Bio"
      value=""
      onChangeText={() => {}}
      counter
      maxLength={50}
    />
  );

  expect(screen.getByText('0/50', includeHiddenElements)).toBeOnTheScreen();
});

it('updates the character counter when the value changes', async () => {
  const { rerender } = await render(
    <TextInput
      label="Bio"
      value="a"
      onChangeText={() => {}}
      counter
      maxLength={10}
    />
  );

  expect(screen.getByText('1/10', includeHiddenElements)).toBeOnTheScreen();

  await rerender(
    <TextInput
      label="Bio"
      value="abcd"
      onChangeText={() => {}}
      counter
      maxLength={10}
    />
  );

  expect(screen.getByText('4/10', includeHiddenElements)).toBeOnTheScreen();
});

it('does not show a character counter when counter is false', async () => {
  await render(
    <TextInput
      label="Bio"
      value="hello"
      onChangeText={() => {}}
      maxLength={100}
    />
  );

  expect(
    screen.queryByText('5/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
});

it('does not show a character counter when maxLength is missing', async () => {
  await render(
    <TextInput label="Bio" value="hello" onChangeText={() => {}} counter />
  );

  expect(
    screen.queryByText('5/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
  expect(screen.queryByText(/\//, includeHiddenElements)).not.toBeOnTheScreen();
});

it('invokes onFocus and onBlur on the TextInput', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      onFocus={onFocus}
      onBlur={onBlur}
      testID="tf-input"
    />
  );

  const input = screen.getByTestId('tf-input');
  await fireEvent(input, 'focus');
  await fireEvent(input, 'blur');

  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
});

it('floats the label up and shrinks it on focus, and back down on blur when empty (filled)', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      testID="tf-input"
    />
  );

  const input = screen.getByTestId('tf-input');
  const label = screen.getByText('Email', includeHiddenElements);

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_INACTIVE_LABEL_TOP_POSITION,
  });
  expect(label).toHaveStyle({ fontSize: INACTIVE_LABEL_FONT_SIZE });

  await fireEvent(input, 'focus');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_ACTIVE_LABEL_TOP_POSITION,
  });
  expect(label).toHaveStyle({ fontSize: ACTIVE_LABEL_FONT_SIZE });

  await fireEvent(input, 'blur');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_INACTIVE_LABEL_TOP_POSITION,
  });
  expect(label).toHaveStyle({ fontSize: INACTIVE_LABEL_FONT_SIZE });
});

it('keeps the label floated after blur when the field already has a value (filled)', async () => {
  await render(
    <TextInput
      label="Email"
      value="a@b.co"
      onChangeText={() => {}}
      testID="tf-input"
    />
  );

  const input = screen.getByTestId('tf-input');

  await fireEvent(input, 'focus');
  await fireEvent(input, 'blur');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_ACTIVE_LABEL_TOP_POSITION,
  });
  expect(screen.getByText('Email', includeHiddenElements)).toHaveStyle({
    fontSize: ACTIVE_LABEL_FONT_SIZE,
  });
});

it('floats the label up and slides it into the outline gap on focus (outlined)', async () => {
  await render(
    <TextInput
      variant="outlined"
      label="Email"
      value=""
      onChangeText={() => {}}
      testID="tf-input"
    />
  );

  const input = screen.getByTestId('tf-input');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: OUTLINED_INACTIVE_LABEL_TOP_POSITION,
    transform: [{ translateX: 0 }],
  });

  await fireEvent(input, 'focus');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: OUTLINED_ACTIVE_LABEL_TOP_POSITION,
    transform: [
      { translateX: -OUTLINED_LABEL_TRANSLATE_DISTANCE_WITHOUT_ACCESSORY },
    ],
  });
});

it('transitions the outlined label inset with its translateX, so a new StartAccessory does not make it jump', async () => {
  function StartAccessory() {
    return <View />;
  }

  const { rerender } = await render(
    <TextInput
      variant="outlined"
      label="Email"
      value="a@b.co"
      onChangeText={() => {}}
    />
  );

  await rerender(
    <TextInput
      variant="outlined"
      label="Email"
      value="a@b.co"
      onChangeText={() => {}}
      startAccessory={StartAccessory}
    />
  );

  expect(getLabelWrapper('Email')).toHaveStyle({
    start: OUTLINED_LABEL_START_OFFSET_WITH_ACCESSORY,
  });
  expect(getAnimatedStyle(getLabelWrapper('Email'))).toMatchObject({
    transitionProperty: expect.arrayContaining(['transform', 'start']),
  });
});

it('focuses the TextInput when the outer Pressable is pressed', async () => {
  const user = userEvent.setup();
  const focusSpy = jest.spyOn(NativeTextInput.prototype, 'focus');

  const { root } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      testID="tf-input"
    />
  );

  expect(screen.getByTestId('tf-input')).toBeOnTheScreen();

  await user.press(getOuterTextInputPressable(root));

  expect(focusSpy).toHaveBeenCalled();
  focusSpy.mockRestore();
});

it('does not focus the TextInput when disabled and the Pressable is pressed', async () => {
  const user = userEvent.setup();
  const focusSpy = jest.spyOn(NativeTextInput.prototype, 'focus');

  const { root } = await render(
    <TextInput label="Email" value="" onChangeText={() => {}} disabled />
  );

  await user.press(getOuterTextInputPressable(root));

  expect(focusSpy).not.toHaveBeenCalled();
  focusSpy.mockRestore();
});

it('focuses the TextInput when read-only and the Pressable is pressed', async () => {
  const user = userEvent.setup();
  const focusSpy = jest.spyOn(NativeTextInput.prototype, 'focus');

  const { root } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      editable={false}
    />
  );

  await user.press(getOuterTextInputPressable(root));

  expect(focusSpy).toHaveBeenCalled();
  focusSpy.mockRestore();
});

it('exposes the TextInput instance via ref prop', async () => {
  const ref = React.createRef<TextInputHandles>();

  await render(
    <TextInput
      ref={ref}
      label="Email"
      value=""
      onChangeText={() => {}}
      testID="tf-input"
    />
  );

  expect(ref.current).toBeTruthy();
  expect(typeof ref.current?.focus).toBe('function');
  expect(typeof ref.current?.clear).toBe('function');
  expect(typeof ref.current?.blur).toBe('function');
  expect(typeof ref.current?.isFocused).toBe('function');
  expect(typeof ref.current?.setNativeProps).toBe('function');
  expect(typeof ref.current?.setSelection).toBe('function');
});

it('passes error, disabled, and multiline to accessories', async () => {
  const startAccessoryProps: TextInputAccessoryProps[] = [];
  const endAccessoryProps: TextInputAccessoryProps[] = [];

  function StartAccessory(props: TextInputAccessoryProps) {
    startAccessoryProps.push(props);
    return <View testID="start-accessory" />;
  }

  function EndAccessory(props: TextInputAccessoryProps) {
    endAccessoryProps.push(props);
    return <View testID="end-accessory" />;
  }

  await render(
    <TextInput
      label="Search"
      value=""
      onChangeText={() => {}}
      multiline
      error
      disabled
      startAccessory={StartAccessory}
      endAccessory={EndAccessory}
    />
  );

  expect(screen.getByTestId('start-accessory')).toBeOnTheScreen();
  expect(screen.getByTestId('end-accessory')).toBeOnTheScreen();
  expect(startAccessoryProps[0]).toMatchObject({
    error: true,
    disabled: true,
    multiline: true,
  });
  expect(endAccessoryProps[0]).toMatchObject({
    error: true,
    disabled: true,
    multiline: true,
  });
});

it('passes error to accessories when the field is disabled', async () => {
  const startAccessoryProps: TextInputAccessoryProps[] = [];

  function StartAccessory(props: TextInputAccessoryProps) {
    startAccessoryProps.push(props);
    return <View testID="start-acc-error-disabled" />;
  }

  await render(
    <TextInput
      label="Search"
      value=""
      onChangeText={() => {}}
      error
      disabled
      startAccessory={StartAccessory}
    />
  );

  expect(screen.getByTestId('start-acc-error-disabled')).toBeOnTheScreen();
  expect(startAccessoryProps[0].error).toBe(true);
  expect(startAccessoryProps[0].disabled).toBe(true);
});

it('renders supporting text as a Text child', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      supportingText="Hint"
    />
  );

  expect(screen.getByText('Hint', includeHiddenElements)).toBeOnTheScreen();
});

it('renders the counter as a Text child', async () => {
  await render(
    <TextInput
      label="Bio"
      value="hi"
      onChangeText={() => {}}
      counter
      maxLength={80}
    />
  );

  expect(screen.getByText('2/80', includeHiddenElements)).toBeOnTheScreen();
});

it('renders supporting text and counter separately when both are shown', async () => {
  await render(
    <TextInput
      label="Bio"
      value="x"
      onChangeText={() => {}}
      supportingText="Help text"
      counter
      maxLength={10}
    />
  );

  expect(
    screen.getByText('Help text', includeHiddenElements)
  ).toBeOnTheScreen();
  expect(screen.getByText('1/10', includeHiddenElements)).toBeOnTheScreen();
});

it('applies RTL text alignment and writing direction to the TextInput (filled)', async () => {
  I18nManager.isRTL = true;

  await render(
    <TextInput
      label="Email"
      value="x"
      onChangeText={() => {}}
      testID="tf-input-rtl"
    />
  );

  expect(screen.getByTestId('tf-input-rtl')).toHaveStyle({
    textAlign: 'right',
    writingDirection: 'rtl',
  });
});

it('applies RTL text alignment and writing direction to the TextInput (outlined)', async () => {
  I18nManager.isRTL = true;

  await render(
    <TextInput
      variant="outlined"
      label="Email"
      value="x"
      onChangeText={() => {}}
      testID="tf-input-rtl-outlined"
    />
  );

  expect(screen.getByTestId('tf-input-rtl-outlined')).toHaveStyle({
    textAlign: 'right',
    writingDirection: 'rtl',
  });
});

it('applies RTL writing direction to supporting text', async () => {
  I18nManager.isRTL = true;

  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      supportingText="Hint"
    />
  );

  expect(screen.getByText('Hint', includeHiddenElements)).toHaveStyle({
    writingDirection: 'rtl',
  });
});

it('renders StartAccessory before EndAccessory in RTL', async () => {
  I18nManager.isRTL = true;

  function StartAccessory() {
    return <View testID="rtl-acc-from-start-prop" />;
  }

  function EndAccessory() {
    return <View testID="rtl-acc-from-end-prop" />;
  }

  const { toJSON } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      startAccessory={StartAccessory}
      endAccessory={EndAccessory}
      testID="tf-input-rtl-order"
    />
  );

  const tree = toJSON();
  expect(
    firstIndexOfTestIdInTree(tree, 'rtl-acc-from-start-prop')
  ).toBeLessThan(firstIndexOfTestIdInTree(tree, 'rtl-acc-from-end-prop'));
});

it('places StartAccessory before EndAccessory in the tree when LTR', async () => {
  I18nManager.isRTL = false;

  function StartAccessory() {
    return <View testID="ltr-acc-from-start-prop" />;
  }

  function EndAccessory() {
    return <View testID="ltr-acc-from-end-prop" />;
  }

  const { toJSON } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      startAccessory={StartAccessory}
      endAccessory={EndAccessory}
      testID="tf-input-ltr-order"
    />
  );

  const tree = toJSON();
  expect(
    firstIndexOfTestIdInTree(tree, 'ltr-acc-from-start-prop')
  ).toBeLessThan(firstIndexOfTestIdInTree(tree, 'ltr-acc-from-end-prop'));
});

it('does not expose the placeholder string when the TextInput is not focused', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
      testID="tf-input"
    />
  );

  /* Empty, not a blank: a blank is read as the field's text. */
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-input').props.placeholder).toBe('');
});

it('shows placeholder when unfocused and no label is given', async () => {
  await render(
    <TextInput
      value=""
      onChangeText={() => {}}
      placeholder="Search"
      testID="tf-input-no-label"
    />
  );

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-input-no-label').props.placeholder).toBe(
    'Search'
  );
});

it('shows placeholder when the TextInput is focused, once the label floats away', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
      testID="tf-input"
    />
  );

  await fireEvent(screen.getByTestId('tf-input'), 'focus');

  // The label still rests over the input when the field takes focus.
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-input').props.placeholder).toBe('');

  await act(() => jest.advanceTimersByTimeAsync(1000));

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-input').props.placeholder).toBe(
    'e.g. user@example.com'
  );
});

it('shows placeholder on multiline TextInput when focused, once the label floats away', async () => {
  await render(
    <TextInput
      label="Notes"
      value=""
      onChangeText={() => {}}
      placeholder="Add a note…"
      multiline
      testID="tf-multiline"
    />
  );

  // iOS multiline fields keep a blank (react-native#31573).
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-multiline').props.placeholder).toBe(' ');

  await fireEvent(screen.getByTestId('tf-multiline'), 'focus');

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-multiline').props.placeholder).toBe(' ');

  await act(() => jest.advanceTimersByTimeAsync(1000));

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-multiline').props.placeholder).toBe(
    'Add a note…'
  );
});

// TalkBack reads an empty field's text, even ' ', in place of its label.
it.each([false, true])(
  'keeps the hidden placeholder empty on Android (multiline: %s)',
  async (multiline) => {
    const platformOS = jest.replaceProperty(Platform, 'OS', 'android');

    try {
      await render(
        <TextInput
          label="Email"
          value=""
          onChangeText={() => {}}
          placeholder="e.g. user@example.com"
          multiline={multiline}
          testID="tf-input"
        />
      );

      // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
      expect(screen.getByTestId('tf-input').props.placeholder).toBe('');

      await fireEvent(screen.getByTestId('tf-input'), 'focus');
      await act(() => jest.advanceTimersByTimeAsync(1000));

      // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
      expect(screen.getByTestId('tf-input').props.placeholder).toBe(
        'e.g. user@example.com'
      );
    } finally {
      platformOS.restore();
    }
  }
);

it('shows placeholder at once when a focused TextInput with a floated label is cleared', async () => {
  const { rerender } = await render(
    <TextInput
      label="Email"
      value="user@example.com"
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
    />
  );

  await fireEvent(screen.getByLabelText('Email'), 'focus');
  await rerender(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
    />
  );

  expect(
    screen.getByPlaceholderText('e.g. user@example.com')
  ).toBeOnTheScreen();
});

it.each(['filled', 'outlined'] as const)(
  'keeps an empty, unfocused %s TextInput without a label visible',
  async (variant) => {
    await render(
      <TextInput
        variant={variant}
        value=""
        onChangeText={() => {}}
        placeholder="Search for plugins..."
      />
    );

    expect(screen.getByPlaceholderText('Search for plugins...')).toBeVisible();
  }
);

it('keeps the input of an empty, unfocused TextInput visible with a blank placeholder while its label rests in place', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
      testID="tf-input"
    />
  );

  // Fading the input out would also remove it from the native accessibility
  // tree, so the resting label covers a blank placeholder instead.
  expect(screen.getByTestId('tf-input')).toBeVisible();
  expect(
    screen.queryByPlaceholderText('e.g. user@example.com')
  ).not.toBeOnTheScreen();
});

it('does not expose the placeholder string again after the TextInput loses focus', async () => {
  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      placeholder="e.g. user@example.com"
      testID="tf-input"
    />
  );

  await fireEvent(screen.getByTestId('tf-input'), 'focus');
  await fireEvent(screen.getByTestId('tf-input'), 'blur');

  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(screen.getByTestId('tf-input').props.placeholder).toBe('');
});

it('keeps a lone StartAccessory before the input in both LTR and RTL (tree order)', async () => {
  function LoneStartAccessory() {
    return <View testID="lone-start-acc" />;
  }

  I18nManager.isRTL = false;

  const { toJSON: toJsonLtr } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      startAccessory={LoneStartAccessory}
      testID="tf-lone-ltr"
    />
  );

  I18nManager.isRTL = true;

  const { toJSON: toJsonRtl } = await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      startAccessory={LoneStartAccessory}
      testID="tf-lone-rtl"
    />
  );

  const ltrTree = toJsonLtr();
  expect(firstIndexOfTestIdInTree(ltrTree, 'lone-start-acc')).toBeLessThan(
    firstIndexOfTestIdInTree(ltrTree, 'tf-lone-ltr')
  );

  const rtlTree = toJsonRtl();
  expect(firstIndexOfTestIdInTree(rtlTree, 'lone-start-acc')).toBeLessThan(
    firstIndexOfTestIdInTree(rtlTree, 'tf-lone-rtl')
  );
});

it('shows the error icon in RTL when only a StartAccessory is set', async () => {
  I18nManager.isRTL = true;

  function StartAccessory() {
    return <View testID="rtl-error-start-acc" />;
  }

  await render(
    <TextInput
      label="Email"
      value=""
      error
      onChangeText={() => {}}
      startAccessory={StartAccessory}
    />
  );

  expect(
    screen.getByText('alert-circle', includeHiddenElements)
  ).toBeOnTheScreen();
});

it('keeps the label at the field edge in RTL when only an EndAccessory is set', async () => {
  I18nManager.isRTL = true;

  function EndAccessory() {
    return <View testID="rtl-lone-end-acc" />;
  }

  await render(
    <TextInput
      label="Email"
      value=""
      onChangeText={() => {}}
      endAccessory={EndAccessory}
    />
  );

  expect(screen.getByText('Email', includeHiddenElements).parent).toHaveStyle({
    start: LABEL_START_OFFSET_WITHOUT_ACCESSORY,
  });
});

// React Native Web resolves `start` from a `dir` prop on its own Views, not
// from `<html dir>`, so on web the label takes its side from Paper's direction.
describe('on web in RTL', () => {
  let platformOS: { restore(): void } | undefined;

  beforeEach(() => {
    platformOS = jest.replaceProperty(Platform, 'OS', 'web');
    I18nManager.isRTL = true;
  });

  afterEach(() => {
    platformOS?.restore();
  });

  it.each([
    {
      variant: 'filled' as const,
      offset: FILLED_LABEL_START_OFFSET_WITH_ACCESSORY,
    },
    {
      variant: 'outlined' as const,
      offset: OUTLINED_LABEL_START_OFFSET_WITH_ACCESSORY,
    },
  ])(
    'places the $variant label next to the StartAccessory on the right',
    async ({ variant, offset }) => {
      function StartAccessory() {
        return <View testID="web-rtl-start-acc" />;
      }

      await render(
        <TextInput
          variant={variant}
          label="Email"
          value=""
          onChangeText={() => {}}
          startAccessory={StartAccessory}
        />
      );

      const labelWrapper = screen.getByText(
        'Email',
        includeHiddenElements
      ).parent;
      expect(labelWrapper).toHaveStyle({ right: offset });
      expect(labelWrapper).not.toHaveStyle({ start: offset });
    }
  );

  it('keeps the label on the right, clear of a lone EndAccessory', async () => {
    function EndAccessory() {
      return <View testID="web-rtl-end-acc" />;
    }

    await render(
      <TextInput
        label="Email"
        value=""
        onChangeText={() => {}}
        endAccessory={EndAccessory}
      />
    );

    expect(screen.getByText('Email', includeHiddenElements).parent).toHaveStyle(
      { right: LABEL_START_OFFSET_WITHOUT_ACCESSORY }
    );
  });
});

it('shows prefix and suffix when the field is floating and hides them after value is cleared while blurred', async () => {
  const { rerender } = await render(
    <TextInput
      label="Amount"
      value="1"
      onChangeText={() => {}}
      prefix="$"
      suffix="/100"
      testID="tf-ps"
    />
  );

  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('/100', includeHiddenElements)).toBeOnTheScreen();

  await rerender(
    <TextInput
      label="Amount"
      value=""
      onChangeText={() => {}}
      prefix="$"
      suffix="/100"
      testID="tf-ps"
    />
  );

  expect(screen.queryByText('$', includeHiddenElements)).not.toBeOnTheScreen();
  expect(
    screen.queryByText('/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
  expect(screen.getByTestId('tf-ps')).toBeOnTheScreen();
});

it('renders prefix and suffix while focused even when value is empty', async () => {
  await render(
    <TextInput
      label="Amount"
      value=""
      onChangeText={() => {}}
      prefix="$"
      suffix=" kg"
      testID="tf-ps-focus"
    />
  );

  expect(screen.queryByText('$', includeHiddenElements)).not.toBeOnTheScreen();
  expect(
    screen.queryByText(' kg', includeHiddenElements)
  ).not.toBeOnTheScreen();

  await fireEvent(screen.getByTestId('tf-ps-focus'), 'focus');

  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText(' kg', includeHiddenElements)).toBeOnTheScreen();
});

it.each([
  { affix: 'prefix', text: '$' },
  { affix: 'suffix', text: ' kg' },
] as const)(
  'fades the $affix in as the label floats away from it',
  async ({ affix, text }) => {
    await render(
      <TextInput
        label="Amount"
        value=""
        onChangeText={() => {}}
        {...{ [affix]: text }}
      />
    );

    await fireEvent(screen.getByLabelText('Amount'), 'focus');

    expect(
      getAnimatedStyle(screen.getByText(text, includeHiddenElements))
    ).toMatchObject({
      opacity: 1,
      animationName: { from: { opacity: 0 } },
      animationDuration: LightTheme.motion.duration.short3,
    });
  }
);

describe('with reduce motion', () => {
  it.each([
    {
      variant: 'filled',
      reduceMotion: 'off',
      duration: LightTheme.motion.duration.short3,
    },
    { variant: 'filled', reduceMotion: 'on', duration: 0 },
    {
      variant: 'outlined',
      reduceMotion: 'off',
      duration: LightTheme.motion.duration.short3,
    },
    { variant: 'outlined', reduceMotion: 'on', duration: 0 },
  ] as const)(
    'floats the $variant label and fades the prefix in in $duration ms when reduceMotion is "$reduceMotion"',
    async ({ variant, reduceMotion, duration }) => {
      await render(
        <PaperProvider reduceMotion={reduceMotion}>
          <TextInput
            variant={variant}
            label="Amount"
            value=""
            onChangeText={() => {}}
            prefix="$"
          />
        </PaperProvider>
      );

      await fireEvent(screen.getByLabelText('Amount'), 'focus');

      expect(getAnimatedStyle(getLabelWrapper('Amount'))).toMatchObject({
        transitionDuration: duration,
      });
      expect(
        getAnimatedStyle(screen.getByText('Amount', includeHiddenElements))
      ).toMatchObject({ transitionDuration: duration });
      expect(
        getAnimatedStyle(screen.getByText('$', includeHiddenElements))
      ).toMatchObject({ animationDuration: duration });
    }
  );
});

it('fades the prefix in when the label floats again, but not on first render', async () => {
  const { rerender } = await render(
    <TextInput label="Amount" value="1" onChangeText={() => {}} prefix="$" />
  );

  expect(
    getAnimatedStyle(screen.getByText('$', includeHiddenElements))
  ).not.toHaveProperty('animationName');

  await rerender(
    <TextInput label="Amount" value="" onChangeText={() => {}} prefix="$" />
  );
  await rerender(
    <TextInput label="Amount" value="2" onChangeText={() => {}} prefix="$" />
  );

  expect(
    getAnimatedStyle(screen.getByText('$', includeHiddenElements))
  ).toMatchObject({ animationName: { from: { opacity: 0 } } });
});

it('keeps the disabled dim on the prefix and suffix of a labelled field', async () => {
  await render(
    <TextInput
      label="Amount"
      value="5"
      onChangeText={() => {}}
      prefix="$"
      suffix=" kg"
      disabled
    />
  );

  expect(screen.getByText('$', includeHiddenElements)).toHaveStyle({
    opacity: stateOpacity.disabled,
  });
  expect(screen.getByText(' kg', includeHiddenElements)).toHaveStyle({
    opacity: stateOpacity.disabled,
  });
});

it('places prefix Text before the TextInput and suffix Text after it', async () => {
  const { toJSON } = await render(
    <TextInput
      label="Label"
      value="x"
      onChangeText={() => {}}
      prefix="$"
      suffix="/100"
      testID="tf-order"
    />
  );

  const tree = toJSON();
  expect(firstIndexOfTextChildArrayInTree(tree, '$')).toBeLessThan(
    firstIndexOfTestIdInTree(tree, 'tf-order')
  );
  expect(firstIndexOfTestIdInTree(tree, 'tf-order')).toBeLessThan(
    firstIndexOfTextChildArrayInTree(tree, '/100')
  );
});

it('start-aligns input text even when suffix is active (LTR)', async () => {
  await render(
    <TextInput
      label="Label"
      value="5"
      onChangeText={() => {}}
      prefix="$"
      suffix="/100"
      testID="tf-suffix-align-ltr"
    />
  );

  expect(screen.getByTestId('tf-suffix-align-ltr')).toHaveStyle({
    textAlign: 'left',
    writingDirection: 'ltr',
  });
});

it('start-aligns input text even when suffix is active (RTL)', async () => {
  I18nManager.isRTL = true;

  await render(
    <TextInput
      label="Label"
      value="5"
      onChangeText={() => {}}
      prefix="$"
      suffix="/100"
      testID="tf-suffix-align-rtl"
    />
  );

  expect(screen.getByTestId('tf-suffix-align-rtl')).toHaveStyle({
    textAlign: 'right',
    writingDirection: 'rtl',
  });
});

it('uses default horizontal alignment when suffix prop exists but suffix is not shown yet (LTR)', async () => {
  await render(
    <TextInput
      label="Label"
      value=""
      onChangeText={() => {}}
      suffix="/100"
      testID="tf-no-suffix-yet"
    />
  );

  expect(screen.getByTestId('tf-no-suffix-yet')).toHaveStyle({
    textAlign: 'left',
    writingDirection: 'ltr',
  });
});

it('does not apply the TextInput style prop to prefix or suffix Text', async () => {
  await render(
    <TextInput
      label="Label"
      value="1"
      onChangeText={() => {}}
      prefix="$"
      suffix="]"
      style={styles.textInputStyle}
      testID="tf-input-style"
    />
  );

  expect(screen.getByTestId('tf-input-style')).toHaveStyle({
    fontSize: 40,
    letterSpacing: 9,
  });

  expect(screen.getByText('$', includeHiddenElements)).not.toHaveStyle({
    fontSize: 40,
  });
  expect(screen.getByText('$', includeHiddenElements)).not.toHaveStyle({
    letterSpacing: 9,
  });
  expect(screen.getByText(']', includeHiddenElements)).not.toHaveStyle({
    fontSize: 40,
  });
  expect(screen.getByText(']', includeHiddenElements)).not.toHaveStyle({
    letterSpacing: 9,
  });
});

it('passes defaultValue to the native input when uncontrolled without counter', async () => {
  await render(
    <TextInput
      label="Email"
      defaultValue="hello"
      onChangeText={() => {}}
      testID="tf-uncontrolled"
    />
  );

  const input = screen.getByTestId('tf-uncontrolled');
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.defaultValue).toBe('hello');
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.value).toBeUndefined();
});

it('updates the character counter for an uncontrolled field with counter enabled', async () => {
  const onChangeText = jest.fn();
  const user = userEvent.setup();
  await render(
    <TextInput
      label="Bio"
      defaultValue="a"
      onChangeText={onChangeText}
      counter
      maxLength={10}
      testID="tf-uncontrolled-counter"
    />
  );

  expect(screen.getByText('1/10', includeHiddenElements)).toBeOnTheScreen();

  await user.type(screen.getByTestId('tf-uncontrolled-counter'), 'bcd');

  expect(onChangeText).toHaveBeenCalledWith('abcd');
  expect(screen.getByText('4/10', includeHiddenElements)).toBeOnTheScreen();
});

it('resets counter and hides prefix/suffix when clear() is called on uncontrolled field while blurred', async () => {
  const ref = React.createRef<TextInputHandles>();
  await render(
    <TextInput
      ref={ref}
      label="Amount"
      defaultValue="100"
      prefix="$"
      suffix="/100"
      counter
      maxLength={200}
    />
  );

  expect(screen.getByText('3/200', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('/100', includeHiddenElements)).toBeOnTheScreen();

  await act(() => {
    ref.current?.clear();
  });

  expect(screen.getByText('0/200', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.queryByText('$', includeHiddenElements)).not.toBeOnTheScreen();
  expect(
    screen.queryByText('/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
});

it('resets counter but keeps prefix/suffix visible when clear() is called on uncontrolled field while focused', async () => {
  const ref = React.createRef<TextInputHandles>();
  await render(
    <TextInput
      ref={ref}
      label="Amount"
      defaultValue="50"
      prefix="$"
      suffix=" kg"
      counter
      maxLength={100}
      testID="tf-clear-focused"
    />
  );

  expect(screen.getByText('2/100', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText(' kg', includeHiddenElements)).toBeOnTheScreen();

  await fireEvent(screen.getByTestId('tf-clear-focused'), 'focus');

  await act(() => {
    ref.current?.clear();
  });

  expect(screen.getByText('0/100', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText(' kg', includeHiddenElements)).toBeOnTheScreen();
});

it('notifies the parent via onChangeText when clear() is called on a controlled field', async () => {
  const ref = React.createRef<TextInputHandles>();
  const onChangeText = jest.fn();
  await render(
    <TextInput
      ref={ref}
      label="Email"
      value="test@example.com"
      onChangeText={onChangeText}
      testID="tf-controlled"
    />
  );

  const input = screen.getByTestId('tf-controlled', includeHiddenElements);
  // eslint-disable-next-line no-restricted-syntax -- TODO: replace TestInstance props access with a user-visible assertion.
  expect(input.props.value).toBe('test@example.com');

  await act(() => {
    ref.current?.clear();
  });

  expect(onChangeText).toHaveBeenCalledWith('');
  expect(onChangeText).toHaveBeenCalledTimes(1);
});

it('keeps the label floated when clear() is called on a controlled field whose parent keeps the value', async () => {
  const ref = React.createRef<TextInputHandles>();
  await render(
    <TextInput
      ref={ref}
      label="Email"
      value="test@example.com"
      onChangeText={() => {}}
    />
  );

  await act(() => {
    ref.current?.clear();
  });

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_ACTIVE_LABEL_TOP_POSITION,
  });
  expect(screen.getByText('Email', includeHiddenElements)).toHaveStyle({
    fontSize: ACTIVE_LABEL_FONT_SIZE,
  });
});

it('drops the label on blur when an uncontrolled field clears itself from onChangeText', async () => {
  const ref = React.createRef<TextInputHandles>();
  await render(
    <TextInput
      ref={ref}
      label="Email"
      onChangeText={(text) => {
        if (text) {
          ref.current?.clear();
        }
      }}
      testID="tf-self-clear"
    />
  );

  const user = userEvent.setup();

  await user.type(screen.getByTestId('tf-self-clear'), 'a');

  expect(getLabelWrapper('Email')).toHaveStyle({
    top: FILLED_INACTIVE_LABEL_TOP_POSITION,
  });
  expect(screen.getByText('Email', includeHiddenElements)).toHaveStyle({
    fontSize: INACTIVE_LABEL_FONT_SIZE,
  });
});

it('hides prefix/suffix when blurring after clear() was called while focused', async () => {
  const ref = React.createRef<TextInputHandles>();
  await render(
    <TextInput
      ref={ref}
      label="Amount"
      defaultValue="100"
      prefix="$"
      suffix="/100"
      testID="tf-clear-then-blur"
    />
  );

  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('/100', includeHiddenElements)).toBeOnTheScreen();

  await fireEvent(screen.getByTestId('tf-clear-then-blur'), 'focus');

  await act(() => {
    ref.current?.clear();
  });

  // While focused, prefix/suffix stay visible
  expect(screen.getByText('$', includeHiddenElements)).toBeOnTheScreen();
  expect(screen.getByText('/100', includeHiddenElements)).toBeOnTheScreen();

  await fireEvent(screen.getByTestId('tf-clear-then-blur'), 'blur');

  // After blur with no text, prefix/suffix should be hidden
  expect(screen.queryByText('$', includeHiddenElements)).not.toBeOnTheScreen();
  expect(
    screen.queryByText('/100', includeHiddenElements)
  ).not.toBeOnTheScreen();
});

it('keeps the 48dp TextInput.Icon target when a forwarded hitSlop is undefined', async () => {
  await render(
    <TextInput
      label="Search"
      value="q"
      onChangeText={() => {}}
      endAccessory={(props: TextInputAccessoryProps) => (
        <TextInput.Icon
          {...props}
          icon="close"
          aria-label="Clear"
          onPress={() => {}}
          hitSlop={undefined}
          testID="clear-icon"
        />
      )}
    />
  );

  expect(screen.getByTestId('clear-icon')).toHaveProp('hitSlop', {
    top: 12,
    bottom: 12,
    left: 12,
    right: 12,
  });
});

it('sizes the TextInput.Icon glyph with `iconSize`', async () => {
  await render(
    <TextInput
      label="Search"
      value=""
      startAccessory={(props) => (
        <TextInput.Icon
          {...props}
          iconSize={12}
          icon={({ size }) => (
            <View testID="glyph" style={{ width: size, height: size }} />
          )}
        />
      )}
    />
  );

  expect(screen.getByTestId('glyph', includeHiddenElements)).toHaveStyle({
    width: 12,
    height: 12,
  });
});

it('rejects the named `size` on TextInput.Icon', async () => {
  await render(
    <TextInput
      label="Search"
      value=""
      startAccessory={(props) => (
        <TextInput.Icon
          {...props}
          icon="magnify"
          // @ts-expect-error `size` is not a TextInput.Icon prop
          size="small"
        />
      )}
    />
  );

  expect(screen.getByLabelText('Search')).toBeOnTheScreen();
});
