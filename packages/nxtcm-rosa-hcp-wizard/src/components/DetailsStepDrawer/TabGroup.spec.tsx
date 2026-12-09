import { expect, test } from '@/playwright/ct-fixture';

import { checkAccessibility } from '../../test-helpers';
import type { TabGroupMount } from './TabGroup.gallery';

test.describe('TabGroup', () => {
  test('should render all tab buttons', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    await expect(component.getByRole('button', { name: 'Tab 1' })).toBeVisible();
    await expect(component.getByRole('button', { name: 'Tab 2' })).toBeVisible();
    await expect(component.getByRole('button', { name: 'Tab 3' })).toBeVisible();
  });

  test('should show first tab content by default', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    await expect(component.getByText('Tab 1 Content')).toBeVisible();
    await expect(component.getByText('Tab 2 Content')).toBeHidden();
    await expect(component.getByText('Tab 3 Content')).toBeHidden();
  });

  test('should have first tab selected by default', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    const firstTab = component.getByRole('button', { name: 'Tab 1' });
    await expect(firstTab).toHaveAttribute('aria-pressed', 'true');
  });

  test('should switch to second tab when clicked', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );

    const secondTab = component.getByRole('button', { name: 'Tab 2' });
    await secondTab.click();

    await expect(component.getByText('Tab 2 Content')).toBeVisible();
    await expect(component.getByText('Tab 1 Content')).toBeHidden();
    await expect(secondTab).toHaveAttribute('aria-pressed', 'true');
  });

  test('should switch to third tab when clicked', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );

    const thirdTab = component.getByRole('button', { name: 'Tab 3' });
    await thirdTab.click();

    await expect(component.getByText('Tab 3 Content')).toBeVisible();
    await expect(component.getByText('Tab 1 Content')).toBeHidden();
    await expect(component.getByText('Tab 2 Content')).toBeHidden();
  });

  test('should switch between tabs multiple times', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );

    await component.getByRole('button', { name: 'Tab 2' }).click();
    await expect(component.getByText('Tab 2 Content')).toBeVisible();

    await component.getByRole('button', { name: 'Tab 3' }).click();
    await expect(component.getByText('Tab 3 Content')).toBeVisible();

    await component.getByRole('button', { name: 'Tab 1' }).click();
    await expect(component.getByText('Tab 1 Content')).toBeVisible();
  });

  test('should support custom testids on tabs', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    await expect(component.getByTestId('tab-1')).toBeVisible();
    await expect(component.getByTestId('tab-2')).toBeVisible();
    await expect(component.getByTestId('tab-3')).toBeVisible();
  });

  test('should render complex tab content', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount',
      { variant: 'complex' }
    );

    await expect(component.getByText('Paragraph')).toBeVisible();
    await expect(component.getByText('Item 1')).toBeVisible();
    await expect(component.getByText('Item 2')).toBeVisible();
  });

  test('should pass accessibility tests', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    await checkAccessibility({ component });
  });

  test('should pass accessibility tests after tab switch', async ({ mount }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    await component.getByRole('button', { name: 'Tab 2' }).click();
    await checkAccessibility({ component });
  });

  test('reaches each toggle with Tab and switches content with Enter and Space', async ({
    mount,
    page,
    tabKey,
  }) => {
    const component = await mount<typeof TabGroupMount>(
      'nxtcm-rosa-hcp-wizard/components/DetailsStepDrawer/TabGroup/TabGroupMount'
    );
    const first = component.getByRole('button', { name: 'Tab 1' });
    const second = component.getByRole('button', { name: 'Tab 2' });
    const third = component.getByRole('button', { name: 'Tab 3' });

    await page.keyboard.press(tabKey);
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press(tabKey);
    await expect(second).toBeFocused();
    await expect(second).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Enter');
    await expect(component.getByText('Tab 2 Content')).toBeVisible();
    await expect(component.getByText('Tab 1 Content')).toBeHidden();
    await expect(second).toHaveAttribute('aria-pressed', 'true');
    await expect(first).toHaveAttribute('aria-pressed', 'false');
    await expect(second).toBeFocused();

    await page.keyboard.press(tabKey);
    await expect(third).toBeFocused();
    await page.keyboard.press('Space');
    await expect(component.getByText('Tab 3 Content')).toBeVisible();
    await expect(component.getByText('Tab 2 Content')).toBeHidden();
    await expect(third).toHaveAttribute('aria-pressed', 'true');
    await expect(second).toHaveAttribute('aria-pressed', 'false');
    await expect(third).toBeFocused();
  });
});
