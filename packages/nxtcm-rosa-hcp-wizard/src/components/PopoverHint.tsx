import React from 'react';

import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Popover, PopoverProps } from '@patternfly/react-core/dist/dynamic/components/Popover';
import ExclamationCircleIcon from '@patternfly/react-icons/dist/esm/icons/exclamation-circle-icon';
import OutlinedQuestionCircleIcon from '@patternfly/react-icons/dist/esm/icons/outlined-question-circle-icon';

import { useOptionalRosaHcpWizardStrings } from '../stringsProvider/RosaHcpWizardStringsContext';

import './PopoverHintWithTitle.css';

interface PopoverHintProps extends Omit<PopoverProps, 'bodyContent'> {
  hint?: React.ReactNode;
  title?: React.ReactNode;
  iconClassName?: string;
  buttonAriaLabel?: string;
  footer?: React.ReactNode;
  bodyContent?: React.ReactNode | ((hide: () => void) => React.ReactNode);
  isError?: boolean;
}

const PopoverHint = ({
  title,
  hint,
  iconClassName,
  footer,
  bodyContent,
  buttonAriaLabel,
  isError,
  ...popoverProps
}: PopoverHintProps): React.ReactElement => {
  const { controls } = useOptionalRosaHcpWizardStrings();
  return (
    <Popover
      headerContent={title}
      footerContent={footer}
      aria-label={controls.help}
      closeBtnAriaLabel={controls.close}
      bodyContent={bodyContent ?? hint}
      className="openshift"
      {...popoverProps}
    >
      <Button
        icon={
          <span className={iconClassName}>
            {isError ? (
              <ExclamationCircleIcon className="danger" />
            ) : (
              <OutlinedQuestionCircleIcon />
            )}
          </span>
        }
        className="popover-hint-button"
        aria-label={buttonAriaLabel || (isError ? controls.error : controls.moreInformation)}
        variant="plain"
        hasNoPadding
      />
    </Popover>
  );
};

export default PopoverHint;
