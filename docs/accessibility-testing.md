# Accessibility testing

Use this guide when reviewing layout, theme, or keyboard interaction changes. Display checks apply to both the dashboard and the ROSA HCP wizard; the keyboard scenarios below focus on the wizard.

## Display settings

| Condition     | Automation                                                                                                                      | WCAG                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Dark theme    | `pf-v6-theme-dark` on `<html>`, then axe                                                                                        | 1.4.3, 1.4.11        |
| Zoom / reflow | 320×256 CSS px viewport (1280px at 400% zoom); no horizontal page scroll, primary control reachable                             | 1.4.10               |
| Text resize   | Root font size 200% (PatternFly sizes text in `rem`); no horizontal scroll, text equivalents visible, primary control reachable | 1.4.4                |
| Forced colors | `page.emulateMedia({ forcedColors: 'active' })`; text equivalents visible, focus changes how the control is drawn               | 1.4.1, 1.4.11, 2.4.7 |

Emulation catches regressions but does not replace real browser zoom, OS contrast modes, or assistive technology. Check that charts, statuses, and validation messages still make sense without color: labels, counts, and error text must carry the information.

## Wizard keyboard and focus

- **Navigation and validation:** Next and Back move focus to the new step's content. Failed Next or Skip to review moves focus to the first visible invalid control; collapsed sections are not automatically expanded.
- **Submission:** When submission starts, the wizard replaces the form or YAML editor with a status view and moves focus to it. A failed submission moves focus to the error view. Back to the wizard restores focus to the relevant step's nav item, Edit in YAML on Review, or the YAML editor, depending on where submission started.
- **Editor and overlays:** Opening the YAML editor moves focus there. Create cluster submits the editor contents; confirming Discard changes instead returns to Review and focuses Edit in YAML. Verify that keyboard focus stays inside dialogs while open and returns to the trigger if the dialog is canceled. See the [YAML editor keyboard model](../packages/nxtcm-rosa-hcp-wizard/src/Steps/YamlEditor/AGENTS.md#keyboard-model) for entering or leaving Monaco.

When reproducing a focus issue, use the keyboard rather than calling `focus()` or clicking the trigger. Safari can skip buttons and links with plain Tab, depending on keyboard settings, and clicking a button doesn't focus it. In automated tests, use the [shared focus fixtures](../playwright/focus-fixtures.ts) for the configured browser behavior; in Firefox, use keyboard entry when checking a focus ring after a scripted focus move.

## Known limitations and exceptions

| Area | What to watch for |
| --- | --- |
| YAML editor | The code area can scroll horizontally at 320px; the surrounding page should not. The YAML editor’s E2E axe scans disable `color-contrast` across the page, not just for Monaco syntax highlighting. Check editor controls and validation messages for contrast manually. The discard dialog has a separate contrast scan. |
| Dashboard at 200% text | Fixed-height PatternFly tiles can scroll internally. A tile with no focusable child can be inaccessible to keyboard scrolling. |
| Wizard Review at 320px | PatternFly's non-wrapping footer can push Cancel off-screen. Edit step links may break mid-word but should remain operable. |
| Forced colors | An open select can lose its border and shadow, but its options, selected value, and focus should remain visible. The wizard's current-step indicator is not visually distinguishable; `aria-current="step"` still exposes it to assistive technology. |
| Wizard validation | If the first invalid field is collapsed, focus moves to the first visible invalid control or stays on Next. If validation fails on Review and the invalid fields are on earlier steps, focus stays on Create cluster while the alert is announced. |
| Select and drawer focus | A plain Select or MultiSelect can take two Tab presses to leave its open menu; a typeahead takes one. In WebKit, focus return to the drawer trigger is verified after keyboard opening, not after a pointer click that didn't focus the trigger. |

## Manual checklist

Use the relevant checks when reviewing changes to layout, theme, or interaction. Record known limitations separately from new regressions.

- [ ] Real browser zoom at 200% and 400% in Chrome and Firefox: no horizontal page scroll, nothing overlaps, all controls reachable.
- [ ] Browser text-only zoom at 200% (Firefox "Zoom text only").
- [ ] Windows High Contrast (real, not emulated): focus rings, selected states, validation errors, current wizard step.
- [ ] macOS "Increase contrast".
- [ ] Storybook felt light and felt dark themes: dashboard and wizard read correctly.
- [ ] Charts are readable at each zoom level, and legends line up with their values.
- [ ] Screen reader (VoiceOver or NVDA) announces chart titles/descriptions and status labels.
- [ ] After failed Next, the screen reader announces the alert and the focused field's name and error. When submission starts, verify that focus moves to the status view and the screen reader announces that cluster creation is in progress.
- [ ] With keyboard only, check visible focus through the wizard transitions and any affected editor or dialog controls.

## Automated checks

Use the specs for the exact assertions and current coverage:

- **Display:** [dashboard component tests](../packages/nxtcm-dashboard/src/displayAccessibility.spec.tsx), [wizard component tests](../packages/nxtcm-rosa-hcp-wizard/src/displayAccessibility.spec.tsx), and [wizard E2E](../playwright/e2e/accessibility-display.spec.ts).
- **Keyboard:** [wizard navigation E2E](../playwright/e2e/rosa-wizard-keyboard.spec.ts) and [YAML editor keyboard E2E](../playwright/e2e/rosa-wizard-yaml-editor-keyboard.spec.ts). Individual component specs cover local behavior.
