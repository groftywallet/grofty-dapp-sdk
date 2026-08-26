import { describe, expect, it } from 'vitest';

import { GroftyClient } from '../src/client.js';
import { GroftyRpcError, USER_REJECTED, isUnauthorized, isUserRejection } from '../src/errors.js';
import type { TxChangedEvent } from '../src/types.js';
import { FakeProvider } from './fake-provider.js';

describe('GroftyClient', () => {
  it('connects and returns the wallet result', async () => {
    const provider = new FakeProvider({
      handlers: { connect: () => ({ isConnected: true, isNetworkConnected: true }) },
    });
    const client = new GroftyClient(provider);

    await expect(client.connect()).resolves.toEqual({ isConnected: true, isNetworkConnected: true });
    expect(provider.calls).toEqual([{ method: 'connect' }]);
  });

  it('unwraps the { signature } envelope', async () => {
    const provider = new FakeProvider({ handlers: { signMessage: () => ({ signature: 'abc' }) } });
    await expect(new GroftyClient(provider).signMessage('hello')).resolves.toBe('abc');
  });

  it('also accepts a bare signature string, for older wallet builds', async () => {
    const provider = new FakeProvider({ handlers: { signMessage: () => 'abc' } });
    await expect(new GroftyClient(provider).signMessage('hello')).resolves.toBe('abc');
  });

  it('rejects when the wallet returns no signature at all', async () => {
    const provider = new FakeProvider({ handlers: { signMessage: () => ({}) } });
    await expect(new GroftyClient(provider).signMessage('hello')).rejects.toBeInstanceOf(GroftyRpcError);
  });

  it('preserves the numeric code of a rejection', async () => {
    const provider = new FakeProvider({
      handlers: {
        connect: () => {
          throw Object.assign(new Error('User rejected'), { code: USER_REJECTED });
        },
      },
    });

    const error = await new GroftyClient(provider).connect().catch((e: unknown) => e);
    expect(isUserRejection(error)).toBe(true);
    expect(isUnauthorized(error)).toBe(false);
    expect((error as GroftyRpcError).code).toBe(USER_REJECTED);
  });

  it('normalizes an unknown throw into an internal error rather than leaking it', async () => {
    const provider = new FakeProvider({
      handlers: {
        status: () => {
          throw 'kaboom';
        },
      },
    });

    const error = await new GroftyClient(provider).status().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GroftyRpcError);
    expect((error as GroftyRpcError).code).toBe(-32603);
  });

  it('times out a provider that never answers', async () => {
    const provider = new FakeProvider({ handlers: { status: () => new Promise(() => {}) } });
    const client = new GroftyClient(provider, { timeoutMs: 20 });

    const error = await client.status().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GroftyRpcError);
    expect((error as GroftyRpcError).message).toContain('status');
  });

  it('unsubscribes event listeners', () => {
    const provider = new FakeProvider();
    const client = new GroftyClient(provider);

    const unsubscribe = client.on('txChanged', () => {});
    expect(provider.listenerCount('txChanged')).toBe(1);
    unsubscribe();
    expect(provider.listenerCount('txChanged')).toBe(0);
  });

  it('once() detaches after the first event', () => {
    const provider = new FakeProvider();
    const client = new GroftyClient(provider);
    const seen: TxChangedEvent[] = [];

    client.once('txChanged', (event) => seen.push(event));
    provider.emit('txChanged', { status: 'pending', commandId: 'a' });
    provider.emit('txChanged', { status: 'pending', commandId: 'b' });

    expect(seen).toHaveLength(1);
    expect(provider.listenerCount('txChanged')).toBe(0);
  });

  it('ledgerApi defaults to GET and forwards the resource', async () => {
    const provider = new FakeProvider({ handlers: { ledgerApi: () => [{ symbol: 'CC', amount: '1' }] } });
    await new GroftyClient(provider).getBalance();

    expect(provider.calls[0]).toEqual({
      method: 'ledgerApi',
      params: { requestMethod: 'GET', resource: 'balance' },
    });
  });

  it('forwards the rest of the CIP-0103 envelope', async () => {
    const provider = new FakeProvider({ handlers: { prepareExecute: () => undefined } });

    await new GroftyClient(provider).prepareExecute({
      commands: [{ exercise: 'DoThing' }],
      commandId: 'order-42',
      readAs: ['alice::1220abc'],
      synchronizerId: 'sync::1220abc',
      packageIdSelectionPreference: ['pkg-1'],
    });

    expect(provider.calls[0]).toEqual({
      method: 'prepareExecute',
      params: {
        commands: [{ exercise: 'DoThing' }],
        commandId: 'order-42',
        readAs: ['alice::1220abc'],
        synchronizerId: 'sync::1220abc',
        packageIdSelectionPreference: ['pkg-1'],
      },
    });
  });

  it('getUpdateById reads the ledger path with blobs requested', async () => {
    const provider = new FakeProvider({ handlers: { ledgerApi: () => ({ update: {} }) } });

    await new GroftyClient(provider).getUpdateById('update-9');

    expect(provider.calls[0]).toEqual({
      method: 'ledgerApi',
      params: {
        requestMethod: 'POST',
        resource: '/v2/updates/update-by-id',
        body: { updateId: 'update-9', includeCreatedEventBlob: true },
      },
    });
  });

  it('getActiveContracts narrows by template', async () => {
    const provider = new FakeProvider({ handlers: { ledgerApi: () => [] } });

    await new GroftyClient(provider).getActiveContracts({ templateIds: ['Pkg:Mod:Tmpl'] });

    expect(provider.calls[0]).toEqual({
      method: 'ledgerApi',
      params: {
        requestMethod: 'POST',
        resource: '/v2/state/active-contracts',
        body: { templateIds: ['Pkg:Mod:Tmpl'] },
      },
    });
  });

  it('prepareExecuteAndWait forwards disclosedContracts and resolves with the executed event', async () => {
    const tx = {
      status: 'executed',
      commandId: 'cmd-7',
      payload: { updateId: 'update-7', completionOffset: 42 },
    };
    const provider = new FakeProvider({ handlers: { prepareExecuteAndWait: () => ({ tx }) } });
    const disclosedContracts = [
      {
        templateId: 'Splice.AmuletRules:AmuletRules',
        contractId: 'cid-1',
        createdEventBlob: 'blob-1',
        synchronizerId: 'sync::1220abc',
      },
    ];

    const result = await new GroftyClient(provider).prepareExecuteAndWait({
      commands: [{ exercise: 'DoThing' }],
      disclosedContracts,
    });

    expect(provider.calls[0]).toEqual({
      method: 'prepareExecuteAndWait',
      params: { commands: [{ exercise: 'DoThing' }], disclosedContracts },
    });
    expect(result.tx.payload.updateId).toBe('update-7');
    expect(result.tx.payload.completionOffset).toBe(42);
  });

  describe('submitAndWait', () => {
    it('resolves with the terminal event for the command it started', async () => {
      const provider = new FakeProvider({
        handlers: {
          prepareExecute: () => {
            provider.emit('txChanged', { status: 'pending', commandId: 'cmd-1' });
            provider.emit('txChanged', {
              status: 'signed',
              commandId: 'cmd-1',
              payload: { signature: 's', signedBy: 'p', party: 'p' },
            });
            provider.emit('txChanged', {
              status: 'executed',
              commandId: 'cmd-1',
              payload: { updateId: 'update-9', completionOffset: 0 },
            });
            return undefined;
          },
        },
      });

      const result = await new GroftyClient(provider).submitAndWait({ receiver: 'p::1', amount: '1' });

      expect(result.status).toBe('executed');
      expect(result).toMatchObject({ commandId: 'cmd-1' });
    });

    it('surfaces a failed transaction as a terminal event, not a throw', async () => {
      const provider = new FakeProvider({
        handlers: {
          prepareExecute: () => {
            provider.emit('txChanged', { status: 'pending', commandId: 'cmd-2' });
            provider.emit('txChanged', { status: 'failed', commandId: 'cmd-2' });
            return undefined;
          },
        },
      });

      const result = await new GroftyClient(provider).submitAndWait({ receiver: 'p::1', amount: '1' });
      expect(result.status).toBe('failed');
    });

    it('throws when the wallet reports no terminal event', async () => {
      const provider = new FakeProvider({ handlers: { prepareExecute: () => undefined } });
      await expect(
        new GroftyClient(provider).submitAndWait({ receiver: 'p::1', amount: '1' }),
      ).rejects.toBeInstanceOf(GroftyRpcError);
    });

    it('detaches its listener even when the submit throws', async () => {
      const provider = new FakeProvider({
        handlers: {
          prepareExecute: () => {
            throw Object.assign(new Error('rejected'), { code: USER_REJECTED });
          },
        },
      });

      await new GroftyClient(provider).submitAndWait({ receiver: 'p::1', amount: '1' }).catch(() => {});
      expect(provider.listenerCount('txChanged')).toBe(0);
    });
  });
});
