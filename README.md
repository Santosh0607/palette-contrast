# Inkpair

Try text on different backgrounds before settling on a palette. Inkpair has a live type specimen, AA and AAA contrast checks, and a matrix of every pair in the six-color presets or your own palette. Try a suggested text color, then export your palette as CSS custom properties.

![Bookshop colors with a text contrast ratio of 9.75 to 1](example.svg)

**[Download the project](https://github.com/Santosh0607/palette-contrast/archive/refs/heads/main.zip)** · [Open issues](https://github.com/Santosh0607/palette-contrast/issues) · [Contribute](CONTRIBUTING.md)

Unzip the download and open `index.html` in a modern browser. The app runs locally; there are no packages to install, servers to run, accounts or external data services.

## Try a tricky pair

Set **Background** to `#FFFFFF` and change just the **Text** color.

| Text color | Displayed ratio | AA normal text |
| --- | --- | --- |
| `#767776` | 4.50 to 1 | Fail. The actual ratio is about 4.496. |
| `#767676` | 4.54 to 1 | Pass. The rounding note disappears. |

The checker compares the unrounded ratio. A note below the score explains when rounding makes a failing pair appear to meet a threshold.

## What it measures

| Text | AA | AAA |
| --- | --- | --- |
| Normal | 4.5 to 1 | 7 to 1 |
| Large | 3 to 1 | 4.5 to 1 |

Large means at least 18 pt regular or 14 pt bold. Read the W3C guidance for [minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [enhanced](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html) contrast.

- Only opaque three- and six-digit sRGB hex codes are supported. Check images, transparency and typography in their actual context.
- Suggestions mix the foreground toward black or white in equal RGB steps. They are simple alternatives. Sometimes the background must change to reach 7 to 1.
- The checkmarks in the matrix use your selected target. Each cell's own label is automatically rendered in black or white for readability.
- To import your own palette, paste 2–12 distinct hex colors (for example, `#fff, #345, #f42`) into **Import a palette**, then choose **Replace palette**. The first two colors become the preview pair; an invalid list leaves the current palette unchanged.
- You can add colors up to 12 per session. Download your CSS before switching presets or closing the page.

## Contributing

If a contrast result looks wrong, include the two hex colors and the intended text size in your report. Improvements to keyboard navigation and palette imports are welcome too.

Check the [open issues](https://github.com/Santosh0607/palette-contrast/issues?q=is%3Aissue+is%3Aopen) and [open pull requests](https://github.com/Santosh0607/palette-contrast/pulls) before starting. For a new problem, [open an issue with steps to reproduce](https://github.com/Santosh0607/palette-contrast/issues/new).

## Development

- `contrast.js` contains the calculation logic. `app.js` connects it to `index.html` and `style.css`.
- With Node.js 22 or newer, run `node --test contrast.test.js`.
- With Chrome installed, run `node scripts/browser-check.js`. Set `CHROME_BIN` if the executable is not named `google-chrome`.

[MIT license](LICENSE)
