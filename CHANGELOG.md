# Changelog

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Version numbers track this package, not the wallet. The wallet version a release is verified
against is stated under each entry.

## [Unreleased]

## [0.2.0] — unreleased

Requires Grofty Wallet **2.0.4**. Every addition below depends on wallet behaviour 2.0.3 and
earlier do not have: against those, `prepareExecuteAndWait()` resolves `undefined` and the
Ledger API paths return `-32601`. Do not publish this ahead of the wallet reaching the Chrome
Web Store.

### Added

- `prepareExecuteAndWait()`, which resolves with `{ tx }` — CIP-0103's executed event — so the
  ledger `updateId` comes back from the call rather than having to be correlated from events.
- The rest of the CIP-0103 prepare envelope on generic commands: `disclosedContracts`, `commandId`,
  `readAs`, `synchronizerId`, `packageIdSelectionPreference`, with a `DisclosedContract` type.
  Without `disclosedContracts` a command touching contracts the participant does not host could not
  be prepared at all, which ruled out cross-participant settlement.
- Ledger reads through `ledgerApi`: `/v2/state/ledger-end`, `/v2/state/active-contracts`,
  `/v2/updates/update-by-id` and `/v2/events/events-by-contract-id`, plus `getUpdateById()` and
  `getActiveContracts()` helpers. These are how a dApp collects `createdEventBlob`s after
  submitting. Every read is scoped server-side to the connected wallet's party.

### Changed

- `ledgerApi` accepts `POST` and a `body` for the path resources. The `wallets` and `balance`
  shorthands are unchanged.
- `submitAndWait()` is no longer the only way to get a receipt; prefer `prepareExecuteAndWait()`,
  which has no correlation race.

### Notes

- `actAs` remains unsupported and `readAs` may only name the connected wallet's own party. Grofty
  submits as a single party; other parties are refused rather than silently dropped.

## [0.1.0] — 2026-08-08

Initial release. Verified against Grofty Wallet 2.0.2.

### Added

- `createGroftyClient`, `requireGroftyClient` and `getGroftyClient` for discovery, all safe to call
  during SSR.
- `GroftyClient` covering the CIP-0103 surface: `connect`, `disconnect`, `isConnected`, `status`,
  `getActiveNetwork`, `listAccounts`, `getPrimaryAccount`, `signMessage`, `prepareExecute` and
  `ledgerApi`, plus a `request()` escape hatch. (`ledgerApi` is a narrow reader, not a full Ledger
  API proxy — see the README's Quirks.)
- `submitAndWait()`, which resolves with the terminal `txChanged` event so the ledger `updateId` is
  available without wiring an event listener.
- Typed events — `statusChanged`, `accountsChanged`, `txChanged`, `connected` — with `on()`
  returning an unsubscribe function.
- `GroftyRpcError` carrying stable numeric codes, with `isUserRejection` and `isUnauthorized`
  helpers, and `toGroftyRpcError` for normalizing anything a provider throws.
- Announce-based discovery helpers: `collectAnnouncedWallets`, `waitForGroftyProvider`.
- React bindings at `@groftylabs/dapp-sdk/react`: `GroftyProvider`, `useGrofty`, `useGroftyAccount`,
  `useGroftyEvent`, `useConnect`, `useDisconnect`, `useSignMessage`, `useSubmitTransaction`.
