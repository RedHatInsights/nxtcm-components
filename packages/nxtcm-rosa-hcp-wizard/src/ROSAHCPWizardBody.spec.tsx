import type { Locator, Page } from '@playwright/test';

import { expect, type MountResult, test } from '@/playwright/ct-fixture';

import type {
  RosaHcpWizardBodyBoundedMount,
  RosaHcpWizardBodyErrorTransitionMount,
  RosaHcpWizardBodyMount,
  RosaHcpWizardBodyPendingSubmissionMount,
  RosaHcpWizardBodyYamlApplyErrorMount,
  RosaHcpWizardBodyYamlApplyMount,
} from './ROSAHCPWizardBody.gallery';
import { defaultRosaHcpWizardStrings } from './stringsProvider/rosaHcpWizardStrings.defaults';
import { checkAccessibility } from './test-helpers';

const { createCluster, submitError: submitErrorStrings, wizard } = defaultRosaHcpWizardStrings;
const ERROR_MESSAGE = 'There has been an error creating the cluster';

const rosaDocsBase = (version: string): string =>
  `https://docs.redhat.com/en/documentation/red_hat_openshift_service_on_aws/${version}/html`;

async function requiredBox(
  locator: Locator
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Expected a visible layout box');
  }
  return box;
}

test.describe('ROSAHCPWizardBody', () => {
  test('keeps an expanded drawer inside the step and scrolls its content without moving the wizard', async ({
    mount,
  }) => {
    const component = await mount<typeof RosaHcpWizardBodyBoundedMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyBoundedMount'
    );
    const field = component.getByRole('textbox', { name: /Cluster name/i });
    const next = component.getByRole('button', { name: wizard.next, exact: true });
    const drawerStrings = defaultRosaHcpWizardStrings.associateAwsDrawer;

    await component
      .getByRole('button', {
        name: defaultRosaHcpWizardStrings.details.associateNewAccount,
        exact: true,
      })
      .click();
    const dialog = component.getByRole('dialog', { name: drawerStrings.panelTitle });
    await expect(dialog).toBeVisible();

    for (const title of [
      drawerStrings.step1Title,
      drawerStrings.step2Title,
      drawerStrings.step3Title,
    ]) {
      await dialog.getByRole('button', { name: title, exact: true }).click();
    }
    await dialog.evaluate(async (element) => {
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(element.getAnimations({ subtree: true }).map((a) => a.finished));
    });

    const fieldBefore = await requiredBox(field);
    const nextBefore = await requiredBox(next);
    const panelBefore = await requiredBox(dialog);
    expect(panelBefore.y + panelBefore.height).toBeLessThanOrEqual(nextBefore.y + 1);

    const intro = dialog.getByText(drawerStrings.introSts, { exact: true });
    const bottomClose = dialog.getByRole('button', {
      name: drawerStrings.closeButton,
      exact: true,
    });
    await intro.scrollIntoViewIfNeeded();
    const closeAtTopY = (await requiredBox(bottomClose)).y;

    await bottomClose.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => (await bottomClose.boundingBox())?.y ?? Infinity)
      .toBeLessThan(closeAtTopY);
    const fieldAfter = await requiredBox(field);
    const nextAfter = await requiredBox(next);
    expect(fieldAfter.y).toBeCloseTo(fieldBefore.y, 0);
    expect(nextAfter.y).toBeCloseTo(nextBefore.y, 0);
  });

  test('shows the wizard when onSubmitError is not set', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardBodyMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount'
    );

    await expect(
      component.getByRole('button', { name: wizard.stepLabels.basicSetup })
    ).toBeVisible();
    await expect(component.getByRole('textbox', { name: /Cluster name/i })).toBeVisible();
  });

  test('passes accessibility tests when showing the wizard', async ({ mount }) => {
    test.setTimeout(60_000);
    const component = await mount<typeof RosaHcpWizardBodyMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount'
    );

    await checkAccessibility({ component });
  });

  test('keeps focus on Create cluster and announces the alert when Review is submitted with invalid steps', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardBodyMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
      { enableAllWizardNavSteps: true }
    );
    await component.getByRole('button', { name: wizard.stepLabels.review }).click();
    await expect(component.getByRole('button', { name: /Edit in YAML/i })).toBeVisible();
    const createCluster = component.getByRole('button', { name: wizard.createCluster });

    await createCluster.focus();
    await page.keyboard.press('Enter');

    await expect(component.getByRole('alert')).toContainText(wizard.fixValidationErrors);
    await expect(createCluster).toBeFocused();
  });

  test.describe('submission in progress', () => {
    test('replaces Review with the loading screen until submission succeeds', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyPendingSubmissionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyPendingSubmissionMount'
      );
      const wizardView = component.getByTestId('rosa-hcp-wizard-view');
      await expect(wizardView).toBeAttached();
      const wizardElement = await wizardView.elementHandle();
      const reviewStep = component.getByRole('button', { name: wizard.stepLabels.review });
      await reviewStep.click();

      await component.getByRole('button', { name: wizard.createCluster }).click();

      const loadingView = component.getByRole('status', { name: createCluster.inProgressTitle });
      await expect(loadingView).toBeVisible();
      await expect(loadingView).toBeFocused();
      await expect(
        loadingView.getByRole('heading', { name: createCluster.inProgressTitle })
      ).toBeVisible();
      await expect(loadingView.getByRole('progressbar')).toBeVisible();
      await expect(wizardView).toBeAttached();
      expect(await wizardElement?.evaluate((element) => element.isConnected)).toBe(true);
      const wizardNav = component.getByRole('navigation', {
        name: 'Wizard steps',
        includeHidden: true,
      });
      await expect(wizardNav).toHaveCount(1);
      await expect(wizardNav).toBeHidden();
      await expect(component.getByRole('button', { name: wizard.createCluster })).toHaveCount(0);
      await expect(component.getByTestId('submitted-yaml')).not.toHaveValue('');
      await checkAccessibility({ component });

      await component.getByRole('button', { name: 'Finish submission successfully' }).click();
      await expect(loadingView).toHaveCount(0);
      await expect(wizardView).toBeAttached();
      await expect(reviewStep).toHaveAttribute('aria-current', 'step');
    });

    test('replaces the YAML editor with the loading screen, then restores it after an error', async ({
      mount,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyPendingSubmissionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyPendingSubmissionMount'
      );
      const wizardView = component.getByTestId('rosa-hcp-wizard-view');
      await expect(wizardView).toBeAttached();
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: /Edit in YAML/i }).click();
      const yamlView = component.getByRole('region', { name: /YAML Configuration/i });
      await expect(yamlView).toBeVisible();
      await expect(yamlView.locator('.monaco-editor')).toBeVisible();

      await component.getByRole('button', { name: wizard.createCluster }).click();

      const loadingView = component.getByRole('status', { name: createCluster.inProgressTitle });
      await expect(loadingView).toBeVisible();
      await expect(loadingView).toBeFocused();
      await expect(loadingView.getByRole('progressbar')).toBeVisible();
      await expect(wizardView).toBeAttached();
      await expect(yamlView).toHaveCount(0);
      await expect(component.getByTestId('submitted-yaml')).not.toHaveValue('');

      await component.getByRole('button', { name: 'Finish submission with error' }).click();
      await expect(loadingView).toHaveCount(0);
      await expect(component.getByRole('region', { name: submitErrorStrings.title })).toBeFocused();
      await expect(
        component.getByRole('button', { name: submitErrorStrings.exitWizard })
      ).toBeVisible();
      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect(wizardView).toBeAttached();
      await expect(yamlView).toBeFocused();
      await expect(yamlView.locator('.monaco-editor')).toBeVisible();
    });

    test('hides the mobile navigation toggle during loading and error recovery', async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      const component = await mount<typeof RosaHcpWizardBodyPendingSubmissionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyPendingSubmissionMount'
      );
      const toggle = component.getByRole('button', { name: 'Wizard toggle' });
      await toggle.click();
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: wizard.createCluster }).click();

      await expect(
        component.getByRole('status', { name: createCluster.inProgressTitle })
      ).toBeFocused();
      await expect(toggle).toHaveCount(0);
      await component.getByRole('button', { name: 'Finish submission with error' }).click();
      await expect(component.getByRole('region', { name: submitErrorStrings.title })).toBeFocused();
      await expect(toggle).toHaveCount(0);

      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect(toggle).toBeVisible();
    });

    const failureCases: { label: string; finish: (component: MountResult) => Promise<void> }[] = [
      {
        label: 'a resolved submission reporting an error',
        finish: async (component) => {
          await component.getByRole('button', { name: 'Finish submission with error' }).click();
          await expect(
            component.getByRole('region', { name: submitErrorStrings.title })
          ).toBeFocused();
          await component
            .getByRole('button', { name: submitErrorStrings.backToReviewStep })
            .click();
        },
      },
      {
        label: 'a rejected submission reporting an error',
        finish: async (component) => {
          await component.getByRole('button', { name: 'Reject submission with error' }).click();
          await expect(
            component.getByRole('region', { name: submitErrorStrings.title })
          ).toBeFocused();
          await component
            .getByRole('button', { name: submitErrorStrings.backToReviewStep })
            .click();
        },
      },
      {
        label: 'a rejection without a host error',
        finish: async (component) => {
          await component.getByRole('button', { name: 'Reject submission without error' }).click();
        },
      },
    ];

    for (const { label, finish } of failureCases) {
      test(`retains the exact submitted YAML after ${label}`, async ({ mount, page }) => {
        const component = await mount<typeof RosaHcpWizardBodyPendingSubmissionMount>(
          'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyPendingSubmissionMount'
        );
        await component.getByRole('button', { name: wizard.stepLabels.review }).click();
        await component.getByRole('button', { name: /Edit in YAML/i }).click();
        const yamlView = component.getByRole('region', { name: /YAML Configuration/i });
        await expect(yamlView.locator('.monaco-editor')).toBeVisible();

        const draft = 'kind: ROSAControlPlane\nmetadata:\n  name: submitted-draft';
        await page.evaluate((yaml) => {
          const browserWindow = window as Window & {
            monacoEditor?: { setValue: (value: string) => void };
            originalMonacoEditor?: unknown;
          };
          if (!browserWindow.monacoEditor) throw new Error('Monaco editor is not ready');
          browserWindow.originalMonacoEditor = browserWindow.monacoEditor;
          browserWindow.monacoEditor.setValue(yaml);
        }, draft);

        await component.getByRole('button', { name: wizard.createCluster }).click();
        await expect(
          component.getByRole('status', { name: createCluster.inProgressTitle })
        ).toBeFocused();
        await expect(component.getByTestId('submitted-yaml')).toHaveValue(draft);
        await finish(component);

        await expect(yamlView).toBeFocused();
        await expect
          .poll(() =>
            page.evaluate(() => {
              const browserWindow = window as Window & {
                monacoEditor?: { getValue: () => string };
                originalMonacoEditor?: unknown;
              };
              if (browserWindow.monacoEditor === browserWindow.originalMonacoEditor)
                return undefined;
              return browserWindow.monacoEditor?.getValue();
            })
          )
          .toBe(draft);
      });
    }
  });

  test.describe('submit error state', () => {
    test('moves focus into the error and preserves form value on return', async ({
      mount,
      page,
      tabKey,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyErrorTransitionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyErrorTransitionMount',
        { enableAllWizardNavSteps: true }
      );
      const clusterName = component.getByRole('textbox', { name: /Cluster name/i });
      await clusterName.fill('saved-cluster');
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      const errorView = component.getByRole('region', { name: submitErrorStrings.title });
      await expect(errorView).toBeFocused();
      await expect(component.getByRole('textbox', { name: /Cluster name/i })).toHaveCount(0);
      await expect(component.getByRole('button', { name: wizard.stepLabels.details })).toHaveCount(
        0
      );
      await page.keyboard.press(tabKey);
      await expect(
        component.getByRole('button', { name: submitErrorStrings.backToReviewStep })
      ).toBeFocused();
      await checkAccessibility({ component });

      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect(component.getByRole('button', { name: /Edit in YAML/i })).toBeFocused();
      await component
        .getByRole('navigation', { name: /Wizard steps/i })
        .getByRole('button', { name: wizard.stepLabels.basicSetup })
        .click();
      await component
        .getByRole('navigation', { name: /Wizard steps/i })
        .getByRole('button', { name: wizard.stepLabels.details })
        .click();
      await expect(clusterName).toHaveValue('saved-cluster');
      await checkAccessibility({ component });
    });

    test('returns focus to Review after a submission error', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyErrorTransitionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyErrorTransitionMount',
        { enableAllWizardNavSteps: true }
      );
      const reviewStep = component.getByRole('button', { name: wizard.stepLabels.review });
      const editYaml = component.getByRole('button', { name: /Edit in YAML/i });
      await reviewStep.click();
      await expect(editYaml).toBeVisible();

      await component.getByRole('button', { name: 'Simulate submission error' }).click();
      await expect(component.getByRole('region', { name: submitErrorStrings.title })).toBeFocused();
      await expect(editYaml).toHaveCount(0);

      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect(editYaml).toBeFocused();
      await expect(reviewStep).toHaveAttribute('aria-current', 'step');
    });

    test('returns focus to the YAML editor after an error there', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyErrorTransitionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyErrorTransitionMount',
        { enableAllWizardNavSteps: true }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: /Edit in YAML/i }).press('Enter');
      const yamlView = component.getByRole('region', { name: /YAML Configuration/i });
      await expect(yamlView).toBeFocused();

      await component.getByRole('button', { name: 'Simulate submission error' }).click();
      await expect(component.getByRole('region', { name: submitErrorStrings.title })).toBeFocused();
      await expect(yamlView).toHaveCount(0);

      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect(yamlView).toBeFocused();
      await expect(component.getByRole('button', { name: /Edit in YAML/i })).toHaveCount(0);
    });

    test('shows error EmptyState and hides wizard when onSubmitError is set', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        {
          onSubmitError: ERROR_MESSAGE,
          onBackToReviewStep: true,
          deferSubmitError: true,
          enableAllWizardNavSteps: true,
        }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await expect(
        component.getByRole('heading', { name: submitErrorStrings.title })
      ).toBeVisible();
      await expect(component.getByText(ERROR_MESSAGE)).toBeVisible();
      await expect(
        component.getByRole('button', { name: submitErrorStrings.exitWizard })
      ).toBeVisible();
      await expect(component.getByRole('textbox', { name: /Cluster name/i })).toBeHidden();
    });

    test('shows Back to the wizard when onBackToReviewStep is provided', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        {
          onSubmitError: ERROR_MESSAGE,
          onBackToReviewStep: true,
          deferSubmitError: true,
          enableAllWizardNavSteps: true,
        }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await expect(
        component.getByRole('button', { name: submitErrorStrings.backToReviewStep })
      ).toBeVisible();
    });

    test('calls onCancel when Exit wizard is clicked', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        {
          onSubmitError: ERROR_MESSAGE,
          onCancel: true,
          deferSubmitError: true,
          enableAllWizardNavSteps: true,
        }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await component.getByRole('button', { name: submitErrorStrings.exitWizard }).click();
      await expect
        .poll(() =>
          component
            .getByTestId('onCancel-calls')
            .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
        )
        .toHaveLength(1);
    });

    test('calls onBackToReviewStep when Back to the wizard is clicked', async ({ mount }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        {
          onSubmitError: ERROR_MESSAGE,
          onBackToReviewStep: true,
          deferSubmitError: true,
          enableAllWizardNavSteps: true,
        }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();
      await expect
        .poll(() =>
          component
            .getByTestId('onBackToReviewStep-calls')
            .evaluate((input: HTMLInputElement) => JSON.parse(input.value) as unknown[][])
        )
        .toHaveLength(1);
    });

    test('hides error view and shows wizard when Back to the wizard clears the error', async ({
      mount,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyErrorTransitionMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyErrorThenBackMount',
        { enableAllWizardNavSteps: true }
      );
      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await expect(
        component.getByRole('heading', { name: submitErrorStrings.title })
      ).toBeVisible();
      await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();

      await expect(component.getByRole('heading', { name: submitErrorStrings.title })).toBeHidden();
      await expect(component.getByRole('button', { name: /Edit in YAML/i })).toBeVisible();
    });

    test('passes accessibility tests when showing the error state', async ({ mount }) => {
      test.setTimeout(60_000);
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        {
          onSubmitError: ERROR_MESSAGE,
          onBackToReviewStep: true,
          deferSubmitError: true,
          enableAllWizardNavSteps: true,
        }
      );

      await component.getByRole('button', { name: wizard.stepLabels.review }).click();
      await component.getByRole('button', { name: 'Simulate submission error' }).click();

      await checkAccessibility({ component });
    });
  });

  test('retains YAML when a resolved submission does not navigate away', async ({ mount }) => {
    const component = await mount<typeof RosaHcpWizardBodyYamlApplyMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyYamlApplyMount',
      { enableAllWizardNavSteps: true }
    );
    await component.getByRole('button', { name: wizard.stepLabels.review }).click();
    await component.getByRole('button', { name: /Edit in YAML/i }).press('Enter');
    await expect(component.getByRole('region', { name: /YAML Configuration/i })).toBeFocused();
    await expect(component.locator('.monaco-editor')).toBeVisible();

    await component.getByRole('button', { name: wizard.createCluster }).press('Enter');

    await expect(component.getByRole('region', { name: /YAML Configuration/i })).toBeFocused();
    await expect(component.locator('.monaco-editor')).toBeVisible();
  });

  test('keeps the YAML editor open when a resolved submission reports an error', async ({
    mount,
    page,
  }) => {
    const component = await mount<typeof RosaHcpWizardBodyYamlApplyErrorMount>(
      'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyYamlApplyErrorMount',
      { enableAllWizardNavSteps: true }
    );
    await component.getByRole('button', { name: wizard.stepLabels.review }).click();
    await component.getByRole('button', { name: /Edit in YAML/i }).click();
    const yamlEditor = component.getByRole('region', { name: /YAML Configuration/i });
    await expect(
      yamlEditor.getByRole('textbox', { name: defaultRosaHcpWizardStrings.yamlEditor.title })
    ).toBeVisible();

    const editedYaml = 'kind: ROSAControlPlane\nmetadata:\n  name: preserved-draft';
    await page.evaluate((yaml) => {
      const browserWindow = window as Window & {
        monacoEditor?: { getValue: () => string; setValue: (value: string) => void };
        originalMonacoEditor?: unknown;
      };
      const editor = browserWindow.monacoEditor;
      if (!editor) throw new Error('Monaco editor is not ready');
      browserWindow.originalMonacoEditor = editor;
      editor.setValue(yaml);
    }, editedYaml);

    await component.getByRole('button', { name: wizard.createCluster }).click();
    await expect(component.getByRole('heading', { name: submitErrorStrings.title })).toBeVisible();
    await component.getByRole('button', { name: submitErrorStrings.backToReviewStep }).click();

    await expect(yamlEditor).toBeVisible();
    await expect(yamlEditor).toBeFocused();
    await expect(yamlEditor.locator('.monaco-editor')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const browserWindow = window as Window & {
            monacoEditor?: { getValue: () => string };
            originalMonacoEditor?: unknown;
          };
          if (browserWindow.monacoEditor === browserWindow.originalMonacoEditor) return undefined;
          return browserWindow.monacoEditor?.getValue();
        })
      )
      .toBe(editedYaml);
  });

  test.describe('docsVersions prop — versioned docs links', () => {
    const { details, autoscaling } = defaultRosaHcpWizardStrings;

    /**
     * Selects a version from the OpenShift version typeahead dropdown,
     * then navigates to the Machine pool step where a versioned docs link
     * is directly visible in the autoscaling helper text.
     */
    async function selectVersionAndGoToMachinePool(
      component: MountResult,
      page: Page,
      versionLabel: string
    ): Promise<void> {
      await component
        .getByRole('combobox', { name: details.openShiftVersionLabel, exact: true })
        .click();
      await page.getByText(versionLabel, { exact: true }).click();

      await component.getByRole('button', { name: wizard.stepLabels.machinePools }).click();
    }

    test('should use v4 docs links when v5 is not in docsVersions and a v5 cluster version is selected', async ({
      mount,
      page,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        { enableAllWizardNavSteps: true }
      );

      await selectVersionAndGoToMachinePool(component, page, 'OpenShift 5.21.8');

      const autoscaleLink = component.getByRole('link', {
        name: autoscaling.learnMoreAutoscaling,
      });
      await expect(autoscaleLink).toHaveAttribute(
        'href',
        expect.stringContaining(rosaDocsBase('4'))
      );
    });

    test('should use v5 docs links when docsVersions includes 5 and a v5 cluster version is selected', async ({
      mount,
      page,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        { enableAllWizardNavSteps: true, docsVersions: ['4', '5'] }
      );

      await selectVersionAndGoToMachinePool(component, page, 'OpenShift 5.21.8');

      const autoscaleLink = component.getByRole('link', {
        name: autoscaling.learnMoreAutoscaling,
      });
      await expect(autoscaleLink).toHaveAttribute(
        'href',
        expect.stringContaining(rosaDocsBase('5'))
      );
    });

    test('should use v4 docs links when docsVersions includes both 4 and 5 and a v4 cluster version is selected', async ({
      mount,
      page,
    }) => {
      const component = await mount<typeof RosaHcpWizardBodyMount>(
        'nxtcm-rosa-hcp-wizard/ROSAHCPWizardBody/RosaHcpWizardBodyMount',
        { enableAllWizardNavSteps: true, docsVersions: ['4', '5'] }
      );

      await selectVersionAndGoToMachinePool(component, page, 'OpenShift 4.12.0');

      const autoscaleLink = component.getByRole('link', {
        name: autoscaling.learnMoreAutoscaling,
      });
      await expect(autoscaleLink).toHaveAttribute(
        'href',
        expect.stringContaining(rosaDocsBase('4'))
      );
    });
  });
});
