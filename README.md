# ha-cooking-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-cooking-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-cooking-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-cooking-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-cooking-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-cooking-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-cooking-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-cooking-card)](https://github.com/juju35/ha-cooking-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-cooking-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/icon.svg" alt="Cooking Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-cooking-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.meater.com"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/meater.png" alt="Meater" height="48"></a>&nbsp;&nbsp;
  <a href="https://inkbird.com"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/inkbird.png" alt="Inkbird" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/togrill/"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/togrill.png" alt="ToGrill" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.napoleon.com"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/napoleon_home.png" alt="Napoleon Home" height="48"></a>&nbsp;&nbsp;
  <a href="https://github.com/ProspectOre/weber-connect-unofficial"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/weber_connect.png" alt="Weber Connect Unofficial" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.traeger.com"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/traeger.png" alt="Traeger" height="48"></a>&nbsp;&nbsp;
  <a href="https://pitboss-grills.com"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/pitboss.png" alt="Pit Boss" height="48"></a>&nbsp;&nbsp;
  <a href="https://esphome.io"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/esphome.png" alt="ESPHome" height="48"></a>&nbsp;&nbsp;
  <a href="https://mqtt.org"><img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/mqtt.png" alt="MQTT" height="48"></a>
</p>

An illustrated Lovelace card for **cooking probes, BBQ thermometers and connected grills**: each core temperature against its target and its doneness, the time left, the rest, the grill's temperature and its gas.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-cooking-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Cooking](#screenshots) | `custom:cooking-card` | The grill's temperature and its setting, one tile per probe with its target, its time left and its doneness, the rest, the gas and the battery, and a foldable curve with the forecast. |
| [Cooking mini](#cooking-mini) | `custom:cooking-mini-card` | The grill (or the oven) and up to three probes, with a zoom to the full card. |

| On the grill | In the oven |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-grill.png" alt="On the grill" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-oven.png" alt="In the oven" width="400"> |

## Features

- **Each probe against its target**: its number in its colour, the core and the target, the **time left**, and a bar with the doneness steps of its meat — *Rare*, *Medium rare*, *Sliced*, *Pulled*… —, read in the probe's name or the cook's name, or set by `meat`
- **Time left**: the integration's own when it gives one, else worked out from the trend of the last minutes; a big piece that **stalls** says so, with a time at that slower pace
- **Ready alert**: at the target, the card turns green, its tile comes first and the probe's display blinks in the scene; *Let it rest* starts the rest — a ring, the time to serve, the peak (the core still rises off the fire), *+ 2 min* —, *Serve now* ends it
- **The grill**: its temperature, large, and its setting between − and + (5° at a time, sent once when the buttons rest) when the integration can set it
- **To watch**: the grill cooling down (it had reached its setting and has lost it) or running too hot, with a *Mute* button; the gas almost empty; a probe out of range, with its last reading and its time
- **Gas**: the level, and how long it lasts at this pace; from a sensor in %, or a bottle's weight with its empty and full weights; pellets too
- **Curve**, folded by default: the grill (or the air around the meat) and the probes since the start, and a dotted forecast to each target
- **Illustrated header**: a gas grill on the terrace under its string lights, with its **flames and its smoke** while it is hot; with probes alone, the **oven** lit and the roast with its probe; night with a dark theme
- **Nothing on the fire**: the card shrinks to the gas and the battery, with the day of the last cook
- **Auto-discovery**: no configuration needed with the integrations below; or give `device`, `area`, or every entity by hand
- **Mini card**: the grill's temperature and up to three probes, the ones that matter first; its zoom button opens the full card in place
- **Tap** a tile to open its entity's details
- Visual editor for both cards, °C and °F, light and dark themes, 22 languages, no external dependency

## Supported integrations

Any temperature sensor can be a probe. These integrations are found and set up by themselves:

| | Integration | What the cards show |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/meater.png" alt="Meater" width="16"> | [Meater](https://www.home-assistant.io/integrations/meater/) (built in) | The core, the air around the meat, the target, the time left, the peak, the state and the cook's name of each probe, all found by themselves; a cook set up in the app shows before it starts |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/inkbird.png" alt="Inkbird" width="16"> | [INKBIRD](https://www.home-assistant.io/integrations/inkbird/) (built in) | The probes of the BBQ thermometers and the battery; the targets are set in the card |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/togrill.png" alt="ToGrill" width="16"> | [ToGrill](https://www.home-assistant.io/integrations/togrill/) (built in) | The probes, their targets, the meat, the time left, the grill's air and the battery |
| | [Probe Plus](https://www.home-assistant.io/integrations/probe_plus/) (built in) | The probe and its battery; the target is set in the card |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/napoleon_home.png" alt="Napoleon Home" width="16"> | [Napoleon Home](https://github.com/jeverley/ha-napoleon-home) | The grill and its setting, three probes and their targets, the bottle's weight, the battery |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/weber_connect.png" alt="Weber Connect Unofficial" width="16"> | [Weber Connect Unofficial](https://github.com/ProspectOre/weber-connect-unofficial) | The grill and its setting (read only), up to four probes, their targets and time left, the fuel, the battery |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/traeger.png" alt="Traeger" width="16"> | [Traeger](https://github.com/sebirdman/hass_traeger) | The grill, its probe and the pellets |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/pitboss.png" alt="Pit Boss" width="16"> | [PitBoss](https://github.com/dknowles2/ha-pitboss) | The grill, up to four probes and their targets |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/esphome.png" alt="ESPHome" width="16"> <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/images/mqtt.png" alt="MQTT" width="16"> | [ESPHome](https://www.home-assistant.io/integrations/esphome/), [MQTT](https://www.home-assistant.io/integrations/mqtt/) (built in) | Thermometers whose device or entities are named *grill*, *bbq*, *smoker*, *meat*… |

## Prerequisites

- Home Assistant 2024.8 or later
- At least one temperature sensor or thermostat for a probe or a grill
- The [recorder](https://www.home-assistant.io/integrations/recorder/) keeping them: the time left, the curve and the alerts read their history

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-cooking-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-cooking-card` — Type: **Dashboard**
3. Open **Cooking Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-cooking-card/ha-cooking-card.js`.

### Manual

1. Download `ha-cooking-card.js` and the `ha-cooking-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-cooking-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-cooking-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Every option is in the visual editor, except the keys of each probe. In YAML:

```yaml
# Everything found by itself
type: custom:cooking-card

# Named probes, a target by hand for the one whose thermometer has none
type: custom:cooking-card
probes:
  - entity: sensor.grill_probe_1
    name: Rib steak
  - entity: sensor.grill_probe_2
    name: Brisket
    meat: beef
    target: 93
rest: 10

# A probe in the kitchen, the curve always open
type: custom:cooking-card
device: 0123456789abcdef0123456789abcdef
scene: oven
chart: open

# The mini card
type: custom:cooking-mini-card
area: terrace
```

| Option | Type | Default | Description |
|---|---|---|---|
| `device` | string or list | | The devices to show (with the ones linked to them); by default every known probe and grill |
| `area` | string | | Only the probes and grills of this area |
| `probes` | list | found | The probes, in this order: an entity, or an object (see below). One entity per probe is enough: its core temperature, or another temperature of the probe (target, peak, air), the rest being found on its device |
| `grill` | string | found | The grill's temperature: a `climate`, a `water_heater` or a sensor; `false` hides it |
| `grill_target` | string | found | The grill's setting, when it is another entity (`number`, `input_number`, sensor) |
| `gas` | string | found | The level of the gas or the pellets (%); `false` hides it |
| `battery` | string | found | The hub's or the thermometer's battery; `false` hides it |
| `rest` | number | `5` | How long the meat rests (min) |
| `soon` | number | `10` | *Take it off soon* from this long before the target (min) |
| `gas_low` | number | `15` | *Gas bottle almost empty* from this level down (%) |
| `chart` | string | `folded` | The curve: `folded`, `open` or `none` |
| `scene` | string | `auto` | The illustration: `auto` (the oven without a grill), `grill` or `oven` |
| `title` | string | `Grill` or `Oven` | Card title |
| `show_title` | boolean | `true` | Show the title |
| `show_subtitle` | boolean | `true` | The line under the title |
| `show_doneness` | boolean | `true` | The names of the doneness steps under the bars |
| `navigation_path` | string | | A tap on the header opens this dashboard path |
| `illustration` | boolean | `true` | The illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | The flames, the smoke, the oven's glow and the blinking display. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

Both cards take every option; the mini card uses the ones of its sections once zoomed in. Only `zoom` is its own.

Each item of `probes` can be an object (YAML only):

| Key | Description |
|---|---|
| `entity` | The core temperature (required); the rest is found on its device |
| `name` | Its name; by default the cook's name, or *Probe 1* |
| `meat` | `beef`, `lamb`, `pork`, `poultry`, `minced` or `fish`: the doneness steps of its bar; by default read in its name |
| `target` | The target: a number, or an entity |
| `ambient` | The temperature around the meat |
| `time` | The time left: a timestamp or a duration |
| `state` | The state of the cook |
| `peak` | The peak temperature |
| `battery` | Its battery |

### A notification when it is ready

A card only shows while it is open: for a message on the phone, an automation next to it.

```yaml
automation:
  - alias: Steak ready
    triggers:
      - trigger: numeric_state
        entity_id: sensor.grill_probe_1
        above: number.grill_probe_1_target
    actions:
      - action: notify.notify
        data:
          message: "Take the steak off the grill"
```

## Screenshots

| Ready | Resting | To watch |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-ready.png" alt="Ready" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-resting.png" alt="Resting" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-watch.png" alt="To watch" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-ready-dark.png" alt="Ready, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-resting-dark.png" alt="Resting, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-watch-dark.png" alt="To watch, dark" width="400"> |

| Nothing on the fire | Set up in the app, not started | Narrow |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-off.png" alt="Nothing on the fire" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-set.png" alt="Set up in the app, not started" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-narrow.png" alt="Narrow" width="300"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-off-dark.png" alt="Nothing on the fire, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-set-dark.png" alt="Set up in the app, not started, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-narrow-dark.png" alt="Narrow, dark" width="300"> |

| On the grill, dark | In the oven, dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-grill-dark.png" alt="On the grill, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-oven-dark.png" alt="In the oven, dark" width="400"> |

### Animations

**Flames**: while the grill is hot, its flames dance and the smoke rises. **Ready**: the probe's display blinks green. **Oven**: the glow behind its window. All still with `animations: false`, or when the system asks for reduced motion.

| Flames | Ready | Oven |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-flames.gif" alt="Flames" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-ready-alert.gif" alt="Ready" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-oven-glow.gif" alt="Oven" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-flames-dark.gif" alt="Flames, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-ready-alert-dark.gif" alt="Ready, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-oven-glow-dark.gif" alt="Oven, dark" width="320"> |

### Cooking mini

| On the grill | Ready | Zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-grill.png" alt="On the grill" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-ready.png" alt="Ready" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-zoom.png" alt="Zoomed in" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-grill-dark.png" alt="On the grill, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-ready-dark.png" alt="Ready, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-cooking-card/main/screenshots/cooking-mini-zoom-dark.png" alt="Zoomed in, dark" width="320"> |

## How it works

- **Entities**: the role of each comes from its translation key, else its id and name without its device's: *probe 1*, *target*, *ambient*, *grill*, *fuel*… A probe's entities are matched by device and number. An air temperature on a device without a probe of its own is the grill's. Hidden entities are left out; an Inkbird device counts only with numbered probes, so room thermometers do not
- **History**: the last 14 hours of the probes, the grill and the gas (`history/history_during_period`), fetched at first and every 10 minutes; the readings are added as they come in between
- **Time left**: the slope of the last 15 minutes (45 when it goes slowly), by least squares. With the temperature around the meat known, the rise is taken to slow down as the core nears it (Newton's law of cooling), else as a straight line. It is an estimate: it moves with the fire and with the probe's place, and needs a few minutes of readings
- **Stall**: a target from 85 °C, a core between 60 and 85 °C and less than 4 °C of change in half an hour
- **Doneness**: the steps of beef, lamb, pork and fish are cooking conventions for the core temperature. The *Safe* step of poultry (74 °C) and minced meat (71 °C) is the minimum the [USDA](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart) asks for; it also asks for 63 °C and three minutes of rest for whole cuts of beef, pork and lamb, and 63 °C for fish, above the first steps shown here. The card follows your target and does not check that it is safe
- **Grill cooling down**: it had reached its setting (within 15 °C) in the last hour, is now 30 °C under it and has lost at least 10 °C in 10 minutes. **Too hot**: 40 °C above its setting after having been near it
- **Rest**: noted in the browser, so another phone does not show it; an integration that reports the rest itself shows it everywhere
- **Out of range**: a probe unavailable for less than an hour after a warm reading; one never seen is left out

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-cooking-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with a mock grill and oven into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/cooking-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from. The screenshots are rendered by the **Screenshots** workflow on each pull request and committed to its branch by the screenshots bot.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-cooking-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-cooking-card.js` and its translation files

## Translations

The card's texts follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-cooking-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
