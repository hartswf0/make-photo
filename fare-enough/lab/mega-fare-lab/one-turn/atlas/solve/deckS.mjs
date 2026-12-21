// Independent high-frequency deck check through the known worst interval of S.
import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const probeDeck={mm:0}
const {settings,audit,loadCase,fault}=simulate({n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:5,T:5,hz:480,slowGate:true,it:16,sub:3,freq:1500,probeDeck})
writeFileSync('deckS.json',JSON.stringify({trial:'S',settings,probeDeck,contact:audit['bin floor'],loadCase,fault},null,2))
console.log('S',probeDeck,audit['bin floor'])
