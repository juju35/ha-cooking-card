// The mock kitchen of the screenshots and animations: a connected gas grill with three probes, its gas and its battery,
// or a wireless probe in a roast, with the recorder's history of each. The clock is fixed, so that a capture only
// changes when the card does.
const MIN = 60 * 1000;
const NOW = new Date(2026, 5, 20, 19, 42).getTime();
const st = (entity_id, state, attributes = {}, changed = NOW) => ({ entity_id, state: String(state), attributes, last_changed: new Date(changed).toISOString() });
const temp = (id, state, name) => st(id, state, { unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement", friendly_name: name });

// A curve through [minutes ago, value] points, one reading a minute; null: out of range.
const curve = (points, wave = 0) => {
  const out = [];
  for (let k = 0; k < points.length - 1; k++) {
    const [a, va] = points[k];
    const [b, vb] = points[k + 1];
    for (let m = a; m > b; m--) out.push([m, va == null ? null : va + (vb - va) * ((a - m) / (a - b)) + (wave && k > 1 ? wave * Math.sin(m / 2.3) : 0)]);
  }
  out.push([points.at(-1)[0], points.at(-1)[1]]);
  return out;
};

const G = "sensor.grill_";
const GRILL = curve([[200, 18], [72, 18], [66, 96], [60, 158], [52, 186], [42, 179], [10, 182], [0, 182]], 4);
const STEAK = curve([[200, 6], [36, 6], [30, 14], [20, 28], [12, 40], [0, 51]]);
const CHICKEN = curve([[200, 5], [58, 5], [44, 20], [30, 38], [15, 53], [0, 63]]);
const PORK = curve([[230, 6], [68, 7], [58, 28], [46, 50], [38, 63], [30, 68.4], [0, 71]]);
const GAS = curve([[200, 71], [72, 71], [0, 62]]);

// `scene`: cooking, ready (the steak at its target), resting, watch (the fire dying, the gas low, a probe lost), off,
// oven (a wireless probe in a roast, no grill), set (the same probe, its cook set up in the app and not started).
const SCENES = {
  cooking: {},
  ready: { steak: curve([[200, 6], [36, 6], [30, 16], [20, 32], [12, 44], [0, 55]]), chicken: curve([[200, 5], [58, 5], [44, 22], [30, 41], [15, 57], [0, 67]]) },
  resting: { steak: curve([[200, 6], [36, 6], [30, 18], [20, 36], [12, 48], [2, 55], [0, 57]]), chicken: curve([[200, 5], [58, 5], [44, 22], [30, 41], [15, 57], [0, 67]]) },
  watch: { grill: curve([[200, 18], [72, 18], [66, 96], [60, 158], [52, 186], [42, 179], [12, 182], [0, 118]], 1), gas: curve([[200, 14], [72, 14], [0, 6]]), pork: curve([[230, 6], [68, 7], [58, 28], [46, 50], [38, 63], [30, 68.4], [7, 71], [6, null], [0, null]]) },
  off: { grill: curve([[60, 19], [0, 19]]), steak: curve([[60, null], [0, null]]), chicken: curve([[60, null], [0, null]]), pork: curve([[60, null], [0, null]]), gas: curve([[60, 62], [0, 62]]) },
};

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
  window.__ws = async function (msg) {
    if (msg.type === "history/history_during_period") return this.__ws?.history ?? null;
    return this.__ws?.stats ?? null;
  };
})();`;

const last = (rows) => {
  const v = rows.at(-1)[1];
  return v == null ? "unavailable" : Math.round(v);
};
// The recorder's answer: a new row only when the rounded reading changes, as an integration writes it.
const history = (series) =>
  Object.fromEntries(
    Object.entries(series).map(([id, rows]) => {
      const out = [];
      for (const [m, v] of rows) {
        const s = v == null ? "unavailable" : String(Math.round(v * 2) / 2);
        if (out.at(-1)?.s !== s) out.push({ s, a: {}, lu: (NOW - m * MIN) / 1000 });
      }
      return [id, out];
    }),
  );

const base = { language: "en", locale: { language: "en", time_format: "24" }, areas: { terrace: { area_id: "terrace", name: "Terrace" } }, config: { unit_system: { temperature: "°C" } } };

const oven = (s) => {
  const P = "sensor.probe_one_";
  const waiting = s.scene === "set";
  const roast = waiting ? curve([[200, 21], [0, 21]]) : curve([[200, 7], [78, 7], [62, 13], [35, 28], [0, 46]]);
  const air = waiting ? curve([[200, 22], [0, 22]]) : curve([[200, 22], [80, 22], [70, 120], [60, 158], [0, 158]], 1.2);
  const ids = { temp: `${P}internal_temperature`, air: `${P}ambient_temperature`, target: `${P}target_temperature`, cook: `${P}cooking`, state: `${P}cook_state`, battery: `${P}probe_battery` };
  const e = (id, translation_key) => [id, { entity_id: id, device_id: "one", platform: "meater", translation_key }];
  return {
    hass: {
      ...base,
      devices: { one: { id: "one", name: "Probe one", area_id: "terrace" } },
      entities: Object.fromEntries([e(ids.temp, "internal"), e(ids.air, "ambient"), e(ids.target, "cook_target_temp"), e(ids.cook, "cook_name"), e(ids.state, "cook_state"), e(ids.battery, "probe_battery")]),
      states: {
        [ids.temp]: temp(ids.temp, last(roast), "Probe one Internal temperature"),
        [ids.air]: temp(ids.air, last(air), "Probe one Ambient temperature"),
        [ids.target]: temp(ids.target, 60, "Probe one Target temperature"),
        [ids.cook]: st(ids.cook, "Leg of lamb", { friendly_name: "Probe one Cooking" }),
        [ids.battery]: st(ids.battery, 82, { unit_of_measurement: "%", device_class: "battery", friendly_name: "Probe one Probe battery" }),
        [ids.state]: st(ids.state, waiting ? "configured" : "started", { device_class: "enum", friendly_name: "Probe one Cook state" }),
      },
      __ws: { history: history({ [ids.temp]: roast, [ids.air]: air }) },
    },
    config: { ...s.config },
    open: s.open,
  };
};

export const setup = (s) => {
  if (["oven", "set"].includes(s.scene)) return oven(s);
  const v = { grill: GRILL, steak: STEAK, chicken: CHICKEN, pork: PORK, gas: GAS, ...SCENES[s.scene] };
  const id = { grill: `${G}temperature`, one: `${G}probe_1`, two: `${G}probe_2`, three: `${G}probe_3`, gas: `${G}gas_level`, hub: `${G}battery`, set: "number.grill_grill_target" };
  const target = (n, value) => [`number.grill_probe_${n}_target`, st(`number.grill_probe_${n}_target`, value, { unit_of_measurement: "°C", friendly_name: `Grill Probe ${n} target`, min: 0, max: 300, step: 1 })];
  const states = {
    [id.grill]: temp(id.grill, last(v.grill), "Grill temperature"),
    [id.one]: temp(id.one, last(v.steak), "Grill Probe 1"),
    [id.two]: temp(id.two, last(v.chicken), "Grill Probe 2"),
    [id.three]: temp(id.three, last(v.pork), "Grill Probe 3"),
    [id.set]: st(id.set, 180, { unit_of_measurement: "°C", friendly_name: "Grill Grill target", min: 50, max: 300, step: 5 }),
    ...Object.fromEntries([target(1, 55), target(2, 74), target(3, 93)]),
    [id.gas]: st(id.gas, last(v.gas), { unit_of_measurement: "%", friendly_name: "Grill Gas level" }),
    [id.hub]: st(id.hub, 64, { unit_of_measurement: "%", device_class: "battery", friendly_name: "Grill Battery" }),
  };
  const keys = { [id.grill]: "grill", [id.set]: "grill_target" };
  const cookDay = NOW - 6 * 24 * 60 * MIN;
  return {
    hass: {
      ...base,
      devices: { grill: { id: "grill", name: "Grill", area_id: "terrace" } },
      entities: Object.fromEntries(Object.keys(states).map((x) => [x, { entity_id: x, device_id: "grill", platform: "napoleon_home", translation_key: keys[x] }])),
      states,
      __ws: {
        history: history({ [id.grill]: v.grill, [id.one]: v.steak, [id.two]: v.chicken, [id.three]: v.pork, [id.gas]: v.gas }),
        stats: { [id.grill]: [{ start: cookDay, max: 192 }] },
      },
      // The steak was taken off two minutes ago: its rest, as the card notes it on the device.
      ...(s.scene === "resting" ? { __rest: { [id.one]: { start: NOW - 2 * MIN, dur: 5 } } } : {}),
    },
    config: {
      probes: [
        { entity: id.one, name: "Rib steak", meat: "beef" },
        { entity: id.two, name: "Chicken thighs", meat: "poultry" },
        { entity: id.three, name: "Pork shoulder", meat: "pork" },
      ],
      ...s.config,
    },
    open: s.open,
  };
};
