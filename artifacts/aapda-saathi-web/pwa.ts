import type { Plugin, ResolvedConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Browser-only PWA support. No mobile framework, native runtime or external service. */
export function saathiPwa(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'saathi-browser-offline',
    configResolved(resolved) { config = resolved; },
    transformIndexHtml() {
      const base = config.base;
      const development = config.command === 'serve';
      return [
        { tag: 'link', attrs: { rel: 'manifest', href: `${base}manifest.webmanifest` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', href: `${base}icon.png` }, injectTo: 'head' },
        {
          tag: 'script', attrs: { type: 'module' }, injectTo: 'body',
          children: `
if ('serviceWorker' in navigator) {
  // Remove the previous Expo shell if this origin has ever loaded it.
  navigator.serviceWorker.getRegistrations().then(async registrations => {
    for (const registration of registrations) {
      const url = registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL;
      if (url && new URL(url).pathname.endsWith('/sw.js')) await registration.unregister();
      ${development ? "if (url && new URL(url).pathname.endsWith('/saathi-web-sw.js')) await registration.unregister();" : ''}
    }
    ${development ? '' : `await navigator.serviceWorker.register(${JSON.stringify(`${base}saathi-web-sw.js`)}, { scope: ${JSON.stringify(base)} });`}
  }).catch(error => console.warn('Offline setup unavailable:', error.name));
}
`,
        },
      ];
    },
    generateBundle(_options, bundle) {
      const version = createHash('sha256').update(Object.keys(bundle).sort().join('|')).digest('hex').slice(0, 12);
      const urls = [
        config.base,
        ...Object.keys(bundle).filter(file => !file.endsWith('.map')).map(file => `${config.base}${file}`),
        `${config.base}icon.png`,
        `${config.base}manifest.webmanifest`,
        `${config.base}fonts/NotoNaskhArabic-Regular.ttf`,
        `${config.base}fonts/NotoNaskhArabic-Bold.ttf`,
      ];
      const worker = readFileSync(new URL('./pwa-worker.js', import.meta.url), 'utf8');
      this.emitFile({
        type: 'asset', fileName: 'saathi-web-sw.js',
        source: `const VERSION=${JSON.stringify(version)};\nconst SHELL=${JSON.stringify(urls)};\n${worker}`,
      });
    },
  };
}
