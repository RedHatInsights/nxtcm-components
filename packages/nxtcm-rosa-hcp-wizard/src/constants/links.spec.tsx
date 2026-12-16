import { expect, test } from '@/playwright/ct-fixture';

import { checkAccessibility } from '../test-helpers';
import type { UseGetDocsVersionMount } from './links.gallery';

const gallery = 'nxtcm-rosa-hcp-wizard/constants/links/UseGetDocsVersionMount';

/** Builds a regex matching the literal current ROSA docs base URL. */
const rosaDocsBase = (): RegExp =>
  new RegExp(
    'https://docs.redhat.com/en/documentation/red_hat_openshift_service_on_aws/current/'.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    )
  );

test.describe('useGetDocsVersion', () => {
  test('rendered documentation links pass accessibility check', async ({ mount }) => {
    const component = await mount<typeof UseGetDocsVersionMount>(gallery);

    await expect(component.getByRole('link')).toHaveCount(19);
    await expect(component.getByRole('link', { name: 'IAM RESOURCES', exact: true })).toBeVisible();
    await checkAccessibility({ component });
  });

  test.describe('version resolution — fallback behavior (no published overrides)', () => {
    test('should use current docs when no clusterVersion is provided', async ({ mount }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery);
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs for a v4 cluster version', async ({ mount }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '4.16.2',
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs when cluster major is not published', async ({ mount }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '5.1.0',
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs for an empty string cluster version', async ({ mount }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, { clusterVersion: '' });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });
  });

  test.describe('version resolution — with published docs versions', () => {
    test('should use current docs when v4 cluster is selected and both v4 and v5 are published', async ({
      mount,
    }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '4.16.2',
        docsVersions: ['4', '5'],
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs when v5 cluster is selected and v5 is published', async ({
      mount,
    }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '5.1.0',
        docsVersions: ['5'],
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs when v5 cluster is selected and both v4 and v5 are published', async ({
      mount,
    }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '5.1.0',
        docsVersions: ['4', '5'],
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });

    test('should use current docs when cluster major is 6 and only v4 and v5 are published', async ({
      mount,
    }) => {
      const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
        clusterVersion: '6.0.0',
        docsVersions: ['4', '5'],
      });
      await expect(
        component.getByRole('link', { name: 'IAM RESOURCES', exact: true })
      ).toHaveAttribute('href', rosaDocsBase());
    });
  });

  test.describe('all link keys use current docs', () => {
    const linkKeys = [
      'IAM_RESOURCES',
      'CONFIGURE_PRIVATE_CONNECTIONS',
      'ROSA_AWS_ACCOUNT_ASSOCIATION',
      'ROSA_SERVICE_ETCD_ENCRYPTION',
      'CIDR_RANGE_DEFINITIONS_ROSA',
      'CIDR_MACHINE',
      'CIDR_SERVICE',
      'CIDR_POD',
      'CIDR_HOST_PREFIX',
      'CONFIGURE_PROXY_URL',
      'ROSA_Z_STREAM',
      'ROSA_LIFE_CYCLE',
      'ROSA_CLUSTER_AUTOSCALING',
      'ROSA_WORKER_NODE_COUNT',
      'ROSA_INSTANCE_TYPES',
      'ROSA_SHARED_VPC',
      'ROSA_ROLES_LEARN_MORE',
      'ROSA_OIDC_LEARN_MORE',
      'ROSA_SECURITY_GROUPS',
    ] as const;

    for (const key of linkKeys) {
      test(`${key} should contain the current docs base URL when v5 is selected`, async ({
        mount,
      }) => {
        const component = await mount<typeof UseGetDocsVersionMount>(gallery, {
          clusterVersion: '5.1.0',
          docsVersions: ['5'],
        });
        await expect(
          component.getByRole('link', { name: key.replaceAll('_', ' '), exact: true })
        ).toHaveAttribute('href', rosaDocsBase());
      });
    }
  });
});
