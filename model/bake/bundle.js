import {build} from 'esbuild'
await build({entryPoints:['bake/export.js'],platform:'node',target:'node20',format:'esm',bundle:true,external:['@napi-rs/canvas','three','three/*'],loader:{'.jpg':'empty'},outfile:'study/export.mjs'})
await import('../study/export.mjs')
