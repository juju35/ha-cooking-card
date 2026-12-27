/**
 * cooking-card / cooking-mini-card: the cooking probes and the connected grill, illustrated. The grill's temperature
 * and its setting, each probe against its target and its doneness, the time left from the trend, the rest, the gas and
 * the battery.
 * https://github.com/juju35/ha-cooking-card
 */

// One loop of the flames, the smoke and the oven's glow (s).
const CK_LOOP = 2.4;
// The history is fetched again every ten minutes; in between, the readings are added as they come.
const CK_REFRESH = 10 * CK_MIN;
// How far back a cook is looked for.
const CK_PAST = 14 * CK_HOUR;
// The countdowns are drawn again every 15 s.
const CK_TICK = 15 * 1000;
// A new setting is sent once the − / + buttons have rested this long (ms).
const CK_SEND = 900;
// A rest noted on this device is forgotten after this long.
const CK_REST_KEEP = 6 * CK_HOUR;
const CK_STORE = "cooking-card:rest";

// The probes' colours, on a light and on a dark card.
const CK_COLORS = ["#b4412f", "#b06a00", "#6941c6", "#0b7285", "#1f62c4", "#3b7a2a"];
const CK_COLORS_DARK = ["#ec7460", "#e09a2c", "#a685f0", "#4db8cc", "#7db2ff", "#8fcf72"];

// ── Banner ───────────────────────────────────────────────────────────────────
// The illustrated header's scene: 230 × 80, drawn to the banner's right edge. On the terrace: string lights, a gas
// grill with its lid open, the meat on the grate, its bottle, a probe display and a table; the flames and the smoke
// show while it is hot, the display turns green when a probe is ready. In the kitchen (probes alone): the oven, lit,
// the roast with its probe. By night (the dark theme) the scene is dimmed, the lights and the flames still show.
const ckLg = (id, a, b, h) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const ckPulse = (values, dur) => `<animate attributeName="opacity" values="${values}" dur="${dur}s" repeatCount="indefinite"/>`;
const ckFlame = (x, y, s, dur, animate) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-7 -2 -8 -9 -4 -14C-4 -10 -1 -10 -1 -13C-1 -18 -4 -20 1 -26C1 -20 8 -17 7 -8C7 -3 4 0 0 0Z" fill="#f08a1d">${animate ? ckPulse("1;.7;1", dur) : ""}</path><path d="M0 0C-4 -1 -4 -6 -1 -9C0 -6 3 -8 2 -13C6 -8 5 0 0 0Z" fill="#ffd24a">${animate ? `<animateTransform attributeName="transform" type="scale" values="1 1;1 1.25;1 1" dur="${dur}s" repeatCount="indefinite"/>` : ""}</path></g>`;
const ckSmoke = (x, y, animate) =>
  [0, 13]
    .map((dx, i) => {
      const motion = animate
        ? `<animateTransform attributeName="transform" type="translate" values="0 6;0 -5" dur="${CK_LOOP}s" begin="-${i * 1.2}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.6;0" dur="${CK_LOOP}s" begin="-${i * 1.2}s" repeatCount="indefinite"/>`
        : "";
      return `<path class="smoke" d="M${x + dx} ${y + i * 2}q-6 -7 0 -14q6 -7 0 -13" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5">${motion}</path>`;
    })
    .join("");
const ckDim = (uid) => `<filter id="ck${uid}n"><feComponentTransfer>${["R", "G", "B"].map((c) => `<feFunc${c} type="linear" slope=".45"/>`).join("")}</feComponentTransfer></filter>`;

const ckTerrace = ({ night, hot, meat, ready, animate, uid }) => {
  const u = `ck${uid}`;
  const lamps = [[78, 14.5], [96, 19], [116, 20], [135, 17], [155, 11.5], [176, 11], [198, 13]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y + 2.6}" r="5" fill="#ffd86b" opacity="${night ? 0.32 : 0.2}"/><circle cx="${x}" cy="${y + 2.4}" r="2.1" fill="#ffd45a" stroke="#a97e20" stroke-width=".4"/>`)
    .join("");
  const string = `<path d="M64 8Q112 30 150 12T230 14" fill="none" stroke="${night ? "#7d879a" : "#8a7560"}" stroke-width=".9"/>${lamps}`;
  const tree = `<path d="M60 80L61 58Q62.500 54 64 58L65 80Z" fill="#7a5a3c"/><circle cx="55" cy="54" r="9" fill="#6aa258"/><circle cx="70" cy="52" r="9.500" fill="#79b265"/><circle cx="62" cy="44" r="10" fill="#86bd70"/><circle cx="59" cy="41" r="4.500" fill="#9bcb84" opacity=".8"/>`;
  const grill = `<path d="M112 74l-5 -20M156 74l5 -20" stroke="#2b2f36" stroke-width="2.4"/><rect x="109" y="62" width="50" height="2.4" fill="#59616c"/>
    <path d="M105 28Q107 10 134 10T163 28V30H105Z" fill="url(#${u}l)" transform="rotate(-14 163 30)"/><path d="M120 21H148" stroke="#c3cad3" stroke-width="2" stroke-linecap="round" transform="rotate(-14 163 30)"/>
    <rect x="104" y="34" width="60" height="6" fill="#1c1f24"/>`;
  const flames = hot ? [112, 123, 134, 145, 156].map((x, n) => ckFlame(x, 39, 0.42 + (n % 2) * 0.1, [0.6, 0.8, 0.48, 0.8, 0.6][n], animate)).join("") : "";
  const food = meat ? `<path d="M114 35.6q8 -5.500 17 0Z" fill="#8a3b22"/><path d="M138 35.6q3 -6 12 -4q5 2 3 4Z" fill="#d99343"/>` : "";
  const front = `<path d="M104 37H164" stroke="#9aa3ae" stroke-width="1.2" stroke-dasharray="2.4 1.4"/>${food}
    <path d="M102 39H166L161 56H107Z" fill="url(#${u}b)"/>${[116, 134, 152].map((x) => `<circle cx="${x}" cy="47" r="3.4" fill="#d5dae1" stroke="#20242a" stroke-width=".8"/><path d="${hot ? `M${x} 47V44.400` : `M${x} 47H${x + 2.6}`}" stroke="#c62f2f" stroke-width="1.1"/>`).join("")}
    <rect x="86" y="39" width="16" height="2.6" fill="#8b94a0"/><rect x="166" y="39" width="16" height="2.6" fill="#8b94a0"/><circle cx="112" cy="76" r="3.4" fill="#15181c"/><circle cx="156" cy="76" r="3.4" fill="#15181c"/>
    <path d="M168 42q12 4 8 18" stroke="#e07a1f" stroke-width="1.5" fill="none"/><rect x="168" y="58" width="16" height="21" rx="4" fill="url(#${u}t)"/><rect x="172" y="54" width="8" height="5" rx="1.5" fill="#b8c1cc"/><path d="M168 68H184" stroke="#cfe0f2" stroke-width="1.4"/>
    <rect x="192" y="52" width="36" height="3.4" rx="1" fill="#a87443"/><path d="M196 55V80M224 55V80" stroke="#8b5d34" stroke-width="2.6"/><rect x="197" y="48.500" width="17" height="3.4" rx="1" fill="#d9ac74"/><path d="M199 48.400q5 -4.500 12 0Z" fill="#d6463e"/><path d="M219 52V42q0 -2 2 -2t2 2V52Z" fill="#4f8d4a"/><rect x="220" y="37" width="2" height="4" fill="#2e5a2c"/>`;
  // The probe's display, on the side shelf: its screen is lit while something cooks, green when a probe is ready.
  const display = `${meat ? '<path d="M94 32L118 34" stroke="#aeb6c1" stroke-width="1"/>' : ""}<rect x="85" y="28" width="11" height="10" rx="2" fill="#20252c"/><rect class="screen" x="86.500" y="29.500" width="8" height="4.500" fill="${ready ? "#5fd39a" : meat ? "#f0ad4e" : "#5d6472"}">${ready && animate ? ckPulse("1;.35;1", 1.2) : ""}</rect>`;
  const defs = `<defs>${ckLg(`${u}l`, "#4d545e", "#23272d")}${ckLg(`${u}b`, "#5b636e", "#363c45")}${ckLg(`${u}t`, "#3f7fbf", "#295a8c", 1)}${night ? ckDim(uid) : ""}</defs>`;
  const dim = night ? ` filter="url(#${u}n)"` : "";
  return `${defs}<g${dim}>${tree}</g>${string}${hot ? ckSmoke(126, 20, animate) : ""}<g${dim}>${grill}</g>${flames}<g${dim}>${front}</g>${display}`;
};

const ckKitchen = ({ night, hot, meat, ready, animate, uid, air }) => {
  const u = `ck${uid}`;
  const cabinets = `<rect x="50" y="54" width="46" height="26" fill="#93a5b4"/><rect x="182" y="54" width="48" height="26" fill="#93a5b4"/><path d="M73 57V80M206 57V80" stroke="#7b8d9c" stroke-width=".8"/><path d="M48 51H96V56H48ZM182 51H230V56H182Z" fill="#d9c3a2"/>
    <path d="M58 51V41q0 -2 6 -2t6 2v10Z" fill="#c9d6df"/><path d="M57 41h14" stroke="#8b96a5" stroke-width="1.6"/><path d="M78 51l1.500 -9h7l1.500 9Z" fill="#c2673a"/><path d="M80 42q-3 -8 2 -11M83 42q0 -9 2 -13M86 42q3 -6 4 -9" stroke="#5f9a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const body = `<rect x="96" y="6" width="86" height="74" rx="3" fill="#2f353e"/><rect x="100" y="9" width="78" height="12" fill="#1c2027"/><circle cx="110" cy="15" r="3.5" fill="#c3cad3"/><circle cx="168" cy="15" r="3.5" fill="#c3cad3"/><path d="M104 26H174" stroke="#aeb6c1" stroke-width="2.5" stroke-linecap="round"/><rect x="104" y="31" width="70" height="42" rx="2" fill="${hot ? "#5a2f12" : "#15181d"}"/>`;
  const glow = hot ? `<rect x="104" y="31" width="70" height="42" rx="2" fill="#f0902a" opacity=".45">${animate ? ckPulse(".45;.3;.45", CK_LOOP) : ""}</rect><path d="M108 70.500H170" stroke="#ff7a2c" stroke-width="1.4" opacity=".8"/>` : "";
  const roast = meat ? `<path d="M118 61Q120 44 139 44T160 61Z" fill="#b4632c"/><path d="M124 56q8 -8 20 -7" stroke="#e59a56" stroke-width="2" fill="none"/><path d="M154 52L172 40" stroke="#e5eaf0" stroke-width="2.5"/>` : "";
  const text = hot && air ? `<rect x="125" y="11" width="28" height="8" rx="1" fill="#0c0f14"/><text x="139" y="17.400" text-anchor="middle" font-size="6.500" font-weight="700" fill="#f0ad4e">${rcEsc(air)}</text>` : `<rect x="125" y="11" width="28" height="8" rx="1" fill="#0c0f14"/>`;
  // The probe's receiver on the worktop: a green light when it is ready.
  const receiver = `<rect x="196" y="34" width="18" height="17" rx="2" fill="#fff" stroke="#8b96a5"/><circle class="screen" cx="205" cy="42" r="4" fill="${ready ? "#2fb36f" : meat ? "#f0ad4e" : "#b8c1cc"}">${ready && animate ? ckPulse("1;.35;1", 1.2) : ""}</circle>`;
  const dim = night ? ` filter="url(#${u}n)"` : "";
  return `${night ? `<defs>${ckDim(uid)}</defs>` : ""}<g${dim}>${cabinets}${body}</g>${glow}<g${dim}><path d="M106 62H172" stroke="#c3cad3" stroke-width="1.5"/></g>${roast}${text}<g${dim}>${receiver.replace(/<circle[\s\S]*/, "")}</g>${receiver.slice(receiver.indexOf("<circle"))}`;
};

// Behind the scene, edge to edge: the hedge of the terrace, or the kitchen's tiles.
const ckBack = (oven, night) => {
  if (!oven) return `<path d="M0 16Q40 6 90 12T190 8T290 11T380 6V30H0Z" fill="${night ? "#1d3328" : "#b9d3a0"}"/><path d="M0 22Q60 15 130 20T260 17T380 19V30H0Z" fill="${night ? "#182b22" : "#a5c48a"}"/>`;
  const c = night ? "#2b3442" : "#d5dee6";
  return `<path d="${[7.5, 15, 22.5].map((y) => `M0 ${y}H380`).join("")}" stroke="${c}" stroke-width=".4"/>`;
};

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const ckTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
const ckPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? ckTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (ckTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// ── Card ─────────────────────────────────────────────────────────────────────
class CookingCard extends RcCard {
  static tag = "cooking-card";
  static i18n = CK_I18N;
  static defaults = {
    scene: "auto",
    chart: "folded",
    rest: 5,
    gas_low: 15,
    soon: 10,
    illustration: true,
    illustration_theme: "auto",
    show_subtitle: true,
    show_doneness: true,
    animations: true,
  };

  // Everything is found by itself: the probes' devices, the grill, the gas.
  static getStubConfig() {
    return {};
  }

  getCardSize() {
    return 3 + (this._items?.active?.length ?? 1) * 2;
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._timer ??= setInterval(() => this._tick(), CK_TICK);
    this._tick();
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
    // A setting not sent yet goes out now.
    if (this._sendTimer) this._send();
  }

  // The countdowns go on without a new reading; held during a press, as `hass` is.
  _tick() {
    if (this._pressing || this._dragging) this._deferred = true;
    else this._render();
  }

  // The roles' entities, looked for again only when the config or the registries change, or an entity comes or goes.
  _roles() {
    const h = this._hass;
    return rcMemo((this._memo ||= {}), "roles", [this._config, h.entities, h.devices, Object.keys(h.states).length], () => ckDiscover(h, this._config));
  }

  // The entities whose history is read: the grill, the probes, the air around them and the gas.
  _tracked(r) {
    return [...new Set([r.grill, r.gas, r.tank?.weight, ...r.probes.flatMap((p) => [p.temp, p.ambient])].filter((id) => id && this._hass.states[id]))];
  }

  // The last hours of each entity, as [[time, value]…]; null while it was unavailable.
  async _fetch(ids) {
    const h = this._hass;
    if (!h?.callWS || this._busy) return;
    this._busy = true;
    const now = Date.now();
    const key = ids.join();
    try {
      const climate = ids.some(ckIsClimate);
      const r = await h
        .callWS({
          type: "history/history_during_period",
          start_time: new Date(now - CK_PAST).toISOString(),
          end_time: new Date(now).toISOString(),
          entity_ids: ids,
          minimal_response: !climate,
          no_attributes: !climate,
          significant_changes_only: false,
        })
        .catch(() => null);
      const rows = {};
      for (const id of ids)
        rows[id] = ckThin((r?.[id] || []).map((x) => [(x.lu ?? x.lc) * 1000, ckTemp({ entity_id: id, state: x.s, attributes: x.a ?? {} })]).filter((x) => Number.isFinite(x[0])));
      this._past = { key, rows, at: now };
    } finally {
      this._busy = false;
    }
    this._sig = null;
    this._tick();
  }

  // The last cook's day, from the hourly maximums of the last month: asked only when nothing cooks.
  async _fetchLast(ids) {
    const h = this._hass;
    if (!h?.callWS || !ids.length || this._lastAsked === ids.join()) return;
    this._lastAsked = ids.join();
    const now = Date.now();
    const r = await h
      .callWS({ type: "recorder/statistics_during_period", start_time: new Date(now - 30 * 24 * CK_HOUR).toISOString(), end_time: new Date(now).toISOString(), statistic_ids: ids, period: "hour", types: ["max"] })
      .catch(() => null);
    let last = null;
    for (const id of ids)
      for (const x of r?.[id] || []) {
        const t = typeof x.start === "number" ? x.start : new Date(x.start).getTime();
        if (ckC(Number(x.max), this._isF()) >= 50 && t > (last ?? 0)) last = t;
      }
    this._last = last;
    this._sig = null;
    this._tick();
  }

  _isF() {
    return /F/.test(this._unit || "");
  }

  _fmt(v, digits = 0) {
    try {
      return ckIntl(Intl.NumberFormat, this._lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    } catch {
      return v.toFixed(digits);
    }
  }

  // "19:48", on Home Assistant's clock and in the profile's 12 or 24 h format.
  _clock(t) {
    const tz = rcZone(this._hass);
    const f = this._hass.locale?.time_format;
    const opts = { hour: "numeric", minute: "2-digit", ...(tz ? { timeZone: tz } : {}), ...(f === "12" ? { hour12: true } : f === "24" ? { hourCycle: "h23" } : {}) };
    try {
      return ckIntl(Intl.DateTimeFormat, this._lang(), opts).format(new Date(t));
    } catch {
      return ckIntl(Intl.DateTimeFormat, "en", { hour: "numeric", minute: "2-digit" }).format(new Date(t));
    }
  }

  // "6 min", "3 h 10".
  _dur(min) {
    const n = Math.max(0, Math.round(min));
    if (n < 60) return `${this._fmt(n)} ${this._t("u_min")}`;
    const h = Math.floor(n / 60);
    const m = n % 60;
    return `${this._fmt(h)} ${this._t("u_h")}${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
  }

  // "today", "yesterday", "Sunday", then the date.
  _day(t) {
    const tz = rcZone(this._hass);
    const now = Date.now();
    const days = Math.round((rcDayStart(now, tz) - rcDayStart(t, tz)) / (24 * CK_HOUR));
    if (days < 2) return this._t(days < 1 ? "today" : "yesterday");
    const opts = { ...(days < 7 ? { weekday: "long" } : { day: "numeric", month: "long" }), ...(tz ? { timeZone: tz } : {}) };
    return ckIntl(Intl.DateTimeFormat, this._lang(), opts).format(new Date(t));
  }

  // The series of an entity: its history, then the readings seen since, the last one now.
  _rows(id, value, now) {
    if (!id) return [];
    const live = (this._live ||= {});
    const l = (live[id] ||= []);
    if (!l.length || l.at(-1)[1] !== value) l.push([now, value]);
    while (l.length > 2000) l.shift();
    const past = this._past?.rows[id] || [];
    const at = this._past?.at ?? 0;
    // The readings the history already holds are dropped.
    while (l.length > 1 && l[1][0] <= at) l.shift();
    return [...past, ...l.filter((x) => x[0] > at || !past.length), [now, value]];
  }

  // The rests noted on this device: { <probe>: { start, dur (min), done } }.
  _rests() {
    try {
      const all = JSON.parse(localStorage.getItem(CK_STORE) || "{}");
      return Object.fromEntries(Object.entries(all).filter(([, r]) => Date.now() - r.start < CK_REST_KEEP));
    } catch {
      return this._restMem || {};
    }
  }

  _setRest(id, rest) {
    const all = { ...this._rests(), [id]: rest };
    if (!rest) delete all[id];
    this._restMem = all;
    this._rev = (this._rev || 0) + 1;
    try {
      localStorage.setItem(CK_STORE, JSON.stringify(all));
    } catch {
      // Private browsing: kept for this page only.
    }
    this._sig = null;
    this._render();
  }

  // The grill: its temperature, its setting (the one being chosen first), and whether it runs away from it.
  _grill(r, now) {
    const h = this._hass;
    const st = r.grill ? h.states[r.grill] : undefined;
    if (!st) return null;
    const f = this._isF();
    const value = ckTemp(st);
    const target = ckTarget(h, r.grillTarget || (ckIsClimate(r.grill) ? r.grill : null));
    const rows = this._rows(r.grill, value, now);
    const c = ckC(value, f);
    const off = ckIsClimate(r.grill) && st.state === "off";
    const hot = c != null && c >= 45;
    const set = this._wanted ?? target;
    let alert = null;
    if (hot && target != null && !off && this._wanted == null) {
      const tc = ckC(target, f);
      const hour = rows.filter((x) => x[0] >= now - CK_HOUR && x[1] != null).map((x) => ckC(x[1], f));
      const ago = ckAt(rows, now - 10 * CK_MIN);
      const lost = ago == null ? 0 : ago - value;
      // It had reached its setting, and has fallen well below it, still falling.
      if (Math.max(...hour) >= tc - 15 && c <= tc - 30 && ckC(ago ?? value, f) - c >= 10) alert = { kind: "cold", lost };
      else if (c >= tc + 40 && Math.min(...hour) <= tc + 15) alert = { kind: "hot", lost: value - target };
    }
    if (!alert) this._muted = false;
    return { id: r.grill, name: h.devices?.[h.entities?.[r.grill]?.device_id]?.name_by_user || "", value, c, target, set, rows, hot: hot && !off, off, alert, settable: this._settable(r) };
  }

  // What the − / + buttons set: a climate, or a number (the integration's, or a helper).
  _settable(r) {
    const id = r.grillTarget || r.grill;
    const [domain] = (id || "").split(".");
    return ["climate", "water_heater", "number", "input_number"].includes(domain) && this._hass.states[id] ? id : null;
  }

  _probe(p, i, grill, now, rests) {
    const h = this._hass;
    const f = this._isF();
    const st = h.states[p.temp];
    const value = ckTemp(st);
    const c = ckC(value, f);
    const target = ckTarget(h, p.target ?? (ckIsClimate(p.temp) ? p.temp : null));
    const tc = ckC(target, f);
    const text = (id) => {
      const s = id ? h.states[id] : undefined;
      if (!s || ["unavailable", "unknown", "", "none", "None"].includes(s.state)) return "";
      return h.formatEntityState?.(s) || s.state;
    };
    const cook = text(p.cook);
    const label = p.n != null ? this._t("probe_n", { n: this._fmt(p.n) }) : h.devices?.[h.entities?.[p.temp]?.device_id]?.name_by_user || h.devices?.[h.entities?.[p.temp]?.device_id]?.name || this._t("probe_n", { n: this._fmt(i + 1) });
    const rows = this._rows(p.temp, value, now);
    const around = p.ambient ? ckTemp(h.states[p.ambient]) : (grill?.value ?? null);
    const airC = ckC(p.ambient ? around : null, f);
    const state = p.state ? h.states[p.state]?.state : null;
    const rest = rests[p.id];
    const out = { id: p.id, i, n: p.n ?? i + 1, name: p.name || cook || label, meat: ckMeat(p.meat, p.name || cook || h.states[p.cook]?.state), value, c, target, tc, rows, state: "cooking", eta: null, ambient: p.ambient, airC, battery: p.battery, peakId: p.peak };
    // Out of range: a reading in the last hour, warm, and none now.
    if (value == null) {
      const seen = rows.findLast((x) => x[1] != null);
      const until = seen ? (rows.find((x) => x[0] > seen[0])?.[0] ?? seen[0]) : 0;
      const lost = seen && now - until < CK_HOUR && ckC(seen[1], f) >= 35;
      return { ...out, state: lost ? "lost" : "none", last: seen?.[1] ?? null, lastAt: until };
    }
    const slope = ckSlope(rows, now, 15);
    const working = ["started", "ready_for_resting", "resting", "slightly_underdone", "slightly_overdone", "overcooked", "heating", "stall", "steady", "warming_up"].includes(state);
    // Nothing on it: at room temperature, with no fire around. A cook set up in the probe's app is shown all the same,
    // with its meat and its target, until it starts (#5).
    if (!working && c < 35 && !(grill?.hot || (airC ?? 0) >= 60 || (slope ?? 0) >= 0.2)) return { ...out, state: ["configured", "not_started"].includes(state) && (cook || target != null) ? "set" : "idle" };
    const resting = ["resting"].includes(state);
    if (rest?.done && (c >= (tc ?? 45) - 12 || resting)) return { ...out, state: "done" };
    if ((rest && !rest.done) || resting) {
      const start = rest?.start ?? new Date(h.states[p.state].last_changed).getTime();
      const dur = rest?.dur ?? this._restMin();
      const end = start + dur * CK_MIN;
      const known = p.peak ? ckTemp(h.states[p.peak]) : null;
      const peak = known ?? Math.max(value, ...rows.filter((x) => x[0] >= start - 5 * CK_MIN && x[1] != null).map((x) => x[1]));
      return { ...out, state: now >= end ? "serve" : "resting", start, dur, end, peak };
    }
    if ((target != null && value >= target) || ["ready_for_resting", "finished", "slightly_overdone", "overcooked", "done"].includes(state)) return { ...out, state: "ready", eta: 0, over: tc != null && c >= tc + 4 };
    const given = p.time ? ckEnd(h.states[p.time], now) : null;
    out.eta = given != null ? (given - now) / CK_MIN : ckMinutes(rows, now, value, target, around);
    const stall = ckStall(rows.map(([t, v]) => [t, ckC(v, f)]), now, c, tc);
    if (stall != null || state === "stall") {
      // At the stall's own pace, not the faster one before it.
      if (given == null && stall != null) out.eta = ckMinutes(rows, now, value, target, around, Math.min(60, stall));
      return { ...out, state: "stall", stall };
    }
    if (out.eta != null && out.eta <= (Number(this._config.soon) || 10)) out.state = "soon";
    return out;
  }

  _restMin() {
    return Math.max(1, Number(this._config.rest) || 5);
  }

  // The gas (or the pellets): a level in %, from a sensor or a bottle's weight, and how long it lasts at this pace.
  _gas(r, now) {
    const h = this._hass;
    let level = null;
    let id = r.gas;
    let of = (v) => v;
    if (id) level = ckNum(h.states[id]);
    else if (r.tank) {
      id = r.tank.weight;
      const empty = ckNum(h.states[r.tank.empty]) ?? 0;
      const full = ckNum(h.states[r.tank.full]);
      const w = ckNum(h.states[id]);
      if (full != null && full > empty) of = (v) => ((v - empty) / (full - empty)) * 100;
      if (w != null && full != null && full > empty) level = of(w);
    }
    if (level == null) return null;
    level = Math.min(100, Math.max(0, level));
    const rows = this._rows(id, ckNum(h.states[id]), now).map(([t, v]) => [t, v == null ? null : of(v)]);
    const slope = ckSlope(rows, now, 90);
    const left = slope != null && slope < -0.01 ? level / -slope : null;
    const pellet = /pellet|fuel/.test(id) && !/gas|propane/.test(id);
    return { id, level, left, low: level <= (Number(this._config.gas_low) || 15), pellet };
  }

  // The moment the cook began: the grill lit, else the coldest reading of the probe put in first.
  _start(grill, active, now) {
    const f = this._isF();
    const rise = (rows, from) => {
      let at = null;
      for (const [t, v] of rows) {
        if (v == null || ckC(v, f) < from) at = t;
      }
      return at;
    };
    if (grill?.hot) return rise(grill.rows, 45) ?? grill.rows[0][0];
    const starts = active.map((p) => {
      const rows = p.rows.filter((x) => x[1] != null);
      const low = rise(rows, 35);
      const from = low ?? rows[0]?.[0] ?? now;
      // From the last cold reading, back to where the rise began.
      let k = rows.findIndex((x) => x[0] === from);
      while (k > 0 && rows[k - 1][1] < rows[k][1]) k--;
      // A reading is written once: the cold one held until the next, when the rise began.
      return (rows[k + 1] ?? rows[k])?.[0] ?? now;
    });
    return starts.length ? Math.min(...starts) : null;
  }

  // The card's readings, again only when one of its entities, the history, a choice made on the card or the quarter of a
  // minute changes: Home Assistant updates the card at each change of the house.
  _collect() {
    const h = this._hass;
    const r = this._roles();
    const now = Date.now();
    const ids = this._tracked(r);
    this._unit = h.config?.unit_system?.temperature || h.states[r.probes[0]?.temp]?.attributes?.unit_of_measurement || "°C";
    if (ids.length && h.callWS && !this._busy && (this._past?.key !== ids.join() || now - this._past.at >= CK_REFRESH)) this._fetch(ids);
    const used = [r.grill, r.grillTarget, r.gas, r.hub, ...Object.values(r.tank || {}), ...r.probes.flatMap((p) => Object.values(p))];
    const deps = [this._config, r, h.config, h.formatEntityState, this._lang(), this._past, this._last, this._wanted, this._muted, this._rev, Math.floor(now / CK_TICK), ...used.map((id) => (typeof id === "string" ? h.states[id] : undefined))];
    return rcMemo((this._memo ||= {}), "model", deps, () => this._model(r, now));
  }

  _model(r, now) {
    const c = this._config;
    const grill = this._grill(r, now);
    const rests = this._rests();
    const probes = r.probes.map((p, i) => this._probe(p, i, grill, now, rests));
    const active = probes.filter((p) => !["none", "idle", "done"].includes(p.state));
    const live = active.filter((p) => !["lost", "set"].includes(p.state));
    const air = probes.find((p) => p.airC != null && p.airC >= 60);
    const oven = c.scene === "oven" || (c.scene !== "grill" && !grill);
    const by = (s) => active.filter((p) => p.state === s);
    let state;
    if (!r.grill && !r.probes.length) state = "none";
    else if (grill?.value == null && probes.every((p) => p.value == null) && !active.length) state = grill?.off ? "off" : "offline";
    else if (by("ready").length) state = "ready";
    else if (by("serve").length) state = "serve";
    else if (grill?.alert && !this._muted) state = grill.alert.kind;
    else if (by("resting").length) state = "resting";
    else if (live.length) state = "cooking";
    else if (grill?.hot) state = grill.set != null && ckC(grill.set, this._isF()) - grill.c > 15 ? "heating" : "hot_empty";
    else state = by("set").length ? "set" : "off";
    const on = !["none", "offline", "off", "set"].includes(state);
    if (!on && state !== "none") this._fetchLast([...(r.grill && !ckIsClimate(r.grill) ? [r.grill] : []), ...r.probes.map((p) => p.temp)].filter((id) => id.startsWith("sensor.")));
    // Nothing on the fire: the next cook starts afresh.
    if (!on) this._live = {};
    const start = on ? this._start(grill, live, now) : null;
    const next = active.filter((p) => p.eta != null && p.eta > 0).sort((a, b) => a.eta - b.eta)[0];
    return { none: state === "none", state, name: c.title || this._t(oven ? "title_oven" : "title_grill"), grill, probes, active, live, oven, air, gas: this._gas(r, now), hub: r.hub, start, next, now, lastCook: on ? null : this._last };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // Unique per card: the SVG ids of several cards on one page never clash.
  _id() {
    this._uid ||= Math.random().toString(36).slice(2, 8);
    return this._uid;
  }

  _icon(m) {
    if (["resting", "serve"].includes(m.state)) return "mdi:timer-sand";
    return m.oven ? "mdi:thermometer-probe" : "mdi:grill";
  }

  // The illustrated header: the badge (in the state's colour), the title and `sub` at the left, the scene at the right,
  // a 10 px strip edge to edge (the terrace's planks, the kitchen's floor).
  _banner(m, sub, pill = "") {
    const nav = this._config.navigation_path;
    const night = this._night();
    const hot = m.oven ? m.live.length > 0 && !["resting", "serve"].includes(m.state) : !!m.grill?.hot;
    const air = m.air ? `${this._fmt(this._isF() ? ckFromC(m.air.airC, true) : m.air.airC)}°` : "";
    const opts = { night, hot, meat: m.live.length > 0 || m.state === "set", ready: ["ready", "serve"].includes(m.state), animate: this._animate(), uid: this._id(), air };
    const chip = pill ? `<span class="bpill" title="${rcEsc(pill)}" aria-label="${rcEsc(pill)}"><span class="bdot"></span><span class="bpt">${rcEsc(pill)}</span></span>` : "";
    return `
      <div class="banner${night ? " night" : ""}${m.oven ? " oven" : ""}">
        <svg class="hills" viewBox="0 0 380 30" preserveAspectRatio="none" aria-hidden="true">${ckBack(m.oven, night)}</svg>
        <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
          <div class="badge"><ha-icon icon="${this._icon(m)}"></ha-icon></div>
          <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${chip}</div>${sub}</div>
        </div>
        <svg class="room" viewBox="0 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${m.oven ? ckKitchen(opts) : ckTerrace(opts)}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    // The mini card's zoom button takes its room on the title's row: there before the pill is measured.
    this._addZoom?.();
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill's place, on the banner and on the classic header (see ckPlacePill).
  _measurePill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      ckPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  _status(m) {
    return this._t(`st_${m.state === "none" ? "offline" : m.state}`);
  }

  // Under the title: what to do first, else the fire and since when.
  _sub(m) {
    if (m.none || m.state === "offline") return "";
    if (m.state === "off") return m.lastCook ? this._t("last_cook", { d: this._day(m.lastCook) }) : "";
    if (m.state === "set") return [...new Set(m.active.map((p) => p.name))].join(" · ");
    const one = (s) => m.active.find((p) => p.state === s);
    if (m.state === "ready") return this._t("sub_ready", { name: one("ready").name });
    if (m.state === "serve") return one("serve").name;
    if (m.state === "resting") return `${one("resting").name} · ${this._dur(Math.ceil((one("resting").end - m.now) / CK_MIN))}`;
    const parts = [];
    const deg = (v) => `${this._fmt(v)} ${this._unit}`;
    if (["cold", "hot", "heating"].includes(m.state)) parts.push(deg(m.grill.value), m.grill.set != null ? this._t("sub_set", { t: deg(m.grill.set) }) : "");
    else {
      if (m.oven && m.air) parts.push(deg(this._isF() ? ckFromC(m.air.airC, true) : m.air.airC));
      else if (m.live.length) parts.push(this._tn("probes", m.live.length, { n: this._fmt(m.live.length) }));
      if (m.start != null) parts.push(this._dur((m.now - m.start) / CK_MIN));
    }
    return parts.filter(Boolean).join(" · ");
  }

  _color(i) {
    const list = this._dark() ? CK_COLORS_DARK : CK_COLORS;
    return list[i % list.length];
  }

  // The grill's temperature, large, and its setting between − and +.
  _grillRow(m) {
    const g = m.grill;
    if (!g || g.value == null || m.state === "off") return "";
    const step = (dir, icon, label) => `<button class="stp" data-step="${dir}" data-k="step${dir}" aria-label="${rcEsc(this._t(label))}"><ha-icon icon="${icon}"></ha-icon></button>`;
    const set = g.set == null ? "" : `<div class="gset"><span class="mut">${rcEsc(this._t("set_to"))}</span><b>${rcEsc(this._fmt(g.set))} ${rcEsc(this._unit)}</b></div>`;
    const ctl = g.settable && g.set != null ? `<div class="gc">${step(-1, "mdi:minus", "lower")}${set}${step(1, "mdi:plus", "raise")}</div>` : set ? `<div class="gc">${set}</div>` : "";
    return `<div class="gr"><button class="gt0" data-id="${rcEsc(g.id)}"><span class="mut">${rcEsc(this._t("grill_temp"))}</span><span class="big">${rcEsc(this._fmt(g.value))} <small>${rcEsc(this._unit)}</small></span></button>${ctl}</div>`;
  }

  // The line under a probe's name, and its colour.
  _word(p) {
    if (p.state === "ready") return [this._t(p.over ? "p_over" : "p_ready"), p.over ? "red" : "green"];
    if (p.state === "soon") return [this._t("p_soon"), "amber"];
    if (p.state === "stall") return [p.stall == null ? this._t("p_stall") : this._t("p_stall_for", { d: this._dur(p.stall) }), "violet"];
    if (p.state === "set") return [this._t("p_set"), "blue"];
    if (p.target == null) return [this._t("p_no_target"), "grey"];
    return [this._t("p_cooking"), "green"];
  }

  _bar(p) {
    if (p.target == null && !p.meat) return "";
    const b = ckBar(p.c, p.tc, p.meat);
    const labels = this._config.show_doneness === false ? "" : b.labels.map((l) => `<span class="dl${l.on ? " on" : ""}${l.edge ? ` ${l.edge}` : ""}" style="left:${l.at.toFixed(1)}%">${rcEsc(this._t(`d_${l.key}`))}</span>`).join("");
    return `<span class="db"><span class="df" style="width:${b.fill.toFixed(1)}%"></span>${b.ticks.map((x) => `<span class="dk1" style="left:${x.toFixed(1)}%"></span>`).join("")}${b.target == null ? "" : `<span class="dt" style="left:${b.target.toFixed(1)}%"></span>`}</span>${labels ? `<span class="dls">${labels}</span>` : ""}`;
  }

  _probeTile(p) {
    const [word, tone] = this._word(p);
    const eta = p.state === "ready" ? "" : p.eta == null ? "" : `${p.state === "stall" ? "~" : ""}${this._dur(Math.max(1, p.eta))}`;
    const temp = `${rcEsc(this._fmt(p.value))}°${p.target == null ? "" : ` <small>/ ${rcEsc(this._fmt(p.target))}°</small>`}`;
    const rest = p.state === "ready" ? `<div class="acts"><button class="btn" data-rest="${rcEsc(p.id)}" data-k="rest${p.i}"><ha-icon icon="mdi:timer-sand"></ha-icon><span>${rcEsc(this._t("let_rest"))}</span></button><button class="btn" data-served="${rcEsc(p.id)}" data-k="served${p.i}"><ha-icon icon="mdi:silverware-fork-knife"></ha-icon><span>${rcEsc(this._t("serve_now"))}</span></button></div>` : "";
    return `<div class="pt0${p.state === "ready" ? " rdy" : ""}" style="--p:${this._color(p.i)}"><button class="pb0" data-id="${rcEsc(p.id)}"><span class="ph"><span class="pn">${rcEsc(this._fmt(p.n))}</span><span class="px"><span class="cn">${rcEsc(p.name)}</span><span class="cs t-${tone}">${rcEsc(word)}</span></span><span class="pv"><b>${temp}</b>${eta ? `<span class="mut">${rcEsc(eta)}</span>` : ""}</span></span>${this._bar(p)}</button>${rest}</div>`;
  }

  // The rest: a ring that empties, when to serve, the peak (the core still rises off the fire).
  _restTile(p, now) {
    const left = Math.max(0, p.end - now);
    const min = Math.ceil(left / CK_MIN);
    const L = 2 * Math.PI * 32;
    const f = Math.min(1, left / (p.dur * CK_MIN));
    const peak = this._t("peak", { t: `${this._fmt(p.peak)}°` });
    const ring = `<svg class="ring" viewBox="0 0 76 76" role="img" aria-label="${rcEsc(this._dur(min))}"><circle cx="38" cy="38" r="32" class="r0"/>${f > 0 ? `<circle cx="38" cy="38" r="32" class="r1" stroke-dasharray="${(L * f).toFixed(1)} 999" transform="rotate(-90 38 38)"/>` : ""}<text x="38" y="${left ? 42 : 43}" text-anchor="middle">${left ? rcEsc(this._fmt(min)) : "✓"}</text>${left ? `<text class="ru" x="38" y="54" text-anchor="middle">${rcEsc(this._t("u_min"))}</text>` : ""}</svg>`;
    const served = p.state === "serve";
    return `<div class="rt${served ? " rdy" : ""}"><div class="rh">${ring}<div class="px"><span class="cn">${rcEsc(this._t(served ? "p_serve" : "rest_title", { name: p.name }))}</span><span class="cs t-${served ? "green" : "blue"}">${rcEsc(served ? p.name : this._t("serve_at", { t: this._clock(p.end) }))}</span><span class="mut">${rcEsc(p.target == null ? peak : `${peak} · ${this._t("target_t", { t: `${this._fmt(p.target)}°` })}`)}</span></div></div>
      <div class="acts"><button class="btn" data-served="${rcEsc(p.id)}" data-k="served${p.i}"><ha-icon icon="mdi:silverware-fork-knife"></ha-icon><span>${rcEsc(this._t("serve_now"))}</span></button><button class="btn" data-more="${rcEsc(p.id)}" data-k="more${p.i}"><span>+ ${rcEsc(this._dur(2))}</span></button></div></div>`;
  }

  // One plain tile: a tinted pastille, the name in bold, the state line in its colour.
  _tile(icon, name, state, tone, id, end = "") {
    const inner = `<span class="ci"><ha-icon icon="${icon}"></ha-icon></span><span class="cx"><span class="cn">${rcEsc(name)}</span><span class="cs">${rcEsc(state)}</span></span>`;
    return `<div class="ct t-${tone}">${id ? `<button class="cb" data-id="${rcEsc(id)}">${inner}</button>` : inner}${end}</div>`;
  }

  // What needs a look first: the fire running away from its setting, the gas almost empty, a probe out of range.
  _alerts(m) {
    const out = [];
    const a = m.grill?.alert;
    if (a && !this._muted) {
      const mute = `<button class="btn" data-mute data-k="mute">${rcEsc(this._t("mute"))}</button>`;
      const text = this._t(a.kind === "cold" ? "a_cold_text" : "a_hot_text", { n: `${this._fmt(a.lost)}°` });
      out.push(this._tile("mdi:fire-alert", this._t(a.kind === "cold" ? "a_cold" : "a_hot"), text, "red", m.grill.id, mute));
    }
    if (m.gas?.low && m.state !== "off") out.push(this._gasTile(m.gas));
    for (const p of m.active.filter((x) => x.state === "lost"))
      out.push(this._tile("mdi:access-point-off", this._t("a_lost", { name: p.name }), this._t("a_lost_text", { t: `${this._fmt(p.last)}°`, h: this._clock(p.lastAt) }), "grey", p.id));
    return out.length ? `<div class="stack">${out.join("")}</div>` : "";
  }

  _gasTile(g) {
    const text = `${this._fmt(g.level)} %${g.left == null ? "" : ` · ${this._t("about", { d: g.left >= 90 ? `${this._fmt(Math.round(g.left / 60))} ${this._t("u_h")}` : this._dur(Math.max(5, Math.round(g.left / 5) * 5)) })}`}`;
    return this._tile(g.pellet ? "mdi:grain" : "mdi:propane-tank", this._t(g.pellet ? "pellets" : g.low ? "gas_low_name" : "gas_bottle"), text, g.low ? "amber" : "blue", g.id);
  }

  // The rest of the equipment: the gas, the air around the meat (probes alone), the hub's or the probe's battery.
  _tileGrid(m) {
    const h = this._hass;
    const out = [];
    if (m.gas && !(m.gas.low && m.state !== "off")) out.push(this._gasTile(m.gas));
    const air = m.oven ? m.live.find((p) => p.ambient && p.airC != null) : null;
    if (air) out.push(this._tile("mdi:thermometer", this._t("around"), `${this._fmt(ckTemp(h.states[air.ambient]))} ${this._unit}`, "amber", air.ambient));
    const bat = [m.hub, ...m.active.map((p) => p.battery)].filter((id) => ckNum(h.states[id]) != null);
    // The hub's battery, else the weakest probe's.
    const id = m.hub && bat.includes(m.hub) ? m.hub : bat.sort((a, b) => ckNum(h.states[a]) - ckNum(h.states[b]))[0];
    if (id) {
      const v = ckNum(h.states[id]);
      out.push(this._tile(v > 85 ? "mdi:battery" : v > 55 ? "mdi:battery-70" : v > 20 ? "mdi:battery-40" : "mdi:battery-alert-variant-outline", this._t(id === m.hub ? "hub" : "probe_battery"), `${this._fmt(v)} %`, v <= 20 ? "amber" : "green", id));
    }
    return out.length ? `<div class="cg">${out.join("")}</div>` : "";
  }

  // The foldable curve: the grill and the probes since the start, the forecast to each target.
  _chartHtml(m) {
    const mode = this._config.chart;
    if (mode === "none" || m.start == null || !m.live.length || m.now - m.start < 3 * CK_MIN) return "";
    const open = this._open ?? mode === "open";
    const head = `<button class="sh fold" data-fold data-k="fold" aria-expanded="${open}"><span class="sl">${rcEsc(this._t("temperatures"))}</span><span class="sr">${rcEsc(this._t("since", { t: this._clock(m.start) }))}<ha-icon icon="${open ? "mdi:chevron-down" : "mdi:chevron-right"}"></ha-icon></span></button>`;
    if (!open) return `<div class="sec">${head}</div>`;
    const from = (rows) => {
      const v = ckAt(rows, m.start);
      return [...(v == null ? [] : [[m.start, v]]), ...rows.filter((x) => x[0] > m.start)];
    };
    const series = [
      ...(m.grill?.value != null ? [{ rows: from(m.grill.rows), color: this._dark() ? "#d9a253" : "#d08a2c", area: true }] : []),
      // Without a grill, the air around the meat.
      ...(!m.grill && m.air ? [{ rows: from(this._rows(m.air.ambient, ckTemp(this._hass.states[m.air.ambient]), m.now)), color: this._dark() ? "#d9a253" : "#d08a2c", area: true }] : []),
      ...m.live.map((p) => ({ rows: from(p.rows), color: this._color(p.i) })),
    ];
    const ends = m.live.filter((p) => p.eta > 0 && p.target != null).map((p) => ({ from: p.value, t: m.now + p.eta * CK_MIN, v: p.target, color: this._color(p.i) }));
    return `<div class="sec">${head}${ckChart({ series, ends, start: m.start, now: m.now, clock: (t) => this._clock(t), label: this._t("chart_label"), nowText: this._t("now") })}</div>`;
  }

  _probesHtml(m) {
    const rest = m.active.filter((p) => ["resting", "serve"].includes(p.state));
    const order = { ready: 0, soon: 1, set: 3 };
    const cook = m.active.filter((p) => ["ready", "soon", "cooking", "stall", "set"].includes(p.state)).sort((a, b) => (order[a.state] ?? 2) - (order[b.state] ?? 2) || a.i - b.i);
    if (!rest.length && !cook.length) return m.state === "hot_empty" || m.state === "heating" ? `<div class="hint">${rcEsc(this._t(m.state === "heating" ? "hint_heating" : "hint_hot"))}</div>` : "";
    const next = m.next ? this._t("next_in", { d: this._dur(Math.max(1, m.next.eta)) }) : "";
    const head = cook.length ? `<div class="sh"><span class="sl">${rcEsc(this._t("probes_title"))}</span>${next ? `<span class="sr">${rcEsc(next)}</span>` : ""}</div>` : "";
    return `${rest.map((p) => this._restTile(p, m.now)).join("")}${cook.length ? `<div class="sec">${head}<div class="stack">${cook.map((p) => this._probeTile(p)).join("")}</div></div>` : ""}`;
  }

  // What the card shows, for redrawing only when it changes: minutes, not milliseconds.
  _parts(m) {
    const min = (t) => (t == null ? null : Math.floor(t / CK_MIN));
    const b = this._hass.states[m.hub]?.state;
    return [m.state, m.name, m.grill && [m.grill.value, m.grill.set, m.grill.alert, m.grill.hot, this._muted], m.active.map((p) => [p.id, p.name, p.state, p.value, p.target, p.eta == null ? null : Math.round(p.eta), p.stall, p.airC, p.peak, p.end && Math.ceil((p.end - m.now) / CK_MIN), p.last]), m.gas && [Math.round(m.gas.level), m.gas.left && Math.round(m.gas.left / 5)], b, min(m.start), m.start == null ? null : min(m.now), m.lastCook, this._open, this._unit, this._night(), this._dark()];
  }

  _draw(m) {
    const c = this._config;
    if (!this._changed(this._parts(m))) return;
    const status = this._status(m);
    const sub = this._sub(m);
    const subHtml = c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "";
    const head =
      c.illustration !== false
        ? this._banner(m, subHtml, m.none ? "" : status)
        : `<div class="head${c.navigation_path ? " nav" : ""}"${c.navigation_path ? ' role="link" tabindex="0"' : ""}>
            <div class="badge"><ha-icon icon="${this._icon(m)}"></ha-icon></div>
            <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${m.none ? "" : `<span class="pill" title="${rcEsc(status)}" aria-label="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`}</div>${subHtml}</div>
          </div>`;
    const dk = this._dark() ? " dk" : "";
    const body = m.none || m.state === "offline" ? `<div class="hint">${rcEsc(this._t(m.none ? "no_probe" : "offline_hint"))}</div>` : this._grillRow(m) + this._alerts(m) + this._probesHtml(m) + this._tileGrid(m) + this._chartHtml(m);
    if (this._paint(m.state, head + body, "", dk)) this._fitPill();
  }

  // A press on − or +: the new setting shows at once, and is sent once the buttons rest.
  _step(dir) {
    const g = this._items?.grill;
    if (!g?.settable) return;
    const a = this._hass.states[g.settable].attributes || {};
    const climate = ckIsClimate(g.settable);
    const size = Math.max(Number(climate ? a.target_temp_step : a.step) || 0, 5);
    const lo = Number(climate ? a.min_temp : a.min);
    const hi = Number(climate ? a.max_temp : a.max);
    const next = (Math.round(g.set / size) + dir) * size;
    this._wanted = Math.min(Number.isFinite(hi) ? hi : next, Math.max(Number.isFinite(lo) ? lo : 0, next));
    this._wantedFor = g.settable;
    clearTimeout(this._sendTimer);
    this._sendTimer = setTimeout(() => this._send(), CK_SEND);
    this._render();
  }

  _send() {
    clearTimeout(this._sendTimer);
    this._sendTimer = undefined;
    const id = this._wantedFor;
    const v = this._wanted;
    if (id == null || v == null) return;
    const [domain] = id.split(".");
    const done = ckIsClimate(id) ? rcCall(this._hass, domain, "set_temperature", { entity_id: id, temperature: v }) : rcCall(this._hass, domain, "set_value", { entity_id: id, value: v });
    // The value chosen stays shown until the grill reports it (a few seconds at most).
    done.then(() =>
      setTimeout(() => {
        if (this._sendTimer) return;
        this._wanted = undefined;
        this._render();
      }, 4000),
    );
  }

  _bindAfter(root) {
    const on = (sel, fn) => {
      for (const b of root.querySelectorAll(sel) || []) b.addEventListener("click", () => fn(b.dataset));
    };
    on("[data-id]", (d) => rcMoreInfo(this, d.id));
    on("[data-step]", (d) => this._step(Number(d.step)));
    on("[data-rest]", (d) => this._setRest(d.rest, { start: Date.now(), dur: this._restMin() }));
    on("[data-served]", (d) => this._setRest(d.served, { start: Date.now(), done: true }));
    on("[data-more]", (d) => this._more(d.more));
    on("[data-mute]", () => {
      this._muted = true;
      this._render();
    });
    on("[data-fold]", (_d) => {
      this._open = !(this._open ?? this._config.chart === "open");
      this._render();
    });
  }

  // Two more minutes: from the end planned, or from now once it is past.
  _more(id) {
    const p = this._items?.active.find((x) => x.id === id);
    if (!p?.end) return;
    const end = Math.max(p.end, Date.now()) + 2 * CK_MIN;
    this._setRest(id, { start: p.start, dur: (end - p.start) / CK_MIN });
  }

  static styles = `
    ha-card { --c: var(--rc-idle); --green: #2f9e44; --amber: #e67700; --blue: #1c7ed6; --red: #e03131; --violet: #7048e8; }
    ha-card.lvl-cooking, ha-card.lvl-heating, ha-card.lvl-hot_empty { --c: var(--amber); }
    ha-card.lvl-ready, ha-card.lvl-serve { --c: var(--green); }
    ha-card.lvl-resting, ha-card.lvl-set { --c: var(--blue); }
    ha-card.lvl-cold, ha-card.lvl-hot { --c: var(--red); }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .hint { margin-top: 10px; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: var(--secondary-text-color); background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .mut { font-size: 12px; color: var(--secondary-text-color); }
    .t-green { --t: var(--green); } .t-amber { --t: var(--amber); } .t-blue { --t: var(--blue); } .t-red { --t: var(--red); } .t-violet { --t: var(--violet); } .t-grey { --t: var(--rc-idle); }
    /* The grill: its temperature, large, and its setting. */
    .gr { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; margin: 12px 2px 0; flex-wrap: wrap; }
    .gt0 { all: unset; cursor: pointer; display: flex; flex-direction: column; border-radius: 6px; }
    .big { font-size: 34px; font-weight: 700; letter-spacing: -.02em; line-height: 1.1; color: var(--primary-text-color); white-space: nowrap; }
    .big small { font-size: 16px; font-weight: 500; letter-spacing: 0; }
    .gc { display: flex; align-items: center; gap: 8px; }
    .gset { text-align: center; } .gset b { display: block; font-size: 16px; font-weight: 700; color: var(--primary-text-color); white-space: nowrap; }
    .stp { all: unset; cursor: pointer; box-sizing: border-box; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: var(--primary-text-color); background: transparent;
           border: 1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .stp ha-icon { --mdc-icon-size: 20px; }
    .stp:hover { background: color-mix(in srgb, var(--c) 8%, transparent); }
    /* Tiles: calm, 10 px, a tinted pastille, the name in bold, the state line in its colour. */
    .stack { display: flex; flex-direction: column; gap: 8px; }
    .gr + .stack, .banner + .stack, .head + .stack { margin-top: 12px; }
    .cg { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 8px; margin-top: 12px; }
    .ct { min-width: 0; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .cb { all: unset; cursor: pointer; flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; }
    .cb:focus-visible, .btn:focus-visible, .stp:focus-visible, .gt0:focus-visible, .pb0:focus-visible, .fold:focus-visible, .mk:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .ci { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; color: var(--t); background: color-mix(in srgb, var(--t) 16%, transparent); }
    .ci ha-icon { --mdc-icon-size: 18px; }
    .cx, .px { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .cn { font-size: 13px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cs { font-size: 12px; font-weight: 500; margin-top: 1px; color: color-mix(in srgb, var(--t) 70%, var(--primary-text-color)); overflow-wrap: anywhere; }
    /* A probe: its number in its colour, its core against the target, the time left, the doneness bar. */
    .pt0, .rt { padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .rdy { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--green) 65%, transparent); }
    .pb0 { all: unset; cursor: pointer; display: block; width: 100%; border-radius: 6px; }
    .ph { display: flex; align-items: center; gap: 10px; }
    .pn { flex: none; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: #fff; background: var(--p); }
    .dk .pn { color: #1c1c1c; }
    .pv { flex: none; text-align: right; display: flex; flex-direction: column; }
    .pv b { font-size: 19px; font-weight: 700; letter-spacing: -.01em; line-height: 1.2; color: var(--primary-text-color); white-space: nowrap; }
    .pv small, .mk small { font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--secondary-text-color); }
    .db { position: relative; display: block; height: 8px; margin-top: 10px; border-radius: 4px; background: color-mix(in srgb, var(--primary-text-color) 14%, transparent); }
    .df { display: block; height: 8px; border-radius: 4px; background: var(--p); }
    .dk1 { position: absolute; top: 0; width: 1.5px; height: 8px; background: var(--ha-card-background, var(--card-background-color, #fff)); }
    .dt { position: absolute; top: -3px; width: 4px; height: 14px; margin-left: -2px; border-radius: 2px; background: var(--primary-text-color); }
    .dls { position: relative; display: block; height: 15px; margin-top: 4px; font-size: 11px; line-height: 15px; color: var(--secondary-text-color); }
    .dl { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .dl.end { transform: translateX(-100%); left: 100% !important; } .dl.start { transform: none; left: 0 !important; }
    .dl.on { font-weight: 700; color: var(--primary-text-color); }
    /* The rest. */
    .rt { margin-top: 12px; }
    .rh { display: flex; align-items: center; gap: 14px; }
    .rh .cn { font-size: 15px; white-space: normal; } .rh .mut { margin-top: 4px; }
    .ring { flex: none; width: 76px; height: 76px; }
    .ring circle { fill: none; stroke-width: 7; } .r0 { stroke: color-mix(in srgb, var(--primary-text-color) 14%, transparent); } .r1 { stroke: var(--blue); stroke-linecap: round; }
    .ring text { font-size: 20px; font-weight: 700; fill: var(--primary-text-color); } .ring .ru { font-size: 11px; font-weight: 500; fill: var(--secondary-text-color); }
    /* Sections, and the foldable curve. */
    .sec { margin-top: 12px; }
    .sh { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 2px 8px; }
    .sl { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
    .sr { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: var(--secondary-text-color); }
    .sr ha-icon { --mdc-icon-size: 18px; }
    .fold { all: unset; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px; width: calc(100% - 4px); min-height: 28px; margin: 0 2px; border-radius: 6px; }
    .chart { display: block; width: 100%; height: auto; margin-top: 6px; }
    .past { fill: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
    .gl { stroke: color-mix(in srgb, var(--primary-text-color) 11%, transparent); stroke-width: 1; }
    .gt { font-size: 11px; fill: var(--secondary-text-color); }
    .ln { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; } .fc { stroke-dasharray: 2 5; }
    .en { fill: var(--ha-card-background, var(--card-background-color, #fff)); stroke-width: 2.4; }
    .et { font-size: 11.5px; font-weight: 600; } .nw { stroke: var(--primary-text-color); stroke-width: 1.2; } .nt { font-size: 11.5px; font-weight: 600; fill: var(--primary-text-color); }
    /* Actions: outlined, never filled. */
    .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
           font-size: 12px; font-weight: 500; color: var(--primary-text-color); background: transparent; white-space: nowrap;
           border: 1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .btn:hover { background: color-mix(in srgb, var(--c) 8%, transparent); }
    .btn ha-icon { --mdc-icon-size: 16px; color: var(--c); }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the sky at the left, the scene at the right, a
       10 px strip at the bottom. The badge's icon is in the state's colour, grey when idle. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden; background: linear-gradient(#f8dcc0, #fdf1e2);
              --bt: #3a2413; --bs: #6b4f38; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(230px, 60%); }
    .banner.night { background: linear-gradient(#141c30, #26304a); --bt: #fff; --bs: rgba(255,255,255,.78); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .banner.oven { background: linear-gradient(#e7edf2, #f7f9fb); --bt: #0d2a45; --bs: #3b5b78; }
    .banner.oven.night { background: linear-gradient(#1a212c, #27303d); --bt: #fff; --bs: rgba(255,255,255,.78); }
    .lvl-offline .banner, .lvl-none .banner, .lvl-off .banner { --ic: #6b7680; }
    .lvl-offline .banner.night, .lvl-none .banner.night, .lvl-off .banner.night { --ic: #a7b0b8; }
    .banner .hills { position: absolute; left: 0; right: 0; bottom: 10px; width: 100%; height: 30px; }
    .banner.oven .hills { height: 80px; }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 80px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: repeating-linear-gradient(90deg, #855a32 0 1px, #a87443 1px 24px); box-shadow: inset 0 1px 0 #c18d58; }
    .banner.night .ground { background: repeating-linear-gradient(90deg, #3c2a1a 0 1px, #5b4029 1px 24px); box-shadow: inset 0 1px 0 #6d4e33; }
    .banner.oven .ground { background: #b98f63; box-shadow: inset 0 1px 0 #d0ab82; }
    .banner.oven.night .ground { background: #5e472f; box-shadow: inset 0 1px 0 #75593c; }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see ckPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    ha-card.alone { padding-bottom: 0; }
    /* The mini card: the banner, then up to three probes. */
    .m3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 8px; margin-top: 10px; }
    .mk { all: unset; cursor: pointer; box-sizing: border-box; min-width: 0; padding: 8px 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .mk .mn { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary-text-color); }
    .mk .mn span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mk .mn::before { content: ""; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--p); }
    .mk b { display: block; margin-top: 1px; font-size: 17px; letter-spacing: -.01em; white-space: nowrap; color: var(--primary-text-color); }
    .mk .cs { display: block; font-weight: 600; margin-top: 0; }
    /* Narrower cards: the scene is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner { --sw: 172px; --sk: .75; } }
    @container (max-width: 340px) { .banner { --sw: 129px; --sk: .62; } .dl:not(.on) { display: none; } }
    @container (max-width: 260px) { .banner { --sw: 80px; --sk: .5; } }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const ckSelect = (lang, name, values) => ({ name, selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: rcT(CK_I18N, lang, `ed_${name}_${value}`) })) } } });
const ckNumberField = (name, min, max, unit) => ({ name, selector: { number: { min, max, step: 1, mode: "box", unit_of_measurement: unit } } });
const ckSchema = (booleans) => (lang) => [
  { name: "device", selector: { device: { multiple: true } } },
  { name: "area", selector: { area: {} } },
  { name: "probes", selector: { entity: { multiple: true, filter: [{ domain: "sensor", device_class: "temperature" }, { domain: "climate" }] } } },
  { name: "grill", selector: { entity: { domain: ["climate", "water_heater", "sensor"] } } },
  { name: "grill_target", selector: { entity: { domain: ["number", "input_number", "climate", "water_heater", "sensor"] } } },
  { name: "gas", selector: { entity: { domain: "sensor" } } },
  { name: "battery", selector: { entity: { domain: "sensor", device_class: "battery" } } },
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  ckNumberField("rest", 1, 120, "min"),
  ckNumberField("soon", 1, 60, "min"),
  ckNumberField("gas_low", 1, 50, "%"),
  ckSelect(lang, "chart", ["folded", "open", "none"]),
  ckSelect(lang, "scene", ["auto", "grill", "oven"]),
  ...rcBooleans(...booleans),
  ckSelect(lang, "illustration_theme", ["auto", "day", "night"]),
  ...rcAdvanced(CK_I18N, lang, "language"),
];

const CK_HELPERS = ["device", "area", "probes", "grill", "grill_target", "gas", "battery", "rest", "soon", "gas_low", "scene", "zoom", "language"];

const CookingCardEditor = rcEditor({
  card: CookingCard,
  helpers: CK_HELPERS,
  schema: ckSchema(["show_title", "show_subtitle", "illustration", "show_doneness", "animations"]),
});

rcRegister(CookingCard, CookingCardEditor, "Cooking Card", "Cooking probes and connected grills, illustrated: each core temperature against its target, the time left, the rest and the gas");

// ── Mini card ────────────────────────────────────────────────────────────────
// The grill (or the oven) and up to three probes: the core against the target and the time left. The zoom button opens
// the full card.
class CookingMiniCard extends rcMini(CookingCard, "cooking-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 2;
  }

  // The probes that matter first: ready, resting, then the next ones to be.
  _figures(m) {
    const rank = { ready: 0, serve: 0, resting: 1, soon: 2, lost: 5 };
    return [...m.active]
      .sort((a, b) => (rank[a.state] ?? 3) - (rank[b.state] ?? 3) || (a.eta ?? 1e6) - (b.eta ?? 1e6) || a.i - b.i)
      .slice(0, 3)
      .map((p) => {
        const value = p.value ?? p.last;
        const word =
          p.state === "lost"
            ? [this._t("m_lost"), "grey"]
            : p.state === "resting"
              ? [this._dur(Math.ceil((p.end - m.now) / CK_MIN)), "blue"]
              : p.state === "serve"
                ? [this._t("st_serve"), "green"]
                : p.state === "ready"
                  ? [this._t("st_ready"), "green"]
                  : [p.eta == null ? "–" : `${p.state === "stall" ? "~" : ""}${this._dur(Math.max(1, p.eta))}`, this._word(p)[1]];
        return `<button class="mk${["ready", "serve"].includes(p.state) ? " rdy" : ""}" style="--p:${this._color(p.i)}" data-id="${rcEsc(p.id)}"><span class="mn"><span>${rcEsc(p.name)}</span></span><b>${rcEsc(this._fmt(value))}°${p.target == null ? "" : ` <small>/ ${rcEsc(this._fmt(p.target))}°</small>`}</b><span class="cs t-${word[1]}">${rcEsc(word[0])}</span></button>`;
      })
      .join("");
  }

  _drawMini(m) {
    if (!this._changed(["mini", ...this._parts(m)])) return;
    const status = m.none ? "" : this._status(m);
    // The fire first, as the probes show below: "182 °C · 3 probes".
    const fire = m.state === "cooking" && m.grill?.value != null ? `${this._fmt(m.grill.value)} ${this._unit} · ${this._tn("probes", m.live.length, { n: this._fmt(m.live.length) })}` : this._sub(m);
    const sub = m.none ? this._t("no_probe") : fire;
    const c = this._config;
    const figures = this._figures(m);
    const chips = figures ? `<div class="m3">${figures}</div>` : "";
    const dk = this._dark() ? " dk" : "";
    if (c.illustration !== false) {
      if (!this._paint(m.state, this._banner(m, c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "", status) + chips, "", `${dk}${figures ? "" : " alone"}`)) return;
    } else {
      const text = sub ? `<span class="mut">${rcEsc(sub)}</span>` : "";
      if (!this._paintMini({ level: m.state, icon: this._icon(m), status, chips: c.show_subtitle === false ? "" : text, cls: dk, bindChips: false, title: m.name, after: chips })) return;
      this._bindAfter(this.shadowRoot);
    }
    this._fitPill();
  }
}

const CookingMiniCardEditor = rcEditor({
  card: CookingMiniCard,
  helpers: CK_HELPERS,
  schema: ckSchema(["show_title", "show_subtitle", "illustration", "show_doneness", "animations", "zoom"]),
});

rcRegister(CookingMiniCard, CookingMiniCardEditor, "Cooking Mini Card", "The grill and its probes at a glance: the core temperatures and the time left, with a zoom to the full card");
