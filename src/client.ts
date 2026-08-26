import {
  GroftyRpcError,
  INTERNAL_ERROR,
  toGroftyRpcError,
} from './errors.js';
import type {
  ActiveNetwork,
  Cip0103Provider,
  CantonAccount,
  ConnectResult,
  GroftyEventMap,
  GroftyEventName,
  LedgerApiParams,
  PrepareExecuteAndWaitResult,
  PrepareExecuteParams,
  StatusEvent,
  TxChangedEvent,
} from './types.js';

export interface GroftyClientOptions {
  /**
   * Ceiling on a single request, in ms. Default 240 000.
   *
   * Deliberately longer than the wallet's own 180 s approval window: this is a backstop for a
   * provider that never answers at all, not a second deadline racing the user's approval.
   * Pass 0 to disable and rely entirely on the provider.
   */
  timeoutMs?: number;
}

type Unsubscribe = () => void;

const DEFAULT_TIMEOUT_MS = 240_000;

/**
 * Typed client over a CIP-0103 provider.
 *
 * Construct it with any provider object — the injected one in a browser, or a fake in a test. The
 * provider is the only seam this class touches, which is what makes it testable without a browser
 * extension installed.
 */
export class GroftyClient {
  readonly provider: Cip0103Provider;
  private readonly timeoutMs: number;

  constructor(provider: Cip0103Provider, options: GroftyClientOptions = {}) {
    this.provider = provider;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  /** Escape hatch for methods this SDK does not wrap. Errors are normalized either way. */
  async request<T = unknown>(method: string, params?: unknown): Promise<T> {
    const call = params === undefined
      ? this.provider.request<T>({ method })
      : this.provider.request<T>({ method, params });

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (this.timeoutMs <= 0) {
        return await call;
      }
      const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new GroftyRpcError(`Wallet did not answer "${method}" in time.`, INTERNAL_ERROR));
        }, this.timeoutMs);
      });
      return await Promise.race([call, timeout]);
    } catch (error) {
      throw toGroftyRpcError(error);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  // ── Connection ──────────────────────────────────────────────────────────────

  /**
   * Ask the user to connect this origin. Opens the wallet's approval prompt and resolves once the
   * user answers — rejects with code 4001 if they decline.
   */
  connect(): Promise<ConnectResult> {
    return this.request<ConnectResult>('connect');
  }

  disconnect(): Promise<void> {
    return this.request<void>('disconnect');
  }

  /** Non-interactive check. Never opens a prompt. */
  isConnected(): Promise<ConnectResult> {
    return this.request<ConnectResult>('isConnected');
  }

  /** Identity, connection and network probe. Answers before connecting. */
  status(): Promise<StatusEvent> {
    return this.request<StatusEvent>('status');
  }

  getActiveNetwork(): Promise<ActiveNetwork> {
    return this.request<ActiveNetwork>('getActiveNetwork');
  }

  // ── Accounts ────────────────────────────────────────────────────────────────

  listAccounts(): Promise<CantonAccount[]> {
    return this.request<CantonAccount[]>('listAccounts');
  }

  /** The account that will sign. Null when the wallet holds none. */
  getPrimaryAccount(): Promise<CantonAccount | null> {
    return this.request<CantonAccount | null>('getPrimaryAccount');
  }

  // ── Signing ─────────────────────────────────────────────────────────────────

  /**
   * Sign an arbitrary message. Resolves to the signature string.
   *
   * CIP-0103 specifies a `{ signature }` envelope, which is what current Grofty returns; older
   * builds returned the bare string. Both are accepted here so a dApp never has to care.
   */
  async signMessage(message: string): Promise<string> {
    const result = await this.request<{ signature?: unknown } | string>('signMessage', { message });
    if (typeof result === 'string') {
      return result;
    }
    if (result && typeof result === 'object' && typeof result.signature === 'string') {
      return result.signature;
    }
    throw new GroftyRpcError('Wallet returned no signature.', INTERNAL_ERROR, result);
  }

  // ── Transactions ────────────────────────────────────────────────────────────

  /**
   * Prepare and submit a transaction.
   *
   * Accepts either a plain transfer (`{ receiver, amount }`) or generic Daml commands
   * (`{ commands }`). It resolves only after the wallet has finished executing, but resolves with
   * `undefined` — the ledger's `updateId` arrives on the `txChanged` event, not as a return value.
   * Use {@link submitAndWait} if you want the receipt instead of wiring that up yourself.
   */
  prepareExecute(params: PrepareExecuteParams): Promise<void> {
    return this.request<void>('prepareExecute', params);
  }

  /**
   * CIP-0103 `prepareExecuteAndWait`: prepare and submit, resolving with the executed event.
   *
   * Same flow as {@link prepareExecute}, but the `updateId` comes back on the call itself, so
   * there is no correlation race — prefer this over {@link submitAndWait}.
   */
  prepareExecuteAndWait(params: PrepareExecuteParams): Promise<PrepareExecuteAndWaitResult> {
    return this.request<PrepareExecuteAndWaitResult>('prepareExecuteAndWait', params);
  }

  /**
   * `prepareExecute`, but resolves with the terminal `txChanged` event so you get the `updateId`.
   *
   * Correlates by watching for the `pending` event this call triggers and then following that
   * `commandId`. Two transactions submitted concurrently from the same page can therefore be
   * mixed up; submit them sequentially if you need the receipts to be reliable. Prefer
   * {@link prepareExecuteAndWait}, which the wallet resolves directly — this remains for wallets
   * that predate it, and because it also reports `failed` rather than throwing.
   */
  async submitAndWait(params: PrepareExecuteParams): Promise<TxChangedEvent> {
    let commandId: string | null = null;
    let terminal: TxChangedEvent | null = null;

    const unsubscribe = this.on('txChanged', (event) => {
      if (commandId === null && event.status === 'pending') {
        commandId = event.commandId;
      }
      if (event.commandId === commandId && (event.status === 'executed' || event.status === 'failed')) {
        terminal = event;
      }
    });

    try {
      await this.prepareExecute(params);
    } finally {
      unsubscribe();
    }

    if (terminal === null) {
      throw new GroftyRpcError(
        'Transaction finished but the wallet reported no terminal txChanged event.',
        INTERNAL_ERROR,
      );
    }
    return terminal;
  }

  // ── Ledger reads ────────────────────────────────────────────────────────────

  /**
   * Grofty's narrow read surface. NOT the CIP-0103 Ledger API proxy: only the resources in
   * {@link LedgerApiParams} are served, and a real Ledger API path returns code -32601.
   */
  ledgerApi<T = unknown>(params: LedgerApiParams): Promise<T> {
    return this.request<T>('ledgerApi', {
      requestMethod: params.requestMethod ?? (params.body ? 'POST' : 'GET'),
      resource: params.resource,
      ...(params.body ? { body: params.body } : {}),
    });
  }

  /** Token balances of the active wallet. */
  getBalance<T = unknown>(): Promise<T> {
    return this.ledgerApi<T>({ resource: 'balance' });
  }

  /**
   * Read back a transaction you submitted, with `createdEventBlob` on each created contract — the
   * payload a counterparty's participant needs to accept them as `disclosedContracts`.
   */
  getUpdateById<T = unknown>(updateId: string, includeCreatedEventBlob = true): Promise<T> {
    return this.ledgerApi<T>({
      requestMethod: 'POST',
      resource: '/v2/updates/update-by-id',
      body: { updateId, includeCreatedEventBlob },
    });
  }

  /** Active contracts of the connected party, optionally narrowed to specific templates. */
  getActiveContracts<T = unknown>(
    options: { templateIds?: string[]; activeAtOffset?: number; includeCreatedEventBlob?: boolean } = {},
  ): Promise<T> {
    return this.ledgerApi<T>({
      requestMethod: 'POST',
      resource: '/v2/state/active-contracts',
      body: { ...options },
    });
  }

  // ── Events ──────────────────────────────────────────────────────────────────

  /** Subscribe to a wallet event. Returns an unsubscribe function. */
  on<E extends GroftyEventName>(event: E, handler: (payload: GroftyEventMap[E]) => void): Unsubscribe {
    const listener = (...args: unknown[]) => {
      handler(args[0] as GroftyEventMap[E]);
    };
    this.provider.on(event, listener);
    return () => {
      this.provider.removeListener(event, listener);
    };
  }

  /** Subscribe until the first event, then unsubscribe. */
  once<E extends GroftyEventName>(event: E, handler: (payload: GroftyEventMap[E]) => void): Unsubscribe {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  // ── Legacy ──────────────────────────────────────────────────────────────────

  /**
   * Pre-CIP-0103 methods, kept because `signPreparedTransactionHash` has no spec equivalent.
   * Prefer the typed methods above; these may be removed once the wallet drops them.
   *
   * @deprecated
   */
  readonly legacy = {
    /** @deprecated Use {@link GroftyClient.connect} — this one throws instead of prompting. */
    requestAccounts: (): Promise<string[]> => this.request<string[]>('wallet_requestAccounts'),
    /** @deprecated Use {@link GroftyClient.listAccounts}. */
    getAccounts: (): Promise<string[]> => this.request<string[]>('wallet_getAccounts'),
    /** Signs a transaction hash the dApp prepared itself. No CIP-0103 equivalent. */
    signPreparedTransactionHash: (transactionHash: string): Promise<string> =>
      this.request<string>('wallet_signPreparedTransactionHash', { transactionHash }),
  };
}
