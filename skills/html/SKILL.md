---
name: html
description: "Write semantic HTML. Use for document structure, landmarks, form markup, labels, native controls, media, and head metadata. Not ARIA or keyboard behavior (accessibility), not form flow design (design)."
---

# HTML5

Semantic markup carries meaning to assistive technology, crawlers, and reader modes. Every element is a contract — pick the one that matches intent, not the one that "looks right".

---

## Hard Rules

- Every `<img>` has `alt` — empty (`alt=""`) for decorative, descriptive for content
- Every form `<input>` has a `<label>` — explicit `for`/`id` or implicit wrapping
- Exactly one `<main>` per document
- `<html lang="...">` is required — screen readers, hyphenation, and bidi depend on it
- `<button>` for actions, `<a href>` for navigation — never interchange
- Never attach click handlers to `<div>` / `<span>` for button behaviour
- Headings go in order (h1 → h2 → h3) — never skip levels to hit a style

---

## Semantic Decision Tree

| Need | Element | NOT |
|------|---------|-----|
| Independent, self-contained content (blog post, comment, card) | `<article>` | `<div>` |
| Thematic grouping with a heading within a page | `<section>` (with heading) | `<div>` |
| Sidebar, tangential content, callouts | `<aside>` | `<div class="sidebar">` |
| Site-wide or section navigation | `<nav>` | `<div class="nav">` |
| Page/section banner | `<header>` | `<div class="header">` |
| Page/section footer | `<footer>` | `<div class="footer">` |
| Primary content (one per page) | `<main>` | `<div id="main">` |
| Search/filter form container | `<search>` | `<div role="search">` |
| Disclosure widget (expand/collapse) | `<details>` + `<summary>` | custom div toggle |
| Modal dialog | `<dialog>` + `showModal()` | `<div role="dialog">` |
| No semantic meaning | `<div>` / `<span>` | — |

Landmark roles are implicit: `<nav>` = `role="navigation"`, `<main>` = `role="main"`, `<aside>` = `role="complementary"`, `<search>` = `role="search"`, `<header>` in body = `role="banner"`, `<footer>` in body = `role="contentinfo"`. Never add redundant ARIA roles to semantic elements.

---

## Document Outline

Start from `<!doctype html>` and `<html lang>`, with `<meta charset="utf-8">` first in `<head>`, the viewport meta, and a unique descriptive `<title>`.

- A skip link is the first focusable element and targets `<main id="main">`
- Heading order follows visual hierarchy, not typographic preference
- Multiple `<nav>` or `<aside>` elements are allowed — distinguish them with `aria-label`

---

## Forms

Pair each `<label for>` with its `<input id>` (or wrap the input), group related controls in `<fieldset>` with `<legend>`, and put submission on a `<button type="submit">`.

- **Types carry behaviour.** `type="email"`, `type="tel"`, `type="url"`, `type="number"`, `type="date"`, `type="search"` — each changes the on-screen keyboard, validation, and parsing.
- **`autocomplete` is not optional.** Password managers, OS autofill, and 2FA flows rely on it: `email`, `current-password`, `new-password`, `one-time-code`, `street-address`, `cc-number`. Use `autocomplete="off"` only when truly unique (and accept that browsers may override).
- **Group related fields** in `<fieldset>` with `<legend>` — AT announces the group when any field gets focus. Error announcement, focus handling, and ARIA for forms are in `accessibility`; flow design is in `design`.
- **Native validation first.** `required`, `pattern`, `minlength`, `maxlength`, `min`, `max`, `step`. Custom JS validation layers on top; never replaces.
- **Submission is a `<button type="submit">` inside a `<form>`** — this gives Enter-to-submit and form data serialization for free.

---

## Images & Media

```html
<!-- Resolution switching: the browser picks from srcset using sizes -->
<img src="photo-800.jpg"
     srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"
     sizes="(min-width: 60rem) 50vw, 100vw"
     alt="Two climbers on a granite face at sunset" width="800" height="533">
```

- `<picture>` with `<source media>` is for art direction (different crops per breakpoint); use `srcset`/`sizes` for plain resolution switching
- Always set `width` and `height` to reserve layout space (prevents CLS)
- `loading="lazy"` for below-the-fold images; avoid it on the LCP hero image
- `<video>`: `poster` for fast perceived load, `preload="metadata"`, captions via `<track kind="captions">` — not cosmetic, legally required in many jurisdictions

---

## Native Interactive Elements

```html
<!-- Disclosure, zero JS -->
<details>
  <summary>Show advanced options</summary>
  <p>...</p>
</details>

<!-- Modal dialog -->
<dialog id="confirm">
  <form method="dialog">
    <p>Delete this item?</p>
    <button value="cancel">Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>
<script>
  document.querySelector("#open").addEventListener("click", () =>
    document.querySelector("#confirm").showModal()
  );
</script>

<!-- Popover API: non-modal top-layer UI (disclosure panel, tooltip, toast).
     An action menu with role="menu" also needs the pattern in `accessibility`. -->
<button popovertarget="panel">Details</button>
<div id="panel" popover>...</div>
```

- `<dialog>` with `showModal()` — proper focus trap, `::backdrop`, Escape-to-close
- Use the Popover API for non-modal layered UI instead of z-index hacks (`web`); an action menu still needs `accessibility`'s menu pattern
- `<details>`/`<summary>` beats custom JS accordions when the only requirement is show/hide

---

## Tables

Tables are for tabular data, never for layout. Use `<caption>`, `<th scope="col|row">` for header cells (critical for screen readers), and `headers="..."` only for complex multi-header tables.

---

## Head essentials

Theme color and the web app manifest belong in `<head>` beside the essentials from the outline.

```html
<meta name="theme-color" content="#0d1117" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<link rel="manifest" href="/manifest.webmanifest">
```

Descriptions, canonical URLs, Open Graph, structured data, robots → `seo`.

---

## Anti-Patterns

Beyond the Hard Rules:

1. **Div soup.** A `<div>` that could be `<section>`, `<article>`, `<nav>`, or `<aside>` throws away meaning for assistive technology and reader modes.
2. **Headings used for styling.** `<h3>` because that is the size wanted breaks the outline; style with CSS.
3. **Wrong alt text.** `alt="image"`, descriptive alt on decorative images, or repeating the visible caption.
4. **Generic link text.** "Click here" and "read more" give screen-reader users, who skim link lists, no signal.
5. **`<table>` for layout.** Breaks reading order and responsive behavior.
6. **Nested `<button>` or `<a>`.** Invalid HTML with unpredictable interaction.
7. **Custom controls without roles, states, and keyboard handling.** Prefer a native element; otherwise → `accessibility`.

---

## Related Knowledge

- **css** — layout, visual treatment, animations, modern CSS features
- **accessibility** — WCAG compliance, ARIA patterns, focus management, keyboard navigation
- **i18n** — `lang`, `dir`, bidi markup, logical text direction
- **seo** — structured data, Open Graph, canonical URLs, sitemaps
- **web** — browser APIs invoked from HTML (Popover, dialog, Navigation API)
