import React from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { FormProvider, useForm } from 'react-hook-form';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FIELD_NAME, STEP_IDS } from './constants';
import { VALID_REVIEW_SUBMIT_FORM_VALUES } from './Footer/rosaHcpWizardFooter.test-data';
import ROSAHCPWizard from './ROSAHCPWizard';
import fixtures from './ROSAHCPWizard.fixtures';
import {
  createMockRosaHcpWizardData,
  createMockRosaHcpWizardDataWithFetchLogging,
  createSelectOptionsReconcileDemoWizardData,
  rosaHcpWizardDetailsFieldsAllApiErrorsData,
  storyAwsInfrastructureAccountRefetchCycle,
  storyFetchWithLogging,
  storyRegionsAfterRefetch,
  useCyclingRefetchResource,
  useRefetchReplacingData,
  useStoryClusterNameValidation,
} from './ROSAHCPWizard.stories.helpers';
import { ROSAHCPWizardBody } from './ROSAHCPWizardBody';
import { DocsVersionProvider } from './ROSAHCPWizardDocsVersionProvider';
import { RosaHcpWizardValidationProvider } from './rosaHcpWizardValidationContext';
import { mockOpenShiftVersionsData, mockRoles } from './Steps/BasicSetup/Details/Details.fixtures';
import { defaultRosaHcpWizardStrings } from './stringsProvider/rosaHcpWizardStrings.defaults';
import {
  RosaHcpWizardStringsProvider,
  useRosaHcpWizardValidators,
} from './stringsProvider/RosaHcpWizardStringsContext';
import { createAcmCapaGenerator } from './test/acmGeneratorFixtures/acmCapaGenerator';
import capiClusterSchema from './test/acmGeneratorFixtures/schemas/capiClusterSchema.json';
import managedClusterSchema from './test/acmGeneratorFixtures/schemas/managedClusterSchema.json';
import rosaClusterSchema from './test/acmGeneratorFixtures/schemas/rosaClusterSchema.json';
import rosaControlPlaneSchema from './test/acmGeneratorFixtures/schemas/rosaControlPlaneSchema.json';
import {
  MachineTypesDropdownType,
  OIDCConfig,
  Region,
  Role,
  ROSAHCPCluster,
  ROSAHCPWizardData,
  RosaHCPWizardProps,
} from './types';
import { createClusterValidationResolver } from './utilities/clusterValidationResolver';
import { WizardConfigProvider } from './WizardConfigContext';
import { getClusterValidationSchemaDefaultValues } from './yupSchemas';

const storyAcmGenerator = createAcmCapaGenerator([
  { kind: 'ROSAControlPlane', schema: rosaControlPlaneSchema, primary: true },
  { kind: 'ManagedCluster', schema: managedClusterSchema },
  { kind: 'Cluster', schema: capiClusterSchema },
  { kind: 'ROSACluster', schema: rosaClusterSchema },
]);

const onWizardSubmit = async (data: unknown) => {
  console.log('Wizard submitted with data:', data);
  await new Promise((resolve) => setTimeout(resolve, 1500));
};
const onWizardCancel = () => {
  console.log('Wizard was cancelled');
  alert('Wizard cancelled');
};

const mockWizardData: ROSAHCPWizardData = {
  awsInfrastructureAccounts: fixtures.mockResource(fixtures.mockAwsInfrastructureAccounts),
  awsBillingAccounts: fixtures.mockResource(fixtures.mockAwsBillingAccounts),
  regions: {
    ...fixtures.mockFetchResource<Region[], [awsAccount: string]>(fixtures.mockRegions),
    fetch: async () => {},
  },
  versions: {
    ...fixtures.mockFetchResource(fixtures.mockVersionsData),
    fetch: async () => {},
  },
  machineTypes: {
    ...fixtures.mockFetchResource<MachineTypesDropdownType[], [region: string]>(
      fixtures.mockMachineTypes
    ),
    fetch: async () => {},
  },
  roles: {
    ...fixtures.mockFetchResource<Role[], [awsAccount: string]>(fixtures.mockRoles),
    fetch: async () => {},
    ocmRoleError: null,
    userRoleError: null,
    ocmRoleARN: null,
  },
  oidcConfig: {
    ...fixtures.mockFetchResource<OIDCConfig[], [awsAccount: string]>(fixtures.mockOicdConfig),
    fetch: async () => {},
  },
  vpcList: { ...fixtures.mockResource(fixtures.mockVPCs), fetch: async () => {} },
  clusterNameValidation: fixtures.mockValidationResource(),
};

const submissionWizardData = createMockRosaHcpWizardData({
  versions: { ...mockWizardData.versions, data: mockOpenShiftVersionsData },
  roles: { ...mockWizardData.roles, data: mockRoles },
});

function DefaultWithInitialLoading(props: React.ComponentProps<typeof ROSAHCPWizard>) {
  const wizardData = React.useMemo<ROSAHCPWizardData>(
    () => ({
      ...props.wizardData,
      versions: { ...props.wizardData.versions, isFetching: true },
      awsInfrastructureAccounts: {
        ...props.wizardData.awsInfrastructureAccounts,
        isFetching: true,
      },
      awsBillingAccounts: { ...props.wizardData.awsBillingAccounts, isFetching: true },
      regions: { ...props.wizardData.regions, isFetching: true },
      oidcConfig: { ...props.wizardData.oidcConfig, isFetching: true },
      vpcList: { ...props.wizardData.vpcList, isFetching: true },
      machineTypes: { ...props.wizardData.machineTypes, isFetching: true },
    }),
    [props.wizardData]
  );
  return <ROSAHCPWizard {...props} wizardData={wizardData} docsVersions={['5']} />;
}

function StoryWithClusterNameValidation({
  initialLoading = false,
  ...props
}: React.ComponentProps<typeof ROSAHCPWizard> & { initialLoading?: boolean }) {
  const { clusterNameValidation, checkClusterNameUniqueness } = useStoryClusterNameValidation();
  const [isFetching, setIsFetching] = React.useState(initialLoading);
  React.useEffect(() => {
    if (!initialLoading) return;
    const t = setTimeout(() => setIsFetching(false), 3000);
    return () => clearTimeout(t);
  }, [initialLoading]);
  const wizardData = React.useMemo<ROSAHCPWizardData>(
    () => ({
      ...props.wizardData,
      clusterNameValidation,
      checkClusterNameUniqueness,
      ...(isFetching
        ? {
            versions: { ...props.wizardData.versions, isFetching },
            awsInfrastructureAccounts: {
              ...props.wizardData.awsInfrastructureAccounts,
              isFetching,
            },
            awsBillingAccounts: { ...props.wizardData.awsBillingAccounts, isFetching },
            regions: { ...props.wizardData.regions, isFetching },
            oidcConfig: { ...props.wizardData.oidcConfig, isFetching },
            vpcList: { ...props.wizardData.vpcList, isFetching },
            machineTypes: { ...props.wizardData.machineTypes, isFetching },
          }
        : {}),
    }),
    [props.wizardData, isFetching, clusterNameValidation, checkClusterNameUniqueness]
  );
  return <ROSAHCPWizard {...props} wizardData={wizardData} docsVersions={['5']} />;
}

/** Keeps the developer navigation story's original initial loading behavior. */
function DefaultStoryWrapper(props: React.ComponentProps<typeof ROSAHCPWizard>) {
  return <StoryWithClusterNameValidation {...props} initialLoading />;
}

function LoadedStoryWrapper(props: React.ComponentProps<typeof ROSAHCPWizard>) {
  return <StoryWithClusterNameValidation {...props} />;
}

type SubmissionStoryMode = 'loading' | 'error';

/** Prepares a valid Review state for the two cluster-creation stories. */
function SubmissionStoryForm({
  mode,
  ...props
}: RosaHCPWizardProps & { mode: SubmissionStoryMode }) {
  const validators = useRosaHcpWizardValidators();
  const resolver = React.useMemo(() => createClusterValidationResolver(validators), [validators]);
  const methods = useForm<Partial<ROSAHCPCluster>>({
    defaultValues: {
      ...getClusterValidationSchemaDefaultValues(),
      ...VALID_REVIEW_SUBMIT_FORM_VALUES,
      cluster_version: '4.16.0',
    },
    resolver,
    mode: 'onTouched',
  });
  const [submitError, setSubmitError] = React.useState<string>();
  const onSubmit = React.useCallback(async (): Promise<void> => {
    if (mode === 'loading') {
      return new Promise<void>(() => {});
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    setSubmitError('There has been an error creating the cluster.');
  }, [mode]);

  return (
    <DocsVersionProvider docsVersions={props.docsVersions}>
      <WizardConfigProvider config={props.config ?? {}}>
        <FormProvider {...methods}>
          <RosaHcpWizardValidationProvider>
            <ROSAHCPWizardBody
              {...props}
              enableAllWizardNavSteps
              onSubmit={onSubmit}
              onSubmitError={submitError}
              onBackToReviewStep={() => setSubmitError(undefined)}
            />
          </RosaHcpWizardValidationProvider>
        </FormProvider>
      </WizardConfigProvider>
    </DocsVersionProvider>
  );
}

function SubmissionStoryWrapper({
  mode,
  strings,
  ...props
}: React.ComponentProps<typeof ROSAHCPWizard> & { mode: SubmissionStoryMode }) {
  return (
    <RosaHcpWizardStringsProvider strings={strings}>
      <SubmissionStoryForm {...props} mode={mode} />
    </RosaHcpWizardStringsProvider>
  );
}

async function openStoryStep(canvasElement: HTMLElement, stepLabel: string): Promise<void> {
  await userEvent.click(await within(canvasElement).findByRole('button', { name: stepLabel }));
}

async function openReviewAndSubmit(canvasElement: HTMLElement): Promise<void> {
  await openStoryStep(canvasElement, defaultRosaHcpWizardStrings.wizard.stepLabels.review);
  await userEvent.click(
    await within(canvasElement).findByRole('button', {
      name: defaultRosaHcpWizardStrings.wizard.createCluster,
    })
  );
}

/**
 * Details-step demo for select value reconciliation after refetch:
 * - AWS infrastructure account refresh cycles through three disjoint option sets.
 * - Region refresh replaces the list with `us-east-1` only (pick an AWS account first).
 */
function SelectOptionsReconcileOnRefetchWrapper(props: React.ComponentProps<typeof ROSAHCPWizard>) {
  const awsInfrastructureAccounts = useCyclingRefetchResource(
    storyAwsInfrastructureAccountRefetchCycle
  );
  const regions = useRefetchReplacingData(fixtures.mockRegions, storyRegionsAfterRefetch);

  const wizardData: ROSAHCPWizardData = {
    ...createSelectOptionsReconcileDemoWizardData(),
    awsInfrastructureAccounts: {
      ...awsInfrastructureAccounts,
      fetch: storyFetchWithLogging('awsInfrastructureAccounts', awsInfrastructureAccounts.fetch),
    },
    regions: {
      ...regions,
      fetch: storyFetchWithLogging<[awsAccount: string]>('regions', async () => {
        await regions.fetch();
      }),
    },
  };

  return <ROSAHCPWizard {...props} wizardData={wizardData} />;
}

/** Stop Storybook focus shortcuts (1/2/3) outside text fields so they don't steal focus from the wizard. */
function BlockStorybookFocusShortcuts({ children }: Readonly<{ children: React.ReactNode }>) {
  React.useEffect(() => {
    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }
      return (
        /input|textarea/i.test(target.tagName) || target.getAttribute('contenteditable') !== null
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!['1', '2', '3'].includes(event.key)) {
        return;
      }
      const eventTarget = event.composedPath()[0] ?? event.target;
      if (isEditableTarget(eventTarget)) {
        return;
      }

      event.stopPropagation();
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, []);

  return <>{children}</>;
}

const meta: Meta<typeof ROSAHCPWizard> = {
  title: 'Wizards/RosaHCPWizard',
  component: ROSAHCPWizard,
  decorators: [
    (Story) => (
      <BlockStorybookFocusShortcuts>
        <div style={{ height: '100vh', overflow: 'hidden' }}>
          <Story />
        </div>
      </BlockStorybookFocusShortcuts>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    toolbar: {
      'storybook/measure-addon/tool': { hidden: true },
    },
    docs: {
      description: {
        component:
          'ROSA (Red Hat OpenShift Service on AWS) Wizard component for creating ROSA clusters with a step-by-step interface. The wizard includes Basic setup steps (Details, Roles & Policies, Machine Pools, Networking), Additional setup steps (Encryption, Networking, Cluster-wide proxy, Cluster updates), and a Review step.',
      },
    },
  },
  tags: ['autodocs'],
  globals: {
    measureEnabled: false,
  },
  argTypes: {
    enableAllWizardNavSteps: {
      description:
        'Enables all wizard nav steps for Storybook development. Do not use in production.',
      control: 'boolean',
    },
    onSubmit: {
      description: 'Callback function called when the wizard is submitted',
      action: 'submitted',
    },
    onCancel: {
      description: 'Callback function called when the wizard is cancelled',
      action: 'cancelled',
    },
    title: {
      description: 'The title displayed at the top of the wizard',
      control: 'text',
    },
    wizardData: {
      description: 'Data object containing configuration for all wizard steps',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ROSAHCPWizard>;

/**
 * Default story with all required `wizardData` resources populated (aligned with Details step fixtures).
 * AWS infrastructure account, billing account, region, and OpenShift version start loaded.
 * VPC list, subnets, and compute instance types use ROSA HCP wizard
 * Storybook fixtures (`mockVPCs`, `mockMachineTypes` from `ROSAHCPWizard.fixtures`).
 * Cluster name uniqueness is mocked asynchronously — type `taken`, `existing`, or `my-cluster` to
 * see a duplicate-name error after ~800 ms (check the browser console for validation logs).
 */
export const Default: Story = {
  render: (args) => <LoadedStoryWrapper {...args} />,
  args: {
    title: 'Create ROSA Cluster',
    resourceGenerator: storyAcmGenerator,
    wizardData: createMockRosaHcpWizardDataWithFetchLogging(),
    onSubmit: async (data: unknown) => {
      console.log('Wizard submitted with data:', data);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      alert('Cluster creation initiated successfully!');
    },
    onCancel: () => {
      console.log('Wizard cancelled');
      alert('Wizard cancelled');
    },
  },
};

/**
 * Same wizard as Default, with simulated refetches on the Details step to exercise
 * `WizSelect` option reconciliation. The play function selects an AWS infrastructure
 * account and refreshes it once; the replacement option list clears that selection.
 * Further refreshes cycle through disjoint account lists. Region refreshes can also
 * demonstrate reconciliation after selecting an account and a non–`us-east-1` region.
 */
export const SelectOptionsReconcileOnRefetch: Story = {
  render: (args) => <SelectOptionsReconcileOnRefetchWrapper {...args} />,
  args: {
    title: 'Create ROSA Cluster — select reconcile on refetch',
    resourceGenerator: storyAcmGenerator,
    wizardData: createSelectOptionsReconcileDemoWizardData(),
    onSubmit: async (data: unknown) => {
      console.log('Wizard submitted with data:', data);
      alert('Cluster creation initiated successfully!');
    },
    onCancel: () => {
      console.log('Wizard cancelled');
      alert('Wizard cancelled');
    },
    strings: defaultRosaHcpWizardStrings,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The play function selects an AWS infrastructure account and refreshes its options, leaving the stale selection cleared. To repeat, choose another account and refresh again. Region refreshes (after choosing an account) load only `us-east-1`.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const account = await canvas.findByRole('combobox', {
      name: defaultRosaHcpWizardStrings.details.awsInfraLabel,
    });
    await userEvent.click(account);
    await userEvent.click(
      await body.findByRole('option', { name: fixtures.mockAwsInfrastructureAccounts[0].label })
    );
    await waitFor(() =>
      expect(account).toHaveValue(fixtures.mockAwsInfrastructureAccounts[0].label)
    );
    await userEvent.click(canvas.getAllByRole('button', { name: 'Refresh' })[0]);
    await waitFor(() => expect(account).toHaveValue(''), { timeout: 5000 });
  },
};

/** Persistent initial resource-loading state. */
export const WizardWithLoadingState: Story = {
  name: 'Initial resource loading',
  render: (args) => <DefaultWithInitialLoading {...args} />,
  args: {
    title: 'Create ROSA Cluster',
    resourceGenerator: storyAcmGenerator,
    wizardData: mockWizardData,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
  },
  parameters: {
    docs: { description: { story: 'Details resources remain in their initial loading state.' } },
  },
};

export const AllApiErrors: Story = {
  args: {
    title: 'Create ROSA HCP Cluster — all API errors',
    resourceGenerator: storyAcmGenerator,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
    wizardData: rosaHcpWizardDetailsFieldsAllApiErrorsData,
  },
};

/** Submitting from Review leaves the cluster-creation loading view visible. */
export const ClusterCreationLoading: Story = {
  render: (args) => <SubmissionStoryWrapper {...args} mode="loading" />,
  args: {
    title: 'Create ROSA Cluster',
    resourceGenerator: storyAcmGenerator,
    wizardData: submissionWizardData,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
  },
  parameters: {
    docs: {
      description: {
        story: 'Review submission remains pending to display cluster creation in progress.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await openReviewAndSubmit(canvasElement);
    await within(canvasElement).findByRole('status', {
      name: defaultRosaHcpWizardStrings.createCluster.inProgressTitle,
    });
  },
};

/** The same Review submission flow, ending on the cluster-creation error view. */
export const SubmitError: Story = {
  render: (args) => <SubmissionStoryWrapper {...args} mode="error" />,
  args: {
    title: 'Create ROSA Cluster',
    resourceGenerator: storyAcmGenerator,
    wizardData: submissionWizardData,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
  },
  parameters: {
    docs: {
      description: {
        story: 'Review submission ends in an error. Back to the wizard restores Review.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await openReviewAndSubmit(canvasElement);
    await within(canvasElement).findByText('There has been an error creating the cluster.');
  },
};

/**
 * Wizard with no account roles available. Play opens the Roles & Policies step to show
 * the "Missing account roles" danger alert with a `rosa create account-role` copy instruction.
 */
export const RolesAlertMissingAccountRoles: Story = {
  args: {
    title: 'Create ROSA Cluster — missing account roles',
    resourceGenerator: storyAcmGenerator,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
    enableAllWizardNavSteps: true,
    wizardData: createMockRosaHcpWizardData({
      roles: {
        data: [],
        error: null,
        isFetching: false,
        ocmRoleError: null,
        userRoleError: null,
        ocmRoleARN: null,
        fetch: async () => {},
      },
    }),
  },
  play: async ({ canvasElement }) => {
    await openStoryStep(
      canvasElement,
      defaultRosaHcpWizardStrings.wizard.stepLabels.rolesAndPolicies
    );
    await within(canvasElement).findByText(
      defaultRosaHcpWizardStrings.rolesAndPolicies.accountRolesHelp
    );
  },
};

/**
 * Wizard with a user role error. Play opens the Roles & Policies step to show
 * the "Missing user role" danger alert with a `rosa create user-role` copy instruction.
 */
export const RolesAlertMissingUserRole: Story = {
  args: {
    title: 'Create ROSA Cluster — missing user role',
    resourceGenerator: storyAcmGenerator,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
    enableAllWizardNavSteps: true,
    wizardData: createMockRosaHcpWizardData({
      roles: {
        data: fixtures.mockRoles,
        error: null,
        isFetching: false,
        ocmRoleError: null,
        userRoleError: 'User role is not linked to your Red Hat account',
        ocmRoleARN: null,
        fetch: async () => {},
      },
    }),
  },
  play: async ({ canvasElement }) => {
    await openStoryStep(
      canvasElement,
      defaultRosaHcpWizardStrings.wizard.stepLabels.rolesAndPolicies
    );
    await within(canvasElement).findByText(
      defaultRosaHcpWizardStrings.rolesAndPolicies.userRolesHelp
    );
  },
};

/**
 * Wizard with installer roles older than the default OpenShift version (4.12.0). A play function
 * selects the default version, opens the Roles and policies step and expands the installer role
 * select, showing the incompatible roles disabled with their supported-version description.
 */
export const RolesInstallerRoleIncompatibleVersion: Story = {
  args: {
    title: 'Create ROSA Cluster — incompatible installer roles',
    resourceGenerator: storyAcmGenerator,
    enableAllWizardNavSteps: true,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
    wizardData: createMockRosaHcpWizardData({
      roles: {
        data: [
          {
            ...fixtures.mockRoles[0],
            installerRole: { ...fixtures.mockRoles[0].installerRole, roleVersion: '4.11.0' },
          },
          {
            ...fixtures.mockRoles[1],
            installerRole: { ...fixtures.mockRoles[1].installerRole, roleVersion: '4.10.0' },
          },
          fixtures.mockRoles[2],
        ],
        error: null,
        isFetching: false,
        ocmRoleError: null,
        userRoleError: null,
        ocmRoleARN: null,
        fetch: async () => {},
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const { details, rolesAndPolicies } = defaultRosaHcpWizardStrings;
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('combobox', { name: details.openShiftVersionLabel })
    );
    await userEvent.click(await body.findByText('OpenShift 4.12.0', { exact: true }));

    await userEvent.click(
      await canvas.findByRole('button', {
        name: defaultRosaHcpWizardStrings.wizard.stepLabels.rolesAndPolicies,
      })
    );
    const installerRoleSelect = await canvas.findByTestId('installer-role-select');
    await userEvent.click(within(installerRoleSelect).getByRole('combobox'));

    const disabledOption = await body.findByRole('option', {
      name: new RegExp(fixtures.mockRoles[0].installerRole.label),
    });
    await waitFor(() => expect(disabledOption).toHaveAttribute('aria-disabled', 'true'));
    await expect(disabledOption).toHaveTextContent(
      `${rolesAndPolicies.installerRoleOptionIncompatibleLead} 4.12.0.`
    );
  },
};

export const AcmConfiguration: Story = {
  render: (args) => <LoadedStoryWrapper {...args} />,
  args: {
    title: 'Create ROSA Cluster — ACM',
    resourceGenerator: storyAcmGenerator,
    product: 'acm',
    selectedSecret: {
      client_id: 'demo-service-account-client-id',
      client_secret: 'demo-service-account-client-secret',
    },
    wizardData: createMockRosaHcpWizardDataWithFetchLogging(),
    config: {
      hiddenSteps: [STEP_IDS.CLUSTER_WIDE_PROXY, STEP_IDS.CLUSTER_UPDATES],
      hiddenFields: [FIELD_NAME.NODES_COMPUTE],
    },
    enableAllWizardNavSteps: true,
    onSubmit: async (data: unknown) => {
      console.log('Wizard submitted with data:', data);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      alert('Cluster creation initiated successfully!');
    },
    onCancel: () => {
      console.log('Wizard cancelled');
      alert('Wizard cancelled');
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Opens Machine pool with the ACM configuration. Fixed compute node count, cluster-wide proxy, and cluster updates are hidden.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await openStoryStep(canvasElement, defaultRosaHcpWizardStrings.wizard.stepLabels.machinePools);
    await within(canvasElement).findByText(defaultRosaHcpWizardStrings.machinePools.intro);
  },
};

/**
 * Wizard with an OCM role error. Play opens the Roles & Policies step to show
 * the danger alert with the OCM error message.
 * When `ocmRoleError` is set, the "Missing user role" section is suppressed even if `userRoleError` is also set.
 */
export const RolesAlertOcmRoleError: Story = {
  args: {
    title: 'Create ROSA Cluster — OCM role error',
    resourceGenerator: storyAcmGenerator,
    onSubmit: onWizardSubmit,
    onCancel: onWizardCancel,
    enableAllWizardNavSteps: true,
    wizardData: createMockRosaHcpWizardData({
      roles: {
        data: fixtures.mockRoles,
        error: null,
        isFetching: false,
        ocmRoleError: 'OCM role is not linked to your organization',
        userRoleError: null,
        ocmRoleARN: null,
        fetch: async () => {},
      },
    }),
  },
  play: async ({ canvasElement }) => {
    await openStoryStep(
      canvasElement,
      defaultRosaHcpWizardStrings.wizard.stepLabels.rolesAndPolicies
    );
    await within(canvasElement).findByText('OCM role is not linked to your organization');
  },
};

/**
 * DEVS ONLY — same as Default, with all wizard nav steps enabled for engineering work.
 * Business-facing demos should use Default so visit and validation nav rules match production.
 */
export const DefaultAllNavStepsEnabled: Story = {
  name: 'DEVS ONLY - default all nav steps enabled',
  render: (args) => <DefaultStoryWrapper {...args} />,
  args: {
    ...Default.args,
    enableAllWizardNavSteps: true,
    title: 'Create ROSA Cluster — all nav steps enabled',
  },
};
