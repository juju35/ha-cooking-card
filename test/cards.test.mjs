import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { HISTORY, line, makeHass, MIN, NOW, rows, st, temp } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const ck = load({ now: NOW });
const { cards } = ck;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = () => new Promise((r) => setTimeout(r, 0));
const P1 = "sensor.grill_probe_1";
const KEY = "cooking-card:rest";
beforeEach(() => (ck.window.localStorage.items = {}));

// A card whose shadow root answers every selector with nodes recording their click listeners; its history fetched
// (callWS) before the test reads it.
const make = async (tag, config = {}, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  await settle();
  return card;
};
const html = (card) => card.shadowRoot.innerHTML;

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["cooking-card", "cooking-mini-card"]) {
    assert.ok(ck.customElements.get(tag), tag);
    assert.ok(ck.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(ck.window.customCards.map((c) => c.type)), ["cooking-card", "cooking-mini-card"]);
});

test("discovery: the grill, its setting, the probes with their targets, the gas and the battery; not the room", () => {
  const d = json(ck.ckDiscover(makeHass(), {}));
  assert.equal(d.grill, "sensor.grill_grill");
  assert.equal(d.grillTarget, "number.grill_grill_target");
  assert.equal(d.gas, "sensor.grill_gas_level");
  assert.equal(d.hub, "sensor.grill_battery");
  assert.deepEqual(d.probes.map((p) => [p.temp, p.target]), [1, 2, 3].map((n) => [`sensor.grill_probe_${n}`, `number.grill_probe_${n}_target`]));
});

// The entities of one device, as an integration makes them.
const device = (platform, name, list, extra = {}) => {
  const states = {};
  const entities = {};
  for (const [id, translation_key, state, attributes] of list) {
    states[id] = st(id, state, attributes);
    entities[id] = { entity_id: id, device_id: "d", platform, translation_key };
  }
  return makeHass({ states, entities, devices: { d: { id: "d", name } }, ...extra });
};
const C = { unit_of_measurement: "°C", device_class: "temperature" };

test("discovery: a wireless probe — core, air, target, peak, time left, state and name", () => {
  const h = device("meater", "Meater Probe 1a2b3c4d", [
    ["sensor.m_ambient", "ambient", 158, C],
    ["sensor.m_internal", "internal", 46, C],
    ["sensor.m_target", "cook_target_temp", 60, C],
    ["sensor.m_peak", "cook_peak_temp", 46, C],
    ["sensor.m_state", "cook_state", "started", { device_class: "enum" }],
    ["sensor.m_name", "cook_name", "Leg of lamb", {}],
    ["sensor.m_left", "cook_time_remaining", new Date(NOW + 41 * MIN).toISOString(), { device_class: "timestamp" }],
    ["sensor.m_since", "cook_time_elapsed", new Date(NOW - 48 * MIN).toISOString(), { device_class: "timestamp" }],
  ]);
  const d = json(ck.ckDiscover(h, {}));
  assert.equal(d.grill, null);
  assert.equal(d.probes.length, 1);
  const { id, n, started, ...roles } = d.probes[0];
  assert.deepEqual(roles, { ambient: "sensor.m_ambient", temp: "sensor.m_internal", target: "sensor.m_target", peak: "sensor.m_peak", state: "sensor.m_state", cook: "sensor.m_name", time: "sensor.m_left" });
});

// Two Meater probes as Home Assistant names them in German, their cooks set up in the app and not started (#5).
const meaters = () => {
  const list = [
    ["umgebungstemperatur", "ambient", 23.6, C],
    ["innentemperatur", "internal", 21.1, C],
    ["kocht", "cook_name", "Roasting Joint", {}],
    ["kochstatus", "cook_state", "configured", { device_class: "enum" }],
    ["soll_temperatur", "cook_target_temp", 57, C],
    ["spitzentemperatur", "cook_peak_temp", 21.4, C],
    ["verbleibende_zeit", "cook_time_remaining", "unknown", { device_class: "timestamp" }],
    ["verstrichene_zeit", "cook_time_elapsed", new Date(NOW - 16 * MIN).toISOString(), { device_class: "timestamp" }],
  ];
  const all = [1, 2].flatMap((n) => list.map(([o, key, v, a]) => [`sensor.meater_pro_${n}_${o}`, n, key, v, a]));
  return makeHass({
    history: {},
    states: Object.fromEntries(all.map(([id, , , v, a]) => [id, st(id, v, a)])),
    entities: Object.fromEntries(all.map(([id, n, translation_key]) => [id, { entity_id: id, device_id: `m${n}`, platform: "meater", translation_key }])),
    devices: Object.fromEntries([1, 2].map((n) => [`m${n}`, { id: `m${n}`, name: "Meater Probe 1a2b3c4d", name_by_user: `Meater Pro ${n}` }])),
  });
};

test("discovery: any temperature of a probe stands for it, once (#5)", () => {
  const all = ["umgebungstemperatur", "innentemperatur", "soll_temperatur", "spitzentemperatur"];
  const probes = (list) => json(ck.ckDiscover(meaters(), { probes: list }).probes);
  const [auto] = json(ck.ckDiscover(meaters(), {}).probes);
  assert.equal(auto.temp, "sensor.meater_pro_1_innentemperatur");
  for (const o of all) assert.deepEqual(probes([`sensor.meater_pro_1_${o}`]), [auto]);
  assert.deepEqual(probes(all.map((o) => `sensor.meater_pro_1_${o}`)), [auto]);
  assert.deepEqual(probes(["sensor.meater_pro_2_soll_temperatur", "sensor.meater_pro_1_innentemperatur"]).map((p) => p.temp), ["sensor.meater_pro_2_innentemperatur", "sensor.meater_pro_1_innentemperatur"]);
});

test("a cook set up in the app and not started shows its meat and its target (#5)", async () => {
  const out = html(await make("cooking-card", {}, meaters()));
  assert.match(out, /lvl-set/);
  assert.match(out, /Set up, not started yet/);
  assert.match(out, /Roasting Joint/);
  assert.match(out, /21° <small>\/ 57°/);
  assert.doesNotMatch(out, /class="smoke"/);
  assert.match(html(await make("cooking-mini-card", {}, meaters())), /21° <small>\/ 57°/);
  // Without a cook, a probe at room temperature is still not shown.
  const idle = meaters();
  for (const id of Object.keys(idle.states)) if (/kocht|kochstatus|soll|spitzen|zeit/.test(id)) idle.states[id].state = "unavailable";
  assert.match(html(await make("cooking-card", {}, idle)), /lvl-off/);
});

test("discovery: a hub whose probes are devices of their own, the air it reads being the grill's", () => {
  const states = {};
  const entities = {};
  const add = (id, device_id, translation_key, state, a) => {
    states[id] = st(id, state, a);
    entities[id] = { entity_id: id, device_id, platform: "togrill", translation_key };
  };
  add("sensor.pro_05_ambient_temperature", "hub", "ambient_temperature", 180, C);
  add("sensor.pro_05_battery", "hub", undefined, 80, { device_class: "battery", unit_of_measurement: "%" });
  for (const n of [1, 2]) {
    add(`sensor.probe_${n}_temperature`, `p${n}`, undefined, 40 + n, C);
    add(`number.probe_${n}_target_temperature`, `p${n}`, "temperature_target", 60, {});
    add(`number.probe_${n}_maximum_temperature`, `p${n}`, "temperature_maximum", 90, {});
    add(`sensor.probe_${n}_estimated_done`, `p${n}`, "estimated_done", "unknown", { device_class: "timestamp" });
  }
  const h = makeHass({ states, entities, devices: { hub: { id: "hub", name: "Pro-05" }, p1: { id: "p1", name: "Probe 1", via_device_id: "hub" }, p2: { id: "p2", name: "Probe 2", via_device_id: "hub" } } });
  for (const config of [{}, { device: "hub" }]) {
    const d = json(ck.ckDiscover(h, config));
    assert.equal(d.grill, "sensor.pro_05_ambient_temperature");
    assert.equal(d.hub, "sensor.pro_05_battery");
    assert.deepEqual(d.probes.map((p) => [p.temp, p.target, p.time]), [1, 2].map((n) => [`sensor.probe_${n}_temperature`, `number.probe_${n}_target_temperature`, `sensor.probe_${n}_estimated_done`]));
  }
});

test("discovery: a climate is the grill, preferred to its sensor; a probe's climate is a probe; room thermometers are left out", () => {
  const h = device("traeger", "Smoker", [
    ["sensor.smoker_grill_temperature", undefined, 110, C],
    ["climate.smoker_climate", undefined, "heat", { current_temperature: 110, temperature: 120 }],
    ["climate.smoker_probe_1", undefined, "heat", { current_temperature: 60, temperature: 93 }],
  ]);
  const d = json(ck.ckDiscover(h, {}));
  assert.equal(d.grill, "climate.smoker_climate");
  assert.deepEqual(d.probes.map((p) => p.temp), ["climate.smoker_probe_1"]);
  const room = device("inkbird", "IBS-TH 1234", [["sensor.ibs_th_1234_temperature", undefined, 21, C], ["sensor.ibs_th_1234_battery", undefined, 80, { device_class: "battery" }]]);
  assert.deepEqual(json(ck.ckDiscover(room, {})).probes, []);
  const bbq = device("inkbird", "iBBQ 1234", [["sensor.ibbq_1234_temperature_probe_1", undefined, 21, C]]);
  assert.equal(json(ck.ckDiscover(bbq, {})).probes.length, 1);
});

test("discovery: the config's own probes, in their order, their target from the device or by hand", () => {
  const d = json(ck.ckDiscover(makeHass(), { probes: ["sensor.grill_probe_2", { entity: P1, name: "Steak", target: 52 }], gas: false }));
  assert.deepEqual(d.probes.map((p) => [p.temp, p.target, p.name]), [["sensor.grill_probe_2", "number.grill_probe_2_target", undefined], [P1, 52, "Steak"]].map((x) => json(x)).map((x) => x.map((v) => v ?? undefined)));
  assert.equal(d.gas, null);
});

test("targets and times: a number, an entity, 0 unset; a timestamp or a duration", () => {
  const h = makeHass();
  assert.equal(ck.ckTarget(h, 55), 55);
  assert.equal(ck.ckTarget(h, "number.grill_probe_1_target"), 55);
  assert.equal(ck.ckTarget(h, "number.grill_probe_3_target"), null);
  assert.equal(ck.ckEnd(st("sensor.x", new Date(NOW + 5 * MIN).toISOString()), NOW), NOW + 5 * MIN);
  assert.equal(ck.ckEnd(st("sensor.x", "12", { unit_of_measurement: "min" }), NOW), NOW + 12 * MIN);
  assert.equal(ck.ckEnd(st("sensor.x", "unknown"), NOW), null);
});

test("the time left: a straight line, slower near the air's temperature, none when it does not rise", () => {
  const up = rows(...line(30, 21, 51));
  assert.ok(Math.abs(ck.ckSlope(up, NOW, 15) - 1) < 0.01);
  assert.equal(Math.round(ck.ckMinutes(up, NOW, 51, 55)), 4);
  assert.ok(ck.ckMinutes(up, NOW, 51, 93, 110) > ck.ckMinutes(up, NOW, 51, 93) * 1.5, "near the air, it slows down");
  assert.equal(ck.ckMinutes(rows([30, 51], [0, 51]), NOW, 51, 55), null);
  assert.equal(ck.ckMinutes(up, NOW, 56, 55), 0);
  assert.equal(ck.ckSlope(rows([2, 50], [0, 52]), NOW, 15), null, "two minutes are not a trend");
});

test("the stall: a big piece that stays within 4 °C for half an hour", () => {
  const flat = rows([120, 20], [60, 60], [40, 68], [0, 71]);
  assert.equal(ck.ckStall(flat, NOW, 71, 93), 40);
  assert.equal(ck.ckStall(flat, NOW, 71, 74), null, "not a low and slow target");
  assert.equal(ck.ckStall(rows(...line(30, 40, 71)), NOW, 71, 93), null, "still rising");
});

test("the meat, from the config or the cook's name in several languages", () => {
  for (const [name, meat] of [["Rib steak", "beef"], ["Côte de bœuf", "beef"], ["Cuisses de poulet", "poultry"], ["Schweinenacken", "pork"], ["Spare ribs", "pork"], ["Gigot d'agneau", "lamb"], ["Saumon", "fish"], ["Hamburger", "minced"], ["Probe 1", null]]) assert.equal(ck.ckMeat(undefined, name), meat, name);
  assert.equal(ck.ckMeat("fish", "Rib steak"), "fish", "the config wins");
});

test("the doneness bar: the target's step first, no two labels too close", () => {
  for (const [meat, steps] of Object.entries(ck.CK_STEPS))
    for (const [t] of steps) {
      const b = ck.ckBar(40, t, meat);
      assert.equal(b.labels[0].on, true, `${meat} ${t}`);
      assert.equal(b.labels[0].key, steps.find((s) => s[0] === t)[1]);
      for (let i = 0; i < b.labels.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(b.labels[i].at - b.labels[j].at) >= 24);
      assert.equal(b.ticks.length, steps.length);
      assert.ok(b.target > b.fill && b.target < 100);
    }
  assert.deepEqual(json(ck.ckBar(40, 60, null).labels), []);
});

test("full card: the grill and its setting, each probe, the time left, the gas and the battery", async () => {
  const hass = makeHass();
  const card = await make("cooking-card", { probes: [{ entity: P1, name: "Rib steak" }, { entity: "sensor.grill_probe_2", name: "Chicken" }] }, hass);
  const h = html(card);
  assert.match(h, /<ha-card class="lvl-cooking">/);
  assert.match(h, /class="bpt">Cooking</);
  assert.match(h, /2 probes · 1 h 1\d/);
  assert.match(h, /182 <small>°C/);
  assert.match(h, /Set to<\/span><b>180 °C/);
  assert.match(h, /Rib steak<\/span><span class="cs t-amber">Take it off soon/);
  assert.match(h, /51° <small>\/ 55°<\/small><\/b><span class="mut">3 min/);
  assert.match(h, /Cooking steadily/);
  assert.match(h, /next ready in 3 min/);
  assert.match(h, /62 % · about 8 h/);
  assert.match(h, />64 %</);
  assert.match(h, /class="smoke"/);
  assert.match(h, /aria-expanded="false"/);
  assert.doesNotMatch(h, /class="chart"/, "the curve is folded");
  const msg = hass.ws[0];
  assert.equal(msg.type, "history/history_during_period");
  assert.ok(msg.entity_ids.includes(P1) && msg.entity_ids.includes("sensor.grill_gas_level"));
});

test("the curve: open or absent by the config, one line per probe and a forecast to each target", async () => {
  const h = html(await make("cooking-card", { chart: "open" }));
  assert.match(h, /class="chart"/);
  assert.equal(h.match(/class="ln fc"/g).length, 2);
  assert.equal(h.match(/class="ln"/g).length, 3, "the grill and two probes");
  assert.match(h, /since 18:3\d/);
  assert.doesNotMatch(html(await make("cooking-card", { chart: "none" })), /data-fold/);
});

test("the curve: a forecast far ahead is cut at the edge, with its time", () => {
  const svg = ck.ckChart({ series: [{ rows: rows([60, 20], [0, 70]), color: "red" }], ends: [{ from: 70, t: NOW + 600 * MIN, v: 93, color: "red" }], start: NOW - 60 * MIN, now: NOW, clock: (t) => String((t - NOW) / MIN), label: "", nowText: "now" });
  assert.match(svg, />600 →</);
  assert.doesNotMatch(svg, /class="en"/);
  assert.doesNotMatch(svg, /NaN/);
});

test("ready: the probe at its target first, with « Let it rest » and « Serve now »", async () => {
  const card = await make("cooking-card", { probes: [{ entity: P1, name: "Rib steak" }] }, makeHass({ set: { [P1]: 55 } }));
  assert.match(html(card), /lvl-ready/);
  assert.match(html(card), /Rib steak: take it off/);
  assert.match(html(card), new RegExp(`data-rest="${P1}"`));
  card._setRest(P1, { start: NOW, dur: card._restMin() });
  assert.match(html(card), /lvl-resting/);
  assert.match(html(card), /Serve at 19:47/);
  assert.match(html(card), /Rib steak · 5 min/);
  card._more(P1);
  assert.match(html(card), /Serve at 19:49/);
  card._setRest(P1, { start: NOW - 6 * MIN, dur: 5 });
  assert.match(html(card), /lvl-serve/);
  card._setRest(P1, { start: NOW, done: true });
  assert.doesNotMatch(html(card), /Rib steak/, "served: its probe is left out until the next cook");
  assert.equal(JSON.parse(ck.window.localStorage.items[KEY])[P1].done, true);
});

test("the grill cooling down: an alert, muted by hand", async () => {
  const history = { ...HISTORY, "sensor.grill_grill": [[200, 18], [72, 18], [60, 170], [40, 180], [12, 181], [5, 150], [0, 118]] };
  const card = await make("cooking-card", {}, makeHass({ history, set: { "sensor.grill_grill": 118 } }));
  assert.match(html(card), /lvl-cold/);
  assert.match(html(card), /The grill is cooling down/);
  card._muted = true;
  card._render();
  assert.match(html(card), /lvl-cooking/);
  const warming = await make("cooking-card", {}, makeHass({ history: { ...HISTORY, "sensor.grill_grill": [[10, 18], [5, 60], [0, 118]] }, set: { "sensor.grill_grill": 118 } }));
  assert.doesNotMatch(html(warming), /cooling down/, "not while it heats up");
});

test("a probe out of range keeps its last reading; one never seen is left out", async () => {
  const history = { ...HISTORY, "sensor.grill_probe_3": [[100, 7], [30, 68], [7, 71], [6, null]] };
  const h = html(await make("cooking-card", {}, makeHass({ history })));
  assert.match(h, /Probe 3 is out of range/);
  assert.match(h, /Last reading 71° at 19:36/);
  assert.doesNotMatch(html(await make("cooking-card")), /Probe 3/);
});

test("the gas: low is an alert; a bottle's weight against its empty and full weights", async () => {
  assert.match(html(await make("cooking-card", {}, makeHass({ set: { "sensor.grill_gas_level": 6 } }))), /Gas bottle almost empty/);
  const h = makeHass({ remove: ["sensor.grill_gas_level"] });
  for (const [id, key, v] of [["sensor.grill_tank_weight", "tank_weight", 10], ["number.grill_empty_tank_weight", "empty_tank_weight", 8], ["number.grill_full_tank_weight", "full_tank_weight", 16]]) {
    h.states[id] = st(id, v, { unit_of_measurement: "kg", device_class: "weight" });
    h.entities[id] = { entity_id: id, device_id: "grill", platform: "napoleon_home", translation_key: key };
  }
  assert.match(html(await make("cooking-card", {}, h)), /Gas bottle<\/span><span class="cs">25 %/);
});

test("nothing on the fire: off, with the last cook's day; offline; no probe at all", async () => {
  const set = { "sensor.grill_grill": 19, [P1]: "unavailable", "sensor.grill_probe_2": 20 };
  const off = await make("cooking-card", {}, makeHass({ history: {}, set, stats: { "sensor.grill_grill": [{ start: NOW - 6 * 24 * 60 * MIN, max: 190 }] } }));
  assert.match(html(off), /lvl-off/);
  assert.match(html(off), /Last cook: Sunday/);
  assert.doesNotMatch(html(off), /class="smoke"/);
  const gone = Object.fromEntries(["sensor.grill_grill", P1, "sensor.grill_probe_2"].map((id) => [id, "unavailable"]));
  assert.match(html(await make("cooking-card", {}, makeHass({ history: {}, set: gone }))), /lvl-offline/);
  assert.match(html(await make("cooking-card", {}, makeHass({ states: {} }))), /No cooking probe or grill found/);
});

test("a wireless probe in the oven: the kitchen, the air around the meat, the integration's own time left", async () => {
  const states = Object.fromEntries(
    [temp("sensor.m_internal", 46), temp("sensor.m_ambient", 158), temp("sensor.m_target", 60), st("sensor.m_name", "Leg of lamb"), st("sensor.m_left", new Date(NOW + 41 * MIN).toISOString(), { device_class: "timestamp" })].map((s) => [s.entity_id, s]),
  );
  const keys = { "sensor.m_internal": "internal", "sensor.m_ambient": "ambient", "sensor.m_target": "cook_target_temp", "sensor.m_name": "cook_name", "sensor.m_left": "cook_time_remaining" };
  const h = makeHass({ states, history: { "sensor.m_internal": line(48, 7, 46) }, entities: Object.fromEntries(Object.entries(keys).map(([id, translation_key]) => [id, { entity_id: id, device_id: "m", platform: "meater", translation_key }])), devices: { m: { id: "m", name: "Meater" } } });
  const out = html(await make("cooking-card", {}, h));
  assert.match(out, /class="banner oven"/);
  assert.match(out, /158 °C · 47 min/);
  assert.match(out, /Leg of lamb/);
  assert.match(out, /41 min/);
  assert.match(out, /Around the meat/);
});

test("the setting: − and + round to 5, stay within the limits, and are sent once", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const hass = makeHass();
  const card = new cards["cooking-card"]();
  card.setConfig({ type: "custom:cooking-card" });
  card.hass = hass;
  card._step(1);
  card._step(1);
  assert.match(html(card), /<b>190 °C/);
  assert.deepEqual(hass.calls, []);
  t.mock.timers.tick(1000);
  assert.deepEqual(json(hass.calls), [["number", "set_value", { entity_id: "number.grill_grill_target", value: 190 }]]);
  const climate = makeHass({ remove: ["sensor.grill_grill", "number.grill_grill_target"] });
  climate.states["climate.grill"] = st("climate.grill", "heat", { current_temperature: 182, temperature: 250, max_temp: 252, min_temp: 80, target_temp_step: 1 });
  climate.entities["climate.grill"] = { entity_id: "climate.grill", device_id: "grill", platform: "napoleon_home" };
  card.hass = climate;
  card._wanted = undefined;
  card._render();
  card._step(1);
  t.mock.timers.tick(1000);
  assert.deepEqual(json(climate.calls), [["climate", "set_temperature", { entity_id: "climate.grill", temperature: 252 }]]);
});

test("°F: the readings stay in °F, the rules read °C", async () => {
  const history = { [P1]: line(30, 90, 124) };
  const h = makeHass({ history, config: { unit_system: { temperature: "°F" } }, set: { "sensor.grill_grill": 360, "number.grill_grill_target": 355, [P1]: 124, "number.grill_probe_1_target": 131 } });
  const out = html(await make("cooking-card", { probes: [{ entity: P1, name: "Rib steak" }] }, h));
  assert.match(out, /360 <small>°F/);
  assert.match(out, /124° <small>\/ 131°/);
  assert.match(out, /class="dl on"[^>]*>Medium rare/);
});

test("the tiles open their entity's details, and the names are escaped", async () => {
  const card = await make("cooking-card", { probes: [{ entity: P1, name: "<img src=x>" }] });
  assert.doesNotMatch(html(card), /<img src=x>/);
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  const button = { dataset: { id: P1 }, addEventListener(_t, fn) { this.fn = fn; } };
  card.shadowRoot.querySelectorAll = (s) => (s === "[data-id]" ? [button] : []);
  card._bindAfter(card.shadowRoot);
  button.fn();
  assert.deepEqual(events, [P1]);
});

test("mini card: three probes at most, and the zoom to the full card", async () => {
  const card = await make("cooking-mini-card");
  assert.match(html(card), /182 °C · 2 probes/);
  assert.equal(html(card).match(/class="mk/g).length, 2);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(html(card), /class="stp"/);
  const plain = html(await make("cooking-mini-card", { illustration: false }));
  assert.match(plain, /<div class="mini">/);
  assert.doesNotMatch(plain, /class="banner/);
});

test("the dark theme: a night scene; `illustration_theme: day` keeps the day; no animation when asked", async () => {
  const dark = makeHass({ themes: { darkMode: true } });
  assert.match(html(await make("cooking-card", {}, dark)), /class="banner night"/);
  assert.doesNotMatch(html(await make("cooking-card", { illustration_theme: "day" }, dark)), /class="banner night"/);
  assert.match(html(await make("cooking-card")), /<animate/);
  assert.doesNotMatch(html(await make("cooking-card", { animations: false })), /<animate/);
});

test("translations: every language has every English key and placeholder", () => {
  const en = ck.CK_I18N.en;
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [lang, table] of Object.entries(ck.CK_I18N))
    for (const k of Object.keys(en)) {
      assert.ok(table[k], `${lang}.${k}`);
      assert.equal(holes(table[k]), holes(en[k]), `${lang}.${k}`);
    }
  assert.equal(Object.keys(ck.CK_I18N).length, 22);
});

test("plurals and durations in other languages", async () => {
  const ru = await make("cooking-card", { language: "ru" });
  assert.equal(ru._tn("probes", 3, { n: 3 }), "3 щупа");
  assert.equal(ru._tn("probes", 5, { n: 5 }), "5 щупов");
  assert.equal(ru._dur(75), "1 ч 15");
});

test("charter: no filled button, tiles with a 10 px radius", async () => {
  const css = html(await make("cooking-card"));
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  for (const b of [".btn", ".stp"]) {
    assert.match(rule(b), /background: transparent/);
    assert.match(rule(b), /border: 1px solid/);
  }
  assert.match(rule(".ct"), /border-radius: 10px/);
});

test("the editor writes only what differs from the defaults, and keeps a probe's own keys", () => {
  const ed = new (ck.customElements.get("cooking-card-editor"))();
  const probe = { entity: P1, name: "Steak", target: 52 };
  ed.setConfig({ type: "custom:cooking-card", probes: [probe] });
  ed.hass = makeHass();
  const form = ed.children[0];
  const names = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["device", "area", "probes", "grill", "grill_target", "gas", "battery", "rest", "soon", "gas_low", "chart", "scene", "language"]) assert.ok(names.includes(n), n);
  assert.deepEqual(json(form.data.probes), [P1]);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:cooking-card", rest: 5, chart: "folded", area: "terrace", probes: [P1, "sensor.grill_probe_2"] } } });
  assert.deepEqual(json(out), { type: "custom:cooking-card", area: "terrace", probes: [probe, "sensor.grill_probe_2"] });
});

test("nothing new, no redraw; the countdowns go on by themselves", async () => {
  const hass = makeHass();
  const card = await make("cooking-card", {}, hass);
  let draws = 0;
  const paint = card._paint;
  card._paint = function (...a) {
    draws++;
    return paint.apply(this, a);
  };
  for (let i = 0; i < 5; i++) card.hass = { ...hass };
  assert.equal(draws, 0);
  card.connectedCallback();
  ck.window.tick();
  assert.equal(draws, 0);
  card.disconnectedCallback();
});

test("a dense history is thinned: the gaps, a reading held for long and the last one stay", () => {
  const s = 1000;
  const dense = Array.from({ length: 3600 }, (_, i) => [i * s, 20 + i / 100]);
  const thin = ck.ckThin(dense);
  assert.ok(thin.length >= 180 && thin.length <= 182, String(thin.length));
  assert.deepEqual(json(thin.at(-1)), dense.at(-1));
  for (const list of [[[0, 18], [5 * s, 95], [9000 * s, 96]], [[0, 50], [2 * s, null], [4 * s, 51]], [], [[0, 1]]]) assert.deepEqual(json(ck.ckThin(list)), list);
});

test("four probes reporting every second over fourteen hours: the card draws, its chart open", async () => {
  const history = Object.fromEntries([1, 2, 3, 4].map((n) => [`sensor.grill_probe_${n}`, Array.from({ length: 14 * 3600 }, (_, i) => [14 * 60 - i / 60, 5 + i / 1000])]));
  const hass = makeHass({ history: { ...HISTORY, ...history } });
  hass.states["sensor.grill_probe_4"] = temp("sensor.grill_probe_4", 55, "Grill Probe 4");
  hass.entities["sensor.grill_probe_4"] = hass.entities[P1];
  const card = await make("cooking-card", { chart: "open" }, hass);
  assert.ok(html(card).includes('class="chart"'));
  assert.ok(card._past.rows[P1].length < 2600);
});

test("nothing is worked out again when another entity of the house changes", async () => {
  const hass = makeHass();
  const card = await make("cooking-card", {}, hass);
  const before = card._items;
  card.hass = { ...hass, states: { ...hass.states, "sensor.living_room_temperature": temp("sensor.living_room_temperature", 22) } };
  assert.equal(card._items, before);
  card.hass = { ...hass, states: { ...hass.states, [P1]: temp(P1, 52, "Grill Probe 1") } };
  assert.notEqual(card._items, before);
  assert.equal(card._items.probes[0].value, 52);
});
