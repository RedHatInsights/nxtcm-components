import { expect, test } from '@/playwright/ct-fixture';

import type { LocalizedControlsGallery } from './LocalizedControls.gallery';

const gallery = 'nxtcm-rosa-hcp-wizard/components/LocalizedControls/LocalizedControlsGallery';

test('shared controls use translated copy and original formatter inputs', async ({
  mount,
  page,
}) => {
  await mount<typeof LocalizedControlsGallery>(gallery);
  await expect(page.getByRole('button', { name: /Elegir \[Region\]/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Elegidos: 2/ })).toBeVisible();
  await expect(page.getByPlaceholder('Introducir [Password]')).toBeVisible();
  await expect(page.getByPlaceholder('Introducir [Count]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Más', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Actualizar' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Borrar selección' })).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar clave' }).click();
  await expect(page.getByRole('button', { name: 'Ocultar clave' })).toBeVisible();
  for (const name of [
    'Más datos',
    'Fallo',
    'Más información',
    'Acerca de [Original Title]',
    'Custom hint button',
  ]) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Link (ventana nueva)' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Same window', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Más datos' }).click();
  await expect(page.getByRole('dialog', { name: 'ayuda' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: /Elegir \[Region\]/ }).click();
  await expect(page.getByText('Sin resultados')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Elegir \[Zones\]/ }).click();
  await expect(page.getByText('Sin resultados')).toBeVisible();
});

test('explicit props override translated defaults', async ({ mount, page }) => {
  await mount<typeof LocalizedControlsGallery>(gallery, { mode: 'explicit' });
  await expect(page.getByPlaceholder('Custom placeholder')).toBeVisible();
  await page.getByRole('button', { name: 'Custom show' }).click();
  await expect(page.getByRole('button', { name: 'Custom hide' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Custom help' })).toBeVisible();
  await page.getByRole('button', { name: /Custom select/ }).click();
  await expect(page.getByText('Custom empty')).toBeVisible();
});

test('standalone controls retain English defaults', async ({ mount, page }) => {
  await mount<typeof LocalizedControlsGallery>(gallery, { mode: 'default' });
  await expect(page.getByRole('button', { name: /Select the region/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /2 selected/ })).toBeVisible();
  await expect(page.getByPlaceholder('Enter the password')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'More info', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Minus' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Plus' })).toBeVisible();
  await page.getByRole('button', { name: 'More info', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'help' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('link', { name: 'Link (new window or tab)' })).toBeVisible();
});

test('loading text is translated for both controls', async ({ mount, page }) => {
  await mount<typeof LocalizedControlsGallery>(gallery, { mode: 'loading' });
  await expect(page.getByText('Cargando...', { exact: true })).toHaveCount(2);
});
