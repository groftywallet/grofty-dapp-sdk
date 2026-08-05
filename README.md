# @groftylabs/dapp-sdk

Connect a dApp to [Grofty Wallet](https://grofty.cc) over **CIP-0103**, the Canton dApp standard.

- **Zero runtime dependencies.** Nothing is pulled into your bundle but this package.
- **SSR-safe.** Importing it on a server does nothing; every `window` access is guarded.
- **Typed end to end**, including the places where the wallet diverges from the bare spec.
- **Errors carry stable numeric codes.** Branch on `code`, never on message text.

You do **not** need this package to support Grofty. Grofty announces itself over
`canton:announceProvider`, so any CIP-0103 aggregator — [PartyLayer](https://partylayer.xyz), for
one — already reaches it with no wallet-specific code. Reach for this SDK when you want to talk to
Grofty directly, with types.

## Install

```bash
npm install @groftylabs/dapp-sdk
```

## Quick start

```ts
import { createGroftyClient, isUserRejection } from '@groftylabs/dapp-sdk';

const grofty = await createGroftyClient();
if (!grofty) {
  // Not installed, or this page is server-rendered.
  return;
}

try {
  await grofty.connect();
  const account = await grofty.getPrimaryAccount();
  console.log('connected as', account?.partyId);
} catch (error) {
  if (isUserRejection(error)) {
    console.log('the user said no');
  } else {
    throw error;
  }
}
```

## React

```tsx
import { GroftyProvider, useGroftyAccount, useConnect } from '@groftylabs/dapp-sdk/react';

function App() {
  return (
    <GroftyProvider>
      <Wallet />
    </GroftyProvider>
  );
}

function Wallet() {
  const { isConnected, account, networkId } = useGroftyAccount();
  const { connect, isConnecting, error } = useConnect();

  if (!isConnected) {
    return (
      <>
        <button onClick={() => connect()} disabled={isConnecting}>
          {isConnecting ? 'Connecting…' : 'Connect Grofty'}
        </button>
        {error && <p>Error {error.code}: {error.message}</p>}
      </>
    );
  }

  return <p>{account?.partyId} on {networkId}</p>;
}
```

React is an **optional** peer dependency. The core entry point never imports it.

## API

### Discovery

| Function | Returns |
|---|---|
| `createGroftyClient(options?)` | `Promise<GroftyClient \| null>` — null when not installed or during SSR |
| `requireGroftyClient(options?)` | `Promise<GroftyClient>` — throws `GroftyNotFoundError` instead |
| `getGroftyClient(options?)` | `GroftyClient \| null`, synchronous, only if already injected |
| `getGroftyProvider()` | the raw CIP-0103 provider, or null |
| `collectAnnouncedWallets(options?)` | every wallet answering `canton:requestProvider` |

Options: `discoveryTimeoutMs` (default 1000) bounds discovery; `timeoutMs` (default 240 000) bounds
a single request afterwards. They are separate on purpose — one waits for the extension to show up,
the other waits for the user to answer a prompt.

### Client

```ts
client.connect()                       // → ConnectResult, prompts the user
client.disconnect()
client.isConnected()                   // never prompts
client.status()                        // → StatusEvent, answers before connecting
client.getActiveNetwork()              // → { networkId: 'canton:da-mainnet' }
client.listAccounts()                  // → CantonAccount[]
client.getPrimaryAccount()             // → the account that will sign
client.signMessage(message)            // → signature string
client.prepareExecute(params)          // submit; resolves with undefined
client.submitAndWait(params)           // submit and resolve with the terminal txChanged event
client.ledgerApi({ resource })         // narrow read surface, see Quirks
client.getBalance()                    // ledgerApi({ resource: 'balance' })
client.request(method, params?)        // escape hatch, still normalizes errors
client.on(event, handler)              // → unsubscribe function
client.once(event, handler)
```

### Events

`statusChanged`, `accountsChanged`, `txChanged`, `connected` — all typed through `GroftyEventMap`.

```ts
const off = client.on('txChanged', (event) => {
  if (event.status === 'executed') console.log(event.payload.updateId);
});
```

### Errors

Every rejection is a `GroftyRpcError` with a numeric `code`.

| Code | Meaning |
|---|---|
| `4001` | user rejected the request |
| `4100` | unauthorized — origin not connected, **or** the user is signed out of the wallet |
| `-32601` | method (or `ledgerApi` resource) not found |
| `-32602` | invalid params |
| `-32603` | internal error, including an approval that timed out |

```ts
import { isUserRejection, isUnauthorized, UNAUTHORIZED } from '@groftylabs/dapp-sdk';
```

Note that a timed-out approval is `-32603`, not `4001`. The wallet distinguishes "the user declined"
from "the user never answered", and so should you.

## Quirks

Grofty's surface differs from the plain reading of CIP-0103 in four places. Each one is encoded in
the types, but they are worth knowing.

**`ledgerApi` is not a Ledger API proxy.** It serves exactly two resources, `wallets` and `balance`,
read-only. Passing a real path such as `/v2/state/active-contracts` returns `-32601`. This is
deliberate: the wallet does not forward arbitrary requests to a participant node on a web page's
behalf. Grofty therefore does not claim the `ledgerApi` capability in the PartyLayer registry.

**`prepareExecute` resolves with `undefined`.** It waits for execution to finish, but the ledger's
`updateId` arrives on the `txChanged` event rather than as a return value. Use `submitAndWait()` to
get the receipt directly — with the caveat that it correlates by watching the `pending` event it
triggered, so concurrent submissions from one page can be mixed up.

**`prepareExecute` accepts two shapes.** Either a plain transfer, `{ receiver, amount, tokenSymbol?,
memo? }`, or generic Daml commands, `{ commands }`.

**`signMessage` versus `wallet_signMessage`.** The spec method resolves to `{ signature }`; the
legacy method returns a bare string. `client.signMessage()` accepts either and always hands you the
string.

**Mainnet only.** Grofty reports `canton:da-mainnet` and does not implement network switching.

## Session restore

Grofty implements `status` and `getPrimaryAccount` without prompting, so a page reload can restore a
session silently: call `status()`, and if `connection.isConnected` is true the session is live. The
React bindings do this for you in `useGroftyAccount`.

## Compatibility

Requires Grofty Wallet **2.0.2 or newer**, the first build whose dApp bridge reaches web pages at
all — earlier releases shipped the content script as an ES module, which the browser refuses to run,
so nothing was ever injected. Against those, `createGroftyClient()` resolves to null.

## Security

- The SDK never sees a key, a seed or a password. It speaks `postMessage` to the extension, which
  does all signing behind its own approval prompts.
- Inbound messages are checked for origin and source before being trusted.
- Every request has a ceiling, so a wallet that stops answering surfaces an error instead of
  hanging your UI forever.
- No dynamic code evaluation, and no runtime dependencies — there is no third-party code in the
  path between your dApp and a signature prompt.

## License

Apache-2.0. See [LICENSE](./LICENSE).
