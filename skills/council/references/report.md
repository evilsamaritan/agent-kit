# Council Artifacts

## Contents

- [HTML report — use the template](#html-report--use-the-template)
- [Report fields](#report-fields)
- [Editing the template](#editing-the-template)
- [Markdown transcript](#markdown-transcript)

Every session writes two files, by default to the working directory. The procedure that writes them is [Write the artifacts](../workflows/run.md#5-write-the-artifacts).

```
council-report-<YYYYMMDD-HHMMSS>.html       # visual briefing
council-transcript-<YYYYMMDD-HHMMSS>.md     # full audit trail
```

Same timestamp for both files. ISO-style timestamps so filename sort = chronological order.

---

## HTML report — use the template

**Do not hand-author the HTML.** A finished template lives at [assets/report-template.html](../assets/report-template.html) and [render-report.mjs](../scripts/render-report.mjs) fills it. Every council report looks the same across sessions so the user can scan a series of them without recalibrating: no redesign, no per-session personality.

```
node scripts/render-report.mjs fields.json council-report-<timestamp>.html
```

Run it from the skill's directory. The script escapes `& < > "` in every text, wraps blank-line paragraphs in `<p>`, builds the five reviewer blocks, and exits non-zero on a missing field, a wrong review count, or a template placeholder without a field. Fields hold plain text, not HTML.

### Report fields

| Field | Content |
|-------|---------|
| `framedQuestion` | The framed question; the title is its first 60 characters |
| `timestampHuman` | Human-readable date and time, e.g. `17 May 2026 · 13:52` (header and footer) |
| `verdict.agrees`, `verdict.clashes`, `verdict.blindSpots`, `verdict.recommendation`, `verdict.nextStep` | The chair's five sections without their headers; `nextStep` is one item, not a list |
| `alignedOn` | One sentence on the consensus points |
| `divergedOn` | One sentence on the clash points |
| `responses.contrarian`, `.firstPrinciples`, `.expansionist`, `.outsider`, `.executor` | Each advisor's full response |
| `reviews` | Array of the five reviews; the anonymization mapping is not rendered, it belongs only in the transcript |
| `transcriptFilename` | `council-transcript-<same-timestamp>.md` |

---

## Editing the template

The template lives at `assets/report-template.html`. If you genuinely need to change the design (rare), edit the template itself, not the report. Anything that lives in the template applies to every future council session uniformly.

Don't add:
- Navigation bars, sidebars, tables of contents
- Per-advisor avatars, badges, or color coding
- Charts, confidence scores, share buttons
- Auto-theme switching, `prefers-color-scheme` media queries
- JavaScript dependencies (the template uses native `<details>` only)

The aesthetic target: a calm, professional briefing memo. Not a landing page, a code editor, or a portfolio.

---

## Markdown transcript

The transcript is utilitarian — plain Markdown, no template needed. It's the auditable record.

```markdown
# Council Transcript — <YYYY-MM-DD HH:MM:SS>

## Original question

> <user's raw question as typed>

## Framed question

> <neutral, context-enriched framing sent to advisors>

### Context used

- <file paths read while framing the question>

---

## Advisor responses

### The Contrarian
<response>

### The First Principles Thinker
<response>

### The Expansionist
<response>

### The Outsider
<response>

### The Executor
<response>

---

## Peer review

**Anonymization mapping:**
- A = <advisor name>
- B = <advisor name>
- C = <advisor name>
- D = <advisor name>
- E = <advisor name>

### Reviewer 1
<review>

### Reviewer 2
<review>

### Reviewer 3
<review>

### Reviewer 4
<review>

### Reviewer 5
<review>

---

## Chair synthesis

<full chair output verbatim — preserve the 5 fixed headers>

---

```

The transcript reveals the anonymization mapping. The HTML report does NOT — the mapping is an audit detail, not user-facing. Preserve the chair's output verbatim. Don't reformat — the verdict structure is part of the methodology.

When the same decision comes back, the framing step reads earlier transcripts so the council does not repeat settled ground.
