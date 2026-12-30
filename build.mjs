import {build, transform} from 'esbuild-wasm';
import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, writeFile, rm} from 'node:fs/promises';
import {extname, basename} from 'node:path';

const local = path => new URL(path, import.meta.url);
const source = name => readFile(local('dist/' + name), 'utf8');
const output = name => local('build/' + name);

// Keep the static source directory editable. Only publish generated files.
await rm(output(''), {recursive:true, force:true});
await mkdir(output('assets/'), {recursive:true});
await mkdir(output('vendor/pdf/'), {recursive:true});
for (const [from, to] of [
  ['node_modules/@fontsource-variable/dm-sans/LICENSE', 'vendor/DM-Sans-LICENSE.txt'],
  ['dist/assets/Newsreader-LICENSE.txt', 'vendor/Newsreader-LICENSE.txt'],
  ['node_modules/pdfjs-dist/build/pdf.min.mjs', 'vendor/pdf/pdf.mjs'],
  ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'vendor/pdf/pdf.worker.mjs'],
  ['node_modules/pdfjs-dist/LICENSE', 'vendor/pdf/LICENSE'],
  ['node_modules/pdfjs-dist/cmaps/', 'vendor/pdf/cmaps/'],
  ['node_modules/pdfjs-dist/standard_fonts/', 'vendor/pdf/standard_fonts/'],
  ['node_modules/fflate/esm/browser.js', 'vendor/fflate.mjs'],
  ['node_modules/fflate/LICENSE', 'vendor/fflate-LICENSE']
]) {
  await cp(local(from), output(to), {recursive:true});
}

// Only files with content-specific names receive immutable cache headers.
let html = await source('index.html');
let css = await source('style.css');
for (const name of ['sans.woff2', 'newsreader.woff2', 'crossing-480.webp', 'crossing-768.webp', 'crossing-1200.webp']) {
  const path = name === 'sans.woff2'
    ? 'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'
    : 'dist/assets/' + name;
  const data = await readFile(local(path));
  const id = createHash('sha256').update(data).digest('hex').slice(0,16);
  const ext = extname(name);
  const asset = 'assets/' + basename(name,ext) + '-' + id + ext;
  await writeFile(output(asset),data);
  html = html.replaceAll('assets/'+name,asset);
  css = css.replaceAll('assets/'+name,asset);
}

// Embed tiny assets and the startup code, so rendering and input don't
// require separate stylesheet, logo or module round trips.
const logo = await readFile(local('dist/bridge.svg'));
const italic = await readFile(local('dist/assets/newsreader-italic.woff2'));
html = html.replaceAll('./bridge.svg', 'data:image/svg+xml;base64,'+logo.toString('base64'));
css = css.replace('./assets/newsreader-italic.woff2', 'data:font/woff2;base64,'+italic.toString('base64'));
const styles = await transform(css, {loader:'css', minify:true, target:['safari15','chrome96']});
const app = await build({
  entryPoints:['dist/app.mjs'], bundle:true, format:'esm', minify:true, write:false,
  target:'es2020', external:['./vendor/*']
});
html = html.replace('<link rel="stylesheet" href="./style.css">', () => '<style>'+styles.code+'</style>')
  .replace('<script type="module" src="./app.mjs"></script>', () => '<script type="module">'+app.outputFiles[0].text+'</script>');
await writeFile(output('index.html'),html);
console.log('Built SkillBridge in build/ with local fonts and on-demand résumé readers.');
