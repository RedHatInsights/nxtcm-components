import type { Locator } from '@playwright/test';
import * as yaml from 'js-yaml';

import { expect, type MountResult, test } from '@/playwright/ct-fixture';
import { tabUntilFocused } from '@/playwright/focus-helpers';

import { STEP_IDS } from '../constants';
import fixtures from '../ROSAHCPWizard.fixtures';
import { mockRoles } from '../Steps/BasicSetup/Details/Details.fixtures';
import {
  defaultRosaHcpWizardStrings,
  defaultRosaHcpWizardValidatorStrings,
} from '../stringsProvider/rosaHcpWizardStrings.defaults';
import { checkAccessibility } from '../test-helpers';
import type { RosaHcpWizardValidationMount } from './RosaHcpWizardFooter.gallery';
import {
  VALID_DETAILS_FORM_VALUES,
  VALID_REVIEW_SUBMIT_FORM_VALUES,
} from './rosaHcpWizardFooter.test-data';

const INSTALLER_ROLE_LABEL = mockRoles[0].installerRole.label;
const EXPECTED_SUBMIT_YAML = 'kind: ROSAControlPlane\nmetadata:\n  name: stub';

const w = defaultRosaHcpWizardStrings.wizard;
const d = defaultRosaHcpWizardStrings.details;
const mp = defaultRosaHcpWizardStrings.machinePools;
const FIX_VALIDATION_ALERT = w.fixValidationErrors;
const SKIP_TO_REVIEW = w.skipToReview;
const FOOTER_BACK = w.back;
const FOOTER_NEXT = w.next;
const FOOTER_SUBMIT = w.createCluster;
const REQUIRED_FIELD_MESSAGE = defaultRosaHcpWizardValidatorStrings.commonRequired;
const rp = defaultRosaHcpWizardStrings.rolesAndPolicies;
const review = defaultRosaHcpWizardStrings.review;
const encryption = defaultRosaHcpWizardStrings.encryption;
const networking = defaultRosaHcpWizardStrings.networking;

/** PatternFly danger Alert exposes the title as a heading (e.g. "Danger alert: …"). */
const validationAlertHeading = { name: new RegExp(FIX_VALIDATION_ALERT) };

function parseSubmittedYaml(payload: unknown): unknown {
  if (typeof payload !== 'string') throw new Error('Expected a submitted YAML payload');
  const parsed: unknown = yaml.load(payload);
  return parsed;
}

async function expectWizardNavError(component: MountResult, stepId: string): Promise<void> {
  await expect(wizardNavStep(component, stepId)).toContainText(', error');
}

async function expectWizardNavNoError(component: MountResult, stepId: string): Promise<void> {
  await expect(wizardNavStep(component, stepId)).not.toContainText(', error');
}

function wizardNavStep(component: MountResult, stepId: string): Locator {
  const labels: Record<string, string> = {
    [STEP_IDS.BASIC_SETUP]: w.stepLabels.basicSetup,
    [STEP_IDS.DETAILS]: w.stepLabels.details,
    [STEP_IDS.ROLES_AND_POLICIES]: w.stepLabels.rolesAndPolicies,
    [STEP_IDS.MACHINE_POOLS]: w.stepLabels.machinePools,
    [STEP_IDS.NETWORKING]: w.stepLabels.networking,
    [STEP_IDS.CLUSTER_WIDE_PROXY]: w.stepLabels.clusterWideProxy,
    [STEP_IDS.OPTIONAL_SETUP]: w.stepLabels.additionalSetup,
    [STEP_IDS.ENCRYPTION]: w.stepLabels.encryptionOptional,
    [STEP_IDS.CLUSTER_UPDATES]: w.stepLabels.clusterUpdatesOptional,
    [STEP_IDS.REVIEW]: w.stepLabels.review,
  };
  const label = labels[stepId];
  if (!label) throw new Error(`Unknown wizard step: ${stepId}`);
  return component
    .getByRole('navigation', { name: 'Steps' })
    .getByRole('button', { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
}

async function clickNextTimes(component: MountResult, count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    await component.getByRole('button', { name: FOOTER_NEXT }).click();
  }
}

async function advancePastDetailsStep(component: MountResult): Promise<void> {
  await clickNextTimes(component, 1);
}

/** Details → Roles → Machine pools → Networking → Encryption (requires `isVisitRequired`). */
async function advanceToEncryptionStep(component: MountResult): Promise<void> {
  await clickNextTimes(component, 4);
}

/** Details → … → Cluster updates → Review. */
async function advanceToReviewStep(component: MountResult): Promise<void> {
  await clickNextTimes(component, 6);
}

async function clickBackTimes(component: MountResult, count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    await component.getByRole('button', { name: FOOTER_BACK }).click();
  }
}

async function selectAwsInfrastructureAccount(
  component: MountResult,
  page: import('@playwright/test').Page,
  accountLabel: string
): Promise<void> {
  const combo = component.getByRole('combobox', {
    name: defaultRosaHcpWizardStrings.details.awsInfraLabel,
    exact: true,
  });
  await combo.click();
  await combo.fill(accountLabel.includes('Staging') ? 'Staging' : accountLabel);
  await page.getByRole('option', { name: accountLabel, exact: true }).click();
}

/** Focus rests on the step content container that holds `content`, not on <body>, nav, or footer. */
async function expectStepContentFocused(
  content: import('@playwright/test').Locator
): Promise<void> {
  await expect
    .poll(() =>
      content.evaluate(
        (element) =>
          document.activeElement !== document.body && !!document.activeElement?.contains(element)
      )
    )
    .toBe(true);
}

test('RosaHcpWizardFooter passes accessibility check during normal navigation', async ({
  mount,
}) => {
  const component = await mount<typeof RosaHcpWizardValidationMount>(
    'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
    { defaultValues: VALID_DETAILS_FORM_VALUES }
  );

  await expect(component.getByRole('button', { name: FOOTER_BACK })).toBeDisabled();
  await expect(component.getByRole('button', { name: FOOTER_NEXT })).toBeEnabled();
  await checkAccessibility({ component });

  await component.getByRole('button', { name: FOOTER_NEXT }).click();
  await expect(component.getByText(rp.accountRolesSection, { exact: true })).toBeVisible();
  await expect(component.getByRole('button', { name: FOOTER_BACK })).toBeEnabled();
  await checkAccessibility({ component });
});

test('RosaHcpWizardFooter passes accessibility check with validation errors', async ({ mount }) => {
  const component = await mount<typeof RosaHcpWizardValidationMount>(
    'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
    { defaultValues: { ...VALID_DETAILS_FORM_VALUES, name: '' } }
  );

  await component.getByRole('button', { name: FOOTER_NEXT }).click();
  await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
  await expect(component.getByRole('textbox', { name: /Cluster name/i })).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await expect(component.getByText(REQUIRED_FIELD_MESSAGE, { exact: true })).toBeVisible();
  await checkAccessibility({ component });
});

test('RosaHcpWizardFooter passes accessibility check while submission is pending', async ({
  mount,
}) => {
  test.setTimeout(30_000);
  const component = await mount<typeof RosaHcpWizardValidationMount>(
    'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
    { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES, onSubmit: true, holdSubmit: true }
  );

  await advanceToReviewStep(component);
  await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();
  const submit = component.getByRole('button', { name: FOOTER_SUBMIT });
  await submit.click();

  await expect(component.getByTestId('onSubmit-count')).toHaveValue('1');
  await expect(submit).toBeDisabled();
  await expect(submit.getByRole('progressbar')).toBeVisible();
  await expect(component.getByRole('button', { name: FOOTER_BACK })).toBeDisabled();
  await expect(component.getByRole('button', { name: w.cancel })).toBeDisabled();
  await checkAccessibility({ component });

  await component.getByRole('button', { name: 'Finish submission', exact: true }).click();
  await expect(submit).toBeEnabled();
  await expect(submit.getByRole('progressbar')).toBeHidden();
});

test.describe('RosaHcpWizardFooter — left nav validation icons', () => {
  test('shows error icons on Details and Basic setup after Next fails validation', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expectWizardNavError(component, STEP_IDS.DETAILS);
    await expectWizardNavError(component, STEP_IDS.BASIC_SETUP);
    await expectWizardNavNoError(component, STEP_IDS.OPTIONAL_SETUP);
  });

  test('clears nav error icons after Details fields become valid', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: {
          ...VALID_DETAILS_FORM_VALUES,
          name: '',
        },
      }
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expectWizardNavError(component, STEP_IDS.DETAILS);

    await component.getByRole('textbox', { name: /Cluster name/i }).fill('mycluster');

    await expectWizardNavNoError(component, STEP_IDS.DETAILS);
    await expectWizardNavNoError(component, STEP_IDS.BASIC_SETUP);
  });

  test('shows error icons on Encryption and Additional setup after Skip to review fails', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('checkbox', { name: encryption.etcdLabel }).check();
    await component.getByRole('button', { name: SKIP_TO_REVIEW }).click();

    await expectWizardNavError(component, STEP_IDS.ENCRYPTION);
    await expectWizardNavError(component, STEP_IDS.OPTIONAL_SETUP);
    await expectWizardNavNoError(component, STEP_IDS.BASIC_SETUP);
  });

  test('blocks forward navigation and shows error icons after returning from Review and clearing the cluster name', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToReviewStep(component);
    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();

    await component.getByRole('button', { name: review.editStep }).first().click();
    const nameInput = component.getByRole('textbox', { name: /Cluster name/i });
    await nameInput.fill('');
    await nameInput.blur();

    const rolesNav = component.getByRole('button', {
      name: w.stepLabels.rolesAndPolicies,
      exact: true,
    });
    const reviewNav = component.getByRole('button', { name: w.stepLabels.review, exact: true });
    await expect(rolesNav).toBeDisabled();
    await expect(reviewNav).toBeDisabled();

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(
      component.getByRole('heading', { name: d.sectionLabel, exact: true })
    ).toBeVisible();
    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeHidden();
    await expect(rolesNav).toBeDisabled();
    await expect(reviewNav).toBeDisabled();
    await expectWizardNavError(component, STEP_IDS.DETAILS);
    await expectWizardNavError(component, STEP_IDS.BASIC_SETUP);
  });
});

test.describe('RosaHcpWizardFooter — step validation on Next', () => {
  test('disables Back on the Details step', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );
    await expect(component.getByRole('button', { name: FOOTER_BACK })).toBeDisabled();
  });

  test('shows the validation alert and field errors when Next is pressed with an invalid Details step', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();
    await expect(component.getByRole('textbox', { name: /Cluster name/i })).toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });

  test('hides the validation alert after Details fields on the step become valid', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: {
          ...VALID_DETAILS_FORM_VALUES,
          name: '',
        },
      }
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();

    await component.getByRole('textbox', { name: /Cluster name/i }).fill('mycluster');

    await expect(component.getByRole('heading', validationAlertHeading)).toBeHidden();
  });

  test('does not show the validation alert on the next step after advancing with a valid Details step', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_DETAILS_FORM_VALUES }
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expect(component.getByText(rp.accountRolesSection, { exact: true })).toBeVisible();
    await expect(component.getByRole('heading', validationAlertHeading)).toBeHidden();
    await expect(component.getByRole('button', { name: FOOTER_BACK })).toBeEnabled();
    await expect(component.locator('#installer_role_arn-form-group')).not.toContainText(
      REQUIRED_FIELD_MESSAGE
    );
  });

  test('keeps future nav steps disabled after Details Next failed validation', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();

    await expect(
      component.getByRole('button', { name: w.stepLabels.rolesAndPolicies, exact: true })
    ).toBeDisabled();
  });

  test('shows private subnet validation after Next when VPC is selected but subnet is empty', async ({
    mount,
    page,
  }) => {
    const mockVpc = fixtures.mockVPCs[0];
    const region = VALID_DETAILS_FORM_VALUES.region ?? 'us-east-1';
    const vpcSelectToggle = `${mp.vpcLabelPrefix} ${region}`;

    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: {
          ...VALID_REVIEW_SUBMIT_FORM_VALUES,
          selected_vpc: '',
          machine_pools_subnets: [{ machine_pool_subnet: '' }],
        },
      }
    );

    await advancePastDetailsStep(component);
    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expect(
      component.getByRole('heading', { name: mp.sectionLabel, exact: true })
    ).toBeVisible();

    await component.getByRole('combobox', { name: vpcSelectToggle, exact: true }).click();
    await page.getByRole('option', { name: mockVpc.name, exact: true }).click();

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(component.locator('#machine_pool_subnet-form-group')).toContainText(
      REQUIRED_FIELD_MESSAGE
    );
    await expectWizardNavError(component, STEP_IDS.MACHINE_POOLS);
  });

  test('disables forward nav after clearing a billing select without revealing the inline error until Next', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_DETAILS_FORM_VALUES }
    );

    await expect(
      component.getByText(defaultRosaHcpWizardStrings.details.awsInfraLabel)
    ).toBeVisible();

    const billingCombo = component.getByRole('combobox', {
      name: d.billingLabel,
      exact: true,
    });
    await billingCombo.click();
    await component
      .locator('#billing_account_id-form-group')
      .getByRole('button', { name: 'Clear selection' })
      .click();

    await expect(component.getByText(REQUIRED_FIELD_MESSAGE)).toBeHidden();
    await expectWizardNavNoError(component, STEP_IDS.DETAILS);
    await expect(
      component.getByRole('button', { name: w.stepLabels.rolesAndPolicies, exact: true })
    ).toBeDisabled();

    await component.getByRole('button', { name: FOOTER_NEXT }).click();

    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();
    await expectWizardNavError(component, STEP_IDS.DETAILS);
    await expect(
      component.getByRole('button', { name: w.stepLabels.rolesAndPolicies, exact: true })
    ).toBeDisabled();
  });

  test('disables future nav steps after changing associated AWS infrastructure account on Details', async ({
    mount,
    page,
  }) => {
    test.setTimeout(30_000);
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToReviewStep(component);
    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();

    await clickBackTimes(component, 6);
    await expect(
      component.getByText(defaultRosaHcpWizardStrings.details.awsInfraLabel)
    ).toBeVisible();

    await selectAwsInfrastructureAccount(component, page, 'AWS Account - Staging (234567890123)');

    await expect(wizardNavStep(component, STEP_IDS.ROLES_AND_POLICIES)).toBeDisabled();
    await expect(wizardNavStep(component, STEP_IDS.MACHINE_POOLS)).toBeDisabled();
    await expect(wizardNavStep(component, STEP_IDS.REVIEW)).toBeDisabled();
  });
});

test.describe('RosaHcpWizardFooter — Skip to review', () => {
  test('does not show Skip to review on the Details step', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeHidden();
  });

  test('shows Skip to review on an Additional setup step', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);

    await expect(component.getByText(encryption.sectionLabel, { exact: true })).toBeVisible();
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeVisible();
  });

  test('shows the validation alert and stays on the step when Skip to review is pressed with invalid fields', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('checkbox', { name: encryption.etcdLabel }).check();
    await component.getByRole('button', { name: SKIP_TO_REVIEW }).click();

    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();
    await expect(component.getByText(encryption.sectionLabel, { exact: true })).toBeVisible();
  });

  test('keeps Next and Skip to review enabled after field blur validation on Encryption', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('radio', { name: encryption.customKms }).check();
    await component.getByRole('textbox', { name: encryption.keyArnLabel }).focus();
    await component.getByRole('textbox', { name: encryption.keyArnLabel }).blur();

    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();
    await expect(component.getByRole('button', { name: FOOTER_NEXT })).toBeEnabled();
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeEnabled();
  });

  test('keeps Key ARN validation after navigating away from Encryption and back', async ({
    mount,
  }) => {
    test.setTimeout(30_000);
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('radio', { name: encryption.customKms }).check();
    const keyArn = component.getByRole('textbox', { name: encryption.keyArnLabel });
    await keyArn.focus();
    await keyArn.blur();
    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();

    await component.getByText(w.stepLabels.basicSetup).click();
    const rolesNav = component.getByRole('button', {
      name: w.stepLabels.rolesAndPolicies,
      exact: true,
    });
    await expect(rolesNav).toBeVisible();
    await rolesNav.click();
    await expect(component.getByText(rp.accountRolesSection, { exact: true })).toBeVisible();
    await expect(component.getByRole('button', { name: FOOTER_NEXT })).toBeEnabled();

    await component.getByText(w.stepLabels.additionalSetup).click();
    const encryptionNav = wizardNavStep(component, STEP_IDS.ENCRYPTION);
    await expect(encryptionNav).toBeVisible();
    await encryptionNav.click();
    await expect(component.getByText(REQUIRED_FIELD_MESSAGE).first()).toBeVisible();
    await expect(component.getByRole('button', { name: FOOTER_NEXT })).toBeEnabled();
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeEnabled();
  });

  test('navigates to Review when Skip to review is pressed with a valid current step', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('button', { name: SKIP_TO_REVIEW }).click();

    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeHidden();
  });
});

test.describe('RosaHcpWizardFooter — Review Submit validation alert', () => {
  test('hides the validation alert after a failed Submit when the edited field becomes valid', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToReviewStep(component);
    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();

    await component.getByRole('button', { name: review.editStep }).first().click();
    const nameInput = component.getByRole('textbox', { name: /Cluster name/i });
    await nameInput.fill('');
    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();

    await nameInput.fill('mycluster');

    await expect(component.getByRole('heading', validationAlertHeading)).toBeHidden();
  });
});

test.describe('RosaHcpWizardFooter — submission payload', () => {
  test('calls onSubmit with a parseable YAML string when the Review step passes validation', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES,
        onSubmit: true,
      }
    );

    await advanceToReviewStep(component);
    await expect(component.getByText(review.sectionLabel, { exact: true })).toBeVisible();

    await component.getByRole('button', { name: FOOTER_SUBMIT }).click();

    await expect
      .poll(
        async () =>
          (
            await component
              .getByTestId('onSubmit-calls')
              .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
          )[0]?.[0]
      )
      .toBe(EXPECTED_SUBMIT_YAML);

    // Verify consuming applications receive valid, parseable YAML.
    const [[receivedPayload]] = await component
      .getByTestId('onSubmit-calls')
      .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][]);
    const parsed = parseSubmittedYaml(receivedPayload);
    expect(parsed).toEqual(expect.objectContaining({ kind: expect.any(String) }));
  });
});

test.describe('RosaHcpWizardFooter — validation alert after failed Review Submit', () => {
  test('hides the alert on Roles and policies when derived prefix and role ARNs become valid', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: {
          ...VALID_DETAILS_FORM_VALUES,
          // Match mock installer roleVersion (4.16.0) so the installer option is enabled.
          cluster_version: '4.16.0',
        },
      }
    );

    await advancePastDetailsStep(component);
    await component.getByRole('button', { name: FOOTER_NEXT }).click();
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();

    await component.getByTestId('installer-role-select').getByRole('combobox').click();
    await page.getByRole('option', { name: INSTALLER_ROLE_LABEL }).click();
    await component.getByTestId('oidc-config-select').getByRole('combobox').click();
    await page.getByRole('option', { name: fixtures.mockOicdConfig[0].label }).click();

    await expect(component.getByRole('heading', validationAlertHeading)).toBeHidden();
  });
});

test.describe('RosaHcpWizardFooter — keyboard and focus', () => {
  for (const key of ['Enter', 'Space'] as const) {
    test(`${key} on Next and Back changes steps and moves focus to the step content`, async ({
      mount,
      page,
    }) => {
      const component = await mount<typeof RosaHcpWizardValidationMount>(
        'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
        { defaultValues: VALID_DETAILS_FORM_VALUES }
      );
      const rolesContent = component.getByText(rp.accountRolesSection, { exact: true });
      const detailsContent = component.getByText(d.sectionLabel, { exact: true });

      await component.getByRole('button', { name: FOOTER_NEXT }).focus();
      await page.keyboard.press(key);
      await expect(rolesContent).toBeVisible();
      await expectStepContentFocused(rolesContent);

      await component.getByRole('button', { name: FOOTER_BACK }).focus();
      await page.keyboard.press(key);
      await expect(detailsContent).toBeVisible();
      await expectStepContentFocused(detailsContent);
    });
  }

  test('Tab from the page start reaches Next and Enter advances to the next step', async ({
    mount,
    page,
    tabKey,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_DETAILS_FORM_VALUES }
    );

    await tabUntilFocused(page, component.getByRole('button', { name: FOOTER_NEXT }), {
      maxTabs: 150,
      tabKey,
    });
    await page.keyboard.press('Enter');

    await expect(component.getByText(rp.accountRolesSection, { exact: true })).toBeVisible();
  });

  test('Back is disabled on Details and is skipped when tabbing backward from Next', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount'
    );
    const back = component.getByRole('button', { name: FOOTER_BACK });

    await component.getByRole('button', { name: FOOTER_NEXT }).focus();
    await page.keyboard.press('Shift+Tab');

    await expect(back).toBeDisabled();
    await expect(back).not.toBeFocused();
  });

  test('moves focus to the first invalid field when Next fails, and again on every retry', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: { ...VALID_DETAILS_FORM_VALUES, name: '' } }
    );
    const next = component.getByRole('button', { name: FOOTER_NEXT });
    const clusterName = component.getByRole('textbox', { name: /Cluster name/i });

    await next.focus();
    await page.keyboard.press('Enter');
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(clusterName).toBeFocused();
    await expect(clusterName).toHaveAttribute('aria-invalid', 'true');

    await next.focus();
    await page.keyboard.press('Enter');
    await expect(clusterName).toBeFocused();
  });

  test('moves focus to an invalid select when it is the first invalid control', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: { ...VALID_DETAILS_FORM_VALUES, region: undefined } }
    );

    await component.getByRole('button', { name: FOOTER_NEXT }).focus();
    await page.keyboard.press('Enter');

    const region = component.getByRole('combobox', { name: new RegExp(`^${d.regionLabel}`) });
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(region).toBeFocused();
    await expect(region).toHaveAttribute('aria-invalid', 'true');
  });

  test('skips an invalid field in a collapsed section and focuses it once the section is expanded', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      {
        defaultValues: {
          ...VALID_REVIEW_SUBMIT_FORM_VALUES,
          cidr_default: false,
          network_machine_cidr: 'not-a-cidr',
        },
      }
    );
    await clickNextTimes(component, 3);
    const next = component.getByRole('button', { name: FOOTER_NEXT });
    const machineCidr = component.getByRole('textbox', {
      name: networking.machineCidrLabel,
      includeHidden: true,
    });
    await expect(machineCidr).toBeHidden();

    await next.focus();
    await page.keyboard.press('Enter');
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(next).toBeFocused();

    await component.getByRole('button', { name: networking.advancedToggle }).click();
    await expect(machineCidr).toBeVisible();
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(machineCidr).toBeFocused();
    await expect(machineCidr).toHaveAttribute('aria-invalid', 'true');
  });

  test('moves focus to the first invalid field when Skip to review fails', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('checkbox', { name: encryption.etcdLabel }).check();
    await component.getByRole('button', { name: SKIP_TO_REVIEW }).focus();
    await page.keyboard.press('Enter');

    const etcdKeyArn = component.getByRole('textbox');
    await expect(component.getByRole('heading', validationAlertHeading)).toBeVisible();
    await expect(etcdKeyArn).toBeFocused();
    await expect(etcdKeyArn).toHaveAttribute('aria-invalid', 'true');
  });

  test('moves focus to the Review content when Skip to review succeeds', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES }
    );

    await advanceToEncryptionStep(component);
    await component.getByRole('button', { name: SKIP_TO_REVIEW }).focus();
    await page.keyboard.press('Enter');

    const reviewContent = component.getByText(review.sectionLabel, { exact: true });
    await expect(reviewContent).toBeVisible();
    await expect(component.getByRole('button', { name: SKIP_TO_REVIEW })).toBeHidden();
    await expectStepContentFocused(reviewContent);
  });

  test('keeps focus on Create cluster, marked unavailable, while the submission is pending', async ({
    mount,
    page,
  }) => {
    test.setTimeout(30_000);
    const component = await mount<typeof RosaHcpWizardValidationMount>(
      'nxtcm-rosa-hcp-wizard/Footer/RosaHcpWizardFooter/RosaHcpWizardValidationMount',
      { defaultValues: VALID_REVIEW_SUBMIT_FORM_VALUES, onSubmit: true, holdSubmit: true }
    );

    await advanceToReviewStep(component);
    const submit = component.getByRole('button', { name: FOOTER_SUBMIT });
    await submit.focus();
    await page.keyboard.press('Enter');

    await expect(component.getByTestId('onSubmit-count')).toHaveValue('1');
    await expect(submit).toBeFocused();
    await expect(submit).toHaveAttribute('aria-disabled', 'true');

    await component.getByRole('button', { name: 'Finish submission', exact: true }).click();
    await expect(submit).not.toHaveAttribute('aria-disabled', 'true');
  });
});
