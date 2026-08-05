import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { GroftyClient } from '../client.js';
import { createGroftyClient, type CreateGroftyClientOptions } from '../index.js';

export type GroftyStatus = 'discovering' | 'ready' | 'unavailable';

export interface GroftyContextValue {
  /** Null until discovery finishes, and permanently null when the wallet is not installed. */
  client: GroftyClient | null;
  status: GroftyStatus;
  /** Only set when discovery itself threw, which is rare and not the same as "not installed". */
  error: Error | null;
  /** Re-run discovery, e.g. after prompting the user to install the extension. */
  retry: () => void;
}

const GroftyContext = createContext<GroftyContextValue | null>(null);

export interface GroftyProviderProps extends CreateGroftyClientOptions {
  children: ReactNode;
}

/**
 * Discovers Grofty once on mount and shares the client with the tree below.
 *
 * Discovery runs in an effect, so this renders identically on the server and during hydration —
 * `status` is `discovering` in both.
 */
export function GroftyProvider({ children, ...options }: GroftyProviderProps): JSX.Element {
  const [client, setClient] = useState<GroftyClient | null>(null);
  const [status, setStatus] = useState<GroftyStatus>('discovering');
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Options arrive as a fresh object each render; freezing the first value keeps the effect from
  // re-running discovery on every parent render.
  const optionsRef = useRef(options);

  useEffect(() => {
    let cancelled = false;
    setStatus('discovering');
    setError(null);

    createGroftyClient(optionsRef.current)
      .then((discovered) => {
        if (cancelled) return;
        setClient(discovered);
        setStatus(discovered ? 'ready' : 'unavailable');
      })
      .catch((discoveryError: unknown) => {
        if (cancelled) return;
        setClient(null);
        setStatus('unavailable');
        setError(discoveryError instanceof Error ? discoveryError : new Error(String(discoveryError)));
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<GroftyContextValue>(
    () => ({ client, status, error, retry }),
    [client, status, error, retry],
  );

  return createElement(GroftyContext.Provider, { value }, children);
}

/** Access the discovered client. Must be used inside {@link GroftyProvider}. */
export function useGrofty(): GroftyContextValue {
  const value = useContext(GroftyContext);
  if (!value) {
    throw new Error('useGrofty must be used within a <GroftyProvider>.');
  }
  return value;
}
