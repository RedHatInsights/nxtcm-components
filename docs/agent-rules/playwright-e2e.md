# playwright e2e tests

rules for ROSA HCP wizard E2E specs under `playwright/e2e/`.

## layout

```text
playwright/
  e2e/
    fixtures.ts              # extends the shared focus test (../focus-fixtures.ts); optional coverage capture
    rosa-wizard.spec.ts      # wizard flows, CIDR, navigation
    rosa-wizard-yaml-editor.spec.ts
    rosa-wizard-yaml-editor-keyboard.spec.ts # keyboard-only YAML editor flows
    rosa-wizard-keyboard.spec.ts # keyboard navigation, validation focus, and Skip to review focus
    helpers/
      yaml-editor-helpers.ts # navigateToYamlEditor, navigateToReview, enterYamlEditor, getMonacoYaml, fill*Step helpers
  focus-fixtures.ts          # tabKey, shiftTabKey, expectFocusedAfterClick; shared with CT, set per engine in browsers.ts
  focus-helpers.ts           # tabUntilFocused, focusWithKeyboard, expectFocusVisible; shared with CT
e2e-app/e2e.tsx              # E2E app entry and mock data
playwright-e2e.config.ts     # root E2E config (port 3200); pass it with -c to direct playwright calls
```

Package context: [`packages/nxtcm-rosa-hcp-wizard/AGENTS.md`](../../packages/nxtcm-rosa-hcp-wizard/AGENTS.md).

CT selector rules also apply to E2E: see [`playwright-ct.md`](playwright-ct.md) (priority: `getByRole` > `getByLabel` > `getByText` > `getByTestId` > CSS).

## running

```bash
npm run test:e2e            # Chromium only; CI also runs firefox + webkit
npm run test:e2e:coverage   # COVERAGE=true + nyc report
npm run test:e2e -- playwright/e2e/rosa-wizard.spec.ts
npm run test:e2e:firefox    # also test:e2e:webkit, test:e2e:all-browsers
```

Native E2E runs exclude `*-visual.spec.ts` files. To reproduce a visual failure, use the [container commands in Visual comparisons](../../CONTRIBUTING.md#visual-comparisons) and set `PLAYWRIGHT_BROWSER` to the browser from the failing CI job.

## visual regression coverage

See the [visual spec](../../playwright/e2e/rosa-wizard-visual.spec.ts) for current coverage. Wait for the intended state and fonts before capturing. Use a step-form screenshot when relevant content lies below the viewport or scroll boundary.

Generate baselines only in the pinned container. Inspect every added or changed PNG
under `playwright/e2e/rosa-wizard-visual.spec.ts-snapshots/` before committing, then
rerun the comparison with the same browser, without updating the baselines. Investigate unexpected differences
using the HTML report and actual/expected/diff images; do not regenerate baselines
just to clear a failure.

## selector audit (static review)

When reviewing E2E specs, categorize locators:

| Category              | Examples                                      | Preference                                                        |
| --------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| Accessibility-first   | `getByRole`, `getByLabel`, `getByPlaceholder` | Preferred                                                         |
| Semantic              | `getByText`, `getByAltText`                   | Good                                                              |
| Test ID               | `getByTestId`                                 | OK when component exposes stable id (e.g. installer role selects) |
| CSS/XPath `locator()` | `.pf-v6-*`, structural selectors              | Avoid                                                             |

Flag:

- CSS class selectors tied to PatternFly internals
- `.first()` without a clear unique target
- Missing accessible names on custom controls (fix component or use documented `data-testid`)

## implementation patterns

### cross-field validation (CIDR)

Fill, **Tab** to blur (`onTouched` / validation), then assert error text:

```typescript
await openCidrFields(page);
await page.getByRole('textbox', { name: 'Machine CIDR' }).fill('10.0.0.0/16');
await page.getByRole('textbox', { name: 'Machine CIDR' }).press('Tab');
const serviceCidr = page.getByRole('textbox', { name: 'Service CIDR' });
await serviceCidr.fill('10.0.0.0/16');
await serviceCidr.press('Tab');
await expect(page.getByText(/overlaps.*Machine CIDR/i)).toBeVisible();
```

Reuse navigation helpers from `rosa-wizard.spec.ts` (`fillDetailsStep`, `openCidrFields`, etc.) or extract shared helpers to avoid duplication.

### state reset (VPC → subnet)

After changing VPC, assert dependent subnet control returns to placeholder/unselected state.

### review edit workflow

Fill wizard → review → **Edit** link for a step → change field → advance back to review → assert updated value.

### wizard navigation

Use step **Next** and sidebar links consistently; read [`packages/nxtcm-rosa-hcp-wizard/AGENTS.md`](../../packages/nxtcm-rosa-hcp-wizard/AGENTS.md) for step-gating vs validation (E2E exercises UI; schema rules live in Yup).

## monaco / yaml editor

See [`YamlEditor/AGENTS.md`](../../packages/nxtcm-rosa-hcp-wizard/src/Steps/YamlEditor/AGENTS.md). E2E covers workflows; not debounced YAML validation via programmatic editor edits.

## adding tests

1. Prefer extending `rosa-wizard.spec.ts` or a focused `*.spec.ts` beside helpers
2. Extract repeated step flows to `helpers/`
3. Mock data comes from the [E2E harness](../../e2e-app/e2e.tsx), not live APIs.
4. Run targeted file before full suite: `npm run test:e2e -- playwright/e2e/rosa-wizard.spec.ts`

## what not to test in E2E

- Every Yup edge case (cover in Vitest / CT)
- Monaco validation via `setValue` (see [`YamlEditor/AGENTS.md`](../../packages/nxtcm-rosa-hcp-wizard/src/Steps/YamlEditor/AGENTS.md))
- Implementation details of `fieldMetaChangeEffects` (unit/registry tests)
