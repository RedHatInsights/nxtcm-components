/** Renders named documentation links for component tests. */
import React from 'react';

import { docsLinks } from './rawLinks';

export const DocsLinksMount: React.FC = () => (
  <ul>
    {Object.entries(docsLinks).map(([key, url]) => (
      <li key={key}>
        <a href={url}>{key.replaceAll('_', ' ')}</a>
      </li>
    ))}
  </ul>
);
