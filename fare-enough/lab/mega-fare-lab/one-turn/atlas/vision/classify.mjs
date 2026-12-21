// Blendshape coefficients describe visible geometry. They are not calibrated
// probabilities and do not establish how the participant feels.
const clamp = x=>Math.min(1,Math.max(0,Number.isFinite(x)?x:0))
export function describe(values) {
  const val = k=>clamp(values[k])
  const both = k=>(val(k+'Left')+val(k+'Right'))*.5
  const smile=both('mouthSmile')
  const brow=.42*val('browInnerUp')+.58*both('browOuterUp')
  const wide=Math.max(brow,both('eyeWide'))
  const jaw=val('jawOpen')
  const options=[
    ['Smile',smile,.42],['Raised brows',brow,.48],['Mouth open',jaw,.34],
    ['Eyes closed',both('eyeBlink'),.68],['Pursed lips',val('mouthPucker'),.54],
    ['Brows lowered',both('browDown'),.46],['Wide eyes',both('eyeWide'),.50]
  ].filter(([,v,min])=>v>=min).sort((a,b)=>b[1]-a[1])
  if(wide>.50&&jaw>.37&&smile<.48) return ['Mouth open + brows or eyes raised',Math.sqrt(jaw*wide)]
  return options[0]?.slice(0,2)??['Rest',0]
}
export function createReader(){
  let candidate='',since=0,last=-1,count=0,armed=true
  return ({faces=0,values},now)=>{
    if(faces!==1||!values){
      candidate='';count=0
      return {label:faces>1?'Multiple faces':faces===1?'Adjust view':'No face',
        confidence:0,action:false,ready:false,status:'waiting',detected:false,faces}
    }
    const [label,confidence]=describe(values)
    if(candidate!==label||now-last>650||now<=last){
      candidate=label;since=now;count=0
    }
    last=now
    count++
    const rest=label==='Rest'
    const ready= count>=3 && now-since>=(rest?350:500)
    if(ready&&rest) armed=true
    const action=ready&&!rest&&armed
    if(action) armed=false
    return {label,confidence,ready,action,detected:true,faces:1,
      status:rest?'rest':ready?'held':'tracking'}
  }
}
