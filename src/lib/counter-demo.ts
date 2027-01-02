// The pretend shop on the /counter landing page. It only illustrates the idea:
// there is no camera. Each step is ten pretend seconds, and it plays out the
// same way every time.

export const STEP_SECONDS = 10;
const ARRIVE_EVERY = 3;
const SERVE_STEPS = 5;
/** Patience differs from person to person, in steps. */
const PATIENCE = [11, 16, 9, 20, 13];
const LINE_LIMIT = 6;

export interface Shopper {
  id: number;
  place: "line" | "till" | "served" | "left";
  /** Place in the line, or which till. */
  spot: number;
  /** Steps spent in the current place. */
  steps: number;
}

export interface Shop {
  step: number;
  tills: 1 | 2;
  nextId: number;
  shoppers: Shopper[];
  served: number;
  left: number;
}

export function nextStep(shop: Shop): Shop {
  const step = shop.step + 1;
  let { nextId, served, left } = shop;

  // People who were on their way out have gone. Everyone else has aged a step.
  const shoppers = shop.shoppers
    .filter((s) => s.place === "line" || s.place === "till")
    .map((s) => ({ ...s, steps: s.steps + 1 }));

  for (const s of shoppers) {
    if (s.place === "till" && s.steps >= SERVE_STEPS) {
      s.place = "served";
      served += 1;
    } else if (s.place === "line" && s.steps >= PATIENCE[s.id % PATIENCE.length]) {
      s.place = "left";
      left += 1;
    }
  }

  for (let till = 0; till < shop.tills; till++) {
    if (shoppers.some((s) => s.place === "till" && s.spot === till)) continue;
    const first = shoppers.find((s) => s.place === "line");
    if (first) Object.assign(first, { place: "till", spot: till, steps: 0 });
  }

  const line = shoppers.filter((s) => s.place === "line");
  if (step % ARRIVE_EVERY === 0 && line.length < LINE_LIMIT) {
    const shopper: Shopper = { id: nextId++, place: "line", spot: 0, steps: 0 };
    shoppers.push(shopper);
    line.push(shopper);
  }
  line.forEach((s, i) => (s.spot = i));

  return { ...shop, step, nextId, shoppers, served, left };
}

/** A shop that's already busy, so the demo has something to show at once. */
export function busyShop(): Shop {
  let shop: Shop = { step: 0, tills: 1, nextId: 0, shoppers: [], served: 0, left: 0 };
  for (let i = 0; i < 30; i++) shop = nextStep(shop);
  return { ...shop, served: 0, left: 0 };
}
