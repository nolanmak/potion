import { Link, Outlet } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { toast } from '@/lib/toast';

// Notion-style two-pane shell. Real workspace tree + page list
// will replace the placeholders once the team/onboarding epics
// land. This file is intentionally layout-only -- no data
// fetching, no auth gating.

const shell: CSSProperties = {
  display: 'flex',
  minHeight: '100svh',
  fontFamily: 'var(--sans)',
};

const sidebar: CSSProperties = {
  width: 240,
  flex: '0 0 240px',
  borderRight: '1px solid var(--border)',
  background: 'var(--social-bg)',
  padding: '16px 12px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  boxSizing: 'border-box',
};

const main: CSSProperties = {
  flex: 1,
  padding: '32px 40px',
  boxSizing: 'border-box',
  overflowY: 'auto',
};

const logo: CSSProperties = {
  fontFamily: 'var(--heading)',
  fontSize: 20,
  fontWeight: 600,
  color: 'var(--text-h)',
  letterSpacing: '-0.5px',
  margin: 0,
};

const workspaceSwitcher: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 8px',
  borderRadius: 6,
  background: 'var(--code-bg)',
  fontSize: 13,
  color: 'var(--text-h)',
  cursor: 'default',
};

const newPageBtn: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'transparent',
  color: 'var(--text-h)',
  font: 'inherit',
  fontSize: 13,
  cursor: 'pointer',
  textAlign: 'left',
};

const sectionLabel: CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--text)',
  margin: '12px 0 4px',
  padding: '0 8px',
};

const placeholderItem: CSSProperties = {
  fontSize: 13,
  color: 'var(--text)',
  padding: '4px 8px',
};

const linkStyle: CSSProperties = {
  color: 'var(--text-h)',
  textDecoration: 'none',
  fontSize: 13,
  padding: '4px 8px',
  borderRadius: 4,
  display: 'block',
};

export default function RootLayout() {
  const handleNewPage = () => {
    // Real "create page" flow is owned by the editor lane.
    // Placeholder: just notify so the button is visibly wired.
    toast('New page coming soon — wire me up in #18');
  };

  return (
    <div style={shell}>
      <aside style={sidebar} aria-label="Workspace sidebar">
        <h1 style={logo}>Potion</h1>

        <div style={workspaceSwitcher} title="Workspace switcher (placeholder)">
          <span aria-hidden>{'●'}</span>
          <span>My Workspace</span>
        </div>

        <button type="button" style={newPageBtn} onClick={handleNewPage}>
          <span aria-hidden>+</span>
          <span>New page</span>
        </button>

        <div style={sectionLabel}>Pages</div>
        <Link to="/" style={linkStyle}>
          Home
        </Link>
        <div style={placeholderItem}>Pages will go here</div>

        <div style={sectionLabel}>Collections</div>
        <div style={placeholderItem}>Collections will go here</div>
      </aside>

      <main style={main}>
        <Outlet />
      </main>

      <Toaster />
    </div>
  );
}
