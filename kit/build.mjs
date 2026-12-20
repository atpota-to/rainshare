// Bundles Rainshare's kit (../core/kit.js) into one file another site can copy in:
// kit/rainshare-kit.js. `npm run build:kit`. Vite, which builds the site, does the bundling.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));
await build({
  configFile: false, logLevel: 'warn', publicDir: false,
  // (The site's address is rainshare.dev in the kit, whatever this machine's environment says.)
  define: { __RAINSHARE_SITE__: JSON.stringify('https://rainshare.dev') },
  build: {
    outDir: here('.'), emptyOutDir: false, minify: false, target: 'es2022', copyPublicDir: false,
    lib: { entry: here('../core/kit.js'), formats: ['es'], fileName: () => 'rainshare-kit.js' }
  }
});
console.log('kit: wrote kit/rainshare-kit.js');
