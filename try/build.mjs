import {cp,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const dir=fileURLToPath(new URL('.',import.meta.url))
const out=resolve(process.argv[2]??'output/try-demo')
await mkdir(out,{recursive:true})
await Promise.all([
  cp(join(dir,'index.html'),join(out,'index.html')),
  cp(join(dir,'styles.css'),join(out,'styles.css')),
  cp(join(dir,'../explainer/LICENSE'),join(out,'explainer-license.txt')),
  build({
    entryPoints:[join(dir,'demo.mjs')],
    outfile:join(out,'demo.js'),
    bundle:true,
    format:'esm',
    platform:'browser',
    target:'es2022',
    minify:true
  })
])
