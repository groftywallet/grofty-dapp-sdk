import { useCallback, useEffect, useRef, useState } from 'react';

import { isUnauthorized, toGroftyRpcError, type GroftyRpcError } from '../errors.js';
import type {
  CantonAccount,
  GroftyEventMap,
  GroftyEventName,
  PrepareExecuteParams,
  TxChangedEvent,
} from '../types.js';
import { useGrofty } from './context.js';

/** Subscribe to a wallet event for the lifetime of the component. */
export function useGroftyEvent<E extends GroftyEventName>(
  event: E,
  handler: (payload: GroftyEventMap[E]) => void,
): void {
  const { client } = useGrofty();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!client) return;
    return client.on(event, (payload) => handlerRef.current(payload));
  }, [client, event]);
}

export interface UseGroftyAccountResult {
  isConnected: boolean;
  /** The account that will sign, or null when disconnected. */
  account: CantonAccount | null;
  accounts: CantonAccount[];
  networkId: string | null;
  isLoading: boolean;
  error: GroftyRpcError | null;
  refresh: () => void;
}

/**
 * Live account state.
 *
 * Reads `status` first and only asks for accounts once connected — an unauthorized origin is a
 * normal state here, not an error, so it surfaces as `isConnected: false` rather than a throw.
 * Stays current by following `statusChanged`, `accountsChanged` and `connected`.
 */
export function useGroftyAccount(): UseGroftyAccountResult {
  const { client } = useGrofty();
  const [isConnected, setIsConnected] = useState(false);
  const [accounts, setAccounts] = useState<CantonAccount[]>([]);
  const [networkId, setNetworkId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<GroftyRpcError | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!client) {
      setIsConnected(false);
      setAccounts([]);
      setNetworkId(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    void (async () => {
      try {
        const status = await client.status();
        if (cancelled) return;
        setNetworkId(status.network?.networkId ?? null);

        const connected = status.connection?.isConnected === true;
        setIsConnected(connected);

        if (!connected) {
          setAccounts([]);
          return;
        }

        const list = await client.listAccounts();
        if (cancelled) return;
        setAccounts(list);
      } catch (thrown) {
        if (cancelled) return;
        const rpcError = toGroftyRpcError(thrown);
        if (isUnauthorized(rpcError)) {
          setIsConnected(false);
          setAccounts([]);
        } else {
          setError(rpcError);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [client, tick]);

  useGroftyEvent('accountsChanged', (next) => {
    setAccounts(next);
    setIsConnected(next.length > 0);
  });

  useGroftyEvent('statusChanged', (status) => {
    setIsConnected(status.connection?.isConnected === true);
    setNetworkId(status.network?.networkId ?? null);
  });

  useGroftyEvent('connected', () => refresh());

  const account = accounts.find((candidate) => candidate.primary) ?? accounts[0] ?? null;

  return { isConnected, account, accounts, networkId, isLoading, error, refresh };
}

interface AsyncAction<Args extends unknown[], Result> {
  isPending: boolean;
  error: GroftyRpcError | null;
  reset: () => void;
  run: (...args: Args) => Promise<Result>;
}

function useAsyncAction<Args extends unknown[], Result>(
  action: ((...args: Args) => Promise<Result>) | null,
): AsyncAction<Args, Result> {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<GroftyRpcError | null>(null);

  const reset = useCallback(() => setError(null), []);

  const run = useCallback(
    async (...args: Args): Promise<Result> => {
      if (!action) {
        throw new Error('Grofty Wallet is not available.');
      }
      setIsPending(true);
      setError(null);
      try {
        return await action(...args);
      } catch (thrown) {
        const rpcError = toGroftyRpcError(thrown);
        setError(rpcError);
        throw rpcError;
      } finally {
        setIsPending(false);
      }
    },
    [action],
  );

  return { isPending, error, reset, run };
}

export function useConnect() {
  const { client } = useGrofty();
  const { run, isPending, error, reset } = useAsyncAction(
    client ? () => client.connect() : null,
  );
  return { connect: run, isConnecting: isPending, error, reset };
}

export function useDisconnect() {
  const { client } = useGrofty();
  const { run, isPending, error, reset } = useAsyncAction(
    client ? () => client.disconnect() : null,
  );
  return { disconnect: run, isDisconnecting: isPending, error, reset };
}

export function useSignMessage() {
  const { client } = useGrofty();
  const { run, isPending, error, reset } = useAsyncAction(
    client ? (message: string) => client.signMessage(message) : null,
  );
  return { signMessage: run, isSigning: isPending, error, reset };
}

/**
 * Submit a transaction and resolve with its terminal `txChanged` event, so the `updateId` is in
 * hand without wiring an event listener. See {@link GroftyClient.submitAndWait} for the
 * concurrency caveat.
 */
export function useSubmitTransaction() {
  const { client } = useGrofty();
  const { run, isPending, error, reset } = useAsyncAction<[PrepareExecuteParams], TxChangedEvent>(
    client ? (params: PrepareExecuteParams) => client.submitAndWait(params) : null,
  );
  return { submitTransaction: run, isSubmitting: isPending, error, reset };
}
