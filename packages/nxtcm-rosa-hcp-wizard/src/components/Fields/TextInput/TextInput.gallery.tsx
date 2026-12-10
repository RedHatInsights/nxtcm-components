import {
  API_TOKEN_FIELD_LABEL,
  CLUSTER_NAME_FIELD_LABEL,
  CLUSTER_NAME_HELPER_TEXT,
  CLUSTER_NAME_PLACEHOLDER_TEXT,
  SAMPLE_SECRET_VALUE,
  SECRET_PLACEHOLDER_TEXT,
} from './TextInput.gallery-data';
export {
  SAMPLE_CLUSTER_NAME_VALUE,
  HIDE_PASSWORD_BUTTON_NAME,
  SHOW_PASSWORD_BUTTON_NAME,
  API_TOKEN_FIELD_LABEL,
  CLUSTER_NAME_PLACEHOLDER_TEXT,
  CLUSTER_NAME_HELPER_TEXT,
  CLUSTER_NAME_FIELD_LABEL,
} from './TextInput.gallery-data';
import React, { useState } from 'react';

import { Form } from '@patternfly/react-core/dist/dynamic/components/Form';

import { TextInput } from './TextInput';

export interface TextInputHarnessProps {
  /** marks the field as required */
  isRequired?: boolean;
  /** disables the field */
  isDisabled?: boolean;
  /** shows validation feedback */
  isError?: boolean;
  /** validation feedback */
  errorMessage?: string;
}

export function TextInputHarness(fieldProps: TextInputHarnessProps = {}): React.ReactElement {
  const [value, setValue] = useState('');
  return (
    <Form>
      <TextInput
        id="ct-text"
        name="clusterName"
        label={CLUSTER_NAME_FIELD_LABEL}
        value={value}
        onChange={(_e, v) => setValue(v)}
        helperText={CLUSTER_NAME_HELPER_TEXT}
        placeholder={CLUSTER_NAME_PLACEHOLDER_TEXT}
        {...fieldProps}
      />
    </Form>
  );
}

export function SecretHarness() {
  const [value, setValue] = useState(SAMPLE_SECRET_VALUE);
  return (
    <Form>
      <TextInput
        id="ct-secret"
        name="token"
        label={API_TOKEN_FIELD_LABEL}
        placeholder={SECRET_PLACEHOLDER_TEXT}
        value={value}
        onChange={(_e, v) => setValue(v)}
        isSecret
        showSecretButton
      />
    </Form>
  );
}
