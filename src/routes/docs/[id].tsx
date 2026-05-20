import { useParams } from 'react-router-dom';
import type { CSSProperties } from 'react';

const wrap: CSSProperties = {
  maxWidth: 720,
  margin: '0 auto',
  textAlign: 'left',
};

const meta: CSSProperties = {
  fontSize: 13,
  color: 'var(--text)',
  marginTop: 8,
};

// Placeholder doc route. The editor lane will replace the body
// with the Plate/Yjs editor mounted on the page id from params.
export default function DocRoute() {
  const { id } = useParams<{ id: string }>();

  return (
    <article style={wrap}>
      <h1>Untitled</h1>
      <div style={meta}>Document id: {id ?? 'unknown'}</div>
      <p style={{ marginTop: 24, color: 'var(--text)' }}>
        Editor goes here. Start typing to add blocks.
      </p>
    </article>
  );
}
