// ── Cooking ──────────────────────────────────────────────────────────────────
// The probes and the grill: which entity plays which role, the time left from the trend, the doneness steps and the
// states. Pure functions, shared by the full and the mini card, and read by the tests.
import { rcEsc } from "./helpers.js";

export const CK_MIN = 60 * 1000;
export const CK_HOUR = 60 * CK_MIN;

// The integrations whose devices are cooking probes, grill thermometers or connected grills.
export const CK_PLATFORMS = new Set(["meater", "togrill", "probe_plus", "inkbird", "weber_connect", "napoleon_home", "napoleon_efire", "napoleon_grill", "traeger", "pitboss", "igrill", "combustion", "recteq", "gmg"]);
// The names that give a grill or a probe away, for the other integrations (ESPHome, MQTT, templates).
export const CK_NAME = /\b(grill|bbq|barbecue|smoker|fumoir|meat|viande|meater|igrill|ibbq|fleisch|griglia|asador|parrilla|kamado|plancha)/;

const ckPlain = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\-.·]+/g, " ")
    .toLowerCase();

// A state's number (null when unavailable, unknown or not a number).
export const ckNum = (st) => {
  if (!st || ["unavailable", "unknown", ""].includes(st.state)) return null;
  const v = Number(st.state);
  return Number.isFinite(v) ? v : null;
};

const ckGone = (st) => !st || ["unavailable", "unknown", ""].includes(st.state);

export const ckIsClimate = (id) => /^(climate|water_heater)\./.test(id || "");

// The temperature an entity reads: a sensor's state, a climate's current_temperature.
export const ckTemp = (st) => {
  if (!st) return null;
  if (!ckIsClimate(st.entity_id)) return ckNum(st);
  const v = st.attributes?.current_temperature;
  return ckGone(st) || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
};

// In °C, for the rules (thresholds are in °C, the display stays in the entity's unit).
export const ckC = (v, f) => (v == null ? null : f ? ((v - 32) * 5) / 9 : v);
export const ckFromC = (c, f) => (f ? (c * 9) / 5 + 32 : c);

// The label an entity's role is read from: its translation key, its id and name without its device's name, so that
// "sensor.grill_probe_1" of a device named Grill reads "probe 1".
export const ckLabel = (hass, id) => {
  const e = hass.entities?.[id] || {};
  const dev = hass.devices?.[e.device_id];
  const device = ckPlain(dev?.name_by_user || dev?.name).trim();
  const original = ckPlain(dev?.name).trim();
  const strip = (s) => {
    for (const d of [device, original]) if (d && s.startsWith(`${d} `)) return s.slice(d.length + 1);
    return s;
  };
  const object = strip(ckPlain(id.slice(id.indexOf(".") + 1)));
  const name = strip(ckPlain(hass.states[id]?.attributes?.friendly_name));
  return `${ckPlain(e.translation_key)} | ${object} | ${name}`;
};

// The probe's number in a label ("probe 2", "p2 temp", "sonde 2"), else its device's ("Probe 2").
const CK_NUMBER = /\b(?:probe|sonde|sonda|fuhler|messfuhler|meat|channel|temperature probe|p)\s?(\d)\b/;
const ckNumber = (label, device) => Number((label.match(CK_NUMBER) || ckPlain(device).match(CK_NUMBER))?.[1]) || null;

// What an entity is: { role, n }. Roles of a probe: temp, target, ambient, peak, time, started, state, cook, battery;
// of the grill: grill, grillTarget, gas, tank, tankEmpty, tankFull, hub.
export const ckRole = (hass, id) => {
  const st = hass.states[id];
  if (!st) return null;
  const label = ckLabel(hass, id);
  const dev = hass.devices?.[hass.entities?.[id]?.device_id];
  const n = ckNumber(label, dev?.name);
  const domain = id.slice(0, id.indexOf("."));
  const a = st.attributes || {};
  const has = (re) => re.test(label);
  const probe = n != null || has(/\b(probe|sonde|sonda)\b/);
  const pit = has(/\b(grill|pit|chamber|smoker|barbecue|bbq|burner)\b/) && !probe;
  const target = has(/\b(target|setpoint|set point|cible|consigne|ziel|soll)/);
  if (domain === "climate" || domain === "water_heater") return probe ? { role: "temp", n } : { role: "grill", n: null };
  if (domain === "number" || domain === "input_number") {
    if (has(/empty tank/)) return { role: "tankEmpty", n: null };
    if (has(/full tank/)) return { role: "tankFull", n: null };
    if (!target || has(/\b(min|max|minimum|maximum|lower|upper)/)) return null;
    return pit || (has(/chamber|grill target/) && !probe) ? { role: "grillTarget", n: null } : { role: "target", n };
  }
  if (domain === "select") return has(/grill type/) ? { role: "cook", n } : null;
  if (domain !== "sensor") return null;
  const temperature = a.device_class === "temperature" || /°[CF]/.test(a.unit_of_measurement || "");
  if (temperature) {
    if (has(/\b(case|lower|upper|minimum|maximum|outdoor|outside)\b/)) return null;
    if (target) return pit || has(/target grill/) ? { role: "grillTarget", n: null } : { role: "target", n };
    if (has(/peak|\bpic\b/)) return { role: "peak", n };
    if (has(/ambient|ambiance|umgebung/)) return { role: "ambient", n };
    return pit ? { role: "grill", n: null } : { role: "temp", n };
  }
  if (a.device_class === "battery") return probe ? { role: "battery", n } : { role: "hub", n: null };
  if (has(/time elapsed/)) return { role: "started", n };
  if (["timestamp", "duration"].includes(a.device_class)) return has(/time remaining|estimated done|time left/) && !has(/\b(cook|timer) \d/) ? { role: "time", n } : null;
  if (has(/cook state|cook phase/)) return { role: "state", n };
  if (has(/cook name/)) return { role: "cook", n };
  if (a.unit_of_measurement === "%" && has(/\b(fuel|gas|propane|butane|pellet|tank)/)) return { role: "gas", n: null };
  if (has(/tank weight/)) return { role: "tank", n: null };
  return null;
};

// The entities looked through: the devices given (with the ones linked to them), else the area's, else those of the
// known integrations and the ones named like a grill or a meat probe.
const ckPool = (hass, config) => {
  const of = (id) => hass.entities?.[id] || {};
  const all = Object.keys(hass.states || {}).filter((id) => !of(id).hidden && /^(sensor|climate|water_heater|number|input_number|select)\./.test(id));
  const devices = [].concat(config.device || []).filter(Boolean);
  if (devices.length) return all.filter((id) => devices.includes(of(id).device_id) || devices.includes(hass.devices?.[of(id).device_id]?.via_device_id));
  const known = (id) => {
    const e = of(id);
    const dev = hass.devices?.[e.device_id];
    if (CK_PLATFORMS.has(e.platform)) {
      // Inkbird also makes room and pool thermometers: only the ones with numbered probes.
      return e.platform !== "inkbird" || ckNumber(ckLabel(hass, id), dev?.name) != null || (all.some((x) => of(x).device_id === e.device_id && ckNumber(ckLabel(hass, x)) != null) && ckLabel(hass, id).includes("battery"));
    }
    return CK_NAME.test(ckPlain(`${id.slice(id.indexOf(".") + 1)} ${dev?.name_by_user || dev?.name || ""}`));
  };
  if (config.area) return all.filter((id) => (of(id).area_id || hass.devices?.[of(id).device_id]?.area_id) === config.area && known(id));
  return all.filter(known);
};

// The probes and the grill: `probes` (each { id, temp, target… } — the entity of each role), `grill`, `grillTarget`,
// `gas`, `tank` (weight, empty and full weights), `hub`. The config's own entities win.
export const ckDiscover = (hass, config) => {
  const found = {};
  const probes = new Map();
  const list = [];
  const byEntity = new Map();
  const add = (id) => {
    if (byEntity.has(id)) return;
    byEntity.set(id, null);
    const r = ckRole(hass, id);
    if (!r) return;
    if (["grill", "grillTarget", "gas", "tank", "tankEmpty", "tankFull", "hub"].includes(r.role)) {
      // A climate reads and sets the grill: preferred to its sensor.
      if (!found[r.role] || (r.role === "grill" && ckIsClimate(id) && !ckIsClimate(found.grill))) found[r.role] = id;
      return;
    }
    const key = `${hass.entities?.[id]?.device_id || (r.n == null ? id : "")}|${r.n ?? ""}`;
    if (!probes.has(key)) {
      probes.set(key, { n: r.n });
      list.push(probes.get(key));
    }
    const p = probes.get(key);
    p[r.role] ||= id;
    byEntity.set(id, p);
  };
  for (const id of ckPool(hass, config)) add(id);
  // The air around the probes on a device without probes of its own (a grill thermometer's base) is the grill's.
  for (const p of list) if (!p.temp && p.ambient && !found.grill) found.grill = p.ambient;
  let out = list.filter((p) => p.temp).map((p) => ({ ...p, id: p.temp }));
  out.sort((a, b) => (a.n ?? 9) - (b.n ?? 9) || (a.id < b.id ? -1 : 1));
  if (Array.isArray(config.probes) && config.probes.length) {
    const seen = new Set();
    out = config.probes
      .map((x) => (typeof x === "string" ? { entity: x } : x))
      .filter((x) => x?.entity)
      .map((x) => {
        // The rest of the probe (its target, its time left…) comes from its device.
        const dev = hass.entities?.[x.entity]?.device_id;
        if (dev && !byEntity.get(x.entity)) for (const id of Object.keys(hass.states)) if (hass.entities[id]?.device_id === dev) add(id);
        const { entity, name, meat, ...roles } = x;
        // Another temperature of the probe (its target, its peak, the air around it) picked in the editor stands for the
        // probe: its core is read, not a probe made of each of them (#5).
        const known = byEntity.get(entity);
        const core = known?.temp && ["target", "ambient", "peak"].some((role) => known[role] === entity) ? known.temp : entity;
        return { ...known, ...roles, temp: core, id: core, name, meat };
      })
      .filter((p) => !seen.has(p.id) && seen.add(p.id));
  }
  const own = (key, role) => (config[key] === false ? null : config[key] || found[role] || null);
  const tank = found.tank && found.tankFull ? { weight: found.tank, empty: found.tankEmpty, full: found.tankFull } : null;
  return { probes: out, grill: own("grill", "grill"), grillTarget: own("grill_target", "grillTarget"), gas: own("gas", "gas"), tank: config.gas === false ? null : tank, hub: own("battery", "hub") };
};

// A target: a number in YAML, or an entity (a sensor, a number, a climate's set temperature). 0 is "not set".
export const ckTarget = (hass, value) => {
  if (value == null || value === "") return null;
  const st = typeof value === "string" ? hass.states[value] : undefined;
  const v = st ? (ckIsClimate(value) ? Number(st.attributes?.temperature ?? NaN) : ckNum(st)) : Number(value);
  return Number.isFinite(v) && v > 0 ? v : null;
};

// The moment a "time left" entity gives: a timestamp, or a duration in its unit from now.
export const ckEnd = (st, now) => {
  if (ckGone(st)) return null;
  const v = Number(st.state);
  if (Number.isFinite(v)) {
    const unit = { s: 1000, min: CK_MIN, h: CK_HOUR }[st.attributes?.unit_of_measurement];
    return unit && v > 0 ? now + v * unit : null;
  }
  const t = new Date(st.state).getTime();
  return Number.isFinite(t) && t > now ? t : null;
};

// ── Trend ────────────────────────────────────────────────────────────────────
// A series is [[time, value]…], a value holding until the next one.
export const ckAt = (rows, t) => {
  let v = null;
  for (const r of rows) {
    if (r[0] > t) break;
    v = r[1];
  }
  return v;
};

// The readings kept: one every 20 s at most. A probe that reports every second writes 50 000 of them in a day's cook, read
// again at each change. Going out of range and coming back are kept, and so is the last reading.
export const CK_STEP = 20 * 1000;
export const ckThin = (rows) => {
  const out = [];
  for (const r of rows) {
    const [a, b] = [out.at(-2), out.at(-1)];
    // The last one gives way when it is near both its neighbours: held for longer, it counts.
    if (a && b[0] - a[0] < CK_STEP && r[0] - b[0] < CK_STEP && a[1] != null && b[1] != null && r[1] != null) out.pop();
    out.push(r);
  }
  return out;
};

// The slope (°/min) over the last `window` minutes, by least squares on one sample a minute: null under 4 minutes.
export const ckSlope = (rows, now, window) => {
  const xs = [];
  const ys = [];
  for (let k = window; k >= 0; k--) {
    const v = ckAt(rows, now - k * CK_MIN);
    if (v == null) {
      // Out of range in between: only what follows counts.
      xs.length = 0;
      ys.length = 0;
    } else {
      xs.push(-k);
      ys.push(v);
    }
  }
  const n = xs.length;
  if (n < 5) return null;
  const mx = xs.reduce((a, b) => a + b) / n;
  const my = ys.reduce((a, b) => a + b) / n;
  let up = 0;
  let down = 0;
  for (let k = 0; k < n; k++) {
    up += (xs[k] - mx) * (ys[k] - my);
    down += (xs[k] - mx) ** 2;
  }
  return up / down;
};

// The minutes left until `target`: from the last quarter of an hour, or the last three quarters when it goes slowly.
// `window`: another span, in minutes. With the air around the meat known, the rise slows down as the meat nears it (Newton's law); else a straight line.
// Null when it does not rise, or beyond a day.
export const ckMinutes = (rows, now, value, target, around = null, window = null) => {
  if (value == null || target == null) return null;
  if (value >= target) return 0;
  let slope = ckSlope(rows, now, window ?? 15);
  if (window == null && slope != null && slope < 0.2) slope = ckSlope(rows, now, 45) ?? slope;
  if (slope == null || slope < 0.01) return null;
  const min = around != null && around > target + 3 ? Math.log((around - value) / (around - target)) / (slope / (around - value)) : (target - value) / slope;
  return Number.isFinite(min) && min <= 24 * 60 ? min : null;
};

// The stall of a big piece: between 60 and 85 °C with a target above 85 °C, less than 4 °C in the last half hour or
// more. Returns the minutes it has lasted (`rows` and values in °C), else null.
export const ckStall = (rows, now, value, target) => {
  if (value == null || target == null || target < 85 || value < 60 || value > 85) return null;
  let since = now;
  for (let k = rows.length - 1; k >= 0; k--) {
    if (rows[k][1] == null || Math.abs(rows[k][1] - value) >= 4) break;
    since = rows[k][0];
  }
  const min = (now - since) / CK_MIN;
  return min >= 30 ? Math.round(min) : null;
};

// ── Doneness ─────────────────────────────────────────────────────────────────
// The steps shown on a probe's bar (°C, the core), by meat: cooking conventions; `safe` is the temperature food safety
// agencies ask of poultry and minced meat.
export const CK_STEPS = {
  beef: [[50, "rare"], [55, "medium_rare"], [60, "medium"], [68, "well"]],
  lamb: [[55, "rare"], [60, "medium_rare"], [65, "medium"], [70, "well"]],
  pork: [[63, "medium"], [71, "well"], [80, "sliced"], [93, "pulled"]],
  poultry: [[74, "safe"]],
  minced: [[71, "safe"]],
  fish: [[50, "translucent"], [60, "flaky"]],
};
const CK_WORDS = {
  minced: /minced|ground|burger|sausage|hache|saucisse|merguez|hack|wurst|salsic|salchich/,
  poultry: /poultry|chicken|turkey|duck|poulet|volaille|dinde|canard|hahnchen|huhn|pute|pollo|tacchino|pavo|kip\b|kurczak|frango|wings|drumstick/,
  pork: /pork|\bribs\b|spare|pulled|ham\b|porc|echine|travers|schwein|maiale|cerdo|varken|wieprz|porco/,
  lamb: /lamb|agneau|gigot|mouton|lamm|agnello|cordero|\blam\b/,
  fish: /fish|salmon|trout|tuna|cod\b|poisson|saumon|truite|thon|fisch|lachs|pesce|salmone|pescado/,
  beef: /beef|steak|brisket|veal|roast|boeuf|cote de|entrecote|bavette|rosbif|veau|rind|kalb|manzo|vitello|ternera|picanha|tomahawk/,
};
// The meat a probe is in: the config's, else read in the cook's name.
export const ckMeat = (meat, name) => {
  if (CK_STEPS[meat]) return meat;
  const s = ckPlain(name);
  return Object.keys(CK_WORDS).find((k) => CK_WORDS[k].test(s)) ?? null;
};

// The probe's bar (°C): from 20 °C to a little over the target or the last step, every step as a tick; the labels
// that fit (the target's step first, then those far enough from the ones placed), each { at (%), key, on, edge }.
export const ckBar = (value, target, meat) => {
  const steps = CK_STEPS[meat] || [];
  const lo = 20;
  const hi = Math.max(target ?? 0, steps.at(-1)?.[0] ?? 0, target == null && !steps.length ? 90 : 0) + 6;
  const x = (t) => Math.min(100, Math.max(0, ((t - lo) / (hi - lo)) * 100));
  // The step reached at the target: the last one at most 1 °C over it.
  const on = target == null ? -1 : steps.findLastIndex(([t]) => t <= target + 1);
  const order = steps.map((_, i) => i).sort((a, b) => (b === on) - (a === on) || a - b);
  const labels = [];
  for (const i of order) {
    const at = x(steps[i][0]);
    if (labels.every((l) => Math.abs(l.at - at) >= 24)) labels.push({ at, key: steps[i][1], on: i === on, edge: at > 84 ? "end" : at < 16 ? "start" : "" });
  }
  return { fill: x(value ?? lo), target: target == null ? null : x(target), ticks: steps.map(([t]) => x(t)), labels };
};

// ── Chart ────────────────────────────────────────────────────────────────────
const ckRound = (v) => Math.round(v * 10) / 10;
// A smooth path through the points that never goes past them (monotone cubic): no bump between two readings.
const ckPath = (p) => {
  const slope = (a, b) => (b[1] - a[1]) / (b[0] - a[0] || 1);
  const m = p.map((_, i) => {
    if (i === 0 || i === p.length - 1) return 0;
    const [a, b] = [slope(p[i - 1], p[i]), slope(p[i], p[i + 1])];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${ckRound(p[0][0])} ${ckRound(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const h = (b[0] - a[0]) / 3;
    d += `C${ckRound(a[0] + h)} ${ckRound(a[1] + h * (m[i] || (i ? 0 : slope(a, b))))} ${ckRound(b[0] - h)} ${ckRound(b[1] - h * (m[i + 1] || (i === p.length - 2 ? slope(a, b) : 0)))} ${ckRound(b[0])} ${ckRound(b[1])}`;
  }
  return d;
};

// The temperatures since the start: { series: [{ rows, color, area }], ends: [{ from, t, v, color, text }], start, now,
// clock(t), label, nowText }. A probe out of range leaves a gap; each forecast is dotted from now to its target.
export const ckChart = ({ series, ends, start, now, clock, label, nowText }) => {
  const W = 356;
  const H = 190;
  // A forecast far ahead is cut at the edge, with its time: the curve so far keeps at least two fifths of the width.
  const far = now + Math.max(CK_HOUR, (now - start) * 1.5);
  const cut = ends.map((e) => (e.t <= far ? e : { ...e, t: far, v: e.from + ((e.v - e.from) * (far - now)) / (e.t - now), at: e.t }));
  const last = Math.max(now, ...cut.map((e) => e.t));
  // A room on the right for "now" when nothing is forecast.
  const end = last > now ? last + (last - start) * 0.02 : now + (now - start) * 0.12;
  const top = Math.max(...series.flatMap((s) => s.rows.map((r) => r[1] ?? 0)), ...cut.map((e) => e.v), 50);
  const step = [25, 50, 100, 200].find((s) => top / s <= 5) || 200;
  const max = Math.ceil((top * 1.02) / step) * step;
  const x = (t) => 28 + ((t - start) / (end - start || 1)) * (W - 32);
  const y = (v) => 170 - (Math.max(0, v) / max) * 158;
  const grid = [];
  for (let v = 0; v <= max; v += step) grid.push(`<path class="gl" d="M28 ${ckRound(y(v))}H${W}"/><text class="gt" x="23" y="${ckRound(y(v) + 4)}" text-anchor="end">${v}</text>`);
  const lines = series.map((s) => {
    // One point every 1/60 of the span at most, one piece per stretch in range.
    const gap = (now - start) / 60;
    const parts = [[]];
    let prev = -Infinity;
    for (const [k, [t, v]] of s.rows.entries()) {
      // A reading held for long is flat until the next one, not a slow slope towards it.
      const held = s.rows[k - 1];
      if (v != null && held?.[1] != null && t - held[0] > 4 * gap) parts.at(-1).push([x(t - gap), y(held[1])]);
      if (v == null) parts.push([]);
      else if (t - prev >= gap || t === s.rows.at(-1)[0]) {
        parts.at(-1).push([x(t), y(v)]);
        prev = t;
      }
    }
    return parts
      .filter((p) => p.length > 1)
      .map((p) => `${s.area ? `<path d="${ckPath(p)}L${ckRound(p.at(-1)[0])} 170L${ckRound(p[0][0])} 170Z" fill="${s.color}" opacity=".1"/>` : ""}<path class="ln" d="${ckPath(p)}" stroke="${s.color}"/>`)
      .join("");
  });
  const latest = cut.reduce((a, b) => (a && (a.at ?? a.t) >= (b.at ?? b.t) ? a : b), null);
  const dots = cut.map((e) => {
    const [ex, ey] = [x(e.t), y(e.v)];
    const text = e === latest ? `<text class="et" x="${ckRound(Math.min(W, ex + 4))}" y="${ckRound(ey - 10)}" text-anchor="end" fill="${e.color}">${rcEsc(clock(e.at ?? e.t))}${e.at ? " →" : ""}</text>` : "";
    return `<path class="ln fc" d="M${ckRound(x(now))} ${ckRound(y(e.from))}L${ckRound(ex)} ${ckRound(ey)}" stroke="${e.color}"/>${e.at ? "" : `<circle class="en" cx="${ckRound(ex)}" cy="${ckRound(ey)}" r="4.5" stroke="${e.color}"/>`}${text}`;
  });
  const mid = (start + end) / 2;
  const nx = ckRound(x(now));
  const right = x(now) > W - 60;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${rcEsc(label)}"><rect class="past" x="28" y="8" width="${ckRound(x(now) - 28)}" height="162"/>${grid.join("")}${lines.join("")}${dots.join("")}
    <path class="nw" d="M${nx} 8V170"/><text class="nt" x="${right ? nx - 5 : nx + 5}" y="19"${right ? ' text-anchor="end"' : ""}>${rcEsc(nowText)}</text>
    <text class="gt" x="28" y="186">${rcEsc(clock(start))}</text><text class="gt" x="${ckRound(x(mid))}" y="186" text-anchor="middle">${rcEsc(clock(mid))}</text><text class="gt" x="${W}" y="186" text-anchor="end">${rcEsc(clock(end))}</text></svg>`;
};

// The Intl formats, made once per language and options (a render formats many numbers).
export const ckIntlCache = new Map();
export const ckIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!ckIntlCache.has(key)) ckIntlCache.set(key, new Kind(lang, opts));
  return ckIntlCache.get(key);
};
