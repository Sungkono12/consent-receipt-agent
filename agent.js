// Consent receipts + hash-chained audit log. SHA-256 via WebCrypto / Node crypto.
async function sha256(text) {
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(text).digest("hex");
}
export class ConsentAgent {
  constructor() { this.receipts = new Map(); this.log = []; this.revoked = new Set(); }
  async issue({ owner, scope, ttlSeconds, now = Date.now() }) {
    const nonce = Math.random().toString(36).slice(2, 10);
    const receipt = { owner, scope, issuedAt: now, expiresAt: now + ttlSeconds * 1000, nonce };
    receipt.commitment = await sha256(JSON.stringify(receipt));
    this.receipts.set(receipt.commitment, receipt);
    await this.record("issue", receipt.commitment, scope);
    return receipt;
  }
  revoke(commitment) { this.revoked.add(commitment); }
  async act(commitment, scope, now = Date.now()) {
    const r = this.receipts.get(commitment);
    let decision = "allow", reason = "consent valid";
    if (!r) { decision = "refuse"; reason = "unknown receipt"; }
    else if (this.revoked.has(commitment)) { decision = "refuse"; reason = "consent revoked"; }
    else if (now > r.expiresAt) { decision = "refuse"; reason = "consent expired"; }
    else if (r.scope !== scope) { decision = "refuse"; reason = "scope mismatch"; }
    await this.record(decision, commitment, `${scope}: ${reason}`);
    return { decision, reason };
  }
  async record(kind, commitment, detail) {
    const prev = this.log.at(-1)?.hash ?? "GENESIS";
    const entry = { kind, commitment, detail, prev };
    entry.hash = await sha256(JSON.stringify(entry));
    this.log.push(entry);
    return entry;
  }
  async verifyLog() {
    let prev = "GENESIS";
    for (const e of this.log) {
      if (e.prev !== prev) return false;
      const { hash, ...rest } = e;
      if (await sha256(JSON.stringify(rest)) !== hash) return false;
      prev = hash;
    }
    return true;
  }
}
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("agent.js")) {
  const agent = new ConsentAgent();
  const receipt = await agent.issue({ owner: "demo-user", scope: "read:balance", ttlSeconds: 3600 });
  console.log(await agent.act(receipt.commitment, "read:balance"));
  console.log(await agent.act(receipt.commitment, "send:funds"));
  agent.revoke(receipt.commitment);
  console.log(await agent.act(receipt.commitment, "read:balance"));
  console.log("log valid:", await agent.verifyLog());
}
