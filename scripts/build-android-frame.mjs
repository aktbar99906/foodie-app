// Wraps the web app in an Android phone frame for review.
//   node scripts/build-android-frame.mjs          -> web-android/index.html (frame) + app.html
//     (single-file build for a Claude artifact; run `npm run build:web-single` first)
//   node scripts/build-android-frame.mjs netlify  -> dist/phone/index.html, framing the app at "/"
//     (run after `expo export -p web`; the frame is then at <site>/phone/)
import fs from 'node:fs';

const version = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo.version;
const frame = (src) =>
  fs.readFileSync('android-frame/index.html', 'utf8').replaceAll('__VERSION__', version).replaceAll('__APP_SRC__', src);

if (process.argv[2] === 'netlify') {
  fs.mkdirSync('dist/phone', { recursive: true });
  fs.writeFileSync('dist/phone/index.html', frame('/'));
  console.log(`wrote dist/phone/index.html (v${version})`);
} else {
  fs.mkdirSync('web-android', { recursive: true });
  fs.copyFileSync('web-single/index.html', 'web-android/app.html');
  fs.writeFileSync('web-android/index.html', frame('app.html'));
  console.log(`wrote web-android/ (v${version})`);
}
