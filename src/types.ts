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
  /**
   * CIP-0103 `disclosedContracts`. Required whenever a command touches a contract the wallet's
   * participant node does not host — registry context such as Amulet rules or factories, or a
   * counterparty's contract in a cross-participant settlement. Without it the ledger cannot
   * prepare the transaction.
   *
   * Grofty forwards these verbatim. Send all four fields: CIP-0103 only requires
   * `createdEventBlob`, but the Canton Ledger API also requires `contractId` and `synchronizerId`.
   */
  disclosedContracts?: DisclosedContract[];

  /** Your own submission id. The `txChanged` events echo it, and the ledger deduplicates on it. */
  commandId?: string;

  /**
   * Additional read parties. Grofty submits as a single party, so this may only name the connected
   * wallet's own party — anything else is refused rather than silently dropped.
   */
  readAs?: string[];

  /** Synchronizer to submit through. Defaults to one the participant is connected to. */
  synchronizerId?: string;

  /** Preferred package ids when resolving package names. */
  packageIdSelectionPreference?: string[];
}

/** A contract disclosed to the wallet's participant so it can prepare against it. */
export interface DisclosedContract {
  templateId?: string;
  contractId?: string;
  createdEventBlob: string;
  synchronizerId?: string;
}

export type PrepareExecuteParams = SimpleTransferParams | GenericCommandsParams;

/**
 * Result of {@link GroftyClient.prepareExecuteAndWait} — CIP-0103's executed `txChanged` event,
 * wrapped in `tx`.
 */
export interface PrepareExecuteAndWaitResult {
  tx: TxExecutedEvent;
}

/**
 * Grofty's `ledgerApi` is NOT the CIP-0103 Ledger API proxy. It is a deliberately narrow, read-only
 * whitelist — the wallet does not forward arbitrary paths to a participant node. Passing a real
 * Ledger API path such as `/v2/state/active-contracts` returns METHOD_NOT_FOUND.
 */
export type LedgerApiShorthand = 'wallets' | 'balance';

/**
 * Real Ledger API paths Grofty serves. Every one is read-only and scoped server-side to the
 * connected wallet's party, so they answer about your own contracts and nothing else.
 */
export type LedgerApiPath =
  | '/v2/state/ledger-end'
  | '/v2/state/active-contracts'
  | '/v2/updates/update-by-id'
  | '/v2/events/events-by-contract-id';

export type LedgerApiResource = LedgerApiShorthand | LedgerApiPath;

export interface LedgerApiParams {
  requestMethod?: 'GET' | 'get' | 'POST' | 'post';
  resource: LedgerApiResource;
  /**
   * Arguments for the path resources: `updateId`, `contractId`, `templateIds`, `activeAtOffset`,
   * and `includeCreatedEventBlob` (defaults to true). Party filters are ignored — the wallet
   * decides whose data is read.
   */
  body?: Record<string, unknown>;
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
