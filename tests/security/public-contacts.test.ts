import {test} from 'node:test'
import assert from 'node:assert/strict'
import {publicContacts} from '../../lib/security/public-contacts.ts'

test('only approved public fields are sent to portrait components', () => {
  const card = {ig:'example.user____', phone:'+910000000000'}
  const result = publicContacts(JSON.stringify({
    Example: {...card, internalNote:'private'},
    Incomplete: {ig:'example'},
    Invalid: {...card, phone:'invalid'},
    WrongType: {...card, ig:['example']},
  }))
  assert.deepEqual([...result], [['example',card]])
})

test('missing or malformed contact settings leave the roster available', () => {
  for (const raw of [undefined,'','{','null','[]','false']) {
    assert.equal(publicContacts(raw).size,0)
  }
})
