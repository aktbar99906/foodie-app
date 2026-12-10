// Wraps the single-file web build in an Android phone frame for review as a
// Claude artifact. Run `npm run build:web-single` first.
// Output: web-android/index.html (the frame) + web-android/app.html (the app).
import fs from 'node:fs';

const version = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo.version;
fs.mkdirSync('web-android', { recursive: true });
fs.copyFileSync('web-single/index.html', 'web-android/app.html');
const frame = fs.readFileSync('android-frame/index.html', 'utf8').replaceAll('__VERSION__', version);
fs.writeFileSync('web-android/index.html', frame);
console.log(`wrote web-android/ (v${version})`);
