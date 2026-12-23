'use strict'

// Opaque sRGB only. Compare the raw ratio before formatting for display.
function hex(input) {
  if (typeof input !== 'string' || !/^#?([a-f0-9]{3}|[a-f0-9]{6})$/i.test(input.trim())) {
    throw new Error('Enter three or six hexadecimal digits, for example #4D348C.')
  }
  let s = input.trim().replace('#','').toUpperCase()
  if (s.length === 3) s = [...s].map(c => c+c).join('')
  return '#' + s
}
function parsePalette(input) {
  const entries = input.split(/[\s,]+/).filter(Boolean)
  if (entries.length < 2 || entries.length > 12) throw new Error('Enter 2 to 12 distinct colors.')
  const positions = new Map()
  const errors = []
  entries.forEach((entry,i) => {
    let color
    try {
      color = hex(entry)
    } catch {
      errors.push('Entry '+(i+1)+' is not a three- or six-digit hex color.')
      return
    }
    if (positions.has(color)) {
      errors.push('Entry '+(i+1)+' repeats entry '+positions.get(color)+' ('+color+').')
    } else {
      positions.set(color,i+1)
    }
  })
  if (errors.length) throw new Error(errors.join(' '))
  return [...positions.keys()]
}
function channels(color) {
  return hex(color).slice(1).match(/../g).map(x=>parseInt(x,16))
}
function luminance(color) {
  const [r,g,b] = channels(color).map(value => {
    const x = value / 255
    return x <= 0.04045 ? x / 12.92 : ((x+0.055)/1.055)**2.4
  })
  return 0.2126*r + 0.7152*g + 0.0722*b
}
function ratio(foreground, background) {
  const a = luminance(foreground), b = luminance(background)
  return (Math.max(a,b)+0.05) / (Math.min(a,b)+0.05)
}
function passes(foreground, background, target) {
  return ratio(foreground,background) >= target
}
// First passing step toward black or white. This is a simple RGB mix,
// not a perceptual distance optimization. Some AAA targets are impossible.
function suggest(foreground, background, target) {
  if (![3,4.5,7].includes(target)) throw new Error('Choose 3, 4.5 or 7.')
  const rgb = channels(foreground)
  for (let step=0; step<=255; step++) {
    for (const endpoint of [0,255]) {
      const mix = rgb.map(c=>Math.round(c+(endpoint-c)*step/255))
      const candidate = '#' + mix.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
      if (passes(candidate,background,target)) return candidate
    }
  }
  return null
}
if (typeof module !== 'undefined') module.exports = {hex,parsePalette,luminance,ratio,passes,suggest}
