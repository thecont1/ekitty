# ekitty Privacy Policy

Effective 31 December 2026 · applies to every ekitty deployment, including self-hosted copies.

---

## The short version

ekitty keeps your portfolio to itself. Everything you see is computed inside your own browser, from a spreadsheet you supply. There are no accounts, no brokerage links, no sync. One feature — Mr. Bungles, our resident glass cat — can send a small numerical digest to the AI provider you choose. Saving the provider setup stores your provider URL, model, and API key only in this browser's local storage; there is no central settings repository. Clicking Mr. Bungles sends that configuration and the numerical digest to the chosen AI provider. Nothing else ever leaves this page.

If you stop reading here, you have not missed anything we would rather you not know.

## What we never collect

- Your portfolio, your trades, your balances
- Your name, email, or any account identifier
- Your provider API key in any central account or database
- IP logs beyond the unremarkable bookkeeping of any web server
- Cookies — ekitty sets none

Your portfolio file is parsed locally and stays inside your browser's local storage. Clearing your browser data removes it completely. For the strictest posture, self-host ekitty: the whole application, and even its small relay, can run on a machine you own.

## What Mr. Bungles sends — and only when you ask

Mr. Bungles answers on request, powered by the OpenAI-compatible provider you enter under **Settings → Mr. Bungles (AI)**. A self-hoster may also supply server defaults, but browser setup takes precedence.

When you click Mr. Bungles — and only then — your provider configuration and a digest of about one screen's worth of numbers travel through the app relay to that service:

- portfolio totals (invested amount, current value, net P&L)
- a handful of holdings by name, with their currency figures and calculated statuses
- which view, lens, instrument mode, and search scope you are looking at

The digest consists entirely of _numbers ekitty has already computed_. It contains no personal identifiers and no connection to your brokerage. The request is not stored by us — not the digest, not the response, not usage statistics. Mr. Bungles' brief cache lives in the relay's memory and expires in moments.

## The provider key

If you enter an API key, ekitty stores it unencrypted in this browser's local storage alongside the provider URL and model. It is not written to any central repository or server database, and the relay does not log it. The key is sent only when you ask Mr. Bungles to contact your provider. **Clear setup** removes the saved configuration and key from this browser. Anyone or any script with access to this browser profile may be able to read local storage, so use a trusted device and clear setup when finished.

Self-hosters may optionally configure a server-side provider through environment variables. Those defaults are used only when no browser provider setup is saved; server defaults never enter the client bundle. A browser-supplied provider always requires its own API key.

## Third parties

The only third parties ekitty contacts:

1. **Google Fonts**, for two typefaces (your browser shares its IP with fonts.google.com, as with any font request), unless you self-host the fonts.
2. **The AI provider you configure under Settings → Mr. Bungles (AI)**, only upon clicking Mr. Bungles.
3. **The deployment's analytics endpoint**, only when the deployment has opted in — ekitty ships with analytics off by default; an enabled deployment sends Umami page-view and navigation telemetry to its configured endpoint, never portfolio data.

Any processing of the digest by the AI provider is governed by the deployment's agreement with that provider. Self-hosters choose a provider whose terms suit them; that freedom is the entire point of the bring-your-own-deployment design.

## Children

ekitty is a glorified graph of cats. It does not knowingly collect anything from anyone, of any age, because it does not collect anything at all.

## Changes

If this policy ever changes, the page you are reading is the authoritative copy, versioned openly in the public repository with the date above. No change will ever make data collection opt-out-by-default.

## A note on advice

Mr. Bungles occasionally says "sell that kitty." Remember he is, in the final analysis, a cat. A splendidly confident, well-read, impeccably-behaved cat — but a cat. Nothing in ekitty constitutes financial, tax, or investment advice, in India or anywhere; consult a human professional for decisions that carry money or liability.

## Questions

Write to [ms@thecontrarian.in](mailto:ms@thecontrarian.in). You will receive a human answer.

— Mahesh Shantaram · [thecontrarian.in](https://thecontrarian.in)
