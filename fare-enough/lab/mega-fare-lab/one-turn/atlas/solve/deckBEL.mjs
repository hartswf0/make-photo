// Probe the deck up to and including the highest original deck-manifold and replay samples.
import {simulate} from './flat.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const trial of ['L','E','B']){
 const input=JSON.parse(readFileSync('flat'+trial+'.json'))
 const replay=JSON.parse(readFileSync('report.json')).results.find(v=>v.code===trial)
 const cycles=Math.ceil((Math.max(input.audit['bin floor'].at,replay.sampledDeck.seconds)+.1)/input.settings.T)
 const probeDeck={mm:0}
 const {settings,audit,loadCase,fault}=simulate({...input.settings,cycles,probeDeck})
 writeFileSync('deck'+trial+'.json',JSON.stringify({trial,settings,probeDeck,contact:audit['bin floor'],loadCase,fault},null,2))
 console.log(trial,probeDeck,audit['bin floor'])
}
