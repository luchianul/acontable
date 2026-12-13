// Run with: npm test — checks how PC and phone data are merged
const assert = require("assert");
const S = require("../www/sync.js");
const now = Date.now();

const pc = { set: { myVat: "BE0123", apiKey: "secret-pc", rate: "0.50" }, setU: 100,
  items: [{ id: 1, vendor: "Orange", total: "109.00", inv: "260", u: 10 }, { id: 2, vendor: "Shell", total: "50.00", u: 10 }],
  income: [{ id: 10, client: "A", total: "100", u: 5 }], del: {} };
const phone = { set: { myVat: "BE0123", apiKey: "", rate: "0.45" }, setU: 200,
  items: [{ id: 2, vendor: "Shell", total: "55.00", u: 20 }, { id: 3, vendor: "Bakery", total: "4.20", u: 30 },
          { id: 4, vendor: "Orange", total: "109.00", inv: "260", u: 31 }],
  income: [], del: { 10: now } };

const m = S.merge(pc, phone);
assert.deepStrictEqual(m.items.map(x => x.id).sort(), [1, 2, 3]);          // 4 is the same e-invoice as 1
assert.strictEqual(m.items.find(x => x.id === 2).total, "55.00");          // newer edit wins
assert.strictEqual(m.income.length, 0);                                    // deleted on the phone
assert.strictEqual(m.set.rate, "0.45");                                    // newer settings win
assert.strictEqual(m.set.apiKey, "secret-pc");                             // API key never travels
assert.ok(!("apiKey" in S.outgoing(pc).set));

// merging both ways gives the same result
const m2 = S.merge(phone, pc);
assert.deepStrictEqual(m2.items.map(x => x.id).sort(), [1, 2, 3]);
assert.strictEqual(m2.items.find(x => x.id === 2).total, "55.00");

// an edit made after a deletion brings the item back; an older one does not
const r = S.merge({ items: [{ id: 7, u: now + 5 }], income: [], del: {}, set: {} }, { items: [], income: [], del: { 7: now }, set: {} });
assert.strictEqual(r.items.length, 1);
const pm = S.merge({ items: [], income: [], del: {}, set: {}, plati: { tpl: [], m: { "2026-12": [{ n: "Rent", p: false }] }, u: 1 } },
                   { items: [], income: [], del: {}, set: {}, plati: { tpl: [], m: { "2026-12": [{ n: "Rent", p: true }] }, u: 2 } });
assert.strictEqual(pm.plati.m["2026-12"][0].p, true);                    // newer payments list wins
console.log("ok   sync merge");
