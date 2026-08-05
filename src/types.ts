/**
 * The CIP-0103 surface as Grofty Wallet actually implements it.
 *
 * Where Grofty diverges from the bare spec the divergence is encoded here rather than left for a
 * dApp to discover at runtime. Each one is called out in the README's "Quirks" section too.
 */

/** CAIP-2 network identifier, e.g. `canton:da-mainnet`. */
export type CantonNetworkId = `canton:${string}`;

export type AccountStatus = 'allocated' | 'pending' | 'unallocated';

export interface CantonAccount {
  /**
   * Whether this is the account that will sign. Grofty reports the *active* wallet here, so it
   * always agrees with what `signMessage` and `prepareExecute` actually use.
   */
  primary: boolean;
  partyId: string;
  status: AccountStatus;
  /** Party hint — the portion of `partyId` before `::`. */
  hint: string;
  publicKey: string;
  /** Namespace — the portion of `partyId` after `::`. */
  namespace: string;
  networkId: CantonNetworkId | string;
  signingProviderId: string;
}

export interface ProviderInfo {
  id: string;
  version: string;
  providerType: 'browser' | 'mobile' | 'remote';
}

export interface ConnectionStatus {
  isConnected: boolean;
  isNetworkConnected?: boolean;
}

export interface StatusEvent {
  connection: ConnectionStatus;
  provider: ProviderInfo;
  network?: { networkId: CantonNetworkId | string };
}

export interface ConnectResult {
  isConnected: boolean;
  isNetworkConnected?: boolean;
  /** Present when `isConnected` is false, explaining why. */
  reason?: string;
}

export interface ActiveNetwork {
  networkId: CantonNetworkId | string;
  /**
   * Grofty never returns a ledger endpoint or an access token here: it does not expose its backend
   * session to a web page. Declared because the spec allows them, absent in practice.
   */
  ledgerApi?: string;
  accessToken?: string;
}

export type TxStatus = 'pending' | 'signed' | 'executed' | 'failed';

export interface TxPendingEvent {
  status: 'pending';
  commandId: string;
}

export interface TxSignedEvent {
  status: 'signed';
  commandId: string;
  payload: { signature: string; signedBy: string; party: string };
}

export interface TxExecutedEvent {
  status: 'executed';
  commandId: string;
  payload: { updateId: string; completionOffset: number };
}

export interface TxFailedEvent {
  status: 'failed';
  commandId: string;
}

export type TxChangedEvent = TxPendingEvent | TxSignedEvent | TxExecutedEvent | TxFailedEvent;

/** Convenience shape: a plain token transfer. */
export interface SimpleTransferParams {
  /** Recipient party id. */
  receiver: string;
  /** Decimal string, e.g. "1.5". */
  amount: string;
  /** Token symbol as reported by `ledgerApi({ resource: 'balance' })`. Defaults to CC. */
  tokenSymbol?: string;
  memo?: string;
}

/** Generic shape: arbitrary single-party Daml commands. */
export interface GenericCommandsParams {
  commands: unknown[];
}

export type PrepareExecuteParams = SimpleTransferParams | GenericCommandsParams;

/**
 * Grofty's `ledgerApi` is NOT the CIP-0103 Ledger API proxy. It is a deliberately narrow, read-only
 * whitelist — the wallet does not forward arbitrary paths to a participant node. Passing a real
 * Ledger API path such as `/v2/state/active-contracts` returns METHOD_NOT_FOUND.
 */
export type LedgerApiResource = 'wallets' | 'balance';

export interface LedgerApiParams {
  /** Only GET is accepted. */
  requestMethod?: 'GET' | 'get';
  resource: LedgerApiResource;
}

/** Events Grofty pushes to a connected origin. */
export interface GroftyEventMap {
  statusChanged: StatusEvent;
  accountsChanged: CantonAccount[];
  txChanged: TxChangedEvent;
  connected: ConnectResult;
}

export type GroftyEventName = keyof GroftyEventMap;

/** The EIP-1193-shaped object the extension injects at `window.cantonWallet`. */
export interface Cip0103Provider {
  request<T = unknown>(args: { method: string; params?: unknown }): Promise<T>;
  on(event: string, listener: (...args: any[]) => void): unknown;
  removeListener(event: string, listener: (...args: any[]) => void): unknown;
  emit?(event: string, ...args: any[]): boolean;
}

/** Payload of the `canton:announceProvider` event. */
export interface AnnouncedWallet {
  id: string;
  name?: string;
  icon?: string;
  /** Routing key for the wallet's postMessage channel; defaults to `id`. */
  target?: string;
}
