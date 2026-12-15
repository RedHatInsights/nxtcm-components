import { expect, test } from '@/playwright/ct-fixture';
import { checkAccessibility } from '@/playwright/test-helpers';

import { StorageCardProps } from './StorageCard';
import type { StorageCardGallery } from './StorageCard.gallery';

const mockStorageData: StorageCardProps['storageData'] = {
  rosaClusters: 63.02,
  aroClusters: 2.17,
  osdClusters: 2.17,
  available: 21.89,
};

test.describe('StorageCard', () => {
  test('should pass accessibility tests', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    await checkAccessibility({ component });
  });

  test('should display the total storage used', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );

    const totalUsed = (
      mockStorageData.rosaClusters +
      mockStorageData.aroClusters +
      mockStorageData.osdClusters
    ).toFixed(2);
    const totalStorageContainer = component.getByTestId('total-used');

    await expect(component.getByText('Total storage used', { exact: true })).toBeVisible();
    await expect(totalStorageContainer).toContainText(`${totalUsed} TiB`);
  });

  test('should display the correct usage percentage', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    const totalUsed =
      mockStorageData.rosaClusters + mockStorageData.aroClusters + mockStorageData.osdClusters;
    const totalStorage = totalUsed + mockStorageData.available;
    const percentage = Math.round((totalUsed / totalStorage) * 100);

    await expect(component.getByText(`${percentage}%`)).toBeVisible();
  });

  test('should display ROSA clusters storage', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );

    const rosaClustersContainer = component.getByTestId('rosaClusters');
    await expect(rosaClustersContainer).toContainText(`${mockStorageData.rosaClusters} TiB`);
  });

  test('should display ARO clusters storage', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );

    const aroClustersContainer = component.getByTestId('aroClusters');
    await expect(aroClustersContainer).toContainText(`${mockStorageData.aroClusters} TiB`);
  });

  test('should display OSD clusters storage', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );

    const osdClustersContainer = component.getByTestId('osdClusters');
    await expect(osdClustersContainer).toContainText(`${mockStorageData.osdClusters} TiB`);
  });

  test('should display available storage', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    const availableContainer = component.getByTestId('available');
    await expect(availableContainer).toContainText(`${mockStorageData.available} TiB`);
  });

  test('should not show "View more" button when onViewMore is not provided', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    await expect(component.getByText('View more')).toBeHidden();
  });

  test('should show "View more" button when onViewMore callback is provided', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
        onViewMore: true,
      }
    );
    const viewMoreButton = component.getByText('View more');
    await expect(viewMoreButton).toBeVisible();
    await viewMoreButton.click();
    await expect
      .poll(() =>
        component
          .getByTestId('onViewMore-calls')
          .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
      )
      .toHaveLength(1);
  });

  test('should calculate percentage correctly for high usage', async ({ mount }) => {
    const highUsageData = {
      rosaClusters: 80.5,
      aroClusters: 10.2,
      osdClusters: 5.3,
      available: 4.0,
    };
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: highUsageData,
      }
    );

    const totalUsed =
      highUsageData.rosaClusters + highUsageData.aroClusters + highUsageData.osdClusters;
    const totalStorage = totalUsed + highUsageData.available;
    const percentage = Math.round((totalUsed / totalStorage) * 100);

    await expect(component.getByText(`${percentage}%`)).toBeVisible();
  });

  test('should calculate percentage correctly for low usage', async ({ mount }) => {
    const lowUsageData = {
      rosaClusters: 10.5,
      aroClusters: 5.2,
      osdClusters: 3.3,
      available: 81.0,
    };
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: lowUsageData,
      }
    );

    const totalUsed =
      lowUsageData.rosaClusters + lowUsageData.aroClusters + lowUsageData.osdClusters;
    const totalStorage = totalUsed + lowUsageData.available;
    const percentage = Math.round((totalUsed / totalStorage) * 100);

    await expect(component.getByText(`${percentage}%`)).toBeVisible();
  });

  test('should display formatted numbers with two decimal places', async ({ mount }) => {
    const preciseData = {
      rosaClusters: 123.456,
      aroClusters: 45.678,
      osdClusters: 12.345,
      available: 67.89,
    };
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: preciseData,
      }
    );

    const rosaClustersContainer = component.getByTestId('rosaClusters');
    await expect(rosaClustersContainer).toContainText(`${preciseData.rosaClusters.toFixed(2)} TiB`);

    const aroClustersContainer = component.getByTestId('aroClusters');
    await expect(aroClustersContainer).toContainText(`${preciseData.aroClusters.toFixed(2)} TiB`);

    const osdClustersContainer = component.getByTestId('osdClusters');
    await expect(osdClustersContainer).toContainText(`${preciseData.osdClusters.toFixed(2)} TiB`);

    const availableContainer = component.getByTestId('available');
    await expect(availableContainer).toContainText(`${preciseData.available.toFixed(2)} TiB`);
  });

  test('should render utilization chart', async ({ mount, page }) => {
    await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    const chart = page.getByRole('img', { name: 'Storage utilization chart' });
    await expect(chart).toBeVisible();
  });

  test('should display total storage label correctly', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        storageData: mockStorageData,
      }
    );
    await expect(component.getByText('Total storage used')).toBeVisible();
  });

  test('should render skeleton when isLoading is true', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        isLoading: true,
        storageData: mockStorageData,
      }
    );
    await expect(component.getByText('Loading storage data')).toBeVisible();
    await expect(component.getByTestId('percentage')).toBeHidden();
  });

  test('should render skeleton when isLoading is true without data', async ({ mount }) => {
    const component = await mount<typeof StorageCardGallery>(
      'nxtcm-dashboard/StorageCard/StorageCard/StorageCardGallery',
      {
        isLoading: true,
      }
    );
    await expect(component.getByText('Loading storage data')).toBeVisible();
  });
});
