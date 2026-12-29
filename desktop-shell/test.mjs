import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'feiyue-tests-'));try{await build({entryPoints:{'state-request.test':'features/shared/state-request.test.ts','window-position.test':'desktop-shell/window-position.test.ts','model.test':'features/shared/model.test.ts','store.test':'desktop-shell/store.test.ts','integrations.test':'features/integrations/integrations.test.ts'},outdir:dir,bundle:true,platform:'node',format:'cjs',external:['node:sqlite'],outExtension:{'.js':'.cjs'}});const r=spawnSync(process.execPath,['--test',join(dir,'state-request.test.cjs'),join(dir,'window-position.test.cjs'),join(dir,'model.test.cjs'),join(dir,'store.test.cjs'),join(dir,'integrations.test.cjs')],{stdio:'inherit'});process.exitCode=r.status??1;if(!process.exitCode){const provider=spawnSync(process.execPath,['desktop-shell/provider.test.mjs'],{stdio:'inherit'});process.exitCode=provider.status??1;}}finally{rmSync(dir,{recursive:true});}
