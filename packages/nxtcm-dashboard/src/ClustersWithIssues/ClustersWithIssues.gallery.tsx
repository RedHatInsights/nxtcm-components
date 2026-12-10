import React from 'react';

import {
  ClustersWithIssues,
  ClustersWithIssues as ClustersWithIssuesGalleryComponent,
  ClustersWithIssuesProps,
} from './ClustersWithIssues';

// playwright CT can't serialize functions across process boundaries,
// so this wrapper defines callbacks in the browser context
export const ClustersWithIssuesWithConsoleLink: React.FC<{
  data: ClustersWithIssuesProps['data'];
}> = ({ data }) => <ClustersWithIssues data={data} onOpenConsole={() => {}} />;

type BrowserProps = NonNullable<React.ComponentProps<typeof ClustersWithIssuesGalleryComponent>>;

export type ClustersWithIssuesGalleryProps = Omit<BrowserProps, 'onClusterClick'> & {
  onClusterClick?: boolean;
};

export function ClustersWithIssuesGallery(
  props: ClustersWithIssuesGalleryProps
): React.ReactElement {
  const [onClusterClickCalls, setOnClusterClickCalls] = React.useState<
    Parameters<NonNullable<BrowserProps['onClusterClick']>>[]
  >([]);
  const browserProps = React.useMemo<BrowserProps>(
    () => ({
      ...props,
      onClusterClick: props.onClusterClick
        ? (...args) => {
            setOnClusterClickCalls((calls) => [...calls, args]);
          }
        : undefined,
    }),
    [props]
  );
  return (
    <>
      <ClustersWithIssuesGalleryComponent {...browserProps} />
      <div hidden>
        <input
          data-testid="onClusterClick-calls"
          readOnly
          value={JSON.stringify(onClusterClickCalls)}
        />
        <input
          data-testid="onClusterClick-count"
          readOnly
          value={String(onClusterClickCalls.length)}
        />
      </div>
    </>
  );
}
