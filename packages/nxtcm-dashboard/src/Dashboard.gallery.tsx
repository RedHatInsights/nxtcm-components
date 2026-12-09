import React from 'react';

import { Dashboard } from './Dashboard';
import { dashboardFixtureProps } from './Dashboard.fixtures';

export function DashboardGallery(): React.ReactElement {
  return <Dashboard {...dashboardFixtureProps} />;
}
