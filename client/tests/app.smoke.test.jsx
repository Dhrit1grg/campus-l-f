import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import AuthScreen from '../src/components/AuthScreen.jsx';
import DevUiPage from '../src/pages/DevUiPage.jsx';

describe('Client Phase 2 smoke tests', () => {
  it('renders the sign-in screen', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Please sign in.' } })
    });

    render(
      <AuthProvider>
        <AuthScreen />
      </AuthProvider>
    );

    expect(
      screen.getByRole('heading', { level: 2, name: /sign in to findly/i })
    ).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('renders the /dev/ui design system showcase', () => {
    render(
      <MemoryRouter>
        <ThemeProvider>
          <ToastProvider>
            <DevUiPage />
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /findly design system/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /primary/i })).toBeInTheDocument();
  });
});
