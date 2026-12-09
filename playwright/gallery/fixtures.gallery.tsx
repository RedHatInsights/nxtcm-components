import { useState } from 'react';

export interface StatefulGalleryProps {
  label?: string;
}

export function StatefulGallery({ label = 'Count' }: StatefulGalleryProps): React.ReactElement {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((value) => value + 1)}>
      {label}: {count}
    </button>
  );
}

export function CallbackGallery(): React.ReactElement {
  const [action, setAction] = useState('');
  return (
    <>
      <button type="button" onClick={() => setAction('browser-value')}>
        Invoke callback
      </button>
      <div hidden>
        <input data-testid="action" readOnly value={action} />
      </div>
    </>
  );
}

export const NonComponentExport = 'not a component';

export function ThrowingGallery(): never {
  throw new Error('intentional gallery render failure');
}
