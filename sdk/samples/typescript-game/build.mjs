// Bundles src/ into dist/, which any static file server can host.
import { build } from 'esbuild'
import { cp, mkdir } from 'node:fs/promises'

await mkdir('dist', { recursive: true })
await build({ entryPoints: ['src/main.ts'], outfile: 'dist/main.js', bundle: true, format: 'esm', target: 'es2022', minify: true })
for (const file of ['index.html', 'style.css']) await cp(file, 'dist/' + file)
console.log('Built dist/')
