/**
 * @groftylabs/dapp-sdk — connect a dApp to Grofty Wallet over CIP-0103.
 *
 * Zero runtime dependencies. Safe to import during SSR: nothing touches `window` at module scope.
 */

import { GroftyClient, type GroftyClientOptions } from './client.js';
import { GroftyNotFoundError } from './errors.js';
import { type AnnounceOptions, getGroftyProvider, waitForGroftyProvider } from './discovery.js';

export { GroftyClient, type GroftyClientOptions } from './client.js';

export {
  ANNOUNCE_EVENT,
  REQUEST_EVENT,
  type AnnounceOptions,
  collectAnnouncedWallets,
  getGroftyProvider,
  isBrowser,
  waitForGroftyProvider,
} from './discovery.js';

export {
  GROFTY_ERROR_CODES,
  GroftyNotFoundError,
  GroftyRpcError,
  type GroftyErrorCode,
  isGroftyRpcError,
  isUnauthorized,
  isUserRejection,
  toGroftyRpcError,
  CHAIN_DISCONNECTED,
  DISCONNECTED,
  INTERNAL_ERROR,
  INVALID_INPUT,
  INVALID_PARAMS,
  INVALID_REQUEST,
  LIMIT_EXCEEDED,
  METHOD_NOT_FOUND,
  PARSE_ERROR,
  TRANSACTION_REJECTED,
  UNAUTHORIZED,
  UNSUPPORTED_METHOD,
  USER_REJECTED,
} from './errors.js';

export type {
  AccountStatus,
  ActiveNetwork,
  AnnouncedWallet,
  CantonAccount,
  CantonNetworkId,
  Cip0103Provider,
  ConnectResult,
  ConnectionStatus,
  DisclosedContract,
  GenericCommandsParams,
  GroftyEventMap,
  GroftyEventName,
  LedgerApiParams,
  LedgerApiPath,
  LedgerApiResource,
  LedgerApiShorthand,
  PrepareExecuteAndWaitResult,
  PrepareExecuteParams,
  ProviderInfo,
  SimpleTransferParams,
  StatusEvent,
  TxChangedEvent,
  TxExecutedEvent,
  TxFailedEvent,
  TxPendingEvent,
  TxSignedEvent,
  TxStatus,
} from './types.js';

export interface CreateGroftyClientOptions extends GroftyClientOptions {
  /**
   * How long to wait for the wallet to appear on the page, in ms. Default 1000.
   *
   * Kept distinct from `timeoutMs` on purpose: one bounds discovery, the other bounds a single
   * request once connected, and collapsing them into one name makes both unclear.
   */
  discoveryTimeoutMs?: number;
  signal?: AbortSignal;
}

function toAnnounceOptions(options: CreateGroftyClientOptions): AnnounceOptions {
  const announce: AnnounceOptions = {};
  if (options.discoveryTimeoutMs !== undefined) announce.timeoutMs = options.discoveryTimeoutMs;
  if (options.signal !== undefined) announce.signal = options.signal;
  return announce;
}

/**
 * Find Grofty on the page and return a client, or `null` if it is not installed.
 *
 * Returns null during SSR too, so it is safe to call unconditionally in a component effect.
 */
export async function createGroftyClient(
  options: CreateGroftyClientOptions = {},
): Promise<GroftyClient | null> {
  const provider = await waitForGroftyProvider(toAnnounceOptions(options));
  return provider ? new GroftyClient(provider, options) : null;
}

/**
 * Same as {@link createGroftyClient}, but throws {@link GroftyNotFoundError} when the wallet is
 * absent. Use this when your flow has already established that the user has Grofty installed.
 */
export async function requireGroftyClient(
  options: CreateGroftyClientOptions = {},
): Promise<GroftyClient> {
  const client = await createGroftyClient(options);
  if (!client) {
    throw new GroftyNotFoundError();
  }
  return client;
}

/** Synchronous variant: returns a client only if the provider is already present. */
export function getGroftyClient(options: GroftyClientOptions = {}): GroftyClient | null {
  const provider = getGroftyProvider();
  return provider ? new GroftyClient(provider, options) : null;
}
