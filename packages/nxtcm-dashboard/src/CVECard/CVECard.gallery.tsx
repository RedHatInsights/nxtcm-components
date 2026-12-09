import React from 'react';

import { CVECard as CVECardGalleryComponent } from './CVECard';

type BrowserProps = NonNullable<React.ComponentProps<typeof CVECardGalleryComponent>>;

export type CVECardGalleryProps = Omit<BrowserProps, 'cveData'> & {
  cveData?: (Omit<NonNullable<BrowserProps['cveData']>[number], 'onViewClick'> & {
    onViewClick?: boolean;
  })[];
};

export function CVECardGallery(props: CVECardGalleryProps): React.ReactElement {
  const [onViewClickCalls, setOnViewClickCalls] = React.useState<
    Parameters<NonNullable<NonNullable<BrowserProps['cveData']>[number]['onViewClick']>>[]
  >([]);
  const browserProps = React.useMemo<BrowserProps>(
    () => ({
      ...props,
      cveData: props.cveData?.map((item) => ({
        ...item,
        onViewClick: item.onViewClick
          ? () => {
              setOnViewClickCalls((calls) => [...calls, []]);
            }
          : undefined,
      })),
    }),
    [props]
  );
  return (
    <>
      <CVECardGalleryComponent {...browserProps} />
      <div hidden>
        <input data-testid="onViewClick-calls" readOnly value={JSON.stringify(onViewClickCalls)} />
        <input data-testid="onViewClick-count" readOnly value={String(onViewClickCalls.length)} />
      </div>
    </>
  );
}
