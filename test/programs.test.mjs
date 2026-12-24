import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DIRECTIONS,
  CLASSIC_CAMP_THEMES,
  CAMP_ART_KEYS,
  CAMP_COVER_LABELS,
  PROGRAMS,
  PROGRAMS_BY_ID,
  PROGRAM_IDS,
  normalizeProgramText,
  matchProgram,
  suggestCampCover
} from '../public/programs.js'

test('public/programs.js imports cleanly without DOM globals and exposes frozen valid catalog', () => {
  assert.equal(typeof globalThis.document, 'undefined')
  assert.equal(typeof globalThis.window, 'undefined')
  assert.ok(Object.isFrozen(PROGRAMS))
  assert.ok(Object.isFrozen(DIRECTIONS))
  assert.ok(Object.isFrozen(CLASSIC_CAMP_THEMES))
  assert.ok(Object.isFrozen(CAMP_ART_KEYS))
  assert.ok(Object.isFrozen(CAMP_COVER_LABELS))

  assert.ok(PROGRAMS.length > 0)
  assert.ok(PROGRAM_IDS instanceof Set)
  assert.ok(PROGRAMS_BY_ID instanceof Map)
  assert.equal(PROGRAM_IDS.size, PROGRAMS.length)
  assert.equal(PROGRAMS_BY_ID.size, PROGRAMS.length)

  for (const theme of ['lake', 'snow', 'violet', 'peach']) {
    assert.ok(CLASSIC_CAMP_THEMES.includes(theme), `Missing classic theme ${theme}`)
    assert.equal(typeof CAMP_COVER_LABELS[theme], 'string')
    assert.ok(CAMP_COVER_LABELS[theme].trim().length > 0)
  }

  const artKeySet = new Set(CAMP_ART_KEYS)
  assert.equal(artKeySet.size, CAMP_ART_KEYS.length)
  for (const key of CAMP_ART_KEYS) {
    assert.match(key, /^[a-z0-9-]+$/)
    assert.equal(typeof CAMP_COVER_LABELS[key], 'string')
    assert.ok(CAMP_COVER_LABELS[key].trim().length > 0, `Missing label for artKey ${key}`)
  }

  const kinds = new Set()
  const directions = new Set()
  for (const entry of PROGRAMS) {
    assert.ok(Object.isFrozen(entry))
    assert.ok(Object.isFrozen(entry.flags))
    assert.match(entry.id, /^[a-z0-9][a-z0-9-]{1,63}$/)
    assert.ok(['subject', 'project'].includes(entry.kind), `Invalid kind for ${entry.id}`)
    assert.ok(['science', 'art', 'sport', 'project'].includes(entry.direction), `Invalid direction for ${entry.id}`)
    assert.ok(Object.hasOwn(DIRECTIONS, entry.direction))
    assert.ok(artKeySet.has(entry.artKey), `artKey ${entry.artKey} for ${entry.id} not in CAMP_ART_KEYS`)
    assert.equal(typeof entry.title, 'string')
    assert.ok(entry.title.trim().length > 0)
    assert.equal(typeof entry.shortTitle, 'string')
    assert.ok(entry.shortTitle.trim().length > 0)
    assert.ok(Array.isArray(entry.aliases))
    assert.equal(typeof entry.source?.url, 'string')
    assert.ok(entry.source.url.trim().length > 0)
    assert.match(entry.source.url, /^https:\/\/olympmo\.ru\//)
    assert.equal(PROGRAMS_BY_ID.get(entry.id), entry)
    kinds.add(entry.kind)
    directions.add(entry.direction)
  }

  assert.deepEqual([...kinds].sort(), ['project', 'subject'])
  assert.deepEqual([...directions].sort(), ['art', 'project', 'science', 'sport'])
})

test('normalizeProgramText and matchProgram handle substrings, е/ё, aliases and directions', () => {
  assert.equal(normalizeProgramText('  Взлёт.Онлайн   2026  '), 'взлет.онлайн 2026')
  assert.equal(normalizeProgramText('Ёжик и   ёлКа'), 'ежик и елка')

  const math = PROGRAMS_BY_ID.get('subj-math')
  const vzletOnline = PROGRAMS_BY_ID.get('proj-vzlet-online')
  const bigChallenges = PROGRAMS_BY_ID.get('proj-big-challenges')
  const watercolor = PROGRAMS_BY_ID.get('subj-watercolor')
  const infosec = PROGRAMS_BY_ID.get('subj-informatics-infosec')
  const pottery = PROGRAMS_BY_ID.get('subj-pottery')

  assert.equal(matchProgram(math, ''), true)
  assert.equal(matchProgram(math, '   '), true)
  assert.equal(matchProgram(math, 'матем'), true)
  assert.equal(matchProgram(math, 'МАТ'), true)
  assert.equal(matchProgram(math, 'наука'), true)
  assert.equal(matchProgram(math, 'биология'), false)

  // е / ё equivalence both ways
  assert.equal(matchProgram(vzletOnline, 'взлет'), true)
  assert.equal(matchProgram(vzletOnline, 'ВЗЛЁТ'), true)
  const syntheticYo = {
    title: 'Трёхмерное моделирование',
    shortTitle: '3D',
    aliases: ['трёхмерка'],
    direction: 'project'
  }
  assert.equal(matchProgram(syntheticYo, 'трехмер'), true)
  assert.equal(matchProgram(syntheticYo, 'ТРЁХМЕРКА'), true)

  // aliases & abbreviations & multi-token
  assert.equal(matchProgram(bigChallenges, 'бв'), true)
  assert.equal(matchProgram(infosec, 'ctf'), true)
  assert.equal(matchProgram(infosec, 'информатика безопасность'), true)

  // direction label match
  assert.equal(matchProgram(watercolor, 'искусство'), true)
  assert.equal(matchProgram(pottery, 'Искусство'), true)
  assert.equal(matchProgram(bigChallenges, 'проектная деятельность'), true)
})

test('suggestCampCover returns deterministic covers and preserves valid currentTheme on empty input', () => {
  // Empty selections preserve valid classic or artKey currentTheme
  for (const theme of ['lake', 'snow', 'violet', 'peach', 'astronomy', 'project-lab']) {
    assert.equal(suggestCampCover([], theme), theme)
  }
  // Absent or invalid currentTheme falls back to 'lake'
  assert.equal(suggestCampCover([]), 'lake')
  assert.equal(suggestCampCover([], null), 'lake')
  assert.equal(suggestCampCover([], ''), 'lake')
  assert.equal(suggestCampCover([], 'nonexistent-cover'), 'lake')
  assert.equal(suggestCampCover(['unknown-id'], 'snow'), 'snow')
  assert.equal(suggestCampCover(['unknown-id'], 'bad-theme'), 'lake')

  // Single selection
  assert.equal(suggestCampCover(['subj-math'], 'lake'), 'math')
  assert.equal(suggestCampCover(['proj-space-tech'], 'lake'), 'astronomy')

  // Dominant artKey wins
  assert.equal(
    suggestCampCover(['subj-math', 'subj-informatics', 'subj-informatics-ai'], 'lake'),
    'informatics'
  )

  // Diverse >=3 project selections collapse to project-lab series cover
  assert.equal(
    suggestCampCover(['proj-space-tech', 'proj-big-data', 'proj-genetics'], 'lake'),
    'project-lab'
  )

  // Diverse >=3 art selections collapse to watercolor series cover
  assert.equal(
    suggestCampCover(['subj-pottery', 'subj-choir', 'subj-watercolor'], 'lake'),
    'watercolor'
  )
})
