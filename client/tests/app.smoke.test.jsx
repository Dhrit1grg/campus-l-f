import React from 'react';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import AuthScreen from '../src/components/AuthScreen.jsx';

describe('Client smoke test', () => {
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

    expect(screen.getByRole('heading', { level: 2, name: /sign in to findly/i })).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
