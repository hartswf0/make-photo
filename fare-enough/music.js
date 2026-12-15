// Notes are timed in the same pauseable clock as the car.
export function music(s,audio,sim,feedback){
 const $=id=>document.getElementById(id)
 s.lit=Array(8).fill(0)
 let timbre='Keys',mode='off',phrase=[],from=0
 const keys=[],steps=[]
 const paint=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function sound(i,tone,gain){
  audio.note(i,tone,gain)
  s.lit[i]=s.t+.24;keys[i].classList.add('on')
 }
 function tap(i){
  if(!s.jam||i==null)return
  if(mode==='armed'){mode='tap';from=s.t}
  if(mode==='tap'&&s.t-from<4){
   phrase.push({i,timbre,next:s.t+4})
   steps[Math.floor(4*(s.t-from))].classList.add('note')
  }
  sim.action('note');sound(i,timbre,1);feedback(9)
 }
 for(let i=0;i<8;i++){
  const b=document.createElement('button')
  b.textContent=['G','A','B','D','E','G′','A′','B′'][i]
  b.title='Note '+(i+1)
  b.onpointerdown=e=>{e.preventDefault();tap(i)}
  b.onclick=e=>{if(!e.detail)tap(i)}
  $('keys').append(b);keys.push(b)
 }
 for(let i=0;i<16;i++){const el=document.createElement('i');steps.push(el);$('steps').append(el)}
 $('timbre').onclick=()=>{
  timbre=({Keys:'Organ',Organ:'Bass',Bass:'Keys'})[timbre]
  $('timbre').textContent=timbre;sound(0,timbre,.6)
 }
 function clear(){
  mode='off';phrase=[];steps.forEach(el=>el.className='')
  paint($('loop'),'Loop')
 }
 $('erase').onclick=clear
 $('loop').onclick=()=>{
  if(mode==='off'){mode='armed';paint($('loop'),'Play a note')}
  else if(mode==='stop'){
   mode='play'
   for(const n of phrase)if(n.next<s.t)n.next+=4*Math.ceil((s.t-n.next)/4)
  }else if(mode==='play'){mode='stop';paint($('loop'),'Play loop');steps.forEach(el=>el.classList.remove('head'))}
  else clear()
 }
 function tick(){
  if(mode==='tap'&&s.t-from>=4){
   mode='play'
   sim.note('music','Four-second loop',{notes:phrase.map(n=>[+(n.next-4-from).toFixed(2),n.i,n.timbre])})
  }
  if(mode==='play')for(const n of phrase)if(s.t>=n.next){
   if(s.t-n.next<.35)sound(n.i,n.timbre,.75)
   n.next+=4*Math.ceil((s.t-n.next+.00001)/4)
  }
  if(!s.jam)return
  for(const [i,b] of keys.entries())if(s.lit[i]<=s.t)b.classList.remove('on')
  if(mode==='play'||mode==='tap'){
   const t=s.t-from
   paint($('loop'),mode==='play'?'Stop loop':Math.ceil(4-t)+'s')
   steps.forEach((v,i)=>v.classList.toggle('head',i===Math.floor(4*t)%16))
  }
 }
 return {tick,tap,connect(next){sim=next;s=next.s;s.lit=Array(8).fill(0)}}
}
