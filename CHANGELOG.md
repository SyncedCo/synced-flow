# Changelog

## 0.6.1 - 2026-12-16

- Keep native row action menus beside their trigger when the page scrolls.
  Menus can flip above the button near the bottom of the viewport. Explicit
  anchor names still take precedence.
- This is the first npm release with the 0.6.0 fixes below. The 0.6.0 tag
  failed cross-browser checks before publication.

## 0.6.0 - 2026-11-28

- Fix closed `sf-menu-popover` popovers staying on screen. The menu's
  `display: grid` rule came after the rule that hides closed popovers, so a
  dismissed menu was closed but still drawn. Menus now only get
  `display: grid` when they are open or are not popovers. `sf-popover`,
  `sf-tooltip`, `sf-toast`, `sf-banner` and `sf-drawer` were checked and did
  not have the problem; a test now guards the whole family.
- Changed: `includeCore: true` (and `--include-core`) now writes the package's
  own `tokens.css`, `reset.css`, `base.css`, `defaults.css` (with
  `includeDefaults`), `layout.css`, `components.css` and `utilities.css` into
  the one generated file, followed by your theme and scanned utilities. The
  old built-in copy was out of date and left out about 180 classes, including
  the base `sf-nav` and `sf-nav__link` rules (nav links showed the icon above
  the label), menus, popovers, dialogs, tabs and alerts. The one file now
  matches importing `@syncedco/flow/styles.css`. It is larger, and the old
  copy's unprefixed hooks such as `--button-font-size` no longer apply; use
  the `--sf-*` tokens or `theme` config instead.
- Fix `theme.components.card.shadow` doing nothing: it now emits
  `--sf-card-shadow`, which cards read, as well as the old `--card-shadow`.
  The other component settings already used the right names.
- Fix config `theme.colours` overriding the dark theme when
  `data-sf-theme="dark"` or `.sf-theme-dark` is on `<html>`. Colours that
  the dark theme (or your `darkColours`) also sets are now written to
  `:root:where(:not(.sf-theme-dark, [data-sf-theme="dark"]))`, which keeps
  `:root` specificity; other colours, such as a custom `brand`, stay on
  `:root`. Generated CSS no longer resets `color-scheme` to light after the
  shipped dark theme.
- Fix `synced-flow lint` warning about `--sf-*` token overrides in the
  generated output file when `out` is not named `synced-flow.generated.css`.

## 0.5.0 - 2026-09-25

- Fix `border`, `border-t`, `border-2` and the other border width utilities
  drawing nothing: they now also set `border-style: solid`.
- Fix `space-x-*`, `space-y-*`, `divide-x` and `divide-y` doing nothing unless
  core CSS was included. They now generate their own child rules for any
  value, so `space-y-7` works too.
- Fix `h-screen`, `min-h-screen`, `max-h-screen`, `top-screen`,
  `bottom-screen` and `translate-y-screen` using the viewport width (`100svw`)
  instead of the viewport height (`100svh`). `size-screen` now sets
  `100svw` by `100svh`.
- Add `dvh`, `dvw`, `lvh` and `lvw` sizing keywords, such as `min-h-dvh`.
- Add common utilities: `border-dashed`/`dotted`/`double`/`none`,
  `divide-<colour>`, `divide-dashed`, `divide-x-2`, `order-*`,
  `col-start-*`/`col-end-*`/`row-start-*`/`row-end-*`, `justify-items-*`,
  `justify-self-*`, `flex-initial`, `max-w-none`, `max-h-none`,
  `object-<position>`, `bg-cover`/`contain`, `bg-<position>`,
  `bg-no-repeat` and other repeat values, `bg-fixed`, `bg-linear-to-*`,
  `bg-none`, `origin-*`, `font-serif`, `text-ellipsis`, `text-clip`, `blur`,
  `transition-opacity`, `transition-shadow`, `transition-none`,
  `animate-ping`, `animate-bounce` and `animate-none`.
- Improve `synced-flow lint` hints: suggest Flow's own class first
  (`prose` suggests `sf-prose`), suggest the same utility with a valid value
  (`h-scren` suggests `h-screen`, not `hidden`), and only suggest near typos,
  so hints no longer name a class that does something else.

## 0.4.1 - 2026-09-09

- Fix source-tree generated-CSS checks when the package is tested from a
  root-only installation, and refresh tracked example outputs against the
  current theme tokens.

## 0.4.0 - 2026-09-09

- Add native checkbox-backed switches, radio-backed segmented controls,
  grouped inputs, styled file/range inputs, and a reduced-motion-safe spinner.
- Add app-tier presentation contracts for searchable selects, bulk actions,
  complete pagination, and multi-step forms while keeping JavaScript state in
  consuming apps.
- Expand CLI catalogue, suggestion routing, patterns, and the
  `app-settings-workflow` recipe across the new public surface.
- Expand the TypeScript `fluidSystem.components` shortcuts and document the
  existing code-window, token-strip, marquee, command-list, and platform-card
  presentation classes as public.
- Fix modal Cancel form association and move sortable-table `aria-sort` to the
  column header.
- Add generated-CSS freshness, semantic React/Next compilation, package dry-run,
  and cross-browser accessibility/interaction release gates.
- Darken default light-theme action and link tokens to meet normal-text colour
  contrast, including hover states.

## 0.3.2 - 2026-06-15

- Add an explicit accessible root typography baseline with `html { font-size: 100%; }`.
- Add `--sf-text-base` and generated `--text-base` aliases for fluid body text.
- Use the new fluid body text token in shipped and generated base CSS.
- Convert CLI-generated utility lengths for blur, rings, outlines, and thicker borders from static `px` to `rem`.
- Extend guardrails and tests so shipped generated examples reject raw pixels outside allowed hairline, visually-hidden, and forced-colors exceptions.

## 0.3.1 - 2026-06-13

- Fix mobile app drawer scrolling by giving the drawer sidebar a viewport block size.
- Vertically center `.sf-tab` contents.
- Improve built-in dark theme token coverage for primary, state, soft, ring, and glow tokens.
- Make `.sf-filter-bar` alignment token-configurable with a centered default.
- Add a status-chip dot opt-out with `data-dot="false"` and `sf-status--label`.
- Add reduced-motion safeguards for hover lift and marquee animation.
- Add public `--sf-z-*` stacking tokens for header, backdrop, drawer, overlay, toast, sticky, and skip-link layers.
- Reframe positioning copy from "AI-native" to "AI-friendly".
- Document the global theme config scope and the project-CSS pattern for advanced theme matrices.
