# The Web3nabled logo in text

The business card logo is the word Web3nabled knocked out of an orange bar, followed by a prompt, `>_`. The site draws it in three ways.

## Banner: `banner.txt`

Line art in plain 7-bit keyboard characters, 69 columns by 5 rows: the name, then the prompt arrow, then the cursor drawn as a small box sitting on the same baseline as the letters. It is printed once, at the top of the `home` output, at viewport widths above 860 px.

Render it as one element with `white-space: pre`, in bold, in the accent colour, at the body size of 15 px on a 19 px line (621 × 95 px), with `role="img"` and `aria-label="Web3nabled"`. Use the text exactly as it is in the file. Every space matters, including the leading spaces on rows two to five, so do not trim, re-indent or let a formatter touch it. In JavaScript, load it as a raw string or use `String.raw`, because the art contains backslashes and backticks.

Because it uses only keyboard characters, it holds together in any monospace font and at any size.

`banner.svg` is the same drawing as vector outlines taken from the bold font. Use it wherever live text is not an option: the favicon, the social share image, a README.

## Inline wordmark

One row of ordinary text: ` Web3nabled ` in bold with an accent background and ground-coloured text, one space of padding either side, then `>_` in bold accent with a gap of 0.4 ch before it. It appears in the phone top bar on tab 1. Markup, with token names from `tokens/tokens.css`:

```html
<span class="wordmark">
  <span style="background: var(--color-accent); color: var(--color-on-accent)">&nbsp;Web3nabled&nbsp;</span><span style="color: var(--color-accent); margin-left: 0.4ch">&gt;_</span>
</span>
```

## Plain: `plain.txt`

Three rows of 7-bit ASCII for places with no styling: an HTML comment at the top of each page, a `console.log` greeting, a plain-text CV.

## Spelling

The name is written Web3nabled, with a capital W and a 3 standing in for the first e. Use that spelling wherever the name appears as the logo or brand; in body copy and metadata either follow Jol's copy or ask.
