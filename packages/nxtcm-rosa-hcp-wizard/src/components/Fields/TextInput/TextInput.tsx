import {
  forwardRef,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type RefAttributes,
  useState,
} from 'react';

import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { FormGroup } from '@patternfly/react-core/dist/dynamic/components/Form';
import {
  InputGroup,
  InputGroupItem,
} from '@patternfly/react-core/dist/dynamic/components/InputGroup';
import { Spinner } from '@patternfly/react-core/dist/dynamic/components/Spinner';
import {
  TextInput as PfTextInput,
  type TextInputProps as PfTextInputProps,
} from '@patternfly/react-core/dist/dynamic/components/TextInput';
import { Tooltip } from '@patternfly/react-core/dist/dynamic/components/Tooltip';
import EyeIcon from '@patternfly/react-icons/dist/esm/icons/eye-icon';
import EyeSlashIcon from '@patternfly/react-icons/dist/esm/icons/eye-slash-icon';

import { useOptionalRosaHcpWizardStrings } from '../../../stringsProvider/RosaHcpWizardStringsContext';
import { getValidated, HelperText, helperTextId } from '../HelperText';
import { LabelHelp } from '../LabelHelp';

export interface TextInputProps extends PfTextInputProps {
  errorMessage?: React.ReactNode | string;
  id: string;
  label?: string;
  isRequired?: boolean;
  isError?: boolean;
  isSuccess?: boolean;
  placeholder?: string;
  labelHelp?: React.ReactNode;
  labelHelpTitle?: string;
  helperText?: React.ReactNode;
  isSecret?: boolean;
  showSecretButton?: boolean;
  successMessage?: React.ReactNode | string;
  isLoading?: boolean;
  isFill?: boolean;
  ariaLabelHidePassword?: string;
  ariaLabelShowPassword?: string;
}

export const TextInput: ForwardRefExoticComponent<
  PropsWithoutRef<TextInputProps> & RefAttributes<HTMLInputElement>
> = forwardRef<HTMLInputElement, PropsWithoutRef<TextInputProps>>(function TextInput(props, ref) {
  const { controls } = useOptionalRosaHcpWizardStrings();
  const {
    errorMessage,
    helperText,
    id,
    isError,
    isSuccess,
    isSecret,
    label,
    labelHelp,
    labelHelpTitle,
    placeholder,
    showSecretButton,
    isLoading,
    successMessage,
    isDisabled,
    isFill = true,
    isRequired,
    required,
    ariaLabelHidePassword = controls.hidePassword,
    ariaLabelShowPassword = controls.showPassword,
    ...textInputRest
  } = props;

  const [secretRevealed, setSecretRevealed] = useState(false);

  let inputType: PfTextInputProps['type'] = 'text';
  if (isSecret) {
    inputType = showSecretButton && secretRevealed ? 'text' : 'password';
  }

  const placeholderText = placeholder ?? (label && label.length ? controls.enterLabel(label) : '');

  const tooltipContent =
    textInputRest.value && !(isSecret && !secretRevealed)
      ? String(textInputRest.value)
      : placeholderText || undefined;

  const input = (
    <InputGroup>
      <InputGroupItem isFill={isFill}>
        <Tooltip content={tooltipContent || ''} aria="none">
          <PfTextInput
            ref={ref}
            id={id}
            placeholder={placeholderText}
            validated={getValidated(isError, isSuccess)}
            spellCheck={false}
            aria-describedby={helperTextId({
              id,
              errorMessage,
              helperText,
              isError,
              isSuccess,
              successMessage,
            })}
            {...textInputRest}
            type={inputType}
            isDisabled={isDisabled}
            isRequired={isRequired || required}
            customIcon={isLoading ? <Spinner size="sm" /> : undefined}
          />
        </Tooltip>
      </InputGroupItem>
      {isSecret && showSecretButton ? (
        <InputGroupItem>
          <Button
            variant="control"
            onClick={() => setSecretRevealed((r) => !r)}
            aria-label={secretRevealed ? ariaLabelHidePassword : ariaLabelShowPassword}
            icon={secretRevealed ? <EyeSlashIcon /> : <EyeIcon />}
          />
        </InputGroupItem>
      ) : null}
    </InputGroup>
  );

  return (
    <FormGroup
      id={`${id}-form-group`}
      fieldId={id}
      label={label}
      isRequired={isRequired}
      labelHelp={<LabelHelp id={id} labelHelp={labelHelp} labelHelpTitle={labelHelpTitle} />}
    >
      {input}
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
});
