import { afterEach, describe, expect, it } from 'vitest';

import {
  ANNOUNCE_EVENT,
  REQUEST_EVENT,
  collectAnnouncedWallets,
  getGroftyProvider,
  isBrowser,
  waitForGroftyProvider,
} from '../src/discovery.js';
import { createGroftyClient, getGroftyClient, requireGroftyClient } from '../src/index.js';
import { GroftyNotFoundError } from '../src/errors.js';
import { FakeProvider } from './fake-provider.js';

function inject(provider: unknown): void {
  (window as unknown as Record<string, unknown>).cantonWallet = provider;
}

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).cantonWallet;
});

describe('discovery', () => {
  it('reports a browser environment under the test DOM', () => {
    expect(isBrowser()).toBe(true);
  });

  it('returns null when nothing is injected', () => {
    expect(getGroftyProvider()).toBeNull();
    expect(getGroftyClient()).toBeNull();
  });

  it('ignores an object that does not implement the provider surface', () => {
    inject({ request: () => {} });
    expect(getGroftyProvider()).toBeNull();
  });

  it('finds an injected provider', () => {
    const provider = new FakeProvider();
    inject(provider);
    expect(getGroftyProvider()).toBe(provider);
    expect(getGroftyClient()?.provider).toBe(provider);
  });

  it('answers a canton:requestProvider with the announced wallets', async () => {
    const onRequest = () => {
      window.dispatchEvent(
        new CustomEvent(ANNOUNCE_EVENT, {
          detail: { id: 'ext-id', name: 'Grofty Wallet', icon: 'https://x/i.png', target: 'ext-id' },
        }),
      );
    };
    window.addEventListener(REQUEST_EVENT, onRequest);

    try {
      const wallets = await collectAnnouncedWallets({ timeoutMs: 30 });
      expect(wallets).toEqual([
        { id: 'ext-id', name: 'Grofty Wallet', icon: 'https://x/i.png', target: 'ext-id' },
      ]);
    } finally {
      window.removeEventListener(REQUEST_EVENT, onRequest);
    }
  });

  it('deduplicates repeated announces from the same wallet', async () => {
    const onRequest = () => {
      for (let i = 0; i < 3; i += 1) {
        window.dispatchEvent(new CustomEvent(ANNOUNCE_EVENT, { detail: { id: 'ext-id' } }));
      }
    };
    window.addEventListener(REQUEST_EVENT, onRequest);

    try {
      const wallets = await collectAnnouncedWallets({ timeoutMs: 30 });
      expect(wallets).toHaveLength(1);
    } finally {
      window.removeEventListener(REQUEST_EVENT, onRequest);
    }
  });

  it('drops an announce with no id', async () => {
    const onRequest = () => {
      window.dispatchEvent(new CustomEvent(ANNOUNCE_EVENT, { detail: { name: 'anonymous' } }));
    };
    window.addEventListener(REQUEST_EVENT, onRequest);

    try {
      await expect(collectAnnouncedWallets({ timeoutMs: 30 })).resolves.toEqual([]);
    } finally {
      window.removeEventListener(REQUEST_EVENT, onRequest);
    }
  });

  it('resolves immediately when the provider is already present', async () => {
    const provider = new FakeProvider();
    inject(provider);
    await expect(waitForGroftyProvider({ timeoutMs: 5_000 })).resolves.toBe(provider);
  });

  it('gives up after the timeout when the wallet is absent', async () => {
    await expect(waitForGroftyProvider({ timeoutMs: 30 })).resolves.toBeNull();
    await expect(createGroftyClient({ discoveryTimeoutMs: 30 })).resolves.toBeNull();
  });

  it('requireGroftyClient throws GroftyNotFoundError when absent', async () => {
    await expect(requireGroftyClient({ discoveryTimeoutMs: 30 })).rejects.toBeInstanceOf(GroftyNotFoundError);
  });
});
