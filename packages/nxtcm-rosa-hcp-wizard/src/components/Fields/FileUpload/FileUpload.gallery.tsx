import {
  FILE_UPLOAD_HARNESS_HELPER_TEXT,
  FILE_UPLOAD_HARNESS_LABEL,
} from './FileUpload.gallery-data';
export {
  FILE_UPLOAD_HARNESS_HELPER_TEXT,
  FILE_UPLOAD_HARNESS_LABEL,
} from './FileUpload.gallery-data';
import React, { useState } from 'react';

import { Form } from '@patternfly/react-core/dist/dynamic/components/Form';
import { type DropEvent } from '@patternfly/react-core/dist/dynamic/helpers/typeUtils';

import { FileUpload } from './FileUpload';

export interface FileUploadHarnessProps {
  /** shows validation feedback */
  isError?: boolean;
  /** validation feedback */
  errorMessage?: string;
}

export function FileUploadHarness(fieldProps: FileUploadHarnessProps = {}): React.ReactElement {
  const [value, setValue] = useState('');
  const [filename, setFilename] = useState('');
  return (
    <Form>
      <FileUpload
        id="ct-file"
        label={FILE_UPLOAD_HARNESS_LABEL}
        helperText={FILE_UPLOAD_HARNESS_HELPER_TEXT}
        filename={filename}
        value={value}
        {...fieldProps}
        onFileInputChange={(_e: DropEvent, file: File) => {
          setFilename(file.name);
        }}
        onDataChange={(_e: DropEvent, data: string) => setValue(data)}
        onClearClick={() => {
          setValue('');
          setFilename('');
        }}
      />
    </Form>
  );
}
