import { expect, test } from '../ct-fixture';
import type { CallbackGallery, StatefulGallery, ThrowingGallery } from './fixtures.gallery';

const statefulGallery = 'gallery/fixtures/StatefulGallery';

test('mounts a gallery by exact ID', async ({ mount }) => {
  const component = await mount<typeof StatefulGallery>(statefulGallery, { label: 'Clicks' });
  await expect(component.getByRole('button', { name: 'Clicks: 0' })).toBeVisible();
});

test('updates gallery props while preserving React state', async ({ mount }) => {
  const component = await mount<typeof StatefulGallery>(statefulGallery, { label: 'Clicks' });
  await component.getByRole('button').click();
  await component.update({ label: 'Updated' });
  await expect(component.getByRole('button', { name: 'Updated: 1' })).toBeVisible();
});

test('unmounts the active gallery', async ({ mount }) => {
  const component = await mount<typeof StatefulGallery>(statefulGallery);
  await component.unmount();
  await expect(component.getByRole('button')).toHaveCount(0);
});

test('records gallery callbacks entirely in the browser', async ({ mount }) => {
  const component = await mount<typeof CallbackGallery>('gallery/fixtures/CallbackGallery');
  await component.getByRole('button', { name: 'Invoke callback' }).click();
  await expect(component.getByTestId('action')).toHaveValue('browser-value');
});

test('rejects invalid gallery IDs and render failures', async ({ mount }) => {
  await expect(mount('invalid')).rejects.toThrow(/Invalid gallery ID/);
  await expect(mount('gallery/missing/Unknown')).rejects.toThrow(/Unknown gallery ID/);
  await expect(mount('gallery/fixtures/NonComponentExport')).rejects.toThrow(
    /does not identify a component function export/
  );
  await expect(mount<typeof ThrowingGallery>('gallery/fixtures/ThrowingGallery')).rejects.toThrow(
    /Failed to render gallery .*intentional gallery render failure/
  );
});
