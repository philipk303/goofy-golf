import esbuild from 'esbuild'; import fs from 'node:fs';
const out = 'public/build'; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/fonts', { recursive: true });
for (const [a, b] of [['lilita-one/files/lilita-one-latin-400-normal', 'lilita'], ['nunito/files/nunito-latin-700-normal', 'nunito-700'], ['nunito/files/nunito-latin-900-normal', 'nunito-900']]) fs.copyFileSync(`node_modules/@fontsource/${a}.woff2`, `${out}/fonts/${b}.woff2`);
await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16'], outfile: out + '/main.js', external: ['./fonts/*'], loader: { '.css': 'empty' }, logLevel: 'warning' });
await esbuild.build({ entryPoints: ['src/style.css'], bundle: true, minify: true, outfile: out + '/style.css', external: ['./fonts/*'], logLevel: 'warning' });
console.log('Built', (fs.statSync(out + '/main.js').size / 1024 | 0) + ' KB of goofiness');
