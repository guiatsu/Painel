# Dashboard — entry and grouping

Operate surface for a father who works as an auto electrician in a repair shop and his son. The desktop is the primary work surface; a phone should provide quick access. The main job is transcribing batches of roughly 200–300 paper service slips, then reviewing individually valued services in insertion order and organizing them manually or by a value target. This is an interface-only prototype with clearly synthetic examples. The final set of fields per slip and the automatic threshold rule remain open; prototype assumption: a sequential group closes when its running total reaches or exceeds the target, including the service that crosses it.

## Direction contract

**THESIS:** Make high-volume transcription the visible job: a numbered service sequence that remains useful as entries become value groups. Refuse the generic card-mosaic dashboard as the main work surface.

**OWN-WORLD:** Use the selected Japanese high-density web grammar through compact Gothic sans typography, white and ink surfaces, utility red `#E60012`, and disciplined light-gray rules. Small red tabs mark the active group and meaningful state. Keep the browser UI a standard web app: ordinary navigation, inputs, buttons, and a readable data table; the world contributes type, palette, density, and one signature move only.

**STORY:** The father enters paper slips in order, advances through fields quickly, and sees counts and totals without leaving the batch. Manual and target-based grouping are available; groups never reorder source entries. All sample records and values are labeled fictitious. A phone gives quick access, while the desktop supports long batches.

**FIRST VIEWPORT:** Open on the active batch, not a marketing hero. Use a familiar side navigation, a compact batch header, a wide keyboard-friendly service table, and a narrow summary pane with entry count, running total, grouping mode, and target. The signature move is a utility-red tab on each group boundary, tied to its number range and total. Collapse the shell cleanly on mobile.

**FORM:** Selected challenger `japanese-high-density-web` (SOURCE ID `japanese-high-density-web`), the sixth challenger in the direction roll; it replaces the assigned sixth grounded option, the serialized service-slip direction. SEED REFERENCE: `seed:0b0c0f8901dd48c1`.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Open decisions

- Exact fields present on a paper slip and whether one slip always maps to one service.
- Automatic target behavior and what happens to a final incomplete group.
- Whether groups are saved as a batch or can be revised later; future employer access and permissions.
