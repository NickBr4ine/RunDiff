import test from 'node:test'
import assert from 'node:assert/strict'
import { compare, parseReport } from '../src/diff.ts'

test('trims whitespace, preserves case and ignores extra attributes', () => {
  const report = parseReport('[{"name":" A ","status":"passed","time":42},{"name":"a","status":"failed"}]')
  assert.deepEqual([...report], [['A', 'passed'], ['a', 'failed']])
})

test('reports malformed JSON and invalid shapes', () => {
  assert.throws(() => parseReport('['), /Invalid JSON/)
  assert.throws(() => parseReport('{}'), /array/)
  for (const row of [null, {}, {name: 7}, {name: '  '}]) {
    assert.throws(() => parseReport(JSON.stringify([row])), /Test 1.*name/)
  }
  assert.throws(() => parseReport('[{"name":"a","status":"skipped"}]'), /status/)
  assert.throws(() => parseReport(JSON.stringify(Array(2001).fill(null))), /2,000/)
})

test('rejects duplicate names after trimming', () => {
  assert.throws(() => parseReport('[{"name":" a","status":"failed"},{"name":"a","status":"passed"}]'), /Test 2 repeats/)
})

test('matches by name in any order and distinguishes all transitions', () => {
  const before = new Map([['a','failed'], ['b','failed'], ['c','passed'], ['d','passed'], ['e','passed']])
  const after = new Map([['d','passed'], ['c','failed'], ['a','passed'], ['b','failed'], ['f','failed']])
  assert.deepEqual(compare(before, after), [
    {name:'c', baseline:'passed', current:'failed', change:'Regression'},
    {name:'a', baseline:'failed', current:'passed', change:'Fixed'},
    {name:'f', baseline:undefined, current:'failed', change:'Added'},
    {name:'e', baseline:'passed', current:undefined, change:'Removed'},
    {name:'b', baseline:'failed', current:'failed', change:'Unchanged'},
    {name:'d', baseline:'passed', current:'passed', change:'Unchanged'}
  ])
})

test('handles empty reports and names that resemble object properties', () => {
  const empty = parseReport('[]')
  const next = parseReport('[{"name":"__proto__","status":"passed"}]')
  assert.deepEqual(compare(empty, empty), [])
  assert.equal(compare(empty, next)[0].change, 'Added')
  assert.equal(compare(next, empty)[0].change, 'Removed')
})
