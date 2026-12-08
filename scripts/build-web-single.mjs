// Builds a single self-contained HTML file from `expo export -p web`
// (run with EXPO_NO_BUNDLE_SPLITTING=1) so the web app can be hosted
// at any path, e.g. as a Claude artifact.
// Usage: node scripts/build-web-single.mjs [distDir] [outFile]
import fs from 'node:fs';
import path from 'node:path';

const dist = process.argv[2] || 'dist';
const out = process.argv[3] || 'web-single/index.html';
const jsDir = path.join(dist, '_expo/static/js/web');
const jsFiles = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js'));
if (jsFiles.length !== 1) throw new Error(`expected 1 bundle, found ${jsFiles.length}; export with EXPO_NO_BUNDLE_SPLITTING=1`);
let js = fs.readFileSync(path.join(jsDir, jsFiles[0]), 'utf8');

const mime = { '.png': 'image/png', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.otf': 'font/otf' };
const seen = new Map();
js = js.replace(/"\/assets\/[^"]+"/g, (m) => {
  const rel = m.slice(2, -1);
  if (!seen.has(rel)) {
    const file = path.join(dist, rel);
    const type = mime[path.extname(file)] || 'application/octet-stream';
    seen.set(rel, `"data:${type};base64,${fs.readFileSync(file).toString('base64')}"`);
  }
  return seen.get(rel);
});
js = js.replace(/<\/script/gi, '<\\/script');

const version = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo.version;
const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
<title>Eat&amp;Meet</title>
<meta name="claude:search" content="Eat&amp;Meet web app: a restaurant rating app for food lovers with a map of rated places, food comparison games, an explore feed of foodies and routes, and a user profile. Runs in the browser on sample data, like a phone app in a narrow column." />
<style>
html,body{height:100%;margin:0}
body{overflow:hidden;background:#FFF8F1}
#root{display:flex;height:100%;flex:1}
</style>
<script>
/* expo-router reads location.pathname; the host serves this file under its own path, so start the app at "/". */
try { history.replaceState(null, '', '/'); } catch (e) {}
</script>
</head>
<body>
<noscript>You need to enable JavaScript to run this app.</noscript>
<div id="root"></div>
<!-- Eat&Meet v${version} -->
<script>
${js}
</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`wrote ${out} (${(html.length / 1e6).toFixed(2)} MB, ${seen.size} assets inlined)`);
