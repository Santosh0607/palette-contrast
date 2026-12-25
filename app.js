'use strict'
const $ = id => document.getElementById(id)
const sets = {
  Bookshop:['#422640','#FFD6A8','#DB573A','#F9F7E8','#202519','#BAD1AB'],
  Lakefront:['#192F47','#CDECE1','#277466','#EEF2ED','#FDA737','#3665B8'],
  Midnight:['#E1DBFF','#1D1931','#E58CC7','#8DD1F5','#503D77','#FAF5E9']
}
const checks = [['AA normal text',4.5], ['AA large text',3], ['AAA normal text',7], ['AAA large text',4.5]]
let palette, ink, paper
function loadPalette() {
  palette = sets[$('presets').value].slice()
  $('feedback').textContent = ''
  setPair(palette[0],palette[1])
}
function setPair(a,b) {
  $('ink').value = a
  $('paper').value = b
  update()
}
function update() {
  const target = Number($('target').value)
  const roundingNote = $('rounding-note')
  try {
    const colors = [hex($('ink').value),hex($('paper').value)]
    ;[ink, paper] = colors
  } catch (error) {
    $('err').textContent = error.message+' Preview uses the last valid pair.'
    roundingNote.textContent = ''
    $('score').hidden = $('suggestion').hidden = true
    $('add').disabled = $('download').disabled = true
    matrix(target)
    return
  }
  $('score').hidden = $('suggestion').hidden = false
  $('add').disabled = $('download').disabled = false
  $('err').textContent = ''
  $('inkColor').value = ink
  $('paperColor').value = paper
  $('preview').style.color = ink
  $('preview').style.background = paper
  $('pair').textContent = ink+' / '+paper
  const value = ratio(ink,paper)
  const displayedRatio = value.toFixed(2)
  $('ratio').textContent = displayedRatio+' : 1'
  const rounded = Number(displayedRatio)
  const roundsUpToThreshold = checks.some(([,level]) => value < level && rounded === level)
  roundingNote.textContent = roundsUpToThreshold
    ? 'Rounded up for display. The actual ratio is below '+displayedRatio+' : 1.'
    : ''
  $('checks').replaceChildren()
  for (const [label,level] of checks) {
    const row = document.createElement('div')
    row.className = 'check'
    row.textContent = label
    const limit = document.createElement('small')
    limit.textContent = level+' : 1'
    const result = document.createElement('b')
    result.textContent = value >= level ? 'Pass' : 'Fail'
    if (value < level) result.className = 'fail'
    row.append(limit,result)
    $('checks').append(row)
  }
  const fix = suggest(ink,paper,target)
  const note = $('suggestion')
  if (fix === ink) note.textContent = 'This pair meets your chosen target.'
  else if (fix === null) note.textContent = 'No text color meets this target on this background. Adjust the background.'
  else {
    const apply = document.createElement('button')
    apply.textContent = 'Use '+fix+' for '+ratio(fix,paper).toFixed(2)+' : 1'
    apply.onclick = () => { setPair(fix,paper); $('ink').focus() }
    note.replaceChildren(apply)
  }
  matrix(target)
}
function swatch(color) {
  return '<th style="--swatch:'+color+'"><span></span>'+color+'</th>'
}
function matrix(target) {
  const table = document.createElement('table')
  table.setAttribute('aria-label','Palette contrast ratios')
  const header = table.insertRow()
  header.innerHTML = '<th>Text ↓<br>Base →</th>'+palette.map(swatch).join('')
  for (const fg of palette) {
    const row = table.insertRow()
    row.innerHTML = swatch(fg)
    for (const bg of palette) {
      const btn = document.createElement('button')
      const value = ratio(fg,bg)
      const good = value >= target
      btn.textContent = value.toFixed(2)+(good?' ✓':'')
      btn.style.background = bg
      btn.style.color = ratio('#000',bg) > ratio('#fff',bg) ? '#000' : '#fff'
      btn.setAttribute('aria-pressed',fg === ink && bg === paper)
      btn.setAttribute('aria-label',fg+' on '+bg+', '+value.toFixed(2)+', '+(good?'meets':'below')+' target')
      btn.onclick = event => {
        const pointer = event.detail > 0
        setPair(fg,bg)
        const selected = $('grid').querySelector('[aria-pressed=true]')
        selected.focus({preventScroll:true})
        if (pointer) $('preview').scrollIntoView({block:'nearest'})
        else selected.scrollIntoView({block:'nearest',inline:'center'})
      }
      row.insertCell().append(btn)
    }
  }
  $('grid').replaceChildren(table)
}
for (const key of ['ink','paper']) {
  $(key).oninput = update
  $(key+'Color').oninput = e => { $(key).value=e.target.value.toUpperCase(); update() }
}
$('swap').onclick = () => {
  const a = $('ink').value
  setPair($('paper').value,a)
}
$('target').onchange = update
$('copy').oninput = e => { $('sample').textContent = e.target.value }
$('presets').onchange = loadPalette
$('import-palette').onsubmit = event => {
  event.preventDefault()
  const input = $('swatches')
  let next
  try {
    next = parsePalette(input.value)
  } catch (error) {
    input.setAttribute('aria-invalid','true')
    $('swatches-error').textContent = error.message
    input.focus()
    return
  }
  input.removeAttribute('aria-invalid')
  $('swatches-error').textContent = ''
  palette = next
  $('presets').value = ''
  setPair(palette[0],palette[1])
  $('feedback').textContent = 'Replaced the palette with '+palette.length+' colors.'
}
$('add').onclick = () => {
  const next = [...new Set([...palette,ink,paper])]
  if (next.length > 12) {
    $('feedback').textContent = 'Palette limit is 12 colors. Download your CSS before switching palettes.'
    return
  }
  $('feedback').textContent = next.length === palette.length ? 'Both colors are already in this palette.' :
    'Added to this session. Download before reloading or switching palettes.'
  palette = next
  update()
}
$('download').onclick = () => {
  const lines = ['  --ink: '+ink+';', '  --paper: '+paper+';',
    ...palette.map((color,i)=>'  --swatch-'+(i+1)+': '+color+';')]
  const css = ':root {\n'+lines.join('\n')+'\n}\n'
  const link = document.createElement('a')
  link.download = 'inkpair.css'
  link.href = URL.createObjectURL(new Blob([css],{type:'text/css'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
loadPalette()
