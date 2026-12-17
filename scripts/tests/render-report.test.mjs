import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { renderReport } from '../../skills/council/scripts/render-report.mjs'

const script = fileURLToPath(new URL('../../skills/council/scripts/render-report.mjs', import.meta.url))
const template = readFileSync(fileURLToPath(new URL('../../skills/council/assets/report-template.html', import.meta.url)), 'utf8')

const fields = () => ({
  framedQuestion: 'Buy a hosted search service <or> build on "our" database & its full-text search? '.repeat(2),
  timestampHuman: '17 May 2026 · 13:52',
  alignedOn: 'Both options work.',
  divergedOn: 'Cost over two years.',
  transcriptFilename: 'council-transcript-20260517-135200.md',
  verdict: { agrees: 'One.\n\nTwo.', clashes: 'Clash.', blindSpots: 'Spot.', recommendation: 'Build.', nextStep: 'Measure query load.' },
  responses: { contrarian: 'C', firstPrinciples: 'F', expansionist: 'E', outsider: 'O', executor: 'X {{NOT_A_PLACEHOLDER}}' },
  reviews: ['r1', 'r2', 'r3', 'r4', 'r5'],
})

test('every placeholder is replaced and model text is escaped', () => {
  const html = renderReport(fields(), template)
  assert.doesNotMatch(html.replace('{{NOT_A_PLACEHOLDER}}', ''), /\{\{/)
  assert.match(html, /&lt;or&gt;/)
  assert.match(html, /&quot;our&quot; database &amp; its/)
  assert.doesNotMatch(html, /<or>/)
  assert.match(html, /<p>One\.<\/p>\n<p>Two\.<\/p>/)
  assert.match(html, /<h4>Reviewer 5<\/h4>/)
})

test('substituted text containing {{...}} is not treated as a placeholder', () => {
  assert.match(renderReport(fields(), template), /X \{\{NOT_A_PLACEHOLDER\}\}/)
})

test('the title is the first 60 characters of the framed question, with an ellipsis', () => {
  const plain = { ...fields(), framedQuestion: 'Should we split billing out of the monolith this quarter or harden the boundary first?' }
  const title = /<title>Council Verdict — (.*)<\/title>/.exec(renderReport(plain, template))[1]
  assert.equal(title.length, 61)
  assert(title.endsWith('…'))
})

test('a missing field, a wrong review count and an unknown template placeholder fail', () => {
  const missing = fields()
  delete missing.verdict.nextStep
  assert.throws(() => renderReport(missing, template), /verdict\.nextStep/)
  assert.throws(() => renderReport({ ...fields(), reviews: ['only one'] }, template), /five strings/)
  assert.throws(() => renderReport(fields(), `${template}{{EXTRA}}`), /\{\{EXTRA\}\} has no field/)
  assert.throws(() => renderReport(fields(), template.replace('{{ALIGNED_ON}}', '')), /ALIGNED_ON/)
})

test('the command line writes the report and exits non-zero on bad input', () => {
  const dir = mkdtempSync(join(tmpdir(), 'council-report-'))
  try {
    writeFileSync(join(dir, 'fields.json'), JSON.stringify(fields()))
    const ok = spawnSync('node', [script, join(dir, 'fields.json'), join(dir, 'report.html')], { encoding: 'utf8' })
    assert.equal(ok.status, 0, ok.stderr)
    assert.match(readFileSync(join(dir, 'report.html'), 'utf8'), /Reviewer 1/)
    writeFileSync(join(dir, 'bad.json'), '{}')
    assert.equal(spawnSync('node', [script, join(dir, 'bad.json'), join(dir, 'bad.html')], { encoding: 'utf8' }).status, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
