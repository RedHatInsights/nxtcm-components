export { LabelHelp as LabelHelpGallery } from './LabelHelp';

import { LabelHelp } from './LabelHelp';

export function EmptyLabelHelpGallery(): React.ReactElement {
  return (
    <div>
      <span data-testid="marker">form field</span>
      <LabelHelp id="lh-empty" />
    </div>
  );
}
