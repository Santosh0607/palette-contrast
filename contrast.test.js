'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {hex,parsePalette,luminance,ratio,passes,suggest} = require('./contrast')

test('Normalize short and long sRGB codes', () => {
  assert.equal(hex(' #fC0 '),'#FFCC00')
  assert.equal(hex('ff8800'),'#FF8800')
})
test('Reject missing channels, transparency and CSS expressions', () => {
  for (const s of ['#abcd','#ffffff80','blue','rgb(0,0,0)','12g','',null]) assert.throws(()=>hex(s))
})
test('Parse a mixed list in the order supplied', () => {
  assert.deepEqual(parsePalette(' #fff, 345\n#F42 '),['#FFFFFF','#334455','#FF4422'])
  assert.deepEqual(parsePalette('ff0000\t00ff00'),['#FF0000','#00FF00'])
})
test('Report invalid and repeated entries after normalization', () => {
  assert.throws(()=>parsePalette('#fff, nope, FFFFFF, #abc8'),
    /Entry 2.*Entry 3 repeats entry 1.*Entry 4/)
})
test('Accept 2 through 12 entries only', () => {
  const colors = Array.from({length:13},(_,i)=>i.toString(16).padStart(6,'0'))
  assert.equal(parsePalette(colors.slice(0,12).join(',')).length,12)
  for (const s of ['', ' , ', '#123', colors.join(' ')]) {
    assert.throws(()=>parsePalette(s),/2 to 12/)
  }
})
test('Black, white and primary values', () => {
  assert.equal(ratio('#000','#fff'),21)
  assert.equal(ratio('aaa','AAAAAA'),1)
  assert.equal(luminance('#f00'),0.2126)
  assert.equal(luminance('#0f0'),0.7152)
  assert.equal(luminance('#00f'),0.0722)
})
test('Symmetry and both sides of sRGB transfer curve', () => {
  assert.ok(Math.abs(luminance('#0A0A0A')-10/255/12.92)<1e-12)
  assert.ok(Math.abs(luminance('#0B0B0B')-0.003346535763899161)<1e-12)
  assert.equal(ratio('#7d60cf','#ffa903'),ratio('#ffa903','#7d60cf'))
})
test('A displayed 4.50 can still fall short of 4.5', () => {
  assert.equal(ratio('#767776','#fff').toFixed(2),'4.50')
  assert.equal(passes('#767776','#fff',4.5),false)
  assert.equal(passes('#767676','#fff',4.5),true)
})
test('Suggested colors meet the target or report an impossible AAA pairing', () => {
  assert.equal(suggest('#fff','#777',7),null)
  assert.equal(suggest('#000','#fff',7),'#000000')
  for (const bg of ['#234','#666','#ccc','#fefefe']) {
    const candidate = suggest('#BC88FF',bg,4.5)
    assert.ok(passes(candidate,bg,4.5))
  }
})
