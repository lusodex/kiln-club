<svg viewBox="0 0 140 140" class="stamp" aria-label="Kiln Club, Portland Oregon" role="img">
  <defs>
    <path id="north" d="M 18 73 A52 52 0 0 1 122 73" />
    <path id="south" d="M 9 67 A61 61 0 0 0 131 67" />
  </defs>
  <path
    fill="#f4d383"
    d={Array.from({ length: 48 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 48,
        r = i % 2 ? 64.3 : 69;
      return (i === 0 ? 'M' : 'L') + (70 + Math.cos(a) * r) + ' ' + (70 + Math.sin(a) * r);
    }).join(' ') + 'Z'}
  />
  <g fill="currentColor" font-size="12" font-weight="800" letter-spacing="2.4">
    <text><textPath href="#north" startOffset="50%" text-anchor="middle">KILN CLUB</textPath></text>
    <text font-size="10.8" letter-spacing="1.7">
      <textPath href="#south" startOffset="50%" text-anchor="middle">PORTLAND, OR</textPath>
    </text>
    <path d="M16 60l1.8 5L23 67l-5.2 2L16 74l-2-5-5-2 5-2zm108 0 1.8 5 5.2 2-5.2 2-1.8 5-2-5-5-2 5-2z" />
  </g>
  <g fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">
    <path
      d="M55 41c6-3 25-4 31-1-7 10-1 17 6 23 14 12 10 29-6 37-9 3-23 4-32 0-16-9-19-25-4-37 7-7 12-14 5-22z"
    />
    <path d="M57 44q13 3 27-1M58 53q11 3 24 0M46 67q25 5 48-1M43 85q26 6 55-1M51 96q16 3 41-1" />
    <path d="M50 80l5-6 8 8 8-8 7 7 8-8 6 5M39 44l2 4 5 2-5 1-1 6-2-6-4-1 4-2zM102 48v10m-5-5h10" />
  </g>
</svg>
