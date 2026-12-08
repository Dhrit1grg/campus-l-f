import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { Button, Card } from '../components/ui/index.js';

const PALETTE = [
  { token: '--bg', label: 'Page background', light: '#FAF8F4', dark: '#12110E' },
  { token: '--surface', label: 'Surface', light: '#FFFFFF', dark: '#1B1A16' },
  { token: '--surface-2', label: 'Surface 2', light: '#F3F0E9', dark: '#24221D' },
  { token: '--border', label: 'Border', light: '#E4DFD4', dark: '#34312A' },
  { token: '--border-strong', label: 'Border strong', light: '#CFC8B8', dark: '#4A463D' },
  { token: '--text', label: 'Primary ink', light: '#1C1B18', dark: '#F3F0E9' },
  { token: '--text-2', label: 'Secondary text', light: '#57534A', dark: '#B9B3A4' },
  { token: '--text-3', label: 'Muted text', light: '#8A8475', dark: '#8A8475' },
  { token: '--brand', label: 'Marigold brand', light: '#F2A900', dark: '#FFC233' },
  { token: '--brand-tint', label: 'Marigold tint', light: '#FFF3D1', dark: '#3A2E0C' },
  { token: '--focus', label: 'Focus ring', light: '#B45309', dark: '#FFC233' },
  { token: '--link', label: 'Forest link', light: '#1F6F50', dark: '#5FCB9C' },
  { token: '--lost', label: 'Lost (terracotta)', light: '#C2492F', dark: '#F0795F' },
  { token: '--lost-tint', label: 'Lost tint', light: '#FBE7E1', dark: '#3B1B14' },
  { token: '--found', label: 'Found (forest)', light: '#1E7A57', dark: '#4CC38F' },
  { token: '--found-tint', label: 'Found tint', light: '#E1F2EA', dark: '#13291F' },
  { token: '--success', label: 'Success', light: '#2F7D32', dark: '#4CC38F' },
  { token: '--warning', label: 'Warning', light: '#B7791F', dark: '#FFC233' },
  { token: '--danger', label: 'Danger', light: '#B3261E', dark: '#F0795F' }
];

const TYPE_SPECIMEN = [
  {
    name: 'Display',
    meta: 'Bricolage Grotesque · 56/60 · 700 · -0.02em',
    style: {
      fontFamily: 'var(--font-display)',
      fontSize: 'clamp(2.375rem, 4vw, 3.5rem)',
      lineHeight: 1.07,
      fontWeight: 700,
      letterSpacing: '-0.02em'
    },
    sample: "Lost something? Let's find it."
  },
  {
    name: 'H1',
    meta: 'Bricolage Grotesque · 36/42 · 700 · -0.015em',
    style: {
      fontFamily: 'var(--font-display)',
      fontSize: '2.25rem',
      lineHeight: 1.16,
      fontWeight: 700,
      letterSpacing: '-0.015em'
    },
    sample: 'Every lost thing deserves a way home.'
  },
  {
    name: 'H2',
    meta: 'Bricolage Grotesque · 28/34 · 600 · -0.01em',
    style: {
      fontFamily: 'var(--font-display)',
      fontSize: '1.75rem',
      lineHeight: 1.21,
      fontWeight: 600,
      letterSpacing: '-0.01em'
    },
    sample: 'Recently found on campus'
  },
  {
    name: 'H3',
    meta: 'Bricolage Grotesque · 20/28 · 600 · -0.005em',
    style: {
      fontFamily: 'var(--font-display)',
      fontSize: '1.25rem',
      lineHeight: 1.4,
      fontWeight: 600,
      letterSpacing: '-0.005em'
    },
    sample: 'Black HP laptop backpack with sticker'
  },
  {
    name: 'Body L',
    meta: 'DM Sans · 18/28 · 400',
    style: { fontFamily: 'var(--font-sans)', fontSize: '1.125rem', lineHeight: 1.55, fontWeight: 400 },
    sample: 'Report lost or found items in under 60 seconds and get matched automatically.'
  },
  {
    name: 'Body',
    meta: 'DM Sans · 16/24 · 400',
    style: { fontFamily: 'var(--font-sans)', fontSize: '1rem', lineHeight: 1.5, fontWeight: 400 },
    sample: 'Warm paper neutrals, deep ink, forest green, terracotta, and marigold.'
  },
  {
    name: 'Small',
    meta: 'DM Sans · 14/20 · 500',
    style: { fontFamily: 'var(--font-sans)', fontSize: '0.875rem', lineHeight: 1.43, fontWeight: 500 },
    sample: 'Library · 2nd floor reading table · 2 hours ago'
  },
  {
    name: 'Caption / Overline',
    meta: 'DM Sans · 12/16 · 600 · +0.06em',
    style: {
      fontFamily: 'var(--font-sans)',
      fontSize: '0.75rem',
      lineHeight: 1.33,
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase'
    },
    sample: 'CAMPUS LOST & FOUND'
  },
  {
    name: 'Code / Handover',
    meta: 'JetBrains Mono · 15/20 · 500 · +0.04em',
    style: {
      fontFamily: 'var(--font-mono)',
      fontSize: '0.9375rem',
      lineHeight: 1.33,
      fontWeight: 500,
      letterSpacing: '0.04em'
    },
    sample: 'SEC-104 · 482910'
  }
];

function SwatchGrid({ themeName }) {
  return (
    <div
      data-theme={themeName}
      style={{
        background: 'var(--bg)',
        color: 'var(--text)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-6)'
      }}
    >
      <div className="stack-md">
        <div className="row-between">
          <h3 style={{ textTransform: 'capitalize' }}>{themeName} theme</h3>
          <span className="font-mono text-xs text-subtle">data-theme="{themeName}"</span>
        </div>
        <div
          style={{
            display: 'grid',
            gap: 'var(--space-3)',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))'
          }}
        >
          {PALETTE.map(item => {
            const hex = themeName === 'dark' ? item.dark : item.light;
            return (
              <div
                key={item.token}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-2)'
                }}
              >
                <div
                  style={{
                    height: 44,
                    borderRadius: 'var(--radius-sm)',
                    background: `var(${item.token})`,
                    border: '1px solid var(--border)'
                  }}
                />
                <div className="stack-xs" style={{ marginTop: 'var(--space-2)' }}>
                  <strong className="text-xs">{item.label}</strong>
                  <span className="font-mono text-xs text-subtle">
                    {item.token} · {hex}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function DevUiPage() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <div className="container-max stack-lg" style={{ padding: 'var(--space-6)' }}>
      <div className="row-between row-wrap">
        <div className="stack-xs">
          <span
            className="text-xs"
            style={{ fontWeight: 600, letterSpacing: '0.06em', color: 'var(--text-3)' }}
          >
            U1 · FOUNDATIONS
          </span>
          <h1>Findly Design System — Paper &amp; Ink</h1>
          <p className="text-muted">
            Self-hosted Bricolage Grotesque, DM Sans, and JetBrains Mono. Zero blue, indigo, or
            purple.
          </p>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {resolvedTheme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
          Toggle {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </div>

      <section className="stack-md">
        <h2>Color palette (Light &amp; Dark)</h2>
        <div className="stack-md">
          <SwatchGrid themeName="light" />
          <SwatchGrid themeName="dark" />
        </div>
      </section>

      <Card>
        <div className="stack-md">
          <h2>Typography specimen</h2>
          <div className="stack-md">
            {TYPE_SPECIMEN.map(row => (
              <div
                key={row.name}
                style={{
                  paddingBottom: 'var(--space-4)',
                  borderBottom: '1px solid var(--border)'
                }}
              >
                <div className="row-between row-wrap" style={{ marginBottom: 'var(--space-1)' }}>
                  <strong className="text-sm">{row.name}</strong>
                  <span className="font-mono text-xs text-subtle">{row.meta}</span>
                </div>
                <div style={row.style}>{row.sample}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
