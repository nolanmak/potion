import { useParams } from 'react-router-dom';
import type { CSSProperties } from 'react';

const wrap: CSSProperties = {
  maxWidth: 960,
  margin: '0 auto',
  textAlign: 'left',
};

const meta: CSSProperties = {
  fontSize: 13,
  color: 'var(--text)',
  marginTop: 8,
};

// Placeholder collection route. The views lane will replace
// the body with Table/Board/Gallery renderers reading from
// `View.config` for the collection id.
export default function CollectionRoute() {
  const { id } = useParams<{ id: string }>();

  return (
    <section style={wrap}>
      <h1>Collection</h1>
      <div style={meta}>Collection id: {id ?? 'unknown'}</div>
      <p style={{ marginTop: 24, color: 'var(--text)' }}>
        Table, Board, and Gallery views render here.
      </p>
    </section>
  );
}
