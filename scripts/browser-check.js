'use strict'
// Run the real app in a temporary directory. Exercise its controls without a server.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {execFileSync} = require('node:child_process')
const root = path.join(__dirname, '..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'ui-check-'))
const injected = `
<script>
addEventListener('load', () => {
  function check(value, label) { if (!value) throw new Error(label) }
  const find = id => document.getElementById(id)
  const click = id => find(id).click()
  function change(item, value) {
    item.value = value
    item.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function select(id, value) {
    find(id).value = value
    find(id).dispatchEvent(new Event('change',{bubbles:true}))
  }
  let savedFile, bytes
  URL.createObjectURL = blob => { bytes = blob.size; return 'blob:fixture' }
  HTMLAnchorElement.prototype.click = function() { savedFile = this.download }
  const fits = () => check(document.documentElement.scrollWidth <= window.innerWidth,
    'Document overflow at ' + window.innerWidth)
  try {
    fits()
    check(find('grid').querySelectorAll('button').length === 36, 'Palette matrix')
    // Export and save come before every contrast-cell button in the natural tab order.
    const paletteActionsPrecedeMatrix = () => {
      const paletteButtons = [...find('grid').closest('.palette').querySelectorAll('button')]
      const replace = find('import-palette').querySelector('button')
      const start = paletteButtons.indexOf(replace)
      check(start >= 0 && paletteButtons[start+1] === find('download') &&
        paletteButtons[start+2] === find('add') &&
        paletteButtons[start+3] === find('grid').querySelector('button') &&
        [replace, find('download'), find('add'), paletteButtons[start+3]].every(button =>
          !button.disabled && button.tabIndex === 0),
        'Export and save follow Replace palette before the matrix')
    }
    paletteActionsPrecedeMatrix()
    change(find('paper'),'#fff')
    const note = find('rounding-note')
    check(note && find('score').contains(note) &&
      find('score').getAttribute('aria-live') === 'polite', 'Rounding note is in the live result')
    for (const [ink, threshold, row] of [['#959595',3,1],['#767776',4.5,0],['#545b54',7,2]]) {
      change(find('ink'),ink)
      check(find('ratio').textContent === threshold.toFixed(2)+' : 1', 'Rounded display')
      check(find('checks').children[row].querySelector('b').textContent === 'Fail', 'Full-precision failure')
      check(note.textContent.includes('below '+threshold.toFixed(2)+' : 1'), 'Explain the rounded failure')
    }
    change(find('ink'),'#767676')
    check(find('checks').children[0].querySelector('b').textContent === 'Pass' &&
      note.textContent === '', 'Clear note for a passing pair')
    change(find('ink'),'#888888')
    check(note.textContent === '', 'No note for a clear failure')
    change(find('ink'),'#767776')
    change(find('ink'),'bad input')
    check(find('score').hidden && find('download').disabled, 'Invalid input')
    check(note.textContent === '', 'Clear note for invalid input')
    change(find('ink'),'fff')
    change(find('paper'),'fff')
    find('suggestion').querySelector('button').click()
    check(!find('checks').querySelector('b').classList.contains('fail'), 'Apply a passing color')
    click('swap')
    change(find('copy'),'<em>Hello</em>')
    check(find('sample').textContent === '<em>Hello</em>', 'Literal preview')
    select('presets','Midnight')
    // Keyboard/button activation has detail 0. Keep focus on the visible rebuilt cell.
    const cell = find('grid').querySelectorAll('button')[33]
    cell.scrollIntoView({block:'center',inline:'nearest'})
    cell.focus()
    // A just-tabbed cell can straddle the right edge of the scrolling grid.
    find('grid').scrollLeft = 0
    cell.click()
    const selected = find('grid').querySelector('[aria-pressed=true]')
    const bounds = selected.getBoundingClientRect()
    const grid = find('grid').getBoundingClientRect()
    check(document.activeElement === selected && bounds.top >= 0 && bounds.bottom <= innerHeight &&
      bounds.left >= grid.left && bounds.right <= grid.right,
      'Keyboard selection keeps the active palette cell visible')
    selected.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))
    const preview = find('preview').getBoundingClientRect()
    check(preview.top < innerHeight && preview.bottom > 0, 'Pointer selection still reveals the preview')
    change(find('ink'),'#aabbcc')
    click('add')
    check(find('grid').querySelectorAll('button').length === 49, 'Palette extended')
    click('download')
    check(savedFile === 'inkpair.css' && bytes > 90, 'Stylesheet export')
    change(find('swatches'),'#fff, #345, #f42')
    check(find('grid').querySelectorAll('button').length === 49, 'Pasting does not replace the palette')
    find('import-palette').requestSubmit()
    check(find('grid').querySelectorAll('button').length === 9 &&
      find('pair').textContent === '#FFFFFF / #334455', 'Imported palette and preview')
    change(find('swatches'),'#000, #000000')
    find('import-palette').requestSubmit()
    check(find('swatches-error').textContent.includes('Entry 2 repeats entry 1') &&
      find('grid').querySelectorAll('button').length === 9, 'Invalid import leaves the palette intact')
    change(find('swatches'),'#fff, #000, #f42, #345, #123, #abc, #456, #890, #654, #a12, #29f, #739')
    find('import-palette').requestSubmit()
    check(find('grid').querySelectorAll('button').length === 144, 'Full palette matrix')
    paletteActionsPrecedeMatrix()
    click('download')
    check(savedFile === 'inkpair.css' && bytes > 250, 'Full palette stylesheet export')
    select('presets','Bookshop')
    check(find('grid').querySelectorAll('button').length === 36, 'Preset still works after import')
    fits()
    document.body.dataset.check = 'passed'
  } catch (error) {
    document.body.dataset.error = error.message
  }
})
</script>`
try {
  for (const file of ['style.css','app.js','contrast.js']) {
    fs.copyFileSync(path.join(root,file), path.join(temp,file))
  }
  const page = fs.readFileSync(path.join(root,'index.html'),'utf8')
  const filename = path.join(temp,'index.html')
  fs.writeFileSync(filename, page.replace('</body>',injected+'</body>'))
  for (const width of [320,390,1280]) {
    const html = execFileSync(process.env.CHROME_BIN || 'google-chrome', [
      '--headless','--disable-background-networking','--no-first-run','--disable-dev-shm-usage',
      '--user-data-dir='+path.join(temp,'profile-'+width),'--window-size='+width+',900',
      '--dump-dom',require('node:url').pathToFileURL(filename).href
    ], {timeout:30000,encoding:'utf8',stdio:['ignore','pipe','pipe']})
    if (!html.includes('data-check="passed"')) {
      throw new Error(width+'px failed. '+(html.match(/data-error="([^"]+)"/)?.[1] || 'Page did not initialize.'))
    }
    console.log('Browser checks passed at '+width+'px')
  }
} finally {
  fs.rmSync(temp,{recursive:true,force:true})
}
