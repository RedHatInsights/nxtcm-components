import { expect, test } from '@/playwright/ct-fixture';
import { checkAccessibility } from '@/playwright/test-helpers';

import type { FileUploadHarness } from './FileUpload.gallery';
import {
  FILE_UPLOAD_HARNESS_HELPER_TEXT,
  FILE_UPLOAD_HARNESS_LABEL,
} from './FileUpload.gallery-data';

test.describe('FileUpload', () => {
  test('passes accessibility check', async ({ mount }) => {
    const component = await mount<typeof FileUploadHarness>(
      'nxtcm-rosa-hcp-wizard/components/Fields/FileUpload/FileUpload/FileUploadHarness'
    );
    await checkAccessibility({ component });
  });

  test('passes accessibility check with error feedback', async ({ mount }) => {
    const component = await mount<typeof FileUploadHarness>(
      'nxtcm-rosa-hcp-wizard/components/Fields/FileUpload/FileUpload/FileUploadHarness',
      { isError: true, errorMessage: 'Choose a valid value.' }
    );
    await expect(component.getByText('Choose a valid value.', { exact: true })).toBeVisible();
    await checkAccessibility({ component });
  });

  test('renders label and helper text', async ({ mount: mountComponent }) => {
    const mounted = await mountComponent<typeof FileUploadHarness>(
      'nxtcm-rosa-hcp-wizard/components/Fields/FileUpload/FileUpload/FileUploadHarness'
    );
    await expect(mounted.getByText(FILE_UPLOAD_HARNESS_LABEL, { exact: true })).toBeVisible();
    await expect(mounted.getByText(FILE_UPLOAD_HARNESS_HELPER_TEXT)).toBeVisible();
  });

  test('accepts a file and shows the filename', async ({ mount: mountComponent, page }) => {
    const mounted = await mountComponent<typeof FileUploadHarness>(
      'nxtcm-rosa-hcp-wizard/components/Fields/FileUpload/FileUpload/FileUploadHarness'
    );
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
    await expect(mounted.getByRole('textbox', { name: 'File upload', exact: true })).toHaveValue(
      '{"auths":{}}'
    );
    await checkAccessibility({ component: mounted });
  });
});
