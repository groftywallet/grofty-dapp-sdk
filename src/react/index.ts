/**
 * React bindings for @grofty/dapp-sdk.
 *
 * Imported as `@grofty/dapp-sdk/react`. React is an optional peer dependency — the core entry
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
