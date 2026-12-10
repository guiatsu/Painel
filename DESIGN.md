---
name: Painel de Serviços
description: Private service-slip dashboard with Supabase-backed entry and grouping.
colors:
  red: "#c94757"
  red-text: "#e96670"
  red-wash: "#3e1920"
  paper: "#1c1f22"
  ground: "#151719"
  ink: "#f0f1f2"
  muted: "#adb2b8"
  muted-strong: "#c5c9cd"
  gray-mid: "#2c3034"
  line: "#34383c"
  green: "#82c9a5"
  green-wash: "#1c3329"
  focus: "#e96670"
typography:
  headline:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline-mobile:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  body-mobile:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  compact:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.5
  label:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "10px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.11em"
  tag:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "9px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.04em"
  metric:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  metric-mobile:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
  table-header:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "9px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.06em"
  utility-tab:
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "8px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.07em"
rounded:
  button: "8px"
  control: "6px"
  panel: "14px"
  circle: "50%"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "#fff"
    typography: "{typography.control}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.gray-mid}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "44px"
  navigation-link:
    backgroundColor: "transparent"
    textColor: "{colors.muted-strong}"
    typography: "{typography.compact}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
    height: "38px"
  table-field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.compact}"
    rounded: "{rounded.control}"
    padding: "4px 7px"
    height: "36px"
  status-tag:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-text}"
    typography: "{typography.tag}"
    rounded: "{rounded.control}"
    padding: "2px 6px"
    height: "20px"
  group-tag:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-text}"
    typography: "{typography.tag}"
    rounded: "{rounded.control}"
    padding: "2px 6px"
    height: "24px"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
---

# Design System: Painel de Serviços

## Overview

**Creative North Star: "Graphite Workbench"** — a compact service-entry workbench shaped by the user's supplied HTML reference. The reference guides the visual language; its synthetic sample rows and prototype-only claims are not copied into the live app.

The implementation treats the screen as a working service ledger rather than a promotional dashboard. The reference's charcoal background, graphite panels, rose action color, system sans typography, compact top navigation, summary strip, rounded work panels, and adjacent grouping preview carry into the authenticated app. Familiar links, buttons, fields, and a semantic data table remain ordinary web controls; service order and per-slip values stay visible while grouping adds context.

This is an Operate surface: prioritize fast transcription, individually visible values, count-and-total scanning, and review on a desktop while keeping the same work accessible on a phone. Service slips, manual group assignments, and automatic-grouping preferences persist in an authenticated Supabase lot; row-level security isolates each account. The visual review marker remains session-only. The target-based grouping interpretation is a prototype assumption local to this dashboard, not a system-wide interaction convention.

**Key Characteristics:**
- A horizontal top bar carries the brand, in-page navigation, Supabase state, and sign-out action.
- Two lot metrics and a live status strip precede the editable service table.
- The table and grouping controls share a rounded, flat graphite work area; the grouping preview sits beside the table on wide screens and below it on narrow screens.
- Rose red marks the primary action and focus state; green and amber are reserved for meaningful completion and pending states.
- The mobile view keeps amount first and avoids horizontal page scrolling by switching to compact slip forms.

## Colors

The palette uses a warm charcoal ground, graphite work surfaces, a readable rose action red, and neutral slate rules. Green and amber indicate completion and pending/sync states only.

### Primary
- **Action red (#c94757):** primary actions and active markers; white labels meet contrast on the fill.
- **Signal rose (#e96670):** text accents, errors, focus borders, and keyboard rings against dark surfaces.
- **Red wash:** low-emphasis selected rows and active navigation backgrounds.

**The Functional Accent Rule.** Keep rose for actions, focus, and errors; reserve green and amber for real status, not decoration.

### Neutral
- **Graphite panel:** #1c1f22 work surfaces and #24282b fields/popovers.
- **Charcoal ground:** #151719 canvas behind work surfaces.
- **Cool foreground:** #f0f1f2 primary text and #c5c9cd secondary labels.
- **Muted slate:** #adb2b8 supporting copy and #34383c borders.
- **Mid slate and border:** table divisions and quiet separators.

### Status and focus
- **Workshop green (#82c9a5):** saved/completed state and completed-group progress.
- **Amber (#d6a66d):** syncing, connecting, and open-group states.
- **Rose focus:** visible keyboard-focus outline.

## Typography

- **Display Font:** system UI stack led by Inter when installed, then system-ui and Segoe UI.
- **Body Font:** the same system UI stack; no external font request or self-hosted font is required.
- **Label/Mono Font:** system UI for labels; tabular numerals for currency and counts.

**Character:** The system sans stack follows the reference's neutral workshop UI. Scale, weight, and modest tracking distinguish hierarchy without adding a decorative display face.

### Hierarchy
- **Headline** (700, 32px, 1.16 line-height; -0.035em tracking): the page-level task heading; at the narrow mobile breakpoint it is 28px.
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

A 68px horizontal header carries the product mark, three in-page destinations, Supabase save state, account label, and sign-out action. The main area is capped at 1416px with 16–40px gutters. Two inline metrics and status text sit in one ruled summary strip. At 1280px and above, the work area pairs a flexible ledger with a 326px grouping panel; below that it stacks. The desktop table keeps a 720px minimum width and scrolls internally at up to 65vh.

Below 640px the header wraps into a compact brand/status row and a horizontal navigation row. At 640px and below, the desktop table is replaced by compact slip forms: amount first, with date and description together beneath it. This avoids horizontal page scrolling while preserving the same row order and focus behavior.

Keyboard use stays explicit: Enter in a valid amount moves to the next slip or opens a new one; Shift+Enter returns to the previous amount; Alt+Up/Down moves between slips while keeping the same field; Alt+Backspace asks for confirmation before deleting the focused slip. Tab remains available for field-to-field navigation. Keep the row sequence and each individual value visible as work is grouped; group markers supplement rather than replace the source entries. Valid edits, group assignments, and grouping preferences sync automatically to the authenticated user's lot.

## Elevation & Depth

The interface is flat: the stylesheet defines no box shadows. Depth comes from charcoal and slate surface steps, fine borders, table-header fills, and restrained selected/group-boundary washes. Do not add a shadow vocabulary where none exists.

**The Flat Frame Rule.** Panels stay unshadowed; distinguish adjacent work areas with borders and restrained surface contrast.

## Shapes

Use 14px corners on work panels, 8px corners on primary actions, and 6px on fields and compact controls. Keep status indicators circular and group labels simple; avoid oversized pill treatments. Borders and horizontal rules still do most of the shaping, so preserve the clean table grid.

## Components

### Buttons
- **Character:** compact rounded actions that read clearly at table density.
- **Primary:** accessible rose fill with white label; minimum height 42px, horizontal padding 16px, 12px/700 type.
- **Secondary:** graphite fill with a quiet border and the same compact type treatment.
- **Hover / Focus / Disabled:** primary darkens on hover; secondary moves to a slightly lighter ink; keyboard focus uses the global 3px outline with 2px offset; disabled buttons reduce opacity to 0.48.

### Chips and status tags
- **Character:** short text labels and small status marks, not decorative chips.
- **Group:** completed memberships use compact rose labels and explicit sequence chips; pending slips use amber labels and a restrained amber row tint.
- **Review state:** completed review uses green text and a check; active entry remains a quiet green-dot status.

### Cards / Containers
- **Character:** flat, rounded, bordered work frames.
- **Surface:** graphite fill with a 1px quiet border and no shadow.
- **Structure:** panel headings use a bottom rule and generous compact padding; inline metrics sit above the ledger and grouping work area.

### Inputs / Fields
- **Table fields:** transparent at rest with a dark focus surface; 36–40px target height; focus uses the brighter rose.
- **Focus:** table fields use a red border and 2px outline; other focusable controls retain the global visible 3px outline with 2px offset.
- **Invalid:** invalid amount fields use a red edge and pale error fill with adjacent explanatory text.
- **Date field:** a shadcn Calendar and Popover compose a localized Portuguese date picker, with an explicit clear action for optional dates.
- **Target field:** the grouping panel uses a 40px dark input wrapper with an 8px radius and a rose focus-within outline. Its threshold behavior remains documented as the app's current grouping rule.

### Voice entry
- **Character:** the speech action sits beside the ordinary add-row action and remains secondary to direct typing.
- **Flow:** a focus-trapped Base UI dialog captures Portuguese (Brazil) speech, shows an editable ordered preview, and only inserts validated amounts after explicit confirmation; inserted rows use the same draft and autosave path as typed values.
- **Fallback and privacy:** unsupported browsers and microphone denial receive recovery copy; manual entry remains available. Tell users that the browser may send audio to its recognition service, while the Painel receives text only and stores no audio.

### Navigation
- **Desktop:** horizontal graphite header with in-page links; the active destination uses a rose underline and stronger text. Account and storage status sit at the right.
- **Mobile / tablet:** the header wraps into a compact top bar and horizontal navigation; at 640px and below, slip rows become stacked forms.

### Supabase and account access
- **Auth:** Supabase email/password sign-in through cookie-based `@supabase/ssr`; one shared account is intended for the two household users. Signups are not exposed in the app; create the account in Supabase Auth and keep confirmation settings aligned. Next.js 16 `src/proxy.ts` refreshes claims.
- **Data:** `service_lots` stores the active lot and grouping preferences; `service_slips` stores amount in integer cents, optional date/description, sequence, and manual group id.
- **Isolation:** `service_lots` and `service_slips` have RLS policies for `authenticated` owners only. The public publishable key is safe for the browser; never place a secret/service-role key in `NEXT_PUBLIC_*` or client code.
- **Sync:** valid rows and setting changes autosave; a visible Supabase badge distinguishes saved, syncing, and error states. The `Conferir lote` marker is session-only.

### Service table and group boundary
- **Table:** semantic column headers aligned to their field columns, visible sequence numbers, individually editable description and amount fields, and bounded internal scrolling on desktop. Amount values alone are right-aligned.
- **Group boundary:** a restrained rose row tint and compact group badge mark membership; the boundary row and preview show exact slip sequences, including non-consecutive members. Pending entries use a distinct amber tint and label.

## Do's and Don'ts

### Do:
- Do use the Inter/system UI stack declared in the CSS, with no remote font request.
- Do keep surfaces flat and separate work areas with the implemented border and neutral fills.
- Do keep service sequence and individual values legible while group markers add context.
- Do preserve the visible keyboard-focus treatment, discoverable row-navigation shortcuts, and the compact rounded form language.
- Do retain the responsive transition from horizontal top navigation to stacked slip forms at the implemented breakpoints.
- Do keep per-user Supabase RLS and the visible saved/sync/error states; never present unsynced changes as saved.

### Don't:
- Don't add shadows to panels or summary surfaces.
- Don't turn compact controls or tags into rounded pills.
- Don't add decorative accent colors or ornamental imagery; green and amber remain reserved for functional status.
- Don't present the current target-grouping assumption as a settled product or system-wide rule.
