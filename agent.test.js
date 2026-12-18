import test from "node:test";
import assert from "node:assert";
import { ConsentAgent } from "./agent.js";

test("valid consent allows, wrong scope refuses", async () => {
  const a = new ConsentAgent();
  const r = await a.issue({ owner: "u", scope: "read:balance", ttlSeconds: 60 });
  assert.equal((await a.act(r.commitment, "read:balance")).decision, "allow");
  assert.equal((await a.act(r.commitment, "send:funds")).decision, "refuse");
});
test("expired and revoked consent refuse", async () => {
  const a = new ConsentAgent();
  const r = await a.issue({ owner: "u", scope: "read:balance", ttlSeconds: 1, now: 0 });
  assert.equal((await a.act(r.commitment, "read:balance", 5000)).reason, "consent expired");
  const r2 = await a.issue({ owner: "u", scope: "read:balance", ttlSeconds: 60 });
  a.revoke(r2.commitment);
  assert.equal((await a.act(r2.commitment, "read:balance")).reason, "consent revoked");
});
test("audit log verifies and detects tampering", async () => {
  const a = new ConsentAgent();
  const r = await a.issue({ owner: "u", scope: "read:balance", ttlSeconds: 60 });
  await a.act(r.commitment, "read:balance");
  assert.equal(await a.verifyLog(), true);
  a.log[0].detail = "tampered";
  assert.equal(await a.verifyLog(), false);
});
