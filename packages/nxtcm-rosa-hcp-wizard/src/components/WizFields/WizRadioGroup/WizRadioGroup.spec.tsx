import { expect, test } from '@/playwright/ct-fixture';
import { checkAccessibility } from '@/playwright/test-helpers';

import type {
  WizRadioGroupExplicitControlOnlyHarness,
  WizRadioGroupExplicitHarness,
  WizRadioGroupExplicitPropsOverrideMetaHarness,
  WizRadioGroupHiddenExplicitAriaHarness,
  WizRadioGroupHideLabelHarness,
  WizRadioGroupNestedFallbackHarness,
  WizRadioGroupNumericMetaLabelHarness,
  WizRadioGroupSubmitValidationHarness,
  WizRadioGroupYupMetaHarness,
} from './WizRadioGroup.gallery';
import {
  WIZ_RADIO_GROUP_CALLER_ARIA_LABEL,
  WIZ_RADIO_GROUP_CONTROL_ONLY_STATUS,
  WIZ_RADIO_GROUP_EXPLICIT_HELPER,
  WIZ_RADIO_GROUP_EXPLICIT_LABEL,
  WIZ_RADIO_GROUP_HIDE_LABEL_YUP_LABEL,
  WIZ_RADIO_GROUP_META_HELPER_LOSS,
  WIZ_RADIO_GROUP_META_LABEL_LOSS,
  WIZ_RADIO_GROUP_NESTED_STATUS_LABEL,
  WIZ_RADIO_GROUP_OPTION_ALPHA_LABEL,
  WIZ_RADIO_GROUP_OPTION_BETA_LABEL,
  WIZ_RADIO_GROUP_OVERRIDE_RADIO_HELPER_WIN,
  WIZ_RADIO_GROUP_OVERRIDE_RADIO_LABEL_WIN,
  WIZ_RADIO_GROUP_SUBMIT_ERROR,
  WIZ_RADIO_GROUP_VALUE_STATUS_LABEL,
  WIZ_RADIO_GROUP_YUP_META_HELPER,
  WIZ_RADIO_GROUP_YUP_META_LABEL,
} from './WizRadioGroup.gallery-data';

test.describe('WizRadioGroup', () => {
  test('passes accessibility check', async ({ mount }) => {
    const component = await mount<typeof WizRadioGroupExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupExplicitHarness'
    );
    await expect(component.getByRole('radiogroup')).toBeVisible();
    await expect(component.getByRole('radio').first()).not.toBeChecked();
    await checkAccessibility({ component });
  });

  test('renders explicit label and helper text', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupExplicitHarness'
    );
    await expect(mounted.getByText(WIZ_RADIO_GROUP_EXPLICIT_LABEL, { exact: true })).toBeVisible();
    await expect(mounted.getByRole('radiogroup')).toHaveAccessibleName(
      WIZ_RADIO_GROUP_EXPLICIT_LABEL
    );
    await expect(mounted.getByText(WIZ_RADIO_GROUP_EXPLICIT_HELPER, { exact: true })).toBeVisible();
    await expect(mounted.getByRole('radiogroup')).toHaveAttribute(
      'aria-label',
      WIZ_RADIO_GROUP_CALLER_ARIA_LABEL
    );
    await expect(
      mounted.getByRole('radio', { name: new RegExp(WIZ_RADIO_GROUP_OPTION_ALPHA_LABEL, 'i') })
    ).toBeVisible();
    await expect(
      mounted.getByRole('radio', { name: new RegExp(WIZ_RADIO_GROUP_OPTION_BETA_LABEL, 'i') })
    ).toBeVisible();
  });

  test('preserves a caller-supplied aria-label when the visible label is hidden', async ({
    mount,
  }) => {
    const mounted = await mount<typeof WizRadioGroupHiddenExplicitAriaHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupHiddenExplicitAriaHarness'
    );
    await expect(mounted.getByRole('radiogroup')).toHaveAccessibleName(
      WIZ_RADIO_GROUP_CALLER_ARIA_LABEL
    );
  });

  test('writes the selected value to react-hook-form when a radio is chosen', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupExplicitHarness'
    );
    const status = mounted.getByRole('status', { name: WIZ_RADIO_GROUP_VALUE_STATUS_LABEL });
    await expect(status).toHaveText('(empty)');

    await mounted
      .getByRole('radio', { name: new RegExp(WIZ_RADIO_GROUP_OPTION_ALPHA_LABEL, 'i') })
      .click();
    await expect(status).toHaveText('alpha');

    await mounted
      .getByRole('radio', { name: new RegExp(WIZ_RADIO_GROUP_OPTION_BETA_LABEL, 'i') })
      .click();
    await expect(status).toHaveText('beta');
    await expect(
      mounted.getByRole('radio', { name: WIZ_RADIO_GROUP_OPTION_BETA_LABEL })
    ).toBeChecked();
    await checkAccessibility({ component: mounted });
  });

  test('derives label and helper text from Yup schema meta when those props are omitted', async ({
    mount,
  }) => {
    const mounted = await mount<typeof WizRadioGroupYupMetaHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupYupMetaHarness'
    );
    await expect(mounted.getByText(WIZ_RADIO_GROUP_YUP_META_LABEL, { exact: true })).toBeVisible();
    await expect(mounted.getByText(WIZ_RADIO_GROUP_YUP_META_HELPER, { exact: true })).toBeVisible();
  });

  test('shows Yup validation after submit when no option is selected', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupSubmitValidationHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupSubmitValidationHarness'
    );
    await expect(mounted.getByText('*', { exact: true })).toBeVisible();
    await checkAccessibility({ component: mounted });
    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_RADIO_GROUP_SUBMIT_ERROR, { exact: true })).toBeVisible();
    await checkAccessibility({ component: mounted });
  });

  test('clears Yup validation after the user selects a valid option and submits again', async ({
    mount,
  }) => {
    const mounted = await mount<typeof WizRadioGroupSubmitValidationHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupSubmitValidationHarness'
    );
    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_RADIO_GROUP_SUBMIT_ERROR, { exact: true })).toBeVisible();

    await mounted
      .getByRole('radio', { name: new RegExp(WIZ_RADIO_GROUP_OPTION_ALPHA_LABEL, 'i') })
      .click();

    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_RADIO_GROUP_SUBMIT_ERROR, { exact: true })).toBeHidden();
    await checkAccessibility({ component: mounted });
  });

  test('binds dotted field paths via fallback labeling when Yup is omitted', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupNestedFallbackHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupNestedFallbackHarness'
    );
    await expect(mounted.getByRole('radiogroup', { name: /\btarget\b/i })).toBeVisible();
    const status = mounted.getByRole('status', { name: WIZ_RADIO_GROUP_NESTED_STATUS_LABEL });
    await expect(status).toHaveText('(empty)');
    await mounted.getByRole('radio', { name: /plan target option one/i }).click();
    await expect(status).toHaveText('one');
  });

  test('prefers explicit group label/helper over Yup meta', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupExplicitPropsOverrideMetaHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupExplicitPropsOverrideMetaHarness'
    );
    await expect(
      mounted.getByText(WIZ_RADIO_GROUP_OVERRIDE_RADIO_LABEL_WIN, { exact: true })
    ).toBeVisible();
    await expect(
      mounted.getByText(WIZ_RADIO_GROUP_OVERRIDE_RADIO_HELPER_WIN, { exact: true })
    ).toBeVisible();
    await expect(mounted.getByText(WIZ_RADIO_GROUP_META_LABEL_LOSS, { exact: true })).toHaveCount(
      0
    );
    await expect(mounted.getByText(WIZ_RADIO_GROUP_META_HELPER_LOSS, { exact: true })).toHaveCount(
      0
    );
  });

  test('coerces Yup numeric meta labels into string group captions', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupNumericMetaLabelHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupNumericMetaLabelHarness'
    );
    await expect(mounted.getByText(String(909), { exact: true })).toBeVisible();
  });

  for (const { title, props } of [
    { title: 'hideLabel', props: { hideLabel: true } },
    { title: 'schema fieldSetLegend', props: { hideLabel: false, fieldSetLegend: false } },
  ]) {
    test(`retains the accessible name when ${title} hides the visible label`, async ({ mount }) => {
      const mounted = await mount<typeof WizRadioGroupHideLabelHarness>(
        'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupHideLabelHarness',
        props
      );
      await expect(
        mounted.getByText(WIZ_RADIO_GROUP_HIDE_LABEL_YUP_LABEL, { exact: true })
      ).toHaveCount(0);
      const radiogroup = mounted.getByRole('radiogroup');
      await expect(radiogroup).toBeVisible();
      await expect(radiogroup).toHaveAccessibleName(WIZ_RADIO_GROUP_HIDE_LABEL_YUP_LABEL);
      await expect(radiogroup).not.toHaveAttribute('aria-labelledby');
      await expect(radiogroup).toHaveAccessibleDescription(WIZ_RADIO_GROUP_YUP_META_HELPER);
      const option = radiogroup.getByRole('radio', { name: 'Hidden label option A' });
      await expect(option).toBeVisible();
      await option.check();
      await expect(option).toBeChecked();
      await expect(radiogroup).toHaveAccessibleName(WIZ_RADIO_GROUP_HIDE_LABEL_YUP_LABEL);
      await checkAccessibility({ component: mounted });
    });
  }

  for (const { title, props, name } of [
    { title: 'an explicit label', props: { label: 'Custom mode' }, name: 'Custom mode' },
    { title: 'aria-label', props: { ariaLabel: 'Accessible mode' }, name: 'Accessible mode' },
    {
      title: 'aria-labelledby over aria-label',
      props: { heading: 'Mode settings', ariaLabel: 'Accessible mode' },
      name: 'Mode settings',
    },
  ]) {
    test(`uses ${title} when the visible label is hidden`, async ({ mount }) => {
      const mounted = await mount<typeof WizRadioGroupHideLabelHarness>(
        'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupHideLabelHarness',
        props
      );
      await expect(mounted.getByRole('radiogroup')).toHaveAccessibleName(name);
    });
  }

  test('binds through the control prop without a FormProvider wrapper', async ({ mount }) => {
    const mounted = await mount<typeof WizRadioGroupExplicitControlOnlyHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizRadioGroup/WizRadioGroup/WizRadioGroupExplicitControlOnlyHarness'
    );
    const status = mounted.getByRole('status', { name: WIZ_RADIO_GROUP_CONTROL_ONLY_STATUS });
    await expect(status).toHaveText('(empty)');
    await mounted.getByRole('radio', { name: /tier standalone b/i }).click();
    await expect(status).toHaveText('b-standalone');
  });
});
