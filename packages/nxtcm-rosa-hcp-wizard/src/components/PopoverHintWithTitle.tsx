import React from 'react';

import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Popover, PopoverProps } from '@patternfly/react-core/dist/dynamic/components/Popover';
import ExclamationCircleIcon from '@patternfly/react-icons/dist/esm/icons/exclamation-circle-icon';
import OutlinedQuestionCircleIcon from '@patternfly/react-icons/dist/esm/icons/outlined-question-circle-icon';

import { useOptionalRosaHcpWizardStrings } from '../stringsProvider/RosaHcpWizardStringsContext';

import './PopoverHintWithTitle.css';

interface PopoverHintProps extends Omit<PopoverProps, 'bodyContent'> {
  title: string;
  footer?: React.ReactNode;
  bodyContent?: React.ReactNode | ((hide: () => void) => React.ReactNode);
  isErrorHint?: boolean;
  displayHintIcon?: boolean;
}

const PopoverHintWithTitle = ({
  title,
  bodyContent,
  footer,
  isErrorHint,
  displayHintIcon,
  maxWidth = '25rem',
  ...popoverProps
}: PopoverHintProps): React.ReactElement => {
  const { controls } = useOptionalRosaHcpWizardStrings();
  return (
    <div className="popover-with-title-div">
      <span>
        <Popover
          aria-label={controls.help}
          closeBtnAriaLabel={controls.close}
          {...popoverProps}
          bodyContent={bodyContent}
          footerContent={footer}
          maxWidth={maxWidth}
        >
          <Button
            icon={
              <span className="popover-with-title-span">
                {isErrorHint ? (
                  <ExclamationCircleIcon className="status-icon danger" />
                ) : (
                  !displayHintIcon && <OutlinedQuestionCircleIcon />
                )}
                {` ${title}`}
              </span>
            }
            className="popover-with-title-button"
            aria-label={controls.moreInformationOn(title)}
            variant="link"
            isInline
            hasNoPadding
          />
        </Popover>
      </span>
    </div>
  );
};

export default PopoverHintWithTitle;
