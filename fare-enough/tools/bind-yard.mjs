// Run after a change in Up Back. Reuse its scenery builders without starting its renderer,
// network client, sound, control bindings or a second animation loop.
import {readFileSync,writeFileSync} from 'node:fs'
const root=new URL('../',import.meta.url)
const src=readFileSync(new URL('../up-back/up-back.js',root),'utf8')
function between(a,b){let start=src.indexOf(a),end=src.indexOf(b,start); if(start<0||end<0)throw Error(a);return src.slice(start,end)}
writeFileSync(new URL('yard.js',root),[
'// Generated with tools/bind-yard.mjs from ../up-back/up-back.js. Rebuild at the source.',
'export function buildYard(scene){',
between('  const T = THREE,','  /* ---------- the day:'),
between('  /* ---------- the ground:', '  /* ---------- physics (Rapier)'),
'  return { heightAt, SOLID, TREES, DYNQ, BRK, vette, mower, denali, air, TRK, EX, pushLeaves, leafStep }',
'}'].join('\n'))
