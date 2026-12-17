import { expect, test } from '@/playwright/ct-fixture';

import { checkAccessibility } from '../test-helpers';
import type { DocsLinksMount } from './links.gallery';

const gallery = 'nxtcm-rosa-hcp-wizard/constants/links/DocsLinksMount';
const rosaDocsBase =
  'https://docs.redhat.com/en/documentation/red_hat_openshift_service_on_aws/current/';

test.describe('ROSA documentation links', () => {
  test('rendered documentation links pass accessibility check', async ({ mount }) => {
    const component = await mount<typeof DocsLinksMount>(gallery);

    await expect(component.getByRole('link')).toHaveCount(19);
    await expect(component.getByRole('link', { name: 'IAM RESOURCES', exact: true })).toBeVisible();
    await checkAccessibility({ component });
  });

  test('all links point to current ROSA documentation', async ({ mount }) => {
    const component = await mount<typeof DocsLinksMount>(gallery);
    const links = component.getByRole('link');

    await expect(links).toHaveCount(19);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', expect.stringContaining(rosaDocsBase));
    }
  });
});
