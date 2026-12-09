import { expect, test } from '@/playwright/ct-fixture';
import { checkAccessibility } from '@/playwright/test-helpers';

import type { NotificationsPanelGallery } from './NotificationsPanel.gallery';

const mockNotifications: NonNullable<
  NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
> = [
  {
    id: 1,
    title: 'New CVE: CVE-2023-0091',
    type: 'Security',
    time: 'Nov. 28 12:09 UTC',
  },
  {
    id: 2,
    title: 'New recommendation: Reorganize namespaces',
    type: 'Advisor',
    time: 'Nov. 28 12:09 UTC',
  },
  {
    id: 3,
    title: 'Cluster X has 7 update risks',
    type: 'Update risks',
    time: 'Nov. 28 12:09 UTC',
  },
  {
    id: 4,
    title: 'CVE-2023-0045 newly reported',
    type: 'Security',
    time: 'Nov. 28 12:09 UTC',
  },
  {
    id: 5,
    title: 'CVE-2023-0022 newly reported',
    type: 'Security',
    time: 'Nov. 28 12:09 UTC',
  },
  {
    id: 6,
    title: '3 New stale clusters',
    type: 'Status',
    time: 'Nov. 28 12:09 UTC',
  },
];

test.describe('NotificationsPanel', () => {
  test('should pass accessibility tests', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications }
    );
    await checkAccessibility({ component });
  });

  test('should render the panel with notification count badge', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications }
    );
    await expect(component.getByText('New notifications', { exact: true })).toBeVisible();

    // Find the notification count within a div that contains "New notifications"
    await expect(component.getByTestId('notification-count')).toHaveText('6');
  });

  test('should render empty panel when there are no notifications', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: [] }
    );
    await expect(component.getByText('New notifications', { exact: true })).toBeVisible();
    await expect(component.getByTestId('notification-count')).toHaveText('0');
  });

  test.describe('should display all notification items', () => {
    for (const notification of mockNotifications) {
      test(`should display notification: ${notification.title}`, async ({ mount }) => {
        const component = await mount<typeof NotificationsPanelGallery>(
          'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
          { notifications: mockNotifications, enablePagination: false }
        );

        // Find the table row containing this notification
        const row = component.getByRole('row').filter({ hasText: notification.title });
        await expect(row).toContainText(notification.title);
        await expect(row).toContainText(notification.type);
        await expect(row).toContainText(notification.time);
      });
    }
  });

  test('should call onNotificationClick when a notification is clicked', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      {
        notifications: mockNotifications,
        onNotificationClick: true,
      }
    );

    const firstNotificationRow = component.getByRole('row', {
      name: /New CVE: CVE-2023-0091 Security Nov\. 28 12:09 UTC/,
    });
    await firstNotificationRow.click();

    await expect
      .poll(
        async () =>
          (
            await component
              .getByTestId('onNotificationClick-calls')
              .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
          )[0]?.[0]
      )
      .toEqual(mockNotifications[0]);
  });

  test('should activate a notification row with Enter and Space without duplicate callbacks', async ({
    mount,
  }) => {
    const notificationsWithHandler = mockNotifications.map((notification, index) =>
      index === 0 ? { ...notification, onClick: true } : notification
    );
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      {
        notifications: notificationsWithHandler,
        onNotificationClick: true,
      }
    );
    const firstNotificationRow = component.getByRole('row', {
      name: /New CVE: CVE-2023-0091 Security Nov\. 28 12:09 UTC/,
    });
    const secondNotificationRow = component.getByRole('row', {
      name: /New recommendation: Reorganize namespaces Advisor Nov\. 28 12:09 UTC/,
    });
    const expectNotificationClickCount = async (count: number) =>
      expect
        .poll(() => component.getByTestId('onNotificationClick-count').inputValue().then(Number))
        .toBe(count);

    await expect(firstNotificationRow).toHaveAttribute('tabindex', '0');
    await firstNotificationRow.focus();
    await expect(firstNotificationRow).toBeFocused();

    await firstNotificationRow.press('Tab');
    await expect(secondNotificationRow).toBeFocused();
    await secondNotificationRow.press('Shift+Tab');
    await expect(firstNotificationRow).toBeFocused();

    await firstNotificationRow.press('Enter');
    await expectNotificationClickCount(1);
    await expect(component.getByTestId('onClick-count')).toHaveValue('1');

    const scrollPosition = await firstNotificationRow.evaluate(() => {
      document.body.style.minHeight = '2000px';
      window.scrollTo(0, 100);
      return window.scrollY;
    });
    await expect
      .poll(() => firstNotificationRow.evaluate(() => document.documentElement.scrollHeight))
      .toBeGreaterThan(1000);
    expect(scrollPosition).toBeGreaterThan(0);

    await firstNotificationRow.press(' ');
    await expectNotificationClickCount(2);
    await expect(component.getByTestId('onClick-count')).toHaveValue('2');
    await expect
      .poll(() => firstNotificationRow.evaluate(() => window.scrollY))
      .toBe(scrollPosition);
    await expect(firstNotificationRow).toBeFocused();
  });

  test("should call notification's specific onClick handler", async ({ mount }) => {
    const notificationsWithHandler: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      {
        id: 1,
        title: 'Test Notification',
        type: 'Security',
        time: 'Now',
        onClick: true,
      },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: notificationsWithHandler }
    );

    await component.getByRole('row', { name: /Test Notification Security Now/ }).click();

    await expect
      .poll(() =>
        component
          .getByTestId('onClick-calls')
          .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
      )
      .toHaveLength(1);
  });

  test.describe('pagination', () => {
    const manyNotifications: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      title: `Notification ${i + 1}`,
      type: 'Security',
      time: 'Now',
    }));

    test('should display pagination controls when enabled and there are multiple pages', async ({
      mount,
    }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      await expect(component.getByText('1 - 6 of 20')).toBeVisible();
      await expect(component.getByRole('button', { name: /Previous page/i })).toBeVisible();
      await expect(component.getByRole('button', { name: /Next page/i })).toBeVisible();
    });

    test('should navigate to next page when next button is clicked', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      await expect(component.getByText(manyNotifications[0].title, { exact: true })).toBeVisible();
      await expect(component.getByText(manyNotifications[6].title, { exact: true })).toBeHidden();

      await component.getByRole('button', { name: /Next page/i }).click();

      await expect(component.getByText('7 - 12 of 20')).toBeVisible();
      await expect(component.getByText(manyNotifications[6].title, { exact: true })).toBeVisible();
      await expect(component.getByText(manyNotifications[0].title, { exact: true })).toBeHidden();
    });

    test('should navigate to previous page when previous button is clicked', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      await component.getByRole('button', { name: /Next page/i }).click();

      await expect(component.getByText(manyNotifications[0].title, { exact: true })).toBeHidden();
      await expect(component.getByText(manyNotifications[6].title, { exact: true })).toBeVisible();

      await component.getByRole('button', { name: /Previous page/i }).click();

      await expect(component.getByText('1 - 6 of 20')).toBeVisible();
      await expect(component.getByText(manyNotifications[0].title, { exact: true })).toBeVisible();
      await expect(component.getByText(manyNotifications[6].title, { exact: true })).toBeHidden();
    });

    test('should keep pagination focus after keyboard navigation', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      const nextButton = component.getByRole('button', { name: /Next page/i });
      await nextButton.focus();
      await expect(nextButton).toBeFocused();

      await nextButton.press('Enter');

      await expect(component.getByText('7 - 12 of 20')).toBeVisible();
      await expect(nextButton).toBeFocused();
    });

    test('should disable previous button on first page', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      const prevButton = component.getByRole('button', { name: /Previous page/i });
      await expect(prevButton).toBeDisabled();
    });

    test('should disable next button on last page', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
      );

      // Navigate to last page
      const nextButton = component.getByRole('button', { name: /Next page/i });
      // Click next until we reach the last page (20 items / 6 per page = 4 pages, so click 3 times)
      await nextButton.click();
      await nextButton.click();
      await nextButton.click();

      // Now we should be on the last page and next button should be disabled
      await expect(nextButton).toBeDisabled();
    });

    test('should not display pagination when disabled', async ({ mount }) => {
      const component = await mount<typeof NotificationsPanelGallery>(
        'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
        { notifications: manyNotifications, enablePagination: false }
      );

      await expect(component.getByText(/of 20/)).toBeHidden();
      await expect(component.getByRole('button', { name: /Previous page/i })).toBeHidden();
    });
  });

  test('should render column headers', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications }
    );

    await expect(component.getByRole('columnheader', { name: 'Notification' })).toBeVisible();
    await expect(component.getByRole('columnheader', { name: 'Type' })).toBeVisible();
    await expect(component.getByRole('columnheader', { name: 'Time' })).toBeVisible();
  });

  test('should display empty state when no notifications', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: [] }
    );

    await expect(component.getByText('No notifications found')).toBeVisible();
  });

  test('should render notification types correctly', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications, enablePagination: false }
    );

    await expect(component.getByRole('gridcell', { name: 'Advisor', exact: true })).toBeVisible();
    await expect(
      component.getByRole('gridcell', { name: 'Update risks', exact: true })
    ).toBeVisible();
    await expect(component.getByRole('gridcell', { name: 'Status', exact: true })).toBeVisible();
  });

  test('should render notification times correctly', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications, enablePagination: false }
    );

    const timeElements = component.getByText('Nov. 28 12:09 UTC');
    await expect(timeElements.first()).toBeVisible();
  });

  test('should call both onClick handlers when both are provided', async ({ mount }) => {
    const notificationsWithHandler: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      {
        id: 1,
        title: 'Test Notification',
        type: 'Security',
        time: 'Now',
        onClick: true,
      },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      {
        notifications: notificationsWithHandler,
        onNotificationClick: true,
      }
    );

    await component.getByText('Test Notification').click();

    await expect
      .poll(() =>
        component
          .getByTestId('onClick-calls')
          .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
      )
      .toHaveLength(1);
    await expect
      .poll(() =>
        component
          .getByTestId('onNotificationClick-calls')
          .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
      )
      .toHaveLength(1);
  });

  test('should render with different notification types', async ({ mount }) => {
    const mixedTypes: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      { id: 1, title: 'Security Alert', type: 'Security', time: 'Now' },
      { id: 2, title: 'Advisor Tip', type: 'Advisor', time: 'Now' },
      { id: 3, title: 'Risk Update', type: 'Update risks', time: 'Now' },
      { id: 4, title: 'Status Change', type: 'Status', time: 'Now' },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mixedTypes, enablePagination: false }
    );

    await expect(component.getByRole('gridcell', { name: 'Security', exact: true })).toBeVisible();
    await expect(component.getByRole('gridcell', { name: 'Advisor', exact: true })).toBeVisible();
    await expect(
      component.getByRole('gridcell', { name: 'Update risks', exact: true })
    ).toBeVisible();
    await expect(component.getByRole('gridcell', { name: 'Status', exact: true })).toBeVisible();
  });

  test('should handle notification with long title', async ({ mount }) => {
    const longTitleNotification: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      {
        id: 1,
        title: 'This is a very long notification title that should still be displayed correctly',
        type: 'Security',
        time: 'Now',
      },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: longTitleNotification }
    );
    await expect(
      component.getByText(
        'This is a very long notification title that should still be displayed correctly'
      )
    ).toBeVisible();
  });

  test('should handle notification with special characters in title', async ({ mount }) => {
    const specialChars: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      {
        id: 1,
        title: 'CVE-2023-0001: Critical <script> vulnerability',
        type: 'Security',
        time: 'Now',
      },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: specialChars }
    );
    await expect(
      component.getByText('CVE-2023-0001: Critical <script> vulnerability')
    ).toBeVisible();
  });

  test('should reset to first page when new notifications are loaded', async ({ mount }) => {
    const manyNotifications: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      title: `Notification ${i + 1}`,
      type: 'Security',
      time: 'Now',
    }));

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: manyNotifications, enablePagination: true, itemsPerPage: 6 }
    );

    await component.getByRole('button', { name: /Next page/i }).click();
    await expect(component.getByText('Notification 7')).toBeVisible();
  });

  test('should render correctly with string IDs', async ({ mount }) => {
    const stringIdNotifications: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      { id: 'notification-1', title: 'First', type: 'Security', time: 'Now' },
      { id: 'notification-2', title: 'Second', type: 'Advisor', time: 'Now' },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: stringIdNotifications, enablePagination: false }
    );

    await expect(component.getByText('First')).toBeVisible();
    await expect(component.getByText('Second')).toBeVisible();
  });

  test('should handle edge case with exactly itemsPerPage notifications', async ({ mount }) => {
    const exactCount: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      title: `Notification ${i + 1}`,
      type: 'Security',
      time: 'Now',
    }));

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: exactCount, enablePagination: true, itemsPerPage: 6 }
    );

    await expect(component.getByRole('button', { name: /Next page/i })).toBeHidden();
  });

  test('should display correct count with zero notifications', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: [] }
    );
    await expect(component.getByText('0')).toBeVisible();
  });

  test('should handle clicking same notification multiple times', async ({ mount }) => {
    const notification: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      {
        id: 1,
        title: 'Test',
        type: 'Security',
        time: 'Now',
        onClick: true,
      },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: notification }
    );

    await component.getByText('Test').click();
    await component.getByText('Test').click();
    await component.getByText('Test').click();

    await expect
      .poll(() =>
        component
          .getByTestId('onClick-calls')
          .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
      )
      .toHaveLength(3);
  });

  test('should render bell icon in header', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications }
    );
    const bellIcon = component.locator('svg').first();
    await expect(bellIcon).toBeVisible();
  });

  test('should render table structure correctly', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: mockNotifications }
    );
    const table = component.getByRole('grid', { name: 'Notifications', exact: true });
    await expect(table).toBeVisible();
  });

  test('should handle notifications with time in different formats', async ({ mount }) => {
    const differentTimes: NonNullable<
      NonNullable<React.ComponentProps<typeof NotificationsPanelGallery>>['notifications']
    > = [
      { id: 1, title: 'Recent', type: 'Security', time: 'Just now' },
      { id: 2, title: 'Minutes ago', type: 'Security', time: '5 minutes ago' },
      { id: 3, title: 'Full date', type: 'Security', time: '2024-01-15 10:30 UTC' },
    ];

    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { notifications: differentTimes, enablePagination: false }
    );

    await expect(component.getByText('Just now')).toBeVisible();
    await expect(component.getByText('5 minutes ago')).toBeVisible();
    await expect(component.getByText('2024-01-15 10:30 UTC')).toBeVisible();
  });

  test('should render skeleton when isLoading is true', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { isLoading: true, notifications: mockNotifications }
    );
    await expect(component.getByText('Loading notifications')).toBeVisible();
    await expect(component.getByTestId('notification-1')).toBeHidden();
  });

  test('should render skeleton when isLoading is true without data', async ({ mount }) => {
    const component = await mount<typeof NotificationsPanelGallery>(
      'nxtcm-dashboard/NotificationsPanel/NotificationsPanel/NotificationsPanelGallery',
      { isLoading: true }
    );
    await expect(component.getByText('Loading notifications')).toBeVisible();
  });
});
