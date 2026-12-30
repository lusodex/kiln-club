import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import sharp from 'sharp';
const dir = '.cache/frames';
const scenes = JSON.parse(readFileSync(dir + '/scenes.json', 'utf8'));
const asset = (file, mime = 'image/png') =>
  'data:' + mime + ';base64,' + readFileSync(file).toString('base64');
const font = asset(
  'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  'font/woff2'
);
const browser = await chromium.launch({ channel: process.env.KILN_BROWSER || 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1504, height: 1024 } });
try {
  for (const [i, scene] of scenes.entries()) {
    const { parts, clip, caption } = scene;
    const labels =
      clip === 2
        ? ['Guest chat', 'Shared staff inbox']
        : i === 4
          ? ['Staff confirmation', 'Guest view']
          : ['Guest A', 'Guest B'];
    const layout =
      clip === 1
        ? [
            [464, 548],
            [1040, 548]
          ]
        : [
            [266, 467],
            [1000, 944]
          ];
    let markup = '';
    for (const [index, p] of parts.entries()) {
      const [center, w] = layout[index];
      const width = clip === 1 ? p.width : w;
      const scale = width / p.width;
      const left = center - width / 2,
        top = 487 - (p.height * scale) / 2;
      if (p.pointer)
        scene.xy = [Math.round(left + p.pointer[0] * scale), Math.round(top + p.pointer[1] * scale)];
      markup += `<div class="label" style="left:${center}px;top:${clip === 1 ? 30 : 91}px">${labels[index]}</div>
     <img class="capture" style="left:${left}px;top:${top}px;width:${width}px" src="${asset(p.file)}"/>`;
    }
    await page.setContent(`<!DOCTYPE html><html><head><style>
    @font-face{font-family:DM;src:url('${font}')}
    body{margin:0;background:#eae1d5;color:#38281f;font:500 24px DM}
    .label{position:absolute;text-align:center;transform:translate(-50%,-50%);color:#894128;letter-spacing:2.5px;font-weight:780;font-size:17px;text-transform:uppercase}
    .capture{position:absolute;border-radius:23px;box-shadow:0 6px 22px #3b231114}
    footer{display:flex;align-items:center;gap:25px;padding:0 53px;position:absolute;bottom:0;left:0;right:0;height:86px;background:#30271f;color:#fff9eb}
    strong{color:#f5d387;font-size:17px;letter-spacing:2px;text-transform:uppercase;border-right:1px solid #8c7767;padding-right:25px}
    b{position:absolute;right:42px;bottom:27px;color:#f2e5d6;font-size:22px}
   </style></head><body>${markup}
   <footer><strong>${clip === 1 ? '01 &nbsp; Booking' : '02 &nbsp; Inbox'}</strong>${caption}<b>Kiln Club</b></footer></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: dir + '/view-' + i + '.png' });
  }
} finally {
  await browser.close();
}
for (const [n, name] of [
  [2, 'final-seat'],
  [9, 'assistant'],
  [12, 'handoff']
])
  copyFileSync(dir + '/view-' + n + '.png', 'portfolio/' + name + '.png');

// Animate the pointer over the actual click positions captured by Playwright.
await sharp(
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="70" viewBox="0 0 64 70">
<circle cx="25" cy="25" r="22" fill="#ffbc40" fill-opacity=".36" stroke="#f4ab37" stroke-width="2"/>
<path d="M24 24L54 47 41 48 49 62 41 66 34 51 24 60Z" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" fill="#2e251e"/></svg>`)
)
  .png()
  .toFile(dir + '/pointer.png');
function encode(frames, name) {
  let at = 0;
  const paths = ['150', '300'];
  const lines = ['ffconcat version 1.0'];
  for (const frame of frames) {
    lines.push('file view-' + scenes.indexOf(frame) + '.png', 'duration ' + frame.seconds);
    for (let axis = 0; axis < 2; axis++) {
      const from = Number(frames[frames.indexOf(frame) - 1]?.xy[axis] ?? (axis === 0 ? 150 : 300));
      const distance = frame.xy[axis] - from;
      const elapsed = `clip((t-${at.toFixed(2)}-0.22)/0.68,0,1)`;
      paths[axis] += `+(${distance})*(1-cos(PI*${elapsed}))/2`;
    }
    at += frame.seconds;
  }
  lines.push('file view-' + scenes.indexOf(frames.at(-1)) + '.png');
  writeFileSync(dir + '/shots.txt', lines.join('\n'));
  execFileSync(
    ffmpeg.path,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      dir + '/shots.txt',
      '-i',
      dir + '/pointer.png',
      '-filter_complex',
      `[0:v]fps=20[bg];[bg][1:v]overlay=x='${paths[0]}-24':y='${paths[1]}-24':format=auto,format=yuv420p`,
      '-t',
      at.toFixed(2),
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-preset',
      'veryfast',
      '-threads',
      '3',
      '-movflags',
      '+faststart',
      'portfolio/' + name + '.mp4'
    ],
    { stdio: 'inherit' }
  );
  console.log(name, at.toFixed(1) + ' seconds');
}
encode(
  scenes.filter((s) => s.clip === 1),
  'booking'
);
encode(
  scenes.filter((s) => s.clip === 2),
  'inbox'
);
writeFileSync(
  dir + '/videos.txt',
  "file '../../portfolio/booking.mp4'\nfile '../../portfolio/inbox.mp4'"
);
execFileSync(
  ffmpeg.path,
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + '/videos.txt',
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    'portfolio/kiln-club.mp4'
  ],
  { stdio: 'inherit' }
);
