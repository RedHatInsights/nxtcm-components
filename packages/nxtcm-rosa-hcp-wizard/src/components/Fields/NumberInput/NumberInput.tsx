import {
  type ComponentProps,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
} from 'react';

import { FormGroup } from '@patternfly/react-core/dist/dynamic/components/Form';
import { NumberInput as PfNumberInput } from '@patternfly/react-core/dist/dynamic/components/NumberInput';
import type { TextInputProps } from '@patternfly/react-core/dist/dynamic/components/TextInput';

import { useOptionalRosaHcpWizardStrings } from '../../../stringsProvider/RosaHcpWizardStringsContext';
import { getValidated, HelperText, helperTextId } from '../HelperText';
import { LabelHelp } from '../LabelHelp';

type NumberInputComponentProps = ComponentProps<typeof PfNumberInput>;

export interface NumberInputProps extends Omit<
  NumberInputComponentProps,
  'onChange' | 'onMinus' | 'onPlus' | 'validated' | 'inputProps'
> {
  id: string;
  label: string;
  /** additional props for the spinbutton input */
  inputProps?: TextInputProps;
  labelHelp?: ReactNode;
  labelHelpTitle?: string;
  isRequired?: boolean;
  zeroIsUndefined?: boolean;
  errorMessage?: ReactNode;
  helperText?: ReactNode;
  isError?: boolean;
  onChange?: (event: SyntheticEvent, value: number | undefined) => void;
  isSuccess?: boolean;
  successMessage?: ReactNode | string;
  isDisabled?: boolean;
}

export function NumberInput(props: NumberInputProps) {
  const { controls } = useOptionalRosaHcpWizardStrings();
  const {
    id,
    label,
    placeholder,
    labelHelp,
    labelHelpTitle,
    isRequired,
    min,
    value,
    zeroIsUndefined,
    onChange,
    errorMessage,
    helperText,
    isError,
    isSuccess,
    successMessage,
    isDisabled,
    inputAriaLabel: inputAriaLabelFromProps,
    inputProps,
    'aria-describedby': ariaDescribedByFromProps,
    ...numberInputRest
  } = props;

  const placeHolderText = placeholder ?? (label && label.length ? controls.enterLabel(label) : '');

  const numValue = typeof value === 'number' ? value : undefined;
  // PfNumberInput defaults undefined value to 0; '' keeps the field visually empty when value is unset.
  const pfValue = zeroIsUndefined && numValue === undefined ? '' : numValue;
  const helperTextDescriptionId = helperTextId({
    id,
    errorMessage,
    helperText,
    isError,
    isSuccess,
    successMessage,
  });
  const describedBy = [
    inputProps?.['aria-describedby'],
    ariaDescribedByFromProps,
    helperTextDescriptionId,
  ]
    .filter(Boolean)
    .join(' ');

  const onMinus = useCallback(
    (event: MouseEvent) => {
      const newValue = numValue != null ? numValue - 1 : 0;
      if (zeroIsUndefined && newValue === 0) {
        onChange?.(event, undefined);
      } else {
        onChange?.(event, newValue);
      }
    },
    [numValue, onChange, zeroIsUndefined]
  );

  const onChangeCallback = useCallback<Required<NumberInputComponentProps>['onChange']>(
    (event: FormEvent<HTMLInputElement>) => {
      const newValue = Number(event.currentTarget.value);
      if (zeroIsUndefined && newValue === 0) {
        onChange?.(event, undefined);
      } else if (Number.isInteger(newValue)) {
        onChange?.(event, newValue);
      }
    },
    [onChange, zeroIsUndefined]
  );

  const onPlus = useCallback(
    (event: MouseEvent) => {
      if (numValue != null) {
        onChange?.(event, numValue + 1);
      } else {
        onChange?.(event, 1);
      }
    },
    [numValue, onChange]
  );

  return (
    <FormGroup
      id={`${id}-form-group`}
      fieldId={id}
      label={label}
      isRequired={isRequired}
      labelHelp={<LabelHelp id={id} labelHelp={labelHelp} labelHelpTitle={labelHelpTitle} />}
    >
      <PfNumberInput
        minusBtnAriaLabel={controls.minus}
        plusBtnAriaLabel={controls.plus}
        {...numberInputRest}
        inputProps={{
          placeholder: placeHolderText,
          ...inputProps,
          id,
          'aria-describedby': describedBy || undefined,
        }}
        inputAriaLabel={inputAriaLabelFromProps ?? label}
        validated={getValidated(isError, isSuccess)}
        value={pfValue}
        onMinus={onMinus}
        onChange={onChangeCallback}
        onPlus={onPlus}
        min={min === undefined ? 0 : min}
        isDisabled={isDisabled}
      />
      <HelperText
        id={id}
        errorMessage={errorMessage}
        helperText={helperText}
        isError={isError}
        isSuccess={isSuccess}
        successMessage={successMessage}
        isDisabled={isDisabled}
      />
    </FormGroup>
  );
}
