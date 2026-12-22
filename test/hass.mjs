// A mock Home Assistant with a connected grill (climate, three probes and their targets, the gas, the battery), and
// callWS answering the recorder's history of each entity.
export const NOW = new Date(2026, 5, 20, 19, 42).getTime();
export const MIN = 60 * 1000;
export const st = (entity_id, state, attributes = {}) => ({ entity_id, state: String(state), attributes, last_changed: new Date(NOW).toISOString() });
export const temp = (id, state, name = id) => st(id, state, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: name });

// [[minutes ago, value]…] as the series the rules read.
export const rows = (...points) => points.map(([m, v]) => [NOW - m * MIN, v]);
// A straight line from `a` (at `from` minutes ago) to `b` (now), a reading a minute.
export const line = (from, a, b) => Array.from({ length: from + 1 }, (_, i) => [from - i, a + ((b - a) * i) / from]);

export const HISTORY = {
  "sensor.grill_grill": [[200, 18], [72, 18], [66, 96], [60, 170], [40, 180], [0, 182]],
  "sensor.grill_probe_1": [[200, 6], ...line(36, 6, 51)],
  "sensor.grill_probe_2": [[200, 5], ...line(58, 5, 63)],
  "sensor.grill_gas_level": line(72, 71, 62),
};

export const makeHass = ({ history = HISTORY, stats = {}, set = {}, remove = [], ...overrides } = {}) => {
  const list = [
    temp("sensor.grill_grill", 182, "Grill Grill"),
    st("number.grill_grill_target", 180, { min: 50, max: 300, step: 5, friendly_name: "Grill Grill target" }),
    temp("sensor.grill_probe_1", 51, "Grill Probe 1"),
    temp("sensor.grill_probe_2", 63, "Grill Probe 2"),
    temp("sensor.grill_probe_3", "unavailable", "Grill Probe 3"),
    st("number.grill_probe_1_target", 55, { friendly_name: "Grill Probe 1 target" }),
    st("number.grill_probe_2_target", 74, { friendly_name: "Grill Probe 2 target" }),
    st("number.grill_probe_3_target", 0, { friendly_name: "Grill Probe 3 target" }),
    st("sensor.grill_gas_level", 62, { unit_of_measurement: "%", friendly_name: "Grill Gas level" }),
    st("sensor.grill_battery", 64, { unit_of_measurement: "%", device_class: "battery", friendly_name: "Grill Battery" }),
    temp("sensor.living_room_temperature", 21, "Living room temperature"),
  ];
  const states = Object.fromEntries(list.filter((s) => !remove.includes(s.entity_id)).map((s) => [s.entity_id, { ...s, ...(s.entity_id in set ? { state: String(set[s.entity_id]) } : {}) }]));
  const hass = {
    language: "en",
    locale: { language: "en", time_format: "24" },
    themes: { darkMode: false },
    config: { unit_system: { temperature: "°C" } },
    areas: { terrace: { area_id: "terrace", name: "Terrace" } },
    devices: { grill: { id: "grill", name: "Grill", area_id: "terrace" }, room: { id: "room", name: "Living room" } },
    entities: Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, device_id: id.includes("grill") ? "grill" : "room", platform: id.includes("grill") ? "napoleon_home" : "mqtt" }])),
    states,
    calls: [],
    ws: [],
    callService(domain, service, data) {
      this.calls.push([domain, service, data]);
    },
    ...overrides,
  };
  hass.callWS = async (msg) => {
    hass.ws.push(msg);
    if (msg.type !== "history/history_during_period") return stats;
    return Object.fromEntries(msg.entity_ids.map((id) => [id, (history[id] || []).map(([m, v]) => ({ s: v == null ? "unavailable" : String(v), a: {}, lu: (NOW - m * MIN) / 1000 }))]));
  };
  return hass;
};
