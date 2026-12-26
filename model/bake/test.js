import {build} from 'esbuild'
await build({entryPoints:['bake/routes.js'],platform:'node',target:'node20',format:'esm',bundle:true,external:['@napi-rs/canvas','three','three/*'],loader:{'.jpg':'empty'},outfile:'study/routes.mjs'})
await import('../study/routes.mjs')
