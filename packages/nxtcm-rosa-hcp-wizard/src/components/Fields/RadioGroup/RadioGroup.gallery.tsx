import {
  RADIO_GROUP_HARNESS_HELPER_TEXT,
  RADIO_GROUP_HARNESS_LARGE_LABEL,
  RADIO_GROUP_HARNESS_MACHINE_TYPE_LABEL,
  RADIO_GROUP_HARNESS_PLAN_A_EXTRA_DETAILS,
  RADIO_GROUP_HARNESS_PLAN_B_LABEL,
  RADIO_GROUP_HARNESS_SELECTED_STATUS_LABEL,
  RADIO_GROUP_HARNESS_SMALL_LABEL,
  RADIO_GROUP_HARNESS_VALUE_LARGE,
} from './RadioGroup.gallery-data';
export {
  RADIO_GROUP_HARNESS_PLAN_A_EXTRA_DETAILS,
  RADIO_GROUP_HARNESS_PLAN_B_LABEL,
  RADIO_GROUP_HARNESS_VALUE_LARGE,
  RADIO_GROUP_HARNESS_SELECTED_STATUS_LABEL,
  RADIO_GROUP_HARNESS_LARGE_LABEL,
  RADIO_GROUP_HARNESS_SMALL_LABEL,
  RADIO_GROUP_HARNESS_HELPER_TEXT,
  RADIO_GROUP_HARNESS_MACHINE_TYPE_LABEL,
} from './RadioGroup.gallery-data';
import React, { useState } from 'react';

import { Form } from '@patternfly/react-core/dist/dynamic/components/Form';

import { Radio, RadioGroup } from './RadioGroup';
const RADIO_GROUP_HARNESS_VALUE_SMALL = 'small';

const RADIO_GROUP_HARNESS_PLAN_LABEL = 'Plan';
const RADIO_GROUP_HARNESS_PLAN_A_LABEL = 'Plan A';

export interface RadioGroupHarnessProps {
  /** marks the field as required */
  isRequired?: boolean;
  /** shows validation feedback */
  isError?: boolean;
  /** validation feedback */
  errorMessage?: string;
  /** initial selection; null leaves all radios unchecked */
  initial?: string | null;
}

export function RadioGroupHarness({
  initial = RADIO_GROUP_HARNESS_VALUE_SMALL,
  ...fieldProps
}: RadioGroupHarnessProps = {}): React.ReactElement {
  const [value, setValue] = useState<string | undefined>(initial ?? undefined);
  return (
    <Form>
      <RadioGroup
        id="ct-rg"
        label={RADIO_GROUP_HARNESS_MACHINE_TYPE_LABEL}
        value={value}
        onChange={(v) => setValue(v as string | undefined)}
        helperText={RADIO_GROUP_HARNESS_HELPER_TEXT}
        {...fieldProps}
      >
        <Radio
          id="opt-s"
          label={RADIO_GROUP_HARNESS_SMALL_LABEL}
          value={RADIO_GROUP_HARNESS_VALUE_SMALL}
        />
        <Radio
          id="opt-l"
          label={RADIO_GROUP_HARNESS_LARGE_LABEL}
          value={RADIO_GROUP_HARNESS_VALUE_LARGE}
        />
      </RadioGroup>
      <div role="status" aria-label={RADIO_GROUP_HARNESS_SELECTED_STATUS_LABEL}>
        {value ?? 'none'}
      </div>
    </Form>
  );
}

export function RadioGroupWithoutLabelHarness() {
  const [value, setValue] = useState<string | undefined>(RADIO_GROUP_HARNESS_VALUE_SMALL);
  return (
    <Form>
      <RadioGroup
        id="ct-rg-no-label"
        aria-label={RADIO_GROUP_HARNESS_MACHINE_TYPE_LABEL}
        value={value}
        onChange={(v) => setValue(v as string | undefined)}
        helperText={RADIO_GROUP_HARNESS_HELPER_TEXT}
      >
        <Radio
          id="opt-s"
          label={RADIO_GROUP_HARNESS_SMALL_LABEL}
          value={RADIO_GROUP_HARNESS_VALUE_SMALL}
        />
        <Radio
          id="opt-l"
          label={RADIO_GROUP_HARNESS_LARGE_LABEL}
          value={RADIO_GROUP_HARNESS_VALUE_LARGE}
        />
      </RadioGroup>
    </Form>
  );
}

export function RadioWithChildHarness() {
  const [value, setValue] = useState<string | undefined>('a');
  return (
    <Form>
      <RadioGroup
        id="ct-rg-child"
        label={RADIO_GROUP_HARNESS_PLAN_LABEL}
        value={value}
        onChange={(v) => setValue(v as string)}
      >
        <Radio id="opt-a" label={RADIO_GROUP_HARNESS_PLAN_A_LABEL} value="a">
          <p>{RADIO_GROUP_HARNESS_PLAN_A_EXTRA_DETAILS}</p>
        </Radio>
        <Radio id="opt-b" label={RADIO_GROUP_HARNESS_PLAN_B_LABEL} value="b" />
      </RadioGroup>
    </Form>
  );
}
