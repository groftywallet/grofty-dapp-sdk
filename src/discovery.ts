import type { AnnouncedWallet, Cip0103Provider } from './types.js';

export const ANNOUNCE_EVENT = 'canton:announceProvider';
export const REQUEST_EVENT = 'canton:requestProvider';

/** Where the extension injects its provider. */
const INJECTION_PATH = 'cantonWallet';

/** True when running in a browser. Every entry point guards on this so SSR imports are safe. */
export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.addEventListener === 'function';
}

function looksLikeProvider(value: unknown): value is Cip0103Provider {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return typeof candidate.request === 'function'
    && typeof candidate.on === 'function'
    && typeof candidate.removeListener === 'function';
}

/**
 * The injected provider, if the extension is installed and its content script has run.
 * Returns null during SSR and on pages where the wallet is absent — never throws.
 */
export function getGroftyProvider(): Cip0103Provider | null {
  if (!isBrowser()) {
    return null;
  }
  const candidate = (window as unknown as Record<string, unknown>)[INJECTION_PATH];
  return looksLikeProvider(candidate) ? candidate : null;
}

export interface AnnounceOptions {
  /** How long to wait for an announce reply. Default 1000 ms. */
  timeoutMs?: number;
  /** Only accept an announce whose id matches. Omit to accept the first Grofty announce. */
  walletId?: string;
  signal?: AbortSignal;
}

/**
 * Collect wallets announcing over `canton:announceProvider`.
 *
 * Mirrors EIP-6963: the page asks, installed wallets answer. Grofty also announces eagerly on load,
 * so a listener attached before the request still hears it.
 */
export function collectAnnouncedWallets(options: AnnounceOptions = {}): Promise<AnnouncedWallet[]> {
  const { timeoutMs = 1000, signal } = options;

  if (!isBrowser()) {
    return Promise.resolve([]);
  }

  return new Promise((resolve) => {
    const found = new Map<string, AnnouncedWallet>();

    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent).detail as Partial<AnnouncedWallet> | undefined;
      if (!detail || typeof detail.id !== 'string' || detail.id.length === 0) {
        return;
      }
      if (found.has(detail.id)) {
        return;
      }
      const wallet: AnnouncedWallet = { id: detail.id };
      if (typeof detail.name === 'string') wallet.name = detail.name;
      if (typeof detail.icon === 'string') wallet.icon = detail.icon;
      if (typeof detail.target === 'string') wallet.target = detail.target;
      found.set(wallet.id, wallet);
    };

    const finish = () => {
      window.removeEventListener(ANNOUNCE_EVENT, onAnnounce);
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve([...found.values()]);
    };

    window.addEventListener(ANNOUNCE_EVENT, onAnnounce);
    const timer = setTimeout(finish, timeoutMs);
    signal?.addEventListener('abort', finish, { once: true });

    window.dispatchEvent(new CustomEvent(REQUEST_EVENT));
  });
}

/**
 * Wait for the injected provider to appear.
 *
 * Resolves as soon as it is present. A content script runs at `document_start`, so on a normal page
 * load this settles immediately; the wait exists for races during early hydration.
 */
export function waitForGroftyProvider(options: AnnounceOptions = {}): Promise<Cip0103Provider | null> {
  const { timeoutMs = 1000, signal } = options;

  if (!isBrowser()) {
    return Promise.resolve(null);
  }

  const immediate = getGroftyProvider();
  if (immediate) {
    return Promise.resolve(immediate);
  }

  return new Promise((resolve) => {
    const started = Date.now();

    const finish = (provider: Cip0103Provider | null) => {
      clearInterval(poll);
      signal?.removeEventListener('abort', onAbort);
      resolve(provider);
    };

    const onAbort = () => finish(getGroftyProvider());

    const poll = setInterval(() => {
      const provider = getGroftyProvider();
      if (provider || Date.now() - started >= timeoutMs) {
        finish(provider);
      }
    }, 50);

    signal?.addEventListener('abort', onAbort, { once: true });

    // Nudge any wallet that only announces on request; harmless when none is listening.
    window.dispatchEvent(new CustomEvent(REQUEST_EVENT));
  });
}
