/**
 * Playwright CT mount target for footer step-validation tests.
 * Keep a single gallery export in this file (see Details.gallery / NumberInput.spec).
 */
import React, { useCallback, useMemo } from 'react';

import { Button, ButtonVariant } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Wizard, WizardStep } from '@patternfly/react-core/dist/dynamic/components/Wizard';
import { FormProvider, useForm } from 'react-hook-form';

import { withRosaCt } from '../components/WizFields/wizFieldCtSpecHelpers';
import { STEP_IDS } from '../constants';
import fixtures from '../ROSAHCPWizard.fixtures';
import { RosaHcpWizardValidationProvider } from '../rosaHcpWizardValidationContext';
import { Details } from '../Steps/BasicSetup/Details/Details';
import {
  mockAwsBillingAccounts,
  mockAwsInfrastructureAccounts,
  mockOpenShiftVersionsData,
  mockRegions,
  mockRoles,
} from '../Steps/BasicSetup/Details/Details.fixtures';
import { MachinePools } from '../Steps/BasicSetup/MachinePools/MachinePools';
import { Networking } from '../Steps/BasicSetup/Networking/Networking';
import { RolesAndPolicies } from '../Steps/BasicSetup/RolesAndPolicies/RolesAndPolicies';
import { ClusterUpdates } from '../Steps/OptionalSetup/ClusterUpdates/ClusterUpdates';
import { Encryption } from '../Steps/OptionalSetup/Encryption/Encryption';
import { Review } from '../Steps/Review/Review';
import {
  defaultRosaHcpWizardStrings,
  defaultRosaHcpWizardValidatorStrings,
} from '../stringsProvider/rosaHcpWizardStrings.defaults';
import {
  makeDefaultRosaHcpCtWizardData,
  makeMachineTypesResource,
  makeVpcListResource,
  WizardFieldMetaChangeEffectsRunner,
} from '../test/rosaHcpWizardCtSpecHelpers';
import {
  type AwsBillingAccountsResource,
  type AwsInfrastructureAccountsResource,
  type RegionsResource,
  type RolesResource,
  type ROSAHCPCluster,
  type VersionsResource,
} from '../types';
import { createClusterValidationResolver } from '../utilities/clusterValidationResolver';
import { createRosaHcpWizardFooter } from './RosaHcpWizardFooter';
import { FOOTER_CT_BASE_FORM_VALUES } from './rosaHcpWizardFooter.ctDefaults';
import { useRosaHcpWizardSubmit } from './useRosaHcpWizardSubmit';

export type RosaHcpWizardValidationMountProps = {
  defaultValues?: Partial<ROSAHCPCluster>;
  /** When provided, a real footer is wired so onSubmit receives the YAML string. */
  onSubmit?: (yamlString: string) => Promise<void>;
};

/** Minimal YAML stub returned by getYaml when onSubmit is wired in tests. */
const STUB_FORM_YAML = 'kind: ROSAControlPlane\nmetadata:\n  name: stub';
const noopSubmit = async (): Promise<void> => {};

function RosaHcpWizardSubmissionMount({
  children,
  onSubmit,
  getYaml,
}: {
  children: React.ReactNode;
  onSubmit: (yamlString: string) => Promise<void>;
  getYaml: () => string;
}): React.ReactElement {
  const { isSubmitting, submitWizard } = useRosaHcpWizardSubmit({ onSubmit, getYaml });
  const footer = useMemo(
    () => createRosaHcpWizardFooter(isSubmitting, submitWizard),
    [isSubmitting, submitWizard]
  );

  return (
    <Wizard height={720} footer={footer} isVisitRequired>
      {children}
    </Wizard>
  );
}

const RosaHcpWizardValidationMountComponent: React.FC<RosaHcpWizardValidationMountProps> = ({
  defaultValues = {},
  onSubmit,
}) => {
  const resolver = useMemo(
    () => createClusterValidationResolver(defaultRosaHcpWizardValidatorStrings),
    []
  );
  const getFormYaml = useCallback(() => STUB_FORM_YAML, []);
  const methods = useForm<ROSAHCPCluster>({
    defaultValues: { ...FOOTER_CT_BASE_FORM_VALUES, ...defaultValues },
    resolver,
    mode: 'onTouched',
  });

  const sl = defaultRosaHcpWizardStrings.wizard.stepLabels;

  const versionsProps = useMemo<VersionsResource>(
    () => ({
      data: mockOpenShiftVersionsData,
      isFetching: false,
      fetch: async () => {},
      error: null,
    }),
    []
  );

  const awsInfra = useMemo<AwsInfrastructureAccountsResource>(
    () => ({
      data: mockAwsInfrastructureAccounts,
      isFetching: false,
      fetch: async () => {},
      error: null,
    }),
    []
  );

  const awsBilling = useMemo<AwsBillingAccountsResource>(
    () => ({
      data: mockAwsBillingAccounts,
      isFetching: false,
      fetch: async () => {},
      error: null,
    }),
    []
  );

  const regionsProps = useMemo<RegionsResource>(
    () => ({
      data: mockRegions,
      isFetching: false,
      fetch: async (_awsAccount: string) => {},
      error: null,
    }),
    []
  );

  const rolesProps = useMemo<RolesResource>(
    () => ({
      data: mockRoles,
      isFetching: false,
      fetch: async (_awsAccount: string) => {},
      error: null,
      ocmRoleError: null,
      userRoleError: null,
      ocmRoleARN: null,
    }),
    []
  );

  const oidcProps = useMemo(
    () => ({
      data: fixtures.mockOicdConfig,
      error: null,
      isFetching: false,
      fetch: async () => {},
    }),
    []
  );

  const vpcListProps = useMemo(() => makeVpcListResource(), []);
  const machineTypesProps = useMemo(() => makeMachineTypesResource(), []);

  const wizardData = useMemo(
    () =>
      makeDefaultRosaHcpCtWizardData({
        awsInfrastructureAccounts: awsInfra,
        awsBillingAccounts: awsBilling,
        regions: regionsProps,
        versions: versionsProps,
        roles: rolesProps,
        oidcConfig: oidcProps,
        machineTypes: machineTypesProps,
        vpcList: vpcListProps,
      }),
    [
      awsBilling,
      awsInfra,
      machineTypesProps,
      oidcProps,
      regionsProps,
      rolesProps,
      versionsProps,
      vpcListProps,
    ]
  );

  return withRosaCt(
    <FormProvider {...methods}>
      <RosaHcpWizardValidationProvider>
        <WizardFieldMetaChangeEffectsRunner wizardData={wizardData} />
        <RosaHcpWizardSubmissionMount onSubmit={onSubmit ?? noopSubmit} getYaml={getFormYaml}>
          <WizardStep
            isExpandable
            name={sl.basicSetup}
            id={STEP_IDS.BASIC_SETUP}
            steps={[
              <WizardStep key={STEP_IDS.DETAILS} name={sl.details} id={STEP_IDS.DETAILS}>
                <Details
                  versions={versionsProps}
                  awsInfrastructureAccounts={awsInfra}
                  awsBillingAccounts={awsBilling}
                  regions={regionsProps}
                  roles={rolesProps}
                />
              </WizardStep>,
              <WizardStep
                key={STEP_IDS.ROLES_AND_POLICIES}
                name={sl.rolesAndPolicies}
                id={STEP_IDS.ROLES_AND_POLICIES}
              >
                <RolesAndPolicies roles={rolesProps} oidcConfig={oidcProps} />
              </WizardStep>,
              <WizardStep
                key={STEP_IDS.MACHINE_POOLS}
                name={sl.machinePools}
                id={STEP_IDS.MACHINE_POOLS}
              >
                <MachinePools vpcList={vpcListProps} machineTypes={machineTypesProps} />
              </WizardStep>,
              <WizardStep name={sl.networking} id={STEP_IDS.NETWORKING} key={STEP_IDS.NETWORKING}>
                <Networking vpcList={vpcListProps} />
              </WizardStep>,
            ]}
          />
          <WizardStep
            isExpandable
            name={sl.additionalSetup}
            id={STEP_IDS.OPTIONAL_SETUP}
            steps={[
              <WizardStep
                key={STEP_IDS.ENCRYPTION}
                name={sl.encryptionOptional}
                id={STEP_IDS.ENCRYPTION}
              >
                <Encryption />
              </WizardStep>,
              <WizardStep
                key={STEP_IDS.CLUSTER_UPDATES}
                name={sl.clusterUpdatesOptional}
                id={STEP_IDS.CLUSTER_UPDATES}
              >
                <ClusterUpdates />
              </WizardStep>,
            ]}
          />
          <WizardStep name={sl.review} id={STEP_IDS.REVIEW} key={STEP_IDS.REVIEW}>
            <Review vpcList={vpcListProps} />
          </WizardStep>
        </RosaHcpWizardSubmissionMount>
      </RosaHcpWizardValidationProvider>
    </FormProvider>
  );
};

type BrowserProps = NonNullable<React.ComponentProps<typeof RosaHcpWizardValidationMountComponent>>;

export type RosaHcpWizardValidationMountGalleryProps = Omit<BrowserProps, 'onSubmit'> & {
  onSubmit?: boolean;
  /** Keep onSubmit pending until the gallery's completion button is clicked. */
  holdSubmit?: boolean;
};

export function RosaHcpWizardValidationMount(
  props: RosaHcpWizardValidationMountGalleryProps
): React.ReactElement {
  const [onSubmitCalls, setOnSubmitCalls] = React.useState<
    Parameters<NonNullable<BrowserProps['onSubmit']>>[]
  >([]);
  const [finishSubmission, setFinishSubmission] = React.useState<(() => void) | null>(null);
  const browserProps = React.useMemo<BrowserProps>(
    () => ({
      defaultValues: props.defaultValues,
      onSubmit: props.onSubmit
        ? (...args) => {
            setOnSubmitCalls((calls) => [...calls, args]);
            if (props.holdSubmit) {
              return new Promise<void>((resolve) => setFinishSubmission(() => resolve));
            }
            return Promise.resolve();
          }
        : undefined,
    }),
    [props]
  );
  return (
    <>
      <RosaHcpWizardValidationMountComponent {...browserProps} />
      {finishSubmission && (
        <Button
          variant={ButtonVariant.secondary}
          onClick={() => {
            finishSubmission();
            setFinishSubmission(null);
          }}
        >
          Finish submission
        </Button>
      )}
      <div hidden>
        <input data-testid="onSubmit-calls" readOnly value={JSON.stringify(onSubmitCalls)} />
        <input data-testid="onSubmit-count" readOnly value={String(onSubmitCalls.length)} />
      </div>
    </>
  );
}
