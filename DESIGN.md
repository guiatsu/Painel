---
name: Painel de Serviços
description: Interface-only prototype for entering and grouping service slips.
colors:
  red: "#e60012"
  red-dark: "#bd0010"
  red-wash: "#fff1f2"
  paper: "#ffffff"
  ground: "#efefef"
  ink: "#111111"
  muted: "#595959"
  muted-strong: "#424242"
  gray-mid: "#d6d6d6"
  line: "#e0e0e0"
  green: "#1f5f37"
  green-wash: "#e7f1e9"
  focus: "#9f0010"
typography:
  headline:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "25px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline-mobile:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  body-mobile:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  compact:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.5
  label:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "10px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.11em"
  tag:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "9px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.04em"
  metric:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
  metric-mobile:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
  table-header:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "9px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.06em"
  utility-tab:
    fontFamily: '"Noto Sans JP", Arial, sans-serif'
    fontSize: "8px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.07em"
rounded:
  none: "0px"
  circle: "50%"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "#fff"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "35px"
  button-secondary:
    backgroundColor: "{colors.ink}"
    textColor: "#fff"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "35px"
  navigation-link:
    backgroundColor: "transparent"
    textColor: "{colors.muted-strong}"
    typography: "{typography.compact}"
    rounded: "{rounded.none}"
    padding: "8px 10px"
    height: "38px"
  table-field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.compact}"
    rounded: "{rounded.none}"
    padding: "4px 7px"
    height: "32px"
  status-tag:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-dark}"
    typography: "{typography.tag}"
    rounded: "{rounded.none}"
    padding: "2px 6px"
    height: "20px"
  group-tag:
    backgroundColor: "{colors.red}"
    textColor: "#fff"
    typography: "{typography.tag}"
    rounded: "{rounded.none}"
    padding: "2px 6px"
    height: "20px"
  panel:
    backgroundColor: "{colors.paper}"
---

# Design System: Painel de Serviços

## Overview

**Creative North Star: "The Workshop Ledger"** — a design synthesis from the user's brief and the selected `japanese-high-density-web` world, not a user quote or a final brand decision.

The implementation treats the screen as a working ledger rather than a dashboard of promotional cards. The selected Japanese high-density web direction is expressed through compact Noto Sans JP typography, white work surfaces on a light-gray ground, ink text, a disciplined utility red, and fine rule borders. Familiar links, buttons, fields, and a semantic data table remain ordinary web controls; the numbered service sequence and small red group-boundary tab provide the dashboard's signature without ornamental imagery or invented branding.

This is an Operate surface: prioritize fast transcription, individually visible values, count-and-total scanning, and review on a desktop while keeping the same work accessible on a phone. Sample records are explicitly fictitious and state exists only in the current session; no raster assets ship in the application. The target-based grouping interpretation is a prototype assumption local to this dashboard, not a system-wide interaction convention.

**Key Characteristics:**
- Compact, data-dense workbench centered on an ordered service table.
- High-contrast utility red used for actions and meaningful state.
- Flat white and gray surfaces separated by fine borders, not shadows.
- Responsive shell that moves from side navigation to a horizontal mobile bar.

## Colors

The palette is a restrained red signal against paper, gray, and ink neutrals; green is reserved for the completed review state.

### Primary
- **Utility red:** primary actions, active navigation, group markers, and the demo mark.
- **Deep red:** hover, focus, and emphasized text states.
- **Soft red wash:** selected rows and low-emphasis active-state backgrounds.

**The Utility Red Rule.** Keep red as the single signal accent for primary actions and marked states; do not add decorative accent colors.

### Neutral
- **Paper white:** panel and header surfaces, plus focused input backgrounds.
- **Light gray ground:** the page canvas behind work surfaces.
- **Ink:** primary text and the secondary action surface.
- **Muted and strong-muted gray:** supporting copy and secondary labels.
- **Mid gray and line gray:** stronger table divisions and quiet borders.

### Status and focus
- **Workshop green:** completed review status only; it is a functional status color, not a second brand accent.
- **Pale green:** completed-state tag background.
- **Deep red focus:** visible keyboard-focus outline.

## Typography

- **Display Font:** Noto Sans JP (self-hosted WOFF2; fallback: Arial, sans-serif)
- **Body Font:** Noto Sans JP (self-hosted WOFF2; fallback: Arial, sans-serif)
- **Label/Mono Font:** Noto Sans JP; no separate mono face is used.

**Character:** The Gothic sans-serif treatment keeps dense tabular work legible and neutral. Compact scale, weight changes, and modest tracking distinguish hierarchy without adding a display face.

### Hierarchy
- **Headline** (700, 25px, 1.2 line-height; -0.025em tracking): the page-level task heading; at the narrow mobile breakpoint it is 22px.
- **Title** (700, 14px, 1.3 line-height): panel headings.
- **Body** (400, 13px, 1.5 line-height): default interface copy; the body becomes 12px on narrow screens.
- **Compact** (400, 11px, 1.5 line-height): table content and supporting controls.
- **Control** (700, 11px, 1.5 line-height): action-button labels.
- **Summary value** (700, 16px, 1.3 line-height, tabular numerals): batch totals and counts; 14px on narrow screens.
- **Label** (700, 10px, 1.5 line-height, 0.11em tracking): the compact navigation caption.
- **Table header** (700, 9px, 1.5 line-height, 0.06em tracking): sticky column labels, rendered uppercase.
- **Tag** (700, 9px, 1.5 line-height, 0.04em tracking): status and group markers.
- **Group-boundary tab** (700, 8px, 1.5 line-height, 0.07em tracking): small group marker.

The local font declaration advertises weights 100–900. The loaded font is self-hosted under `assets/fonts/`; its license is `assets/fonts/OFL.txt` (SIL Open Font License 1.1).

## Layout

The desktop shell uses a 218px sticky side rail beside a min-width-safe main column. A 54px top bar sits above content with 24px/28px outer padding. The work area is a flexible entry table beside a 286px grouping panel, separated by a 14px gap. The table scrolls within its own region for long batches; its desktop minimum width is 720px and its viewport-relative maximum height is `calc(100vh - 320px)`.

At 1120px and below, the rail narrows to 188px, content and top-bar side padding reduce to 18px, and the grouping column narrows to 270px. At 900px and below, the shell becomes a single column: the side rail becomes a sticky horizontal navigation bar, the work panels stack, and the table region uses a 56vh maximum height. At 620px and below, page padding becomes 16px 12px 14px, the heading stacks, the summary becomes two columns with status spanning both, and the group and remove table columns are hidden while service order, description, and amount remain visible. Table and page footers stack vertically.

Keyboard use stays native and explicit: Tab follows the fields, Enter in a description advances to its amount field, and Enter in an amount adds a new row and focuses it. Keep the row sequence and each individual value visible as work is grouped; group markers supplement rather than replace the source entries.

## Elevation & Depth

The interface is flat: the stylesheet defines no box shadows. Depth comes from the white work surfaces against the gray page ground, fine borders, table-header fills, and restrained selected/group-boundary washes. Do not add a shadow vocabulary where none exists.

**The Flat Frame Rule.** Panels stay unshadowed; distinguish adjacent work areas with borders and restrained surface contrast.

## Shapes

Use compact, mostly rectangular forms with no decorative rounding scale. Editable table fields explicitly use a zero-radius edge; panel, button, and tag corners are square in the rendered interface. The one circular form is the small demo-status dot. Borders and horizontal rules do most of the shaping, so preserve the clean table grid and avoid pill-shaped controls.

## Components

### Buttons
- **Character:** compact, square-edged actions that read clearly at table density.
- **Primary:** utility-red fill with white label; minimum height 35px, horizontal padding 12px, 11px/700 type.
- **Secondary:** ink fill with white label and the same size and type treatment.
- **Hover / Focus / Disabled:** primary darkens on hover; secondary moves to a slightly lighter ink; keyboard focus uses the global 3px outline with 2px offset; disabled buttons reduce opacity to 0.48.

### Chips and status tags
- **Character:** short rectangular labels, not interactive pills.
- **Group:** red fill with white text; pending groups use a gray fill and muted text.
- **Review state:** the default review tag uses the soft red treatment; completed review uses green text on pale green.
- **Shape and type:** 20px minimum height, 2px 6px padding, 9px/700 type; group tags use modest tracking.

### Cards / Containers
- **Character:** flat bordered work frames.
- **Surface:** white fill with a 1px quiet border; no shadow or rounded-corner treatment.
- **Structure:** panel headings use a bottom rule and compact padding; the summary strip uses three bordered cells on desktop and adapts to two columns on mobile.

### Inputs / Fields
- **Table fields:** transparent, 32px minimum height, 4px 7px padding, with a quiet bottom rule at rest; hover reveals a stronger border and white fill.
- **Focus:** table fields use a red border and 2px outline; other focusable controls retain the global visible 3px outline with 2px offset.
- **Invalid:** invalid amount fields use a red edge and pale error fill with adjacent explanatory text.
- **Target field:** the grouping panel uses a 36px white input wrapper with a border and a red focus-within outline. Its current threshold behavior is prototype-specific and remains provisional.

### Navigation
- **Desktop:** sticky white side rail; links are 38px minimum height with compact inset padding and muted text. Hover uses a quiet gray fill; the current link uses a red wash and stronger red text.
- **Mobile:** at 900px and below, the rail becomes a sticky full-width horizontal row of links; the navigation caption and lower status block disappear.

### Service table and group boundary
- **Table:** semantic column headers, sticky header row, visible sequence numbers, individually editable description and amount fields, and bounded internal scrolling on desktop.
- **Group boundary:** an 18px-minimum-height utility-red tab (2px 5px padding, 8px/700 type, 0.07em tracking) labels each visible boundary alongside the sequence range and total. This is the chosen dashboard signature, not a reusable automatic-grouping rule.

## Do's and Don'ts

### Do:
- Do use the self-hosted Noto Sans JP stack with its declared Arial, sans-serif fallback.
- Do keep surfaces flat and separate work areas with the implemented border and neutral fills.
- Do keep service sequence and individual values legible while group markers add context.
- Do preserve the visible keyboard-focus treatment and the compact, rectangular form language.
- Do retain the responsive transition from side navigation to horizontal navigation at the implemented breakpoints.
- Do label demo records as fictitious; no real records or brand claims are established.

### Don't:
- Don't add shadows to panels or summary surfaces.
- Don't turn compact controls or tags into rounded pills.
- Don't add decorative accent colors or ornamental imagery beyond the selected web direction's implemented red-tab signature.
- Don't present the current target-grouping assumption as a settled product or system-wide rule.
