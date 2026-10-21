# Grofty Wallet — Getting Started

A practical guide for developers who know MetaMask but are new to Canton: what Grofty is, which
networks it supports, and how to go from install to your first connected dApp.

Applies to Grofty Wallet **2.0.4 or newer** on Canton Network Mainnet. Building a dApp? The
integration reference is the [SDK README](../README.md).

## Contents

1. [Quick facts](#quick-facts)
2. [What is Grofty?](#what-is-grofty)
3. [Supported networks and assets](#supported-networks-and-assets)
4. [Coming from MetaMask?](#coming-from-metamask)
5. [Install Grofty Wallet](#install-grofty-wallet)
6. [Sign up for a Grofty account](#sign-up-for-a-grofty-account)
7. [Create your wallet](#create-your-wallet)
8. [Enable bridge access and preapprovals](#enable-bridge-access-and-preapprovals)
9. [Fund your wallet](#fund-your-wallet)
10. [Connect Grofty to a Canton dApp](#connect-grofty-to-a-canton-dapp)
11. [Common misconceptions](#common-misconceptions)
12. [Troubleshooting](#troubleshooting)
13. [Security best practices](#security-best-practices)
14. [FAQ and support](#faq-and-support)

## Quick facts

| Item | Details |
|---|---|
| Install | [Grofty Wallet on the Chrome Web Store](https://chromewebstore.google.com/detail/ojlgdkgfbpkjceancgnniegbgadgmhig) |
| Browsers | Chrome, Brave, Arc and Microsoft Edge — all install from the Chrome Web Store |
| Minimum version | Grofty Wallet **2.0.4** |
| Access | Invitation only — an admin reviews each request by hand and emails the code |
| Network | Canton Network **Mainnet** — there is no testnet or devnet mode |
| Chains in the wallet | Canton · Ethereum · Base · Monad, bridged inside the wallet |
| Your address | Canton **Party ID**, e.g. `alice::1220a4f3…` — no RPC or chain ID to add |
| dApp integration | CIP-0103 provider `window.cantonWallet` · SDK `@groftylabs/dapp-sdk` |
| Help | Telegram [t.me/Grofty_Community](https://t.me/Grofty_Community) · [wallet@grofty.cc](mailto:wallet@grofty.cc) |

## What is Grofty?

Grofty Wallet is a **non-custodial, multi-chain browser wallet and transaction gateway for the
Canton Network**. It gives you a Canton identity (a *Party ID*), lets you hold, send and receive
Canton Coin (CC) and USDCx, swap between them, bring liquidity in from Ethereum, Base and Monad, and
connect to Canton applications through CIP-0103, the Canton dApp standard.

Grofty is built by **WinNode**, a blockchain infrastructure provider operating validators on more
than 28 networks. Your Canton party is hosted on Grofty's validator, while your private keys are
generated, encrypted and kept on your own device.

### What you can do today

- **Canton wallet and Party ID** — create a new Canton party in about two minutes, or import an
  existing one.
- **CC and USDCx** — view balances, send and receive, with the fee shown before you confirm.
- **Swap** — convert between CC and USDCx inside the wallet.
- **Bridge** — move ETH, USDC or MON from Ethereum, Base or Monad into Canton as CC or USDCx.
- **Connect to Canton dApps** — a CIP-0103 provider that any CIP-0103 wallet picker (such as
  PartyLayer) discovers automatically, plus a typed SDK for builders.
- **Security by default** — keys encrypted locally (Argon2id + AES-256-GCM), auto-lock, brute-force
  lockout, and a per-site connection list you can revoke.

> [!NOTE]
> **One recovery phrase, two kinds of address.** Your 24-word recovery phrase derives both your
> Canton signing key (behind your Party ID) and a standard EVM address, which is the same on
> Ethereum, Base and Monad.

## Supported networks and assets

| Network | Assets | What you can do in Grofty | dApps can connect |
|---|---|---|---|
| **Canton Network** (Mainnet) | CC (Canton Coin), USDCx | Hold, send, receive, swap CC ↔ USDCx | **Yes** — CIP-0103, network ID `canton:da-mainnet` |
| **Ethereum** (chain ID 1) | ETH, USDC | Hold, send, bridge into Canton | No |
| **Base** (chain ID 8453) | ETH | Hold, send, bridge into Canton | No |
| **Monad** (chain ID 143) | MON | Hold, send, bridge into Canton | No |

Assets bridge directly inside the wallet — you don't need a separate bridge site. USDCx is USDC
issued on Canton through Circle's xReserve: 1 USDCx = 1 USDC.

> [!WARNING]
> **Mainnet only — real funds.** Grofty runs on Canton Network Mainnet. There is no testnet or
> devnet mode and no network switcher, so every transaction you approve moves real assets. Test
> with small amounts.

> [!NOTE]
> **Grofty does not replace MetaMask for EVM dApps.** Grofty does not inject `window.ethereum`.
> Ethereum, Base and Monad are available inside the wallet for balances, sending and bridging;
> websites connect to Grofty only through its Canton provider.

## Coming from MetaMask?

Most of what you know carries over. These are the differences that matter.

| | MetaMask | Grofty Wallet |
|---|---|---|
| **Your address** | A `0x…` address | A **Party ID**, e.g. `alice::1220a4f3…`. The readable name prefix is **not** unique, so always copy the full string |
| **Adding a network** | RPC URL + chain ID | Nothing to add. Canton isn't an EVM chain; Grofty connects to it natively |
| **Getting started** | Install and create a phrase | Request access, wait for an admin to email your invitation code, then register |
| **Passwords** | One password | Two. The **Account Password** signs you in to Grofty; the **Extension Password** stays on your device, unlocks the wallet and approves transactions |
| **Networks** | Switch freely, including testnets | Canton **Mainnet** only |
| **Fees** | Gas paid in ETH | Canton transfer fees are paid in **CC** — also when you send USDCx |
| **Receiving** | Anyone can send you tokens | Receiving is opt-in. With **preapproval** enabled, transfers settle automatically; without it, each one arrives as an offer you must accept |
| **Recovery** | The phrase alone restores the wallet | Recovery phrase **plus** Party ID, signed in to your Grofty account |
| **dApp provider** | `window.ethereum`, EIP-1193, EIP-6963 | `window.cantonWallet`, CIP-0103, `canton:announceProvider` |

## Install Grofty Wallet

1. Open the official listing:
   **[Grofty Wallet on the Chrome Web Store](https://chromewebstore.google.com/detail/ojlgdkgfbpkjceancgnniegbgadgmhig)**.
2. Check the listing: name **Grofty Wallet**, publisher **grofty.cc**, version **2.0.4 or newer**.
3. Click **Add to Chrome**, then **Add extension**.
4. Pin it: click the puzzle-piece icon in the toolbar and pin **Grofty Wallet**, so it's easy to
   find.
5. Click the Grofty icon to open the wallet.

| Browser | Status |
|---|---|
| Google Chrome | Supported |
| Brave, Arc and other Chromium browsers | Supported — install from the Chrome Web Store |
| Microsoft Edge | Supported — install from the Chrome Web Store and choose **Allow extensions from other stores** when Edge asks |
| Firefox, Safari, mobile | Not available yet — use a Chromium-based desktop browser |

> [!CAUTION]
> **Install only from the official link.** Grofty will never ask for your recovery phrase — not by
> direct message, email or support ticket. Anyone who asks for it is trying to steal your funds.

## Sign up for a Grofty account

Grofty is invitation-only, and **access requests are reviewed by an admin by hand**, so plan for a
wait between requesting access and registering.

### Step 1 — Request access

1. Open the extension and choose **Create New Wallet**.
2. Enter your email and click **Continue**, leaving the invitation-code box unticked.
3. You'll see *"Request Submitted"*: *"Admin will review it and send an invitation code to your
   email."*
4. Wait for the email. Approval is manual, so delays are expected — check spam and promotions if
   the code doesn't appear.

### Step 2 — Register with the code

1. Reopen the extension, choose **Create New Wallet**, enter your email and tick **I have an
   invitation code**, then click **Continue**.
2. On **Register with Invitation Code**, paste the code, set an **Account Password** (at least 8
   characters) twice and click **Register**.
3. On **Verify Email**, enter the 6-digit code sent to your inbox and click **Verify**. No email?
   Check spam, then use **Resend Code** (available after 60 seconds).
4. When you see *"Email verified! Please sign in to continue."*, sign in with your email and
   Account Password.

> [!TIP]
> **Already have a code?** Tick **I have an invitation code** on the first screen and register
> straight away — there's no need to file an access request and wait for one. Already registered?
> Use **Already Have Access? Sign In**.

## Create your wallet

After you sign in for the first time, the dashboard shows *"No wallets yet."* Click **Create**.

### Step 1 — Set your Extension Password

- **Party Hint (optional)** becomes the readable first part of your Party ID, for example
  `myteam::1220…`. Counterparties can see it, so don't use personal information.
- **Extension Password** — 8 to 128 characters, entered twice. Make it different from your Account
  Password. It never leaves this device and is used to unlock the extension, decrypt your signing
  key and approve transactions.

Click **Generate Recovery Phrase**.

### Step 2 — Back up your recovery phrase offline

Grofty shows a **24-word recovery phrase**. Write the words down in order and store them offline.
When you're done, click **Saved — Create Wallet**.

Grofty now creates your party on Canton. This may take 1–2 minutes — **do not close the extension**
while *"Creating wallet on Canton…"* is showing.

> [!CAUTION]
> **Your recovery phrase is not stored on Grofty's servers.** If you lose both the phrase and this
> device, nobody — including Grofty — can recover the wallet.

### Step 3 — Confirm the phrase

Your **Party ID** is now assigned; use **Copy Party ID** to save it next to your phrase. Then enter
the five words Grofty asks for (for example *Word #7*) and click **Confirm**.

### Importing an existing Canton wallet

Choose **Import** on the dashboard (or **Settings → Manage Wallet**). Enter your **Canton Party ID**
(`hint::fingerprint`), paste your recovery phrase (12 or 24 words), set an Extension Password and
an optional label, then click **Import Wallet**. The party must already exist on Canton and the
phrase must match it. A Grofty account holds one active wallet at a time.

## Enable bridge access and preapprovals

A fresh wallet can't yet receive assets automatically or move USDCx across the bridge. Two things
finish the setup, and **both are required**.

### Step 1 — Bridge onboarding (USDCx)

1. When the **USDCx Setup Required** prompt appears, click **Open USDCx**. You can also reach the
   same screen from the dashboard's USDCx menu.
2. In the USDCx view, the **Onboarding required** banner reads *"Create your bridge agreement to
   enable deposits and withdrawals."* Click **Onboard**.
3. The **Enable Bridge Access** sheet explains that this creates your **Bridge User Agreement** on
   Canton Network. Click **Confirm Onboarding** and approve with your Extension Password.

> [!WARNING]
> **Don't skip onboarding.** Until the bridge agreement exists, USDCx deposits and withdrawals won't
> work, and **Enable USDCx** in Wallet Profile stays greyed out with the hint *"Complete bridge
> onboarding first"*.

### Step 2 — Turn on preapprovals in Wallet Profile

Open **Wallet Profile** from the dashboard (the Wallet Readiness screen also has **Open Wallet
Profile**) and scroll down to the wallet rows. Each row shows **Enabled** or **Not Enabled**.

| Row | Button | What it does |
|---|---|---|
| CC Preapproval | **Enable CC** | Lets incoming CC transfers settle automatically |
| USDCx PreApproval | **Enable USDCx** | Lets incoming USDCx transfers settle automatically — needs bridge onboarding first |
| UTXO Merge Delegation | **Enable** | Lets Grofty tidy up your coin UTXOs so balances stay usable |
| Bridge Onboarding | **Open USDCx** | Shows **Onboarded** once the bridge agreement exists |

> [!CAUTION]
> **Enabling preapproval is mandatory.** Without it, incoming transfers cannot settle
> automatically: every transfer arrives as an offer that you have to accept by hand, and the
> sender's funds stay locked until you do.

The **Wallet Readiness** screen runs the same checks in one place — the badge reads **Ready** or
**Setup Required**, and **Enable Required Setup** followed by **Recheck Status** turns everything
on. New wallets can take a few moments before the ledger status updates.

### Step 3 — Copy your full Party ID

In **Wallet Profile**, the **Party ID** row shows your Canton address in the form `name::1220…`.
Use **Copy** (*Copy full Party ID*) — the value on screen is shortened for display.

> [!NOTE]
> **The name prefix is not unique.** Anyone can pick the same Party Hint, so `alice::1220a4f3…` and
> `alice::1220ff21…` are different wallets. Always share and paste the complete Party ID, including
> everything after `::`.

## Fund your wallet

- **Find your Party ID.** Open **Receive**. For CC and USDCx, Grofty shows *Your Party ID*; for
  ETH, USDC and MON it shows *Your EVM Address*.
- **Receive on Canton.** Share your full Party ID with another Canton wallet, or with an exchange
  that supports Canton withdrawals.
- **Bridge in.** Use **Bridge** to move ETH (Ethereum or Base), USDC (Ethereum) or MON (Monad) into
  Canton as CC or USDCx. Review the quote and fee before you confirm; USDC deposits into USDCx take
  about 5 minutes.
- **Swap.** Convert between CC and USDCx inside the wallet.

> [!TIP]
> **Keep a CC buffer.** Canton transfer fees are paid in CC — including when you send USDCx. Grofty
> shows the amount, fee and total on every confirmation screen.

## Connect Grofty to a Canton dApp

1. Open the dApp and click its **Connect wallet** button. If a wallet picker appears (for example
   PartyLayer), choose **GROFTY Wallet**.
2. Grofty opens a **Connection Request**: *"‹site› wants to connect to your wallet."* Check that the
   site address is the one you expect, then click **Connect**. You must be signed in; unlocking is
   not required just to connect.
3. The dApp can now see your Party ID, public key and network. It still cannot move anything
   without your approval.
4. When the dApp needs a signature or submits a transaction, Grofty shows a **Signature Request**
   or **Transaction Request**. Simple transfers show the recipient Party ID, amount and memo;
   custom Daml commands are shown exactly as they will be submitted — review them carefully.
5. Click **Approve** — or, if the wallet is locked, enter your Extension Password and click
   **Unlock & Approve**. Click **Reject** to decline.
6. To disconnect a site, open **Settings → Connected Sites** and click **Revoke**.

> [!NOTE]
> **Requests expire after 3 minutes.** If an approval isn't answered in time, the dApp receives an
> error and has to send the request again. Don't see the prompt? Look for a Grofty popup window
> behind your browser.

## Common misconceptions

**"Registration is instant."**
It isn't. Every access request is approved by an admin by hand, and the invitation code arrives by
email afterwards. Request access early, and check spam and promotions if the code seems slow.

**"Bridge onboarding is optional."**
It isn't. Open the USDCx view and click **Onboard** to create your Bridge User Agreement first.
Skip it and deposits and withdrawals won't work, and USDCx preapproval can't be enabled.

**"I can skip preapproval and still receive tokens."**
Only manually. Without preapproval, inbound transfers stay pending as offers until you accept each
one; they never settle automatically.

**"Which RPC URL and chain ID do I add?"**
None. Canton isn't an EVM chain, so there's no custom network to configure — Grofty handles
connectivity natively.

**"A Party ID is just a renamed 0x address."**
No. Canton addresses look like `name::1220…`, and the readable name prefix isn't unique — two
wallets can share the same prefix. Always copy and share the full string.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| *"Request Submitted"* and nothing since | The request is waiting for manual admin approval | Wait for the invitation code by email; check spam and promotions |
| Invitation code not accepted | A typo, or the code has expired | Copy the code exactly (letters are upper-cased automatically). Still failing? Ask in Telegram |
| No 6-digit verification email | Spam filter or delivery delay | Check spam and promotions, then click **Resend Code** after 60 seconds |
| Password rejected when unlocking | Account Password used instead of Extension Password | **Account Password** signs you in to Grofty. **Extension Password** unlocks and approves on this device |
| USDCx deposits or withdrawals unavailable | Bridge onboarding never completed | USDCx view → **Onboard** → **Confirm Onboarding** |
| **Enable USDCx** is greyed out | *"Complete bridge onboarding first"* | Finish bridge onboarding, then enable USDCx preapproval in Wallet Profile |
| *"Transfer offer created. The receiver must accept it to complete the transfer."* | The recipient hasn't enabled receive preapproval | The recipient accepts it in the dashboard's pending offers, then enables preapproval so it doesn't happen again |
| **Wallet Setup Required** before a swap or bridge | Readiness checks are incomplete | Click **Set Up Now**, or open Wallet Profile and enable the missing rows |
| *"Receiver must be a valid Party ID (hint::fingerprint)."* | A 0x address or a truncated Party ID was pasted | Paste the full Party ID, including everything after `::` |
| *"Insufficient CC balance…"* | Amount + CC fee exceeds your CC balance — this also applies to USDCx sends | Top up CC, or send a smaller amount |
| **Extension Locked** | Auto-lock (30 minutes by default) or the browser was restarted | Click **Unlock Extension**. Change the timer in **Settings → Security** (1–240 minutes) |
| *"Too many failed password attempts…"* | Brute-force protection after 3 wrong passwords | Wait it out: 30 seconds, then 5 minutes, 1 hour, doubling up to 24 hours |
| The dApp says no wallet was found | Extension disabled or outdated, or the page loaded before installation | Update to 2.0.4+, make sure the extension is enabled, then reload the dApp |
| dApp error `4100` | Site not connected, or you're signed out of Grofty | Sign in to the extension, then connect again |
| dApp error `-32603` after waiting | The approval request expired (3 minutes) | Retry and approve promptly; look for a popup behind the browser window |
| **Wallet Read-Only** | The imported party isn't hosted by Grofty yet | Unlock the extension and click **Enable Hosting** |
| *"Request timeout… Check Activity before retry."* | Slow network or ledger response | Check **Activity** first — the transaction may have gone through — before sending again |
| Deposit to an exchange doesn't arrive | Exchanges identify Canton deposits by memo | Always fill in the **Memo** field the exchange gives you |

## Security best practices

- Write your recovery phrase on paper or metal. Never keep it in screenshots, cloud notes or chat.
- Use a unique Extension Password that is different from your Account Password.
- Connect only to sites you trust, and check the site address on every request.
- Read custom Daml commands before approving — Grofty shows them exactly as they will be submitted.
- Revoke sites you no longer use in **Settings → Connected Sites**.
- Keep auto-lock enabled (30 minutes by default).
- Report vulnerabilities privately to [security@grofty.cc](mailto:security@grofty.cc).

## FAQ and support

**Is Grofty custodial?**
No. Your recovery phrase and private keys are generated and encrypted on your device and never
leave it. Grofty cannot move your funds or recover your phrase.

**Why do I need an email account for a non-custodial wallet?**
Your Canton party is hosted on Grofty's validator. The account links you to that hosting and to
services such as preapprovals, bridging and swaps. Your keys still never leave your device.

**Do I need to add a network, RPC URL or chain ID?**
No. Canton isn't an EVM chain and Grofty connects natively. The chain IDs in
[Supported networks and assets](#supported-networks-and-assets) apply only to the EVM chains the
wallet bridges from.

**Can I use my MetaMask recovery phrase?**
Not directly. Importing requires a Canton Party ID that already belongs to that phrase. If you've
never used Canton, create a new Grofty wallet.

**Is there a testnet or devnet?**
No — Grofty is Mainnet only. Build and test your Daml logic in a local Canton environment first,
then run end-to-end tests with Grofty using small amounts.

**Do I need CC to get started?**
Yes, for fees. Canton transfer fees are paid in CC, including for USDCx transfers. Keep a small CC
balance at all times.

**Someone sent me CC, but it hasn't arrived.**
If receive preapproval isn't enabled, the transfer arrives as an offer. Accept it in the
dashboard's pending offers, then enable preapproval in Wallet Profile so future transfers settle
automatically.

**Can EVM dApps connect to Grofty?**
No. Grofty holds and bridges ETH, USDC and MON, but it doesn't inject `window.ethereum`. Keep using
MetaMask for EVM dApps.

### Support and resources

| Resource | Link |
|---|---|
| Install | [Chrome Web Store — Grofty Wallet](https://chromewebstore.google.com/detail/ojlgdkgfbpkjceancgnniegbgadgmhig) |
| Website | [grofty.cc](https://grofty.cc) |
| Documentation | [grofty.cc/docs](https://www.grofty.cc/docs) |
| Community (Telegram) | [t.me/Grofty_Community](https://t.me/Grofty_Community) |
| Updates (X) | [x.com/grofty_labs](https://x.com/grofty_labs) |
| Email support | [wallet@grofty.cc](mailto:wallet@grofty.cc) |
| Security reports | [security@grofty.cc](mailto:security@grofty.cc) |
| dApp SDK | [github.com/groftywallet/grofty-dapp-sdk](https://github.com/groftywallet/grofty-dapp-sdk) · [npm](https://www.npmjs.com/package/@groftylabs/dapp-sdk) |

**Video walkthroughs**

- [Browser extension overview](https://drive.google.com/file/d/15YvFnKNAJcQ05hI_Il5jLtLTVBTfzSzN/view)
- [Onboarding with an invitation code](https://drive.google.com/file/d/1DLBQqijYXn7pkvpUy5CpMt8RDLD_EJPt/view)
- [Creating a wallet](https://drive.google.com/file/d/1KqADAlfvYWCZJFLdBNxkz3S-1OCUB-a7/view)
- [Bridging into Canton](https://drive.google.com/file/d/1cduHJeUKODzFjrD3Y_Vz8FuIQzTRjJ6u/view)
- [Swapping CC to USDCx](https://drive.google.com/file/d/1MHGmKplp3OMxJJLKW97tRoarSEmXYO93/view)
  and [USDCx to CC](https://drive.google.com/file/d/12_vTOXj1w-VUBfKOhL40jEXZcdYzuvWA/view)

*Grofty Wallet is non-custodial: you are responsible for safeguarding your recovery phrase and for
every transaction you approve.*
