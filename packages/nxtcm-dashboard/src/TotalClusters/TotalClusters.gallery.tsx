import React from 'react';

import { TotalClusters as TotalClustersGalleryComponent } from './TotalClusters';

type BrowserProps = NonNullable<React.ComponentProps<typeof TotalClustersGalleryComponent>>;

export type TotalClustersGalleryProps = Omit<BrowserProps, 'onViewMore'> & {
  onViewMore?: boolean;
};

export function TotalClustersGallery(props: TotalClustersGalleryProps): React.ReactElement {
  const [onViewMoreCalls, setOnViewMoreCalls] = React.useState<
    Parameters<NonNullable<BrowserProps['onViewMore']>>[]
  >([]);
  const browserProps = React.useMemo<BrowserProps>(
    () => ({
      ...props,
      onViewMore: props.onViewMore
        ? () => {
            setOnViewMoreCalls((calls) => [...calls, []]);
          }
        : undefined,
    }),
    [props]
  );
  return (
    <>
      <TotalClustersGalleryComponent {...browserProps} />
      <div hidden>
        <input data-testid="onViewMore-calls" readOnly value={JSON.stringify(onViewMoreCalls)} />
        <input data-testid="onViewMore-count" readOnly value={String(onViewMoreCalls.length)} />
      </div>
    </>
  );
}
