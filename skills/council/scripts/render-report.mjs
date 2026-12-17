#!/usr/bin/env node
// Render the council HTML report from a JSON file of plain-text fields.
// Usage: render-report.mjs FIELDS.json OUTPUT.html

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'report-template.html')
const RESPONSES = { CONTRARIAN: 'contrarian', FIRST_PRINCIPLES: 'firstPrinciples', EXPANSIONIST: 'expansionist', OUTSIDER: 'outsider', EXECUTOR: 'executor' }
const VERDICT = { AGREES: 'agrees', CLASHES: 'clashes', BLIND_SPOTS: 'blindSpots', RECOMMENDATION: 'recommendation', NEXT_STEP: 'nextStep' }

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const paragraphs = (text) => text.trim().split(/\n\s*\n/).map((part) => `<p>${escape(part.trim())}</p>`).join('\n')

function text(fields, path) {
  const value = path.split('.').reduce((node, key) => node?.[key], fields)
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Field "${path}" must be a non-empty string`)
  return value
}

export function placeholderValues(fields) {
  const reviews = fields.reviews
  if (!Array.isArray(reviews) || reviews.length !== 5) throw new Error('Field "reviews" must be an array of five strings')
  const question = text(fields, 'framedQuestion')
  const single = question.replace(/\s+/g, ' ').trim()
  const values = {
    TITLE: escape(single.length > 60 ? `${single.slice(0, 60)}…` : single),
    TIMESTAMP_HUMAN: escape(text(fields, 'timestampHuman')),
    FRAMED_QUESTION_HTML: paragraphs(question),
    ALIGNED_ON: escape(text(fields, 'alignedOn')),
    DIVERGED_ON: escape(text(fields, 'divergedOn')),
    TRANSCRIPT_FILENAME: escape(text(fields, 'transcriptFilename')),
    PEER_REVIEW_BLOCKS_HTML: reviews
      .map((review, index) => `<div class="review-block">\n  <h4>Reviewer ${index + 1}</h4>\n  ${paragraphs(text({ review }, 'review'))}\n</div>`)
      .join('\n'),
  }
  for (const [key, name] of Object.entries(VERDICT)) values[`VERDICT_${key}_HTML`] = paragraphs(text(fields, `verdict.${name}`))
  for (const [key, name] of Object.entries(RESPONSES)) values[`RESPONSE_${key}_HTML`] = paragraphs(text(fields, `responses.${name}`))
  return values
}

// One pass over the template, so substituted text is never scanned for placeholders.
export function renderReport(fields, template) {
  const values = placeholderValues(fields)
  const used = new Set()
  const html = template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Template placeholder {{${key}}} has no field`)
    used.add(key)
    return values[key]
  })
  const unused = Object.keys(values).filter((key) => !used.has(key))
  if (unused.length) throw new Error(`Fields not used by the template: ${unused.join(', ')}`)
  return html
}

function main(argv) {
  const [input, output] = argv
  if (!input || !output || argv.length !== 2) throw new Error('Usage: render-report.mjs FIELDS.json OUTPUT.html')
  const fields = JSON.parse(readFileSync(input, 'utf8'))
  writeFileSync(output, renderReport(fields, readFileSync(TEMPLATE, 'utf8')))
  console.log(`Wrote ${output}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
