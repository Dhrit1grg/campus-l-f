import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import AuthPage from '../src/pages/AuthPage.jsx';
import LandingPage from '../src/pages/LandingPage.jsx';
import DevUiPage from '../src/pages/DevUiPage.jsx';
import ReportPage from '../src/pages/ReportPage.jsx';

function renderWithProviders(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ThemeProvider>
          <ToastProvider>{ui}</ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Client component tests', () => {
  it('renders the Landing page', () => {
    renderWithProviders(<LandingPage />);
    expect(
      screen.getByRole('heading', { name: /lost something\? let's find it\./i })
    ).toBeInTheDocument();
  });

  it('renders the AuthPage sign-in screen', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Please sign in.' } })
    });

    renderWithProviders(
      <AuthProvider>
        <AuthPage />
      </AuthProvider>
    );

    expect(
      screen.getByRole('heading', { level: 2, name: /welcome back/i })
    ).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('renders the /dev/ui design system showcase', () => {
    renderWithProviders(<DevUiPage />);
    expect(screen.getByRole('heading', { name: /findly design system/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /typography specimen/i })).toBeInTheDocument();
  });

  it('renders the 4-step ReportPage wizard', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ zones: [], categories: [], colors: [], matches: [] })
    });

    renderWithProviders(<ReportPage />);
    expect(screen.getByRole('heading', { name: /report an item/i })).toBeInTheDocument();
    expect(screen.getByText(/i lost something/i)).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
