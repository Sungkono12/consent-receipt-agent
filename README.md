# Consent Receipt Agent

One-sentence pitch: an agent that may only touch private data after it holds a
signed, expiring, revocable consent receipt, with a hash-chained audit log
anyone can verify.

Built for the **Terminal 3 Build+Scale Agent Micro Grant** (DoraHacks,
US$1,800 pool for the top 2 builders, submissions close 24 Dec 2026 22:59 WIB).
Scoring is 80% traction, so this repo is the working core; the DoraHacks BUIDL,
demo video and user push still need to happen before the deadline.

## What it does

- Issues consent receipts: who, what scope, expiry, nonce, SHA-256 commitment.
- The agent checks scope and expiry before every private-data action and
  refuses, with a reason, when consent is missing, expired or revoked.
- Every decision is appended to a hash-chained log; tampering with any entry
  breaks verification of the whole chain.

## Run

Open `index.html`, or `node agent.js`. Tests: `node --test`.
Honest limit: demo cryptography in the browser (SHA-256 commitments), designed
to map onto Terminal 3 TEE vaults; it is not itself a TEE.
