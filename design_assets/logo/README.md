# The Web3nabled logo in text

The business card logo is the word Web3nabled knocked out of an orange bar, followed by a prompt, `>_`. In terminal terms that is inverse-video text followed by a prompt and cursor, which is how the site draws it. There are three versions.

## Banner: `banner.txt`

Eighty columns by eight rows, drawn with Unicode block elements (U+2580 to U+259F). It is printed once, at the top of the `home` output, at viewport widths above 860 px. Render it as one element with `white-space: pre`, in the accent colour, with `role="img"` and `aria-label="Web3nabled"`.

The block characters only join into solid shapes when each character cell is a whole number of pixels. In JetBrains Mono NL a cell is 0.6 em wide and the blocks are 1.32 em tall, so use a font size that is a multiple of 5 px and a line height that is a whole number of pixels just under 1.32 times the font size. The tested pairs are 15 px on 19 px (720 × 152 px, used on the home screen), 20 px on 26 px, and 10 px on 13 px. Other sizes show hairline seams.

`banner.svg` is the same bitmap as vector rectangles. Use it wherever the font cannot be guaranteed: the favicon, the social share image, a README.

## Inline wordmark

One row of ordinary text: ` Web3nabled ` in bold with an accent background and ground-coloured text, one space of padding either side, then `>_` in bold accent with a gap of 0.4 ch before it. It appears in the phone top bar on tab 1. Markup, with token names from `tokens/tokens.css`:

```html
<span class="wordmark">
  <span style="background: var(--color-accent); color: var(--color-on-accent)">&nbsp;Web3nabled&nbsp;</span><span style="color: var(--color-accent); margin-left: 0.4ch">&gt;_</span>
</span>
```

## Plain: `plain.txt`

Three rows of 7-bit ASCII for places with no styling and no guarantee of Unicode: an HTML comment at the top of each page, a `console.log` greeting, a plain-text CV.

## Spelling

The name is written Web3nabled, with a capital W and a 3 standing in for the first e. Use that spelling wherever the name appears as the logo or brand; in body copy and metadata either follow Jol's copy or ask.
