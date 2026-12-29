import { cp, mkdir } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const local = p => new URL(p, root);
await mkdir(local('dist/vendor/pdf/'), { recursive: true });

await mkdir(local('dist/vendor/fonts/'), { recursive: true });

for (const [source, destination, recursive] of [
  ['@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', 'fonts/sans.woff2'],
  ['@fontsource-variable/newsreader/files/newsreader-latin-standard-normal.woff2', 'fonts/serif.woff2'],
  ['@fontsource-variable/newsreader/files/newsreader-latin-standard-italic.woff2', 'fonts/italic.woff2'],
  ['@fontsource-variable/newsreader/LICENSE', 'fonts/Newsreader-LICENSE'],
  ['@fontsource-variable/dm-sans/LICENSE', 'fonts/DM-Sans-LICENSE'],
  ['pdfjs-dist/build/pdf.min.mjs', 'pdf/pdf.mjs'],
  ['pdfjs-dist/build/pdf.worker.min.mjs', 'pdf/pdf.worker.mjs'],
  ['pdfjs-dist/LICENSE', 'pdf/LICENSE'],
  ['pdfjs-dist/cmaps/', 'pdf/cmaps/', true],
  ['pdfjs-dist/standard_fonts/', 'pdf/standard_fonts/', true],
  ['fflate/esm/browser.js', 'fflate.mjs'],
  ['fflate/LICENSE', 'fflate-LICENSE']
]) {
  await cp(local('node_modules/' + source), local('dist/vendor/' + destination), { recursive: Boolean(recursive), force: true });
}
console.log('Local fonts and résumé readers built (' + process.version + ').');
