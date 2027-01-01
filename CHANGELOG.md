# Changelog

## 1.1.4 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.1.3 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.1.2 - 2026-12-27

### Performance
- The card is no longer written again when an update changes nothing it shows, such as a sensor's last decimals.

## 1.1.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.1.0 - 2026-12-22

### Features
- **A cook set up in the app shows before it starts**: a probe at room temperature whose cook is configured (Meater) gets its tile, with the meat, the target and the doneness steps, instead of an *Off* card with nothing on it (#5).
- **One entity per probe is enough** in `probes`: picking the target, the peak or the air temperature of a probe now stands for that probe, and several entities of the same one make a single tile. They used to make a probe each, the target's one reading *Ready* (#5).

## 1.0.0 - 2026-12-22

### Features
- **Cooking Card** (`custom:cooking-card`): cooking probes, BBQ thermometers and connected grills, illustrated. The **grill's temperature** with its setting between − and +, one tile per **probe** — the core against its target, the time left, a bar with the doneness steps of the meat —, the **gas** (level and how long it lasts) or the pellets, and the hub's battery.
- **Time left**, from the integration when it gives one, else from the trend of the last minutes, slowing down as the core nears the air around it; the **stall** of a big piece is told apart.
- **Ready alert**: the card, the probe's display in the scene and the mini card turn green; then *Let it rest* starts the rest (a ring, the time to serve, the peak, *+ 2 min*), or *Serve now*.
- **To watch**: the grill cooling down or running too hot, the gas almost empty, a probe out of range with its last reading.
- **Curve**, foldable: the grill and the probes since the start, a dotted forecast to each target with the time of the last one.
- **Illustrated header**: a gas grill on the terrace, its flames and its smoke while it is hot; with probes alone, the oven and the roast; night with a dark theme.
- **Auto-discovery** of the probes, their targets, the grill, the gas and the battery (every known one, a device's or an area's), every role settable by hand.
- **Cooking Mini Card** (`custom:cooking-mini-card`): the grill and up to three probes, with a zoom to the full card.
- Visual editor for both cards, °C and °F, light and dark themes, 22 languages.
