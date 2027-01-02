// Run with: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { busyShop, nextStep } from "../src/lib/counter-demo.ts";

function run(tills, steps = 200) {
  let shop = { ...busyShop(), tills };
  for (let i = 0; i < steps; i++) {
    shop = nextStep(shop);
    const inside = shop.shoppers.filter((s) => s.place === "line" || s.place === "till");
    const spots = inside.map((s) => `${s.place}${s.spot}`);
    assert.equal(new Set(spots).size, spots.length, "two people in one spot");
    assert.ok(shop.shoppers.filter((s) => s.place === "line").length <= 6);
  }
  return shop;
}

test("one till loses people, and a second till fixes it", () => {
  const one = run(1);
  const two = run(2);
  assert.ok(one.left > 10, `left: ${one.left}`);
  assert.ok(two.left <= 3, `left: ${two.left}`);
  assert.ok(two.served > one.served);
});

test("the demo opens on a busy line", () => {
  assert.ok(busyShop().shoppers.filter((s) => s.place === "line").length >= 3);
});
