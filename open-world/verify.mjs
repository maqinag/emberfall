import { createCity, PLACES, BOUNDS, distance, canStand, step, interact, toggleCart, saveState } from "./world.mjs";

function walk(city, stops) {
  for (const point of stops) {
    const p = city.player;
    for (let tick = 0; tick < 900 && distance(p, point) > 0.48; tick++) {
      const yaw = Math.atan2(p.x - point.x, p.z - point.z);
      step(city, { forward: true, sprint: true }, 1 / 60, yaw);
    }
    if (distance(p, point) > 0.6) return false;
  }
  return true;
}

const xy = (x, z) => ({ x, z });

export function cityChecks() {
  const city = createCity();
  const concealed = !canStand(city, -59, -14), paidOnce = () => !interact(city);
  const firstDistrict = walk(city, [xy(0,8), xy(35,8), xy(35,-35), PLACES.heights]);
  const beacon = firstDistrict && interact(city) &&
    walk(city, [xy(35,-35), PLACES.switch]) && interact(city) &&
    walk(city, [xy(35,-34), PLACES.heights]) && interact(city);
  const cargo = walk(city, [xy(35,-34), xy(35,8), xy(2,8), xy(-46,8), PLACES.harbor]) && interact(city) &&
    walk(city, [xy(-46,9), PLACES.cart]) && toggleCart(city) &&
    walk(city, [xy(-38,8), xy(10,8), PLACES.unload]) && interact(city);
  const leftCart = toggleCart(city);
  const ledger = walk(city, [PLACES.market]) && interact(city) &&
    walk(city, [xy(3,8), xy(-43,8), PLACES.ledger]) && interact(city) &&
    walk(city, [xy(-43,8), xy(3,8), PLACES.market]) && interact(city);
  const restored = createCity(saveState(city));
  const obstacle = !canStand(city, -16, 18) && !canStand(city, BOUNDS.east + 1, 8);
  const amount = city.coins === 130 && paidOnce() && city.coins === 130;
  return [
    { name: "All three districts can be visited freely", passed: firstDistrict && Object.keys(city.discovered).length === 3 },
    { name: "Beacon can be completed first and opens the quay shortcut", passed: beacon && concealed && canStand(city, -59, -14) },
    { name: "Cargo can only be delivered on the cart and clears its crate", passed: cargo && leftCart && city.jobs.cargo === "done" },
    { name: "The retrieved ledger reopens the market", passed: ledger && city.jobs.ledger === "done" },
    { name: "There are solid buildings and map boundaries", passed: obstacle },
    { name: "Reload preserves changes and completed tasks only pay once", passed: amount && restored.coins === 130 && Object.values(restored.jobs).every(state => state === "done") }
  ];
}
