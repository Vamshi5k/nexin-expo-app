# Design direction: modern, clean, professional (2027)

## Feel
Calm and confident, like a good banking or mobility app. Content first, generous whitespace,
one accent colour used sparingly, big readable numbers. Nothing decorative that doesn't help
the driver find, start, watch or pay for a charge.

## Colour
- **Neutrals by default.** Most of the UI is neutral: a near-white grey page (bg), white cards
  (surface), neutral hairline borders and a sunken grey for inputs and segmented controls. They
  are derived from a grey scale (50-950) only slightly tinted towards the brand hue. A brand may
  override `colors.background`, `colors.surface` and `colors.border` (light mode only), but the
  template ships without them and Cruze EV uses the defaults.
- **Accent only for the primary action, selections and icons.** The brand colour fills the one
  primary button on a screen, the active tab, selected chips, the progress ring and map pins,
  and tints icons. It never fills large backgrounds, cards or secondary actions.
- **Secondary buttons are never brand-filled.** Secondary = white surface, 1 pt neutral
  (borderStrong) border, dark text. Ghost = brand-coloured text only. Dialog and sheet cancel
  actions are secondary.
- Components use semantic tokens only: bg, surface, surfaceRaised, surfaceSunken, border,
  borderStrong, textPrimary, textSecondary, textTertiary, accent, accentSoft, accentText,
  onAccent, success, warning, danger (each with Soft and Text), plus connector status colours.
  No raw hex outside src/shared/theme and brand/.
- accent = the brand colour as a FILL. It comes from `colors.accentFill`, which defaults to
  `colors.primary`. accentText = the brand colour as TEXT or ICONS on light surfaces (links,
  "See all", selected tab label, icons in accentSoft circles). Never use accent itself as text
  on a light background.
- **onAccent is always computed from contrast**: dark text or white, whichever reads better on
  the fill. It is never set by hand. For Cruze teal (#00C8D0) that is dark text #0E2E31 at
  7.0:1. brand:check warns if the computed onAccent misses 4.5:1 on accentFill in either
  scheme. (Example: #0AA5AE passes with dark text at 4.8:1; white on it would be only 3.0:1.)
- Contrast: WCAG AA (4.5:1 body text, 3:1 large text and icons) in light and dark.
  brand:check checks the palettes the app actually renders.
- Light and dark palettes come from semantic tokens; the dark palette is derived from the
  brand, not inverted, and ignores the light overrides. In dark mode, accent works as text
  directly when it passes. brand.appearance: 'system' | 'light' | 'dark'. Every token and
  component must work in both schemes (the dev gallery at /dev/ui shows them side by side),
  even while a brand ships light only. Cruze EV stays on 'light' until the core screens exist.

## Typography (font from brand, Inter by default)
- Scale: display 34/40 semibold, title1 28/34 semibold, title2 22/28 semibold, title3 20/26 semibold (section headings),
  headline 17/24 semibold, body 16/24 regular, callout 15/20, subhead 14/20 medium,
  caption 12/16 medium. Slight negative letter-spacing on 22 and above.
- One set of roles across the app (auth hero headings aside):
  - Screen titles (Stations, Wallet, Profile, the station name in the hero): title2 22.
  - Section, sheet and dialog headings (Chargers, About, Filters): headline 17.
  - Card titles and key values (charger header, connector type, stats, price): subhead 14
    in the semibold face. Pills, labels and hints: caption 12.
- Numbers (currency, kWh, %, kW, timers) use tabular figures (fontVariant tabular-nums) so
  live values don't jitter.
- Layouts survive font scaling up to 1.3x.
- Sentence case everywhere. No ALL CAPS except tiny labels.

## Layout and shape
- 4 pt grid. Screen padding 20. Section gap 24-32. Card padding 16.
- Radius: controls 14, cards 20, sheets 28, pills full. Large buttons are pills.
- **No shadows anywhere** (there is no shadow token). Depth comes only from layering (grey
  page, white cards, sunken fills) and hairline borders (StyleSheet.hairlineWidth). Floating
  items (toasts, dialogs, the offline banner, later the FAB and map search) and hero cards
  (Card elevation="elevated") use surfaceRaised with a hairline border (borderStrong for
  elevated cards).
- Buttons: large = 52 high, full width (primary actions, sticky footer above the safe area on
  forms); medium = 44 high, content width (inline actions in cards, banners, empty states).
  Put two related actions side by side rather than stacking full-width buttons. Minimum touch
  target 44x44.
- Main screens use large-title headers (LargeTitleScroll) that collapse to a compact title on
  scroll. The compact bar floats over content and gains a translucent blur (expo-blur) once the
  large title has scrolled away; Android uses a solid bar.

## Components and patterns
- Bottom sheets for choices, filters and confirmations; Dialog only for destructive or
  blocking actions.
- Segmented controls for tabs inside a screen: a pill track (surfaceSunken) with one white
  thumb that springs to the selected segment (no spring under Reduce Motion); a segment may
  carry a count badge (accentSoft when selected). Settings-style screens (Profile, Edit
  Profile) use inset grouped lists (ListGroup + ListRow: optional icon in a soft tinted
  circle, title, subtitle, value or trailing element, chevron when tappable; separators inset
  past the icon; group label above, helper text below).
- Inputs: sunken neutral fill, no border at rest. On focus a 1.5 pt accent border fades in
  (no ring, no lift). Errors swap accent for danger and shake once.
- Skeletons match the final layout, with a subtle shimmer. A full-screen spinner only
  during payment and charger start.
- Empty and error states: simple line icon in an accentSoft circle, one-line title, one
  sentence, one centred action.
- Floating surfaces use `AppGlass`: native liquid glass on iOS 26+, expo-blur on older iOS,
  solid surfaceRaised with a hairline borderStrong edge on Android. Still no shadows.
- Map: full bleed under the status bar and the tab bar. One glass capsule at the top holds
  search and a filter button (accentSoft + count badge when filters are on). A glass
  my-location circle sits above the cards.
- Station status colours come from `brand.connectorColors` (per client): Available green,
  Unavailable red, Under maintenance yellow, Upcoming amber, unknown grey. The same colour is
  used by the status badge on the card (`AppStatusChip` with `connector`) and by the map pin,
  and a pin in the nearby list takes the card's status so the two always match.
- Map pins: a rounded-square tile (corner 30% of its size) in the station's status colour with a
  soft surface-to-clear diagonal gradient, a surface ring, a filled bolt and a short pointer,
  all drawn in one SVG so Android's marker snapshot always includes the icon. 25 pt at rest,
  33 pt when selected. Bolt ink uses `onConnector`, picked by contrast.
- Nearby stations on the map: a sheet above the tab bar (Liquid Glass on iOS, the `sheet` colour, a step
  darker than the page, on Android) titled "5 charging stations near you" with a round View all arrow and `AppChip`
  quick filters (Available, AC, DC; they narrow the loaded list only). Stations use the
  Stations tab's card in its `compact` size: smaller, no heart but an operator logo slot (the
  station's initial until the API sends a logo), and a diagonal `CardGradient` (status colour in the top-right corner blending into white)
  (green free, red unavailable, amber maintenance). Tapping a pin collapses the sheet and floats that station's card.
- Tab bar: a floating glass capsule inset 16 from the screen edges, above the home indicator.
  Labels always visible; the active tab sits in an accentSoft pill with accentText icon and
  label. Scan is an accent circle with an onAccent icon in the middle of the capsule. Tab
  screens pad their content by the tab bar height (`BottomTabBarHeightContext`).
- Icons: lucide only, sizes and stroke from `t.icon` (meta 16 beside captions, control 20,
  nav 24, stroke 1.75). A selected card or choice uses `t.layout.selectedBorder` (1.5 pt) at
  all times and only changes its colour, so nothing shifts on select.
- Status chips: soft tinted background + coloured dot + text label. Colour is never the
  only signal.
- Choice pills come in two kinds. `AppChip`: a white pill with a hairline edge that turns
  dark (textPrimary) when selected, with an optional quiet count, for filters that scroll
  sideways (Notifications). `AppQuickPicks`: equal grey (surfaceSunken) pills filling one row
  for preset values, the matching one dark (Add Money amounts; Charging Summary amounts, kWh
  and battery targets).
- `AppRangeSlider`: two white thumbs with an accent ring on a sunken track, the range between
  them in the accent, snapping to a step; drag anywhere to move the nearer thumb. Each thumb
  is adjustable for screen readers.

## Key screens
- Live charging (Active Charging) fills the screen with no scrolling (pull to refresh still
  works), flat and professional: no gradients. Under a solid top bar (round back button, the
  station as the title with "charger · Connector n", a status chip): a dial of 56 radial capsule bars (160 to 230 pt, centred in the spare height) around a raised
  inner disc with a hairline: filled bars are longer and shade from the deep to the bright
  accent (success once ended), the rest stay short and faint, and the leading bar is the
  longest and breathes while charging. The charging percentage sits in the middle in display
  size and a caption under it: battery % when the charger sends it ("of 80%" on a battery
  limit), else progress toward the amount or kWh limit ("of ₹500"), else the kWh delivered with
  an empty ring. Under it compact cards, two to a row at their natural height: raised surface,
  hairline, control radius; icon (one accent, soft circle) and caption label on one line, a
  headline tabular value, an optional note. Cards: Amount (with the amount limit and GST),
  Energy consumed (with the kWh limit), Power offered, Elapsed (no cross-fade, it ticks),
  Initial charge, EV demand, Started time; up to six, without data left out. Stop is pinned at
  the bottom; Done replaces it once ended.
- "Charging in progress" bar (above the tab bar on every tab, at the bottom of other screens):
  a solid raised card with a hairline (borderStrong), an accent bolt badge with a soft halo
  that breathes outward, "Charging · 00:20:19" in accent caption over the station name, the
  amount so far on the right, a chevron in a sunken circle, and a 3 pt accent progress line
  toward the chosen limit along the bottom. Several sessions show a count and "Tap to see your
  sessions".
- Preparing sheet (after Pay & start): centred. A 112 pt thin ring around a soft badge: a short
  accent arc turns while the request is sent, the ring empties with the 90 s wait (time left in
  a sunken pill under the title), and ends full in the outcome's colour (success check, danger
  alert, warning clock). The badge breathes slightly while busy. Title, charger line, one line
  of body text, then a two-segment strip (Request sent, Charger confirms; accent while active,
  success when done) and a quiet "keep the app open" note. Real progress only.
- Charger Details (Charging Summary): a centred title between round Back and Help buttons. The
  charger card is white (surfaceRaised, hairline borderStrong): the station, a status pill in
  the connector colour, four small sunken Type / Power / Plug / Rate tiles (an icon in a white circle — the plug draws its real shape — then value and label) and the plug-in
  hint. Then the vehicle row, "How much to charge?" (tabs, the value large between − and +
  with what it buys below, outlined quick picks), and "You'll get" (kWh, battery gain, or
  start → end on the Battery % tab, ~minutes as white tiles, each with a soft wash and an icon circle in its own colour: accent, success, warning; then the total, breakdown
  collapsed). The footer holds the wallet balance with Add money and "Pay ₹x & start".
- Wallet: the balance card is the hero (large tabular number) on surfaceRaised with a soft
  accent wash and glow, never a dark ink slab, so it follows light and dark mode. Add Money
  looks like the Wallet tab: the brand wash at the top (`AppScreen wash`), a filled back
  button, then a left-aligned title2 with a subtitle; a white amount card with the same wash (ENTER AMOUNT overline with the balance beside it, the amount
  large and left-aligned with its symbol, a thin line that turns accent or red, then the minimum hint, the error, or "Balance after
  top-up" with the new total in success once the amount is valid; no separate preview card),
  grey quick-amount pills with the picked one dark, and a compact dashed card when there
  are no coupons; transactions are grouped
  by date.
- Station details (decided with the client from a reference, Nov 2026):
  - Photo, about a third of the screen at a fixed size, edge to edge. The page rises over its
    base as a sheet with rounded top corners (sheet radius), so the photo reads as a layer
    behind the content. Backend photos page sideways; a glass pill of dots (the current
    one elongated) shows the position. None or all broken: the station illustration on an
    accent wash with a soft white glow behind it. A top scrim keeps the glass back / share /
    heart readable; over photos a soft dark base gradient. A glass status chip with a
    glowing dot floats bottom-left, just above the sheet.
  - On the sheet: the name, the address, then the figures, biggest
    first: a white "Connectors free" card with the Stations card's corner glow (success
    when something is free, danger when nothing is), the free count in that colour over
    "/8", and one square per connector in its own status colour (free and charging lit with
    a soft glow, busy ones at 45%); Max power and Price
    tiles; a Route tile ("1.9 km · 4 min drive") with a dark circle that opens directions.
  - Chargers / Info segmented tabs (white track, dark thumb, "04" count) pin under a solid
    header with the name and "● status · address" once scrolled.
  - Chargers tab: one card per charger. Header: an accent-soft charger tile, "Charger 01"
    with the charger's id beside it in a sunken pill with a copy icon (tap copies it; the
    icon turns into a success check), "DC · 60 kW · ₹18.99/kWh" as one caption line under
    them, and "1/2 free" as a soft pill with a dot on the right (success when something is
    free, sunken and tertiary when not), then a hairline. Each connector is a list row with dividers inset
    past the icon: the plug on a soft status-tinted circle, the type over a light line
    ("Connector 1", or "20% · time to full" while charging; estimates past a day are
    hidden), and on the right the status as a glowing dot plus coloured text, no pill (the
    dot pulses while charging). Tapping a free row opens charging. No Start pill, no ring,
    no slide-to-charge bar.
  - Info tab: a card with a drawn map hint (roads, route, accent pin, distance chip), the
    ADDRESS overline, address, and Copy (outlined) + Directions (accent) pills; big-number
    tiles two per row (chargers, connectors, connector type, access); the help line with a
    dark call circle; AMENITIES overline and chips with accent icons.
- Stations tab: title, subtitle and the header charger art on a soft accent wash, then a
  solid white search pill (hairline border, not glass). Cards are solid white with a
  borderStrong hairline, no glow, so they stand out on the page. Top: the name (headline), the
  address, and spec tokens (bolt + "60 kW", "₹18.99/kWh" in sunken pills), with the heart in
  a white circle. Bottom: a meter of small cells, one per connector up to 8 then "+N", free
  ones lit and glowing in the availability colour (only when the station really has free
  connectors; a closed station's cells stay dark), the availability text under it ("1/8
  Free", "Unavailable"), and a dark "1.9 km ↗" pill that opens directions.
- Profile tab: the tab screens' brand wash with a title3 "Account" and ID, a white bell
  circle, a plain white account card (initials, name, email or "No email provided", edit).
  Rows are compact (subhead title, caption subtitle) in white cards under small uppercase
  labels, each with a squircle tile holding the Profile duotone icon (`ProfileGlyph`: a soft
  fill in the ink's colour under a 1.6 outline; car, history, heart, support, log out,
  delete, bell). Delete Account is a red row on its own card.
- Connector status colours come from `brand.connectorStatusColors` (CruzeEV defaults) as
  `t.colors.status.connector.<state>` with `main` (pill dot) and `tint` (card wash); labels
  follow the CruzeEV app (Suspended EV, Suspended EVSE, Engaged), except Offline, which says
  "Offline". A sub-status keeps its detail ("Faulted-DoorOpen" -> "Faulted - Door Open").
  Status text uses one shade per colour family (`statusInk`) on every screen.

## Splash, onboarding, auth and first-run setup (flat)
- Completely flat: no shadows, glows or blurs. Shape comes from flat fills (accent,
  accentSoft, surfaceSunken) and 1 pt lines.
- `SplashOverlay` pixel-matches the native splash. If boot takes over 700 ms a thin accent
  line sweeps near the bottom. When ready the logo docks into the auth top bar's logo slot
  (`layout.topBarHeight` / `layout.logoHeight`) while the backdrop fades, so login appears to
  grow out of the splash.
- Auth layout (`AuthScaffold`): top bar with the logo (or a back button), a brand area over the
  contour lines with the heading anchored to its bottom, and a flat surface panel anchored to
  the screen bottom (sheet radius, hairline border, no shadow) holding the form and actions.
  The panel rises with the keyboard (`useAnimatedKeyboard`; edge-to-edge Android never resizes).
- Login and OTP brand areas show `ChargingIllustration`: a flat SVG of an EV plugged into a
  charger, drawn only from theme tokens: a DC fast-charger cabinet (accent top band, dark
  screen with a charge ring, LED strip, holster) and a realistic side-profile car facing it,
  plugged in at the front fender. The car's rear half runs off the right edge on purpose: the
  viewBox crops it and the screens let the art bleed into the right page margin. A floating
  battery chip sits above the car. Pulses run down the cable while the ring, LED strip and
  chip fill together; static under Reduce Motion. It
  takes the free space and is hidden while the keyboard is up (switching phone/email never
  flashes it); it fades back in 300 ms after the keyboard closes. OTP shows the contact in a
  hairline pill under the heading.
- Onboarding backdrop is `AmbientBackground`: a faint dot grid (borderStrong) that fades out
  by mid screen and drifts down one cell at a time.
- Login, OTP and boot error use `ContourBackground`: 1 pt topographic contour lines in accent (30% fading to 8%)
  radiating from the top-right corner, slowly turning (120 s per turn) and breathing, faded to
  bg by 60% of the height so the form sits on plain bg. Both are static under Reduce Motion.
- Headings use `hero` (30/36 semibold, -0.8 tracking), left aligned; subtitles use callout. Content enters with a short
  staggered fade-up (`Reveal`).
- Inputs on these screens use `size="large"` (56 high, 17 pt semibold value). OTP cells are
  flat 56 pt sunken squares; the active cell gets an accent border and a blinking caret.
- Onboarding: "01 / 03" step counter, flat orbit art (accent tile, accentSoft disc, hairline
  ring, two orbiting dots), story-style progress segments, parallax between art and text.

- First-run setup (profile, vehicle, permissions) is content first (`SetupLayout`): a top bar
  (back on wizard steps, Skip on the vehicle step), a named stepper "1 Profile · 2 Vehicle ·
  3 Permissions" (done steps show a check, the current one is accent), the title right under
  it on plain bg, then the body, and one full-width button pinned at the bottom that rises
  with the keyboard. No empty brand area. Profile shows an 80 pt accentSoft avatar that fills
  with the typed initials. The vehicle wizard shows picks so far as accentSoft chips
  ("MG > Windsor EV > 40 kWh") that jump back to that step, a search field on brand and model
  lists longer than 6, and "Custom" capacity as an inline kWh field under the grid.
- Choice grids (vehicle brand, model, capacity): 2 columns of flat cards, surfaceSunken at
  rest; selected = accentSoft fill, 1.5 pt accent border and an accent check badge. Brand and
  model cards carry a letter monogram tile (surface, accent when selected).
- Permission cards: surfaceSunken card with an icon tile, title, description and a
  secondary-style "Allow" (or "Open Settings" when blocked); once allowed the card tints to
  accentSoft with an accent icon tile and "Allowed" check. Continue is the screen's only
  primary button.

## Motion and feedback
- react-native-reanimated springs of about 200-300 ms, layout animations when list items
  are added or removed, animated progress on the charging ring. Respect Reduce Motion.
- State changes never snap: input focus and error colours, button disabled/enabled colours,
  loading spinners and OTP cells transition in about 200 ms. Errors shake once.
- Animate only transform, opacity and colour on the UI thread, never layout, so motion stays
  at the display refresh rate.
- expo-haptics: light on selections and toggles, success on payment and charge start,
  warning on stop or delete confirmation.
- Everything tappable has a pressed state (opacity, or scale 0.98). No dead taps.
- Entrances come from `src/shared/utils/motion.ts` so every screen moves the same way:
  `riseIn(step)` for content (staggered by `motion.stagger`), `dropIn` for top controls,
  `slideIn` for cards in a sideways row, `springUp` for bars pinned to the bottom.
- Station Details: the hero drifts at 40% of the scroll speed and stretches on pull-down; the
  heart bounces when added; a charging connector's dot pulses. Map pins stay static (they are
  native snapshots on Android, and animating them makes the map stutter).

## Avoid
Gradient backgrounds (except the backdrop fades above and the map station card), more than one accent colour, shadows of any kind, centred paragraphs,
cramped cards, emoji in the UI, mixed icon sets, grey text below AA, stock illustrations,
and any brand value hard-coded in a component.
