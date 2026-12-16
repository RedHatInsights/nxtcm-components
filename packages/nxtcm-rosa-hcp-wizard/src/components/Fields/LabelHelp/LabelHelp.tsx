import { type ComponentProps, type ReactElement, type ReactNode, useRef } from 'react';

import { Button, ButtonVariant } from '@patternfly/react-core/dist/dynamic/components/Button';
import { FormGroupLabelHelp } from '@patternfly/react-core/dist/dynamic/components/Form';
import { Popover } from '@patternfly/react-core/dist/dynamic/components/Popover';
import HelpIcon from '@patternfly/react-icons/dist/esm/icons/help-icon';

import { useOptionalRosaHcpWizardStrings } from '../../../stringsProvider/RosaHcpWizardStringsContext';

type PopoverComponentProps = ComponentProps<typeof Popover>;

export interface LabelHelpProps extends Omit<
  PopoverComponentProps,
  'headerContent' | 'bodyContent' | 'children'
> {
  id: string;
  labelHelp?: ReactNode;
  labelHelpTitle?: string;
  moreInfo?: string;
  useButton?: boolean;
}

export function LabelHelp(props: LabelHelpProps): ReactElement | null {
  const { controls } = useOptionalRosaHcpWizardStrings();
  const {
    moreInfo = controls.moreInfo,
    id,
    labelHelp,
    labelHelpTitle,
    useButton,
    maxWidth,
    ...popoverRest
  } = props;
  const labelHelpRef = useRef(null);
  return labelHelp ? (
    <Popover
      aria-label={controls.help}
      closeBtnAriaLabel={controls.close}
      {...popoverRest}
      triggerRef={labelHelpRef}
      id={`${id}-label-help-popover`}
      headerContent={labelHelpTitle}
      bodyContent={labelHelp}
      maxWidth={maxWidth}
    >
      {useButton ? (
        <Button
          variant={ButtonVariant.plain}
          hasNoPadding
          isInline
          id={`${id}-label-help-button`}
          aria-label={moreInfo}
          className="pf-v6-c-form__group-label-help"
          icon={<HelpIcon />}
          ref={labelHelpRef}
        />
      ) : (
        <FormGroupLabelHelp ref={labelHelpRef} aria-label={moreInfo} />
      )}
    </Popover>
  ) : null;
}
