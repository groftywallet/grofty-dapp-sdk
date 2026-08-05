/**
 * React bindings for @groftylabs/dapp-sdk.
 *
 * Imported as `@groftylabs/dapp-sdk/react`. React is an optional peer dependency — the core entry
 * point does not touch it, so a non-React dApp never pulls this in.
 */

export {
  GroftyProvider,
  useGrofty,
  type GroftyContextValue,
  type GroftyProviderProps,
  type GroftyStatus,
} from './context.js';

export {
  useConnect,
  useDisconnect,
  useGroftyAccount,
  useGroftyEvent,
  useSignMessage,
  useSubmitTransaction,
  type UseGroftyAccountResult,
} from './hooks.js';
