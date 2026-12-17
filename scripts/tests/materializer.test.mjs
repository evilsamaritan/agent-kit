import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const materializer = fileURLToPath(new URL('../../skills/agent-creator/scripts/materialize-agents.mjs', import.meta.url))

function project(agents) {
  const dir = mkdtempSync(join(tmpdir(), 'agent-kit-materializer-'))
  mkdirSync(join(dir, '.agent-kit'))
  writeFileSync(join(dir, '.agent-kit', 'agents.json'), JSON.stringify({ schema_version: 1, agents }))
  return dir
}

const run = (dir, ...args) => spawnSync('node', [materializer, '--project-root', dir, ...args], { encoding: 'utf8' })
const withProject = (agents, body) => {
  const dir = project(agents)
  try {
    body(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const reviewers = [
  { name: 'api-reviewer', profile: 'reviewer', skills: ['api-design'], description: 'Reviews API contracts.' },
  { name: 'db-reviewer', profile: 'reviewer', skills: ['database'], description: 'Reviews schemas and queries.' },
]
const claudeFile = (dir, name) => join(dir, '.claude', 'agents', `${name}.md`)

test('write, then --check passes; a hand edit fails --check', () => {
  withProject(reviewers, (dir) => {
    assert.equal(run(dir).status, 0)
    assert.equal(run(dir, '--check').status, 0)
    writeFileSync(claudeFile(dir, 'api-reviewer'), `${readFileSync(claudeFile(dir, 'api-reviewer'), 'utf8')}\nhand edit\n`)
    const result = run(dir, '--check')
    assert.equal(result.status, 1)
    assert.match(result.stdout, /api-reviewer/)
  })
})

test('--agent limits writing and checking to one agent', () => {
  withProject(reviewers, (dir) => {
    assert.equal(run(dir, '--agent', 'api-reviewer').status, 0)
    assert(existsSync(claudeFile(dir, 'api-reviewer')))
    assert(!existsSync(claudeFile(dir, 'db-reviewer')))
    assert.equal(run(dir, '--check', '--agent', 'api-reviewer').status, 0)
    assert.equal(run(dir, '--check', '--agent', 'db-reviewer').status, 1)
    const unknown = run(dir, '--agent', 'nobody')
    assert.equal(unknown.status, 1)
    assert.match(unknown.stderr, /not configured/)
  })
})

test('--prune is refused with --agent and with --config', () => {
  withProject(reviewers, (dir) => {
    assert.match(run(dir, '--prune', '--agent', 'api-reviewer').stderr, /drop --agent/)
    assert.match(run(dir, '--prune', '--config', join(dir, '.agent-kit', 'agents.json')).stderr, /drop --config/)
  })
})

test('--prune deletes a generated target that left the config and keeps user-owned files', () => {
  withProject(reviewers, (dir) => {
    run(dir)
    writeFileSync(join(dir, '.agent-kit', 'agents.json'), JSON.stringify({ schema_version: 1, agents: [reviewers[0]] }))
    writeFileSync(join(dir, '.claude', 'agents', 'mine.md'), '---\nname: mine\n---\nhand written\n')
    const check = run(dir, '--check')
    assert.equal(check.status, 1)
    assert.match(check.stdout, /orphan/)
    assert.equal(run(dir, '--prune').status, 0)
    assert(!existsSync(claudeFile(dir, 'db-reviewer')))
    assert(existsSync(claudeFile(dir, 'mine')))
  })
})

test('a user-owned file with a generated agent name is never overwritten', () => {
  withProject(reviewers, (dir) => {
    mkdirSync(join(dir, '.claude', 'agents'), { recursive: true })
    writeFileSync(claudeFile(dir, 'api-reviewer'), 'hand written\n')
    const result = run(dir)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Refusing to overwrite/)
    assert.equal(readFileSync(claudeFile(dir, 'api-reviewer'), 'utf8'), 'hand written\n')
  })
})

test('a generated file with CRLF line endings is still recognized as generated', () => {
  withProject(reviewers, (dir) => {
    run(dir)
    const path = claudeFile(dir, 'api-reviewer')
    writeFileSync(path, readFileSync(path, 'utf8').replace(/\n/g, '\r\n'))
    const result = run(dir)
    assert.equal(result.status, 0, result.stderr)
    assert.doesNotMatch(result.stderr, /Refusing to overwrite/)
    assert.equal(run(dir, '--check').status, 0)
  })
})

test('a dangling symlink in an agent directory does not abort --check', () => {
  withProject(reviewers, (dir) => {
    run(dir)
    symlinkSync(join(dir, 'missing-target'), join(dir, '.claude', 'agents', 'dangling.md'))
    const result = run(dir, '--check')
    assert.equal(result.status, 0, result.stderr)
    assert(readdirSync(join(dir, '.claude', 'agents')).includes('dangling.md'))
  })
})

test('malformed entries are reported as validation errors, not as a TypeError', () => {
  withProject([null, null], (dir) => {
    const result = run(dir, '--check')
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Each agents entry must be an object/)
    assert.doesNotMatch(result.stderr, /TypeError|Cannot read/)
  })
  withProject([{ name: 'a' }, { name: 'b' }], (dir) => {
    const result = run(dir, '--check')
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Unknown profile "undefined" for agent "a"/)
  })
})

test('two instances of one profile need distinct descriptions', () => {
  const same = reviewers.map((agent) => ({ ...agent, description: 'Reviews code.' }))
  withProject(same, (dir) => {
    const result = run(dir, '--check')
    assert.equal(result.status, 1)
    assert.match(result.stderr, /multiple project instances require distinct responsibility descriptions/)
  })
  withProject([reviewers[0], { ...reviewers[1], description: undefined }], (dir) => {
    assert.match(run(dir, '--check').stderr, /require distinct responsibility descriptions/)
  })
})

test('--brief prints the profession body and the selected skills, and writes nothing', () => {
  withProject(reviewers, (dir) => {
    const result = run(dir, '--brief', 'api-reviewer')
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /^# api-reviewer/)
    assert.match(result.stdout, /Responsibility: Reviews API contracts\./)
    assert.match(result.stdout, /- api-design: /)
    assert(!existsSync(join(dir, '.claude')))
    assert.match(run(dir, '--brief', 'nobody').stderr, /not configured/)
    assert.match(run(dir, '--brief', 'api-reviewer', '--check').stderr, /cannot be combined/)
    assert.match(run(dir, '--brief', 'api-reviewer', '--runtime', 'bogus').stderr, /--runtime must be one of claude, codex/)
  })
})
