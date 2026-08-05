# Changelog

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Version numbers track this package, not the wallet. The wallet version a release is verified
against is stated under each entry.

## [Unreleased]

## [0.1.0] — unreleased

Initial release. Verified against Grofty Wallet 2.0.2.

### Added

- `createGroftyClient`, `requireGroftyClient` and `getGroftyClient` for discovery, all safe to call
  during SSR.
- `GroftyClient` covering the CIP-0103 surface: `connect`, `disconnect`, `isConnected`, `status`,
  `getActiveNetwork`, `listAccounts`, `getPrimaryAccount`, `signMessage`, `prepareExecute` and
  `ledgerApi`, plus a `request()` escape hatch.
- `submitAndWait()`, which resolves with the terminal `txChanged` event so the ledger `updateId` is
  available without wiring an event listener.
- Typed events — `statusChanged`, `accountsChanged`, `txChanged`, `connected` — with `on()`
  returning an unsubscribe function.
- `GroftyRpcError` carrying stable numeric codes, with `isUserRejection` and `isUnauthorized`
  helpers, and `toGroftyRpcError` for normalizing anything a provider throws.
- Announce-based discovery helpers: `collectAnnouncedWallets`, `waitForGroftyProvider`.
- React bindings at `@groftylabs/dapp-sdk/react`: `GroftyProvider`, `useGrofty`, `useGroftyAccount`,
  `useGroftyEvent`, `useConnect`, `useDisconnect`, `useSignMessage`, `useSubmitTransaction`.
