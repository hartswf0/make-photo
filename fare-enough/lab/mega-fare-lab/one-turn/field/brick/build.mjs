import {shape} from './grid.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {parts}=JSON.parse(fs.readFileSync('../../ldraw/partmap.json'))
const I='1 0 0 0 1 0 0 0 1',Z='0 0 -1 0 1 0 1 0 0'
const plates=[[16,6,3027],[12,6,3028],[8,4,3035],[12,2,2445],[10,2,3832],[8,2,3034],[6,2,3795],[3,2,3021],[2,2,3022],[12,1,60479],[10,1,4477],[8,1,3460],[6,1,3666],[4,1,3710],[3,1,3623],[2,1,'3023b'],[1,1,3024]]
const tiles=[[4,2,87079],[3,2,26603],[8,1,4162],[6,1,6636],[4,1,2431],[3,1,63864],[2,1,'3069b'],[1,1,'3070b']]
const bricks=[[10,2,3006],[3,2,3002],[10,1,6111],[8,1,3008],[6,1,3009],[4,1,3010],[3,1,3622],[2,1,3004],[1,1,3005]]
const fill=(boxes)=>{let cells=[];for(let [x,y,b,l] of boxes)for(let i=x-b/2+4;i<x+b/2;i+=8)for(let j=y-l/2+4;j<y+l/2;j+=8)cells.push([i/8,j/8]);return cells}
function build(rim,base){
 const g=shape({rim}),bed=[]
 for(let x=-24.5;x<25;x++)for(let y=-24.5;y<25;y++)if(Math.abs(x)>2||Math.abs(y-19)>2)bed.push([x,y])
 let names=[],sections=[],bill={},summary={}
 const bedCells=()=>{let result=[];for(let x=-24;x<=24;x++)for(let y=-24;y<=24;y++)if(Math.hypot(x,y)>=rim)result.push([x,y]);return result}
 function group(name,z,cells,layers){
  let groups=new Map(),prev=new Map(),records=[]
  const find=a=>{while(groups.get(a)!==a)a=groups.get(a);return a}
  for(let [layer,[lib,color]] of layers.entries()){
   if(name==="wall"&&layer===16)cells=bedCells();
   if(name==='cup'&&layer===3)cells=cells.filter(([x,y])=>Math.abs(x)>5||Math.abs(y-16)>8)
   let stock=new Set(cells.map(([x,y])=>x+':'+y)),used=new Map()
   let order=[...cells].sort(([x,y],[i,j])=>layer%2?(x-i||y-j):(y-j||x-i))
   if(layer%4>=2)order.reverse()
   const d=layer%4>=2?-1:1
   z+=lib===bricks?3:1
   for(let [x,y] of order)if(stock.has(x+':'+y)){
    let ok=false
    for(let [a,b,n] of lib){
     for(let k of [layer%2,1-layer%2]){
      let w=k?b:a,h=k?a:b,keys=[]
      for(let i=0;i<w;i++)for(let j=0;j<h;j++)keys.push((x+d*i)+':'+(y+d*j))
      if(!keys.every(key=>stock.has(key)))continue
      let id=records.length;groups.set(id,id)
      for(let key of keys){
       if(prev.has(key))groups.set(find(prev.get(key)),find(id))
       used.set(key,id);stock.delete(key)
      }
      let X=x+d*(w-1)/2,Y=y+d*(h-1)/2
      let c=typeof color==='function'?color(X,Y):color
      assert(parts[n+'.dat'])
      records.push('1 '+c+' '+20*X+' '+(-8*z)+' '+(-20*Y)+' '+(k?Z:I)+' '+n+'.dat')
      let tag=[name,n+'.dat',c].join(',');bill[tag]=(bill[tag]||0)+1
      ok=true;break
     }
     if(ok)break
    }
    assert(ok)
   }
   assert(!stock.size);prev=used;records.push('0 STEP')
  }
  let islands=new Set([...groups.keys()].map(find))
  summary[name]={parts:groups.size,components:islands.size}
  names.push('1 16 0 0 0 '+I+' '+name+'.ldr')
  sections.push('0 FILE '+name+'.ldr','0 '+name,'0 Name: '+name+'.ldr','0 Author: One Turn',...records)
 }
 group('bed',-3,bed,[[plates,72],[plates,72],[tiles,(x,y)=>Math.abs(x)<5&&Math.abs(y-19)<4?4:71]])
 group('wheel',.125,fill(g.rotor),[[plates,1],[plates,1],[plates,1],[tiles,(x,y)=>Math.hypot(x,y)>16?14:(x>=0&&x<=5&&y>1?15:1)]])
 group('wall',4.5625,fill(g.wall),Array.from({length:20},(_,i)=>[bricks,i===19||!i?1:47]))
 const pan=[]
 for(let i=-5.5;i<6;i++)for(let j=7.5;j<25;j++)pan.push([i,j])
 if(base==='rotor')group('cup',-28,pan,[[plates,72],[plates,72],[tiles,15],...Array.from({length:7},()=>[bricks,4]),[plates,4]])
 for(let {components} of Object.values(summary))assert.equal(components,1)
 console.log(base,summary)
 fs.writeFileSync(base+'.mpd',['0 FILE '+base+'.ldr','0 Inclined wheel study','0 Name: '+base+'.ldr','0 Author: One Turn',...names,...sections,'0 NOFILE',''].join('\n'))
 fs.writeFileSync(base+'.csv','module,part,colour,count\n'+Object.entries(bill).map(([k,n])=>k+','+n).join('\n')+'\n')
 fs.writeFileSync(base+'-audit.json',JSON.stringify(summary))
}
build(21,'rotor');build(22,'wide')
