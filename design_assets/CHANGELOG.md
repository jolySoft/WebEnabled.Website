# Changes to the design hand-off

## 4 December 2026: new home banner

The large banner on the home screen has been replaced. The old one was 80 columns by 8 rows of Unicode block characters, showing the name knocked out of an orange bar. The new one is line art in plain keyboard characters, 69 columns by 5 rows, set in bold. The one-row wordmark and the plain three-row version are unchanged.

If the site has not been built yet, nothing special is needed: the files below already describe the new banner.

If the site has already been built from the earlier hand-off, replace the banner as follows. Swap the banner text for the new contents of `logo/banner.txt`, loaded as a raw string. Set it in bold (`--banner-font-weight: 700`); the font size and line height are unchanged at 15 px on 19 px. Remove any rule that constrained the banner to a whole-pixel character cell or a particular font size, and any comment about block characters or hairline seams, since neither applies now. If the favicon or share image was made from `logo/banner.svg`, regenerate it from the new file. The 860 px breakpoint and everything else about the home screen stay as they were.

Files changed: `logo/banner.txt`, `logo/banner.svg`, `logo/README.md`, `SPEC.md` (sections 2, 8 and 10), `tokens/tokens.css`, `tokens/tokens.json`, `reference/html/home.html`, `reference/png/home.png`, `README.md`.
