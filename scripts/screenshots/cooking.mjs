// Renders the cooking cards with a mock grill and a mock oven, and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/cooking.mjs
// Renders cooking-grill, cooking-ready, cooking-resting, cooking-watch, cooking-off, cooking-set, cooking-oven,
// cooking-narrow, cooking-mini-grill, cooking-mini-ready and cooking-mini-zoom, each with its -dark twin (the GIFs: animations.mjs).
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false stills the flames, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
const scenes = ["ready", "resting", "watch", "off", "set"].flatMap((scene) => still(scene, { scene }));
await shoot({
  prefix: "cooking",
  tag: "cooking-card",
  shots: [...still("grill", { scene: "cooking", config: { chart: "open" } }), ...scenes, ...still("oven", { scene: "oven", config: { chart: "open" } }), ...still("narrow", { scene: "cooking", width: 300 })],
  setup,
  ws: pageScript(),
});
await shoot({
  prefix: "cooking-mini",
  tag: "cooking-mini-card",
  shots: [...still("grill", { scene: "cooking" }), ...still("ready", { scene: "ready" }), ...still("zoom", { scene: "cooking", open: ".zoom" })],
  setup,
  ws: pageScript(),
});
