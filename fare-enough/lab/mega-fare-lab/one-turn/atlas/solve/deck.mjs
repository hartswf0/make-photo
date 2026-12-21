// Independent calculation of deck penetration during the initial high-load interval.
import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const rows=[]
for(const [trial,T,hz,it,freq,prepack] of [['Y1',4,360,24,1200,true],['Y5',5,360,16,3600,false],['B',2,360,24,1200,false]]){
 const probeDeck={mm:0}
 const {settings,audit,loadCase,fault}=simulate({n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:Math.ceil(5/T),T,hz,slowGate:true,it,sub:2,freq,prepack,probeDeck})
 rows.push({trial,settings,probeDeck,contact:audit['bin floor'],loadCase,fault})
 console.log(trial,probeDeck,audit['bin floor'])
 writeFileSync('deck.json',JSON.stringify(rows,null,2))
}
