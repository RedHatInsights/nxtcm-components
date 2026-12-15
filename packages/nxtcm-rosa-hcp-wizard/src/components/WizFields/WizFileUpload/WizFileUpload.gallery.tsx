import {
  WIZ_FILE_UPLOAD_CONTROL_BODY_STATUS,
  WIZ_FILE_UPLOAD_DOC_CLEAR_STATUS,
  WIZ_FILE_UPLOAD_EXPLICIT_HELPER,
  WIZ_FILE_UPLOAD_EXPLICIT_LABEL,
  WIZ_FILE_UPLOAD_NESTED_FIELD_LABEL,
  WIZ_FILE_UPLOAD_NESTED_MANIFEST_STATUS,
  WIZ_FILE_UPLOAD_SUBMIT_ERROR,
  WIZ_FILE_UPLOAD_VALUE_STATUS_LABEL,
  WIZ_FILE_UPLOAD_YUP_META_HELPER,
  WIZ_FILE_UPLOAD_YUP_META_LABEL,
} from './WizFileUpload.gallery-data';
export {
  WIZ_FILE_UPLOAD_CONTROL_BODY_STATUS,
  WIZ_FILE_UPLOAD_DOC_CLEAR_STATUS,
  WIZ_FILE_UPLOAD_NESTED_FIELD_LABEL,
  WIZ_FILE_UPLOAD_NESTED_MANIFEST_STATUS,
  WIZ_FILE_UPLOAD_SUBMIT_ERROR,
  WIZ_FILE_UPLOAD_YUP_META_HELPER,
  WIZ_FILE_UPLOAD_YUP_META_LABEL,
  WIZ_FILE_UPLOAD_VALUE_STATUS_LABEL,
  WIZ_FILE_UPLOAD_EXPLICIT_HELPER,
  WIZ_FILE_UPLOAD_EXPLICIT_LABEL,
} from './WizFileUpload.gallery-data';
import React from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Form } from '@patternfly/react-core/dist/dynamic/components/Form';
import { FormProvider, useForm } from 'react-hook-form';
import * as yup from 'yup';

import { defaultRosaHcpWizardValidatorStrings } from '../../../stringsProvider/rosaHcpWizardStrings.defaults';
import { buildClusterValidationSchemaContext } from '../../../utilities/buildClusterValidationSchemaContext';
import { additionalTrustBundleSchema } from '../../../yupSchemas/clusterWideProxyFields';
import {
  withRosaCt,
  wizCtSubmitValidationPreview,
  WizCtWatchStatus,
} from '../wizFieldCtSpecHelpers';
import { WizFileUpload } from './WizFileUpload';

type ExplicitFormValues = { pullSecret: string };

type TrustBundleFormValues = { additional_trust_bundle?: string };
const trustBundleSchema: yup.ObjectSchema<TrustBundleFormValues> = yup.object({
  additional_trust_bundle: additionalTrustBundleSchema,
});

/** ClusterWideProxy uses an optional trust bundle with PEM-content validation. */
export function WizFileUploadTrustBundleHarness() {
  const methods = useForm<TrustBundleFormValues>({
    resolver: yupResolver(trustBundleSchema),
    context: buildClusterValidationSchemaContext({}, defaultRosaHcpWizardValidatorStrings),
    defaultValues: { additional_trust_bundle: '' },
    mode: 'onTouched',
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form onSubmit={wizCtSubmitValidationPreview(methods)}>
        <WizFileUpload<TrustBundleFormValues>
          name="additional_trust_bundle"
          schema={trustBundleSchema}
        />
        <Button type="submit">Submit</Button>
      </Form>
    </FormProvider>
  );
}

export function WizFileUploadExplicitHarness() {
  const methods = useForm<ExplicitFormValues>({
    defaultValues: { pullSecret: '' },
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form>
        <WizFileUpload<ExplicitFormValues>
          name="pullSecret"
          id="wiz-fileupload-ct-explicit"
          label={WIZ_FILE_UPLOAD_EXPLICIT_LABEL}
          helperText={WIZ_FILE_UPLOAD_EXPLICIT_HELPER}
        />
        <WizCtWatchStatus
          control={methods.control}
          name="pullSecret"
          ariaLabel={WIZ_FILE_UPLOAD_VALUE_STATUS_LABEL}
          format={(v) => ((v as string) === '' ? '(empty)' : String(v))}
        />
      </Form>
    </FormProvider>
  );
}

const yupMetaSchema = yup.object({
  pullSecret: yup.string().meta({
    id: 'wiz-fileupload-ct-yup-meta',
    label: WIZ_FILE_UPLOAD_YUP_META_LABEL,
    helperText: WIZ_FILE_UPLOAD_YUP_META_HELPER,
  }),
});

type YupMetaFormValues = yup.InferType<typeof yupMetaSchema>;

export function WizFileUploadYupMetaHarness() {
  const methods = useForm<YupMetaFormValues>({
    defaultValues: { pullSecret: '' },
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form>
        <WizFileUpload<YupMetaFormValues> name="pullSecret" schema={yupMetaSchema} />
      </Form>
    </FormProvider>
  );
}

type SubmitValidationFormValues = { pullSecret: string };

const submitValidationSchema: yup.ObjectSchema<SubmitValidationFormValues> = yup.object({
  pullSecret: yup
    .string()
    .trim()
    .min(1, WIZ_FILE_UPLOAD_SUBMIT_ERROR)
    .required(WIZ_FILE_UPLOAD_SUBMIT_ERROR),
});

export function WizFileUploadSubmitValidationHarness() {
  const methods = useForm<SubmitValidationFormValues>({
    resolver: yupResolver(submitValidationSchema),
    defaultValues: { pullSecret: '' },
    mode: 'onSubmit',
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form onSubmit={wizCtSubmitValidationPreview(methods)}>
        <WizFileUpload<SubmitValidationFormValues>
          name="pullSecret"
          schema={submitValidationSchema}
        />
        <Button type="submit">Submit</Button>
      </Form>
    </FormProvider>
  );
}

type NestedBundleFormValues = {
  bundle: {
    manifest: string;
  };
};

export function WizFileUploadNestedFallbackHarness() {
  const methods = useForm<NestedBundleFormValues>({
    defaultValues: { bundle: { manifest: '' } },
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form>
        <WizFileUpload<NestedBundleFormValues>
          name="bundle.manifest"
          label={WIZ_FILE_UPLOAD_NESTED_FIELD_LABEL}
        />
        <WizCtWatchStatus
          control={methods.control}
          name="bundle.manifest"
          ariaLabel={WIZ_FILE_UPLOAD_NESTED_MANIFEST_STATUS}
          format={(v) => ((v as string) === '' ? '(empty)' : String(v))}
        />
      </Form>
    </FormProvider>
  );
}

export function WizFileUploadClearViaButtonHarness() {
  const methods = useForm<{ docUpload: string }>({
    defaultValues: { docUpload: '' },
  });

  return withRosaCt(
    <FormProvider {...methods}>
      <Form>
        <WizFileUpload<{ docUpload: string }>
          name="docUpload"
          label="Document clear resets form state"
        />
        <WizCtWatchStatus
          control={methods.control}
          name="docUpload"
          ariaLabel={WIZ_FILE_UPLOAD_DOC_CLEAR_STATUS}
          format={(v) => ((v as string) === '' ? '(empty)' : String(v))}
        />
      </Form>
    </FormProvider>
  );
}

type ControlManifestBodyValues = { bodyText: string };

export function WizFileUploadExplicitControlOnlyHarness() {
  const methods = useForm<ControlManifestBodyValues>({
    defaultValues: { bodyText: '' },
  });

  return withRosaCt(
    <>
      <WizFileUpload<ControlManifestBodyValues>
        control={methods.control}
        name="bodyText"
        label="Uploaded body strictly via control"
      />
      <WizCtWatchStatus
        control={methods.control}
        name="bodyText"
        ariaLabel={WIZ_FILE_UPLOAD_CONTROL_BODY_STATUS}
        format={(v) => ((v as string) === '' ? '(empty)' : String(v))}
      />
    </>
  );
}
