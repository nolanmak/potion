import { Link } from 'react-router-dom';
import type { CSSProperties } from 'react';

const wrap: CSSProperties = {
  maxWidth: 640,
  margin: '40px auto 0',
  textAlign: 'left',
};

const ctaRow: CSSProperties = {
  display: 'flex',
  gap: 12,
  marginTop: 24,
  flexWrap: 'wrap',
};

const cta: CSSProperties = {
  display: 'inline-block',
  padding: '10px 16px',
  borderRadius: 6,
  background: 'var(--accent-bg)',
  color: 'var(--accent)',
  textDecoration: 'none',
  border: '1px solid var(--accent-border)',
  fontSize: 14,
};

const lede: CSSProperties = {
  color: 'var(--text)',
  fontSize: 16,
  marginTop: 12,
};

export default function HomeRoute() {
  return (
    <section style={wrap}>
      <h1>Welcome to Potion</h1>
      <p style={lede}>
        Your team's documents, databases, and views, all in one place.
      </p>
      <div style={ctaRow}>
        <Link to="/d/new" style={cta}>
          Create your first page
        </Link>
        <Link to="/c/new" style={cta}>
          Create your first collection
        </Link>
      </div>
    </section>
  );
}
