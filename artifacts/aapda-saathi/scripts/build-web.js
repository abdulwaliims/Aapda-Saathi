// Export the web app and precache every route, script, image and bundled font.
// Kept separate so web readiness can be verified without building native bundles.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const base = (process.env.BASE_PATH || '/').replace(/\/+$/, '');
const child = spawn('pnpm', ['exec', 'expo', 'export', '--platform', 'web', '--output-dir', 'web-build'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});
child.once('error', (error) => { console.error(error.message); process.exit(1); });
child.once('exit', (code) => {
  if (code !== 0) process.exit(code || 1);
  const webRoot = path.join(root, 'web-build');
  const collect = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? collect(full) : [full];
  });
  const urls = collect(webRoot)
    .filter((file) => !file.endsWith('.map') && path.basename(file) !== 'sw.js')
    .map((file) => `${base}/${path.relative(webRoot, file).split(path.sep).join('/')}`);
  const swPath = path.join(webRoot, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8');
  fs.writeFileSync(swPath,
    `self.__SAATHI_VERSION__=${JSON.stringify(Date.now().toString())};\nself.__SAATHI_ASSETS__=${JSON.stringify([`${base}/`, ...urls])};\n${sw}`);
  console.log(`Web app exported with ${urls.length} offline assets.`);
});
