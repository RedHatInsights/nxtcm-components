import { expect, test } from '@/playwright/ct-fixture';
import { checkAccessibility } from '@/playwright/test-helpers';

import { defaultRosaHcpWizardValidatorStrings } from '../../../stringsProvider/rosaHcpWizardStrings.defaults';
import type {
  WizFileUploadClearViaButtonHarness,
  WizFileUploadExplicitControlOnlyHarness,
  WizFileUploadExplicitHarness,
  WizFileUploadNestedFallbackHarness,
  WizFileUploadSubmitValidationHarness,
  WizFileUploadTrustBundleHarness,
  WizFileUploadYupMetaHarness,
} from './WizFileUpload.gallery';
import {
  WIZ_FILE_UPLOAD_CONTROL_BODY_STATUS,
  WIZ_FILE_UPLOAD_DOC_CLEAR_STATUS,
  WIZ_FILE_UPLOAD_EXPLICIT_HELPER,
  WIZ_FILE_UPLOAD_EXPLICIT_LABEL,
  WIZ_FILE_UPLOAD_NESTED_FIELD_LABEL,
  WIZ_FILE_UPLOAD_NESTED_MANIFEST_STATUS,
  WIZ_FILE_UPLOAD_SUBMIT_ERROR,
  WIZ_FILE_UPLOAD_VALUE_STATUS_LABEL,
  WIZ_FILE_UPLOAD_YUP_META_HELPER,
  WIZ_FILE_UPLOAD_YUP_META_LABEL,
} from './WizFileUpload.gallery-data';

test.describe('WizFileUpload', () => {
  test('passes accessibility check', async ({ mount }) => {
    const component = await mount<typeof WizFileUploadExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadExplicitHarness'
    );
    await expect(component.getByRole('textbox', { name: 'File upload', exact: true })).toHaveValue(
      ''
    );
    await checkAccessibility({ component });
  });

  test('passes accessibility checks for optional trust-bundle validation and recovery', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof WizFileUploadTrustBundleHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadTrustBundleHarness'
    );
    const content = component.getByRole('textbox', { name: 'File upload', exact: true });
    const error = component.getByText(defaultRosaHcpWizardValidatorStrings.ca.invalidPem, {
      exact: true,
    });
    await expect(content).not.toHaveAttribute('required');
    await component.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(error).toBeHidden();
    await checkAccessibility({ component });

    const fileChooserPromise = page.waitForEvent('filechooser');
    await component.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'invalid-ca.pem',
      mimeType: 'text/plain',
      buffer: Buffer.from('This is not a PEM certificate.'),
    });
    await expect(content).toHaveValue('This is not a PEM certificate.');
    await component.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(error).toBeVisible();
    await expect(content).toHaveAttribute('aria-invalid', 'true');
    await checkAccessibility({ component });

    await component.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(content).toHaveValue('');
    await component.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(error).toBeHidden();
    await expect(content).not.toHaveAttribute('aria-invalid', 'true');
    await checkAccessibility({ component });
  });

  test('renders explicit label and helper text', async ({ mount }) => {
    const mounted = await mount<typeof WizFileUploadExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadExplicitHarness'
    );
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_EXPLICIT_LABEL, { exact: true })).toBeVisible();
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_EXPLICIT_HELPER, { exact: true })).toBeVisible();
  });

  test('writes file contents to react-hook-form when a file is chosen', async ({ mount, page }) => {
    const mounted = await mount<typeof WizFileUploadExplicitHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadExplicitHarness'
    );
    const status = mounted.getByRole('status', { name: WIZ_FILE_UPLOAD_VALUE_STATUS_LABEL });
    await expect(status).toHaveText('(empty)');

    const fileChooserPromise = page.waitForEvent('filechooser');
    await mounted.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'pull-secret.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"auths":{}}'),
    });

    await expect(mounted.getByRole('textbox', { name: /read only filename/i })).toHaveValue(
      'pull-secret.json'
    );
    await expect(status).toHaveText('{"auths":{}}');
    await checkAccessibility({ component: mounted });
  });

  test('derives label and helper text from Yup schema meta when props are omitted', async ({
    mount,
  }) => {
    const mounted = await mount<typeof WizFileUploadYupMetaHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadYupMetaHarness'
    );
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_YUP_META_LABEL, { exact: true })).toBeVisible();
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_YUP_META_HELPER, { exact: true })).toBeVisible();
  });

  test('shows Yup validation after submit when the field is empty', async ({ mount }) => {
    const mounted = await mount<typeof WizFileUploadSubmitValidationHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadSubmitValidationHarness'
    );
    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_SUBMIT_ERROR, { exact: true })).toBeVisible();
  });

  test('clears Yup validation after the user uploads a file and submits again', async ({
    mount,
    page,
  }) => {
    const mounted = await mount<typeof WizFileUploadSubmitValidationHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadSubmitValidationHarness'
    );
    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_SUBMIT_ERROR, { exact: true })).toBeVisible();

    const fileChooserPromise = page.waitForEvent('filechooser');
    await mounted.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'secret.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    });

    await mounted.getByRole('button', { name: 'Submit' }).click();
    await expect(mounted.getByText(WIZ_FILE_UPLOAD_SUBMIT_ERROR, { exact: true })).toBeHidden();
  });

  test('writes nested-path uploads into react-hook-form state', async ({ mount, page }) => {
    const mounted = await mount<typeof WizFileUploadNestedFallbackHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadNestedFallbackHarness'
    );
    await expect(
      mounted.getByText(WIZ_FILE_UPLOAD_NESTED_FIELD_LABEL, { exact: true })
    ).toBeVisible();
    const status = mounted.getByRole('status', {
      name: WIZ_FILE_UPLOAD_NESTED_MANIFEST_STATUS,
    });
    await expect(status).toHaveText('(empty)');

    const fileChooserPromise = page.waitForEvent('filechooser');
    await mounted.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'bundle.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('apiVersion: demo'),
    });

    await expect(status).toHaveText('apiVersion: demo');
  });

  test('clears uploaded text from react-hook-form when the user clicks Clear', async ({
    mount,
    page,
  }) => {
    const mounted = await mount<typeof WizFileUploadClearViaButtonHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadClearViaButtonHarness'
    );
    const status = mounted.getByRole('status', {
      name: WIZ_FILE_UPLOAD_DOC_CLEAR_STATUS,
    });
    const fileChooserPromise = page.waitForEvent('filechooser');
    await mounted.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'temp.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('payload'),
    });
    await expect(status).toHaveText('payload');

    await mounted.getByRole('button', { name: 'Clear' }).click();
    await expect(status).toHaveText('(empty)');
    await expect(mounted.getByRole('textbox', { name: 'File upload', exact: true })).toHaveValue(
      ''
    );
    await checkAccessibility({ component: mounted });
  });

  test('binds uploads through the control prop without a FormProvider wrapper', async ({
    mount,
    page,
  }) => {
    const mounted = await mount<typeof WizFileUploadExplicitControlOnlyHarness>(
      'nxtcm-rosa-hcp-wizard/components/WizFields/WizFileUpload/WizFileUpload/WizFileUploadExplicitControlOnlyHarness'
    );
    const status = mounted.getByRole('status', {
      name: WIZ_FILE_UPLOAD_CONTROL_BODY_STATUS,
    });
    await expect(status).toHaveText('(empty)');

    const fileChooserPromise = page.waitForEvent('filechooser');
    await mounted.getByRole('button', { name: /browse/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'body.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hi'),
    });
    await expect(status).toHaveText('hi');
  });
});
