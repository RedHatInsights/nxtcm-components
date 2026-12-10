export { HelperText as HelperTextGallery } from './HelperText';

import { HelperText } from './HelperText';

export function EmptyHelperTextGallery(): React.ReactElement {
  return (
    <div>
      <span data-testid="anchor">above</span>
      <HelperText id="f3" />
    </div>
  );
}
