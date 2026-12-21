// Independent high-frequency deck check through the known worst interval of A.
import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const probeDeck={mm:0}
const {settings,audit,loadCase,fault}=simulate({n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:33,T:2,hz:480,slowGate:true,it:12,sub:2,freq:1200,probeDeck})
writeFileSync('deckA.json',JSON.stringify({trial:'A',settings,probeDeck,contact:audit['bin floor'],loadCase,fault},null,2))
console.log('A',probeDeck,audit['bin floor'])
