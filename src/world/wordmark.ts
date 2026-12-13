// The broken halo and the capitals share a centre line through the drop.
// Outlined letters keep the cut serifs and narrow bevel independent of host fonts.
export const wordmark = `
<svg class="loft-mark" viewBox="0 0 680 213" aria-hidden="true">
  <defs>
    <linearGradient id="loft-stone" x2="0" y2="1">
      <stop stop-color="var(--chalk)"/>
      <stop offset=".57" stop-color="var(--chalk)"/>
      <stop offset="1" stop-color="var(--cyan)" stop-opacity=".68"/>
    </linearGradient>
    <g id="loft-wing" fill="var(--pale-gold)">
      <path d="M329 21a38 38 0 0 0 0 74l-5-6a33 33 0 0 1 0-62Z"/>
      <path fill="none" stroke="currentColor" opacity=".65" d="M315 18a47 47 0 0 0 0 80M145 58h132"/>
      <path d="m265 58 9-3 4-6 4 6 8 3-8 3-4 6-4-6Zm-27 0 4-4 4 4-4 4Z"/>
      <path opacity=".74" d="m217 58 2-2 2 2-2 2ZM298 23l-6-8 8 6Z"/>
    </g>
  </defs>
  <g color="var(--pale-gold)">
    <use href="#loft-wing"/>
    <use href="#loft-wing" transform="translate(680) scale(-1 1)"/>
    <path d="M340 1v114" stroke="currentColor" opacity=".74"/>
    <path fill="var(--cyan)" d="M340 13l13 50-13 38-13-38Z"/>
    <path fill="var(--chalk)" d="M340 13v44l-13 6Z"/>
    <path fill="var(--obsidian)" opacity=".48" d="M340 57l13 6-13 38Z"/>
  </g>
  <g transform="translate(3 124)" fill="url(#loft-stone)" fill-rule="evenodd">
    <path d="M77 1v26C71 12 62 6 49 6 29 6 17 22 17 44s13 37 33 37c14 0 24-8 31-23l-4 22c-9 4-19 6-30 6C21 86 3 69 3 45 3 20 22 1 49 1c16 0 22 7 28 0Z"/>
    <path d="M96 11h33l-11 5v60h25l12-15-4 20H96l10-5V16Z"/>
    <path d="M205 9c22 0 38 15 38 36s-16 38-39 38c-22 0-38-15-38-36s16-38 39-38Zm-1 4c-16 0-25 13-25 31 0 20 10 35 27 35 15 0 24-13 24-31 0-20-10-35-26-35Z"/>
    <path d="M255 11h32l-10 5v37c0 16 7 24 21 24s21-9 21-25V16l-11-5h27l-10 5v36c0 21-11 31-30 31s-30-10-30-30V16Z"/>
    <path d="M346 11h32c26 0 42 12 42 34 0 23-17 36-42 36h-32l10-5V16Zm22 5v59l10 1c18 0 29-10 29-30s-10-31-30-31Z"/>
    <path d="M435 11h32l-10 5v25h36V16l-10-5h32l-10 5v60l10 5h-32l10-5V46h-36v30l10 5h-32l10-5V16Z"/>
    <path d="M530 11h53l2 17-10-12h-23v26h20l6-9v23l-6-9h-20v29h26l11-14-4 19h-55l10-5V16Z"/>
    <path d="M601 81l9-6 5-74 32 61 29-61 4 74 8 6h-30l10-6-2-48-23 53-24-48-3 43 10 6Z" transform="translate(70) scale(.88 1)"/>
  </g>
</svg>`
