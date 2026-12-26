'use strict';
// Every cue starts from a real change in the shot. A contact has a stud
// transient plus material, followed by a separate release when the task settles.
const clicks=(()=>{
 const offsets=[0,.24591,.59141,1.13795,1.47137,1.794,2.02654,2.45295];
 const cuts={"bubble": [0.0, 0.6], "pop": [0.64, 0.187], "pin": [0.867, 0.178], "brush": [1.085, 0.35204], "stamp": [1.47704, 0.364], "snip": [1.88104, 0.418], "rattle": [2.33904, 0.462], "glass": [2.84104, 0.478], "coin": [3.35904, 0.49704], "rub": [3.89608, 0.35], "latch": [4.28608, 0.40904], "thump": [4.73513, 0.533], "splash": [5.30813, 0.887], "swish": [6.23513, 0.625], "gears": [6.90013, 0.926], "tread": [7.86613, 1.05], "puff": [8.95613, 0.524], "steam": [9.52013, 0.677], "embers": [10.23713, 1.458], "crunch": [11.73513, 1.09]};
 // Scene order. Small contact / main contact / the consequence.
 const cues=[null,
 'pin glass bubble','embers crunch swish','pin gears steam','rattle coin glass','pin pop pop',
 'pin latch rub','thump thump latch','brush brush splash','tread latch gears','bubble pop swish',
 'embers puff steam','pop pop latch','pin snip rattle','brush latch splash','pin latch glass',
 'embers steam puff','pin steam tread','pin gears puff','bubble splash swish','gears latch coin',
 'rub thump puff','tread snip latch','pop pop bubble','pin thump rub','pin snip latch',
 'swish splash bubble','puff steam glass','rattle gears splash','pin coin glass','rub latch rattle',
 'pin stamp brush','pin latch tread','pin gears latch','pin latch brush','pin latch rattle',
 'rub latch tread','brush brush glass','swish brush splash','tread latch thump','pin thump tread',
 'pop latch pin','pin gears latch','snip snip brush','swish splash thump','pin latch pop',
 'tread latch thump','latch latch tread','gears thump latch','swish splash bubble','snip snip tread',
 'rub thump latch','pin snip tread','brush stamp brush','pop latch pin','pin snip gears',
 'brush latch rub','pin glass rattle','bubble splash swish','coin rattle coin','pin latch gears'
 ].map(v=>v&&v.split(' '));
 // Moving part, axis, spacing (studs, plates or degrees), texture, gain.
 const slide={
  2:['Flare',0,2.2,'embers',.075],4:['mirror',3,6,'rub',.11],
  6:['bike',0,1.3,'tread',.12],8:['crane',0,2,'brush',.15],
  11:['ember',0,2.1,'embers',.09],13:['snips',0,1.6,'brush',.14],
  14:['Hover platform',0,2,'puff',.075],16:['Burning map',3,24,'embers',.1],
  18:['fan1',4,50,'puff',.09],19:['iris',0,1.7,'swish',.1],
  20:['crown',4,45,'pin',.17],23:['cap1',1,1.6,'rub',.08],
  25:['west',3,12,'gears',.08],27:['Glass ship',0,2.25,'puff',.1],
  28:['platform',1,4,'gears',.09],31:['s1',0,1.9,'brush',.095],
  34:['footlight',0,2.8,'rub',.11],37:['prop',0,1.6,'brush',.19],
  38:['prop',0,2.6,'swish',.12],40:['prop',0,1.6,'tread',.15],
  42:['p1',4,48,'gears',.11],43:['prop',0,2.35,'brush',.085],44:['prop',0,3,'swish',.11],46:['driver',0,2,'tread',.12],
  48:['prop',1,4,'gears',.14],49:['prop',0,1.7,'swish',.1],
  50:['prop',0,2.1,'thump',.13],51:['prop',0,1.4,'brush',.13],52:['prop',0,2,'tread',.08],55:['cue',0,1.6,'brush',.12],
  56:['prop',0,2.3,'rub',.08],57:['prop',0,2,'brush',.11]
 };
 let ctx,main,send,mute=false,room,scene=0,serial=0,ready,voices=new Set(),bank=[],reverse=new Map();
 let last={},anchor,lastX=0,epoch=0,trackTime=0;
 try{mute=localStorage.getItem('stud-sound')==='off'}catch{}
 const files=['studs.wav','foley.mp3?v=1','troupe.mp3?v=1','air.mp3?v=1','critters.mp3?v=1','answer.mp3?v=1','booth.mp3?v=relay14','pass.mp3?v=pass16','aside.mp3?v=cast17','stunt.mp3?v=stunts18','aside19.mp3?v=company19'].map(f=>fetch(f).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
 // The score only plays a short note on an intentional tap in open space.
 const lines=[[0.0,1.47],[1.57,1.7],[3.37,1.14],[4.61,1.88],[6.59,1.37],[8.06,1.66],[9.82,1.15],[11.07,1.34],[12.51,1.43],[14.04,1.39],[15.53,1.18],[16.81,1.19],[18.1,1.29],[19.49,1.45],[21.04,1.36],[22.5,1.35],[23.95,1.16],[25.21,1.33],[26.64,1.31],[28.05,1.42],[29.57,1.09],[30.76,1.31],[32.17,1.33],[33.6,1.28],[34.98,1.35],[36.43,1.22],[37.75,1.32],[39.17,1.34],[40.61,1.86],[42.57,1.13],[43.8,1.51],[45.41,1.4],[46.91,1.27],[48.28,1.35],[49.73,1.6],[51.43,1.31],[52.84,1.55],[54.49,1.39],[55.98,1.48],[57.56,1.06],[58.72,1.4],[60.22,1.27],[61.59,1.55],[63.24,1.26],[64.6,1.51],[66.21,1.21],[67.52,1.46],[69.08,1.58],[70.76,1.4],[72.26,1.43],[73.79,1.26],[75.15,0.65],[75.9,1.26],[77.26,1.26],[78.62,1.0],[79.72,1.32],[81.14,1.22],[82.46,1.4],[83.96,1.55],[85.61,1.5],[87.21,0.33],[87.64,1.59],[89.33,0.85],[90.28,1.05],[91.43,1.34],[92.87,1.36],[94.33,1.5],[95.93,0.98],[97.01,2.03],[99.14,1.2],[100.44,0.85],[101.39,1.23],[102.72,0.67],[103.49,1.92],[105.51,1.07],[106.68,0.93],[107.71,1.17],[108.98,1.25],[110.33,0.94],[111.37,0.71]];
 const replies=[[0.0,1.7518],[1.8152,1.6799],[3.5584,1.4874],[5.1091,1.7016],[6.874,1.6947],[8.6321,1.666],[10.3614,1.7449],[12.1696,1.7518],[13.9847,1.6301],[15.6781,1.5645],[17.306,1.6637],[19.033,1.5575],[20.6538,1.7292],[22.4463,1.7097],[24.2194,1.6918],[25.9745,1.5708],[27.6086,1.7889],[29.4608,1.7617],[31.2859,1.627],[32.9763,1.6141],[34.6537,1.6227],[36.3397,1.6762],[38.0792,1.7675],[39.9101,1.7597],[41.7332,1.6008],[43.3973,1.6605],[45.1212,1.5974],[46.7819,1.6606],[48.5059,1.6114],[50.1806,1.7166],[51.9605,1.6299],[53.6538,1.7674],[55.4845,1.5867],[57.1345,1.6238],[58.8217,1.7636],[60.6486,1.7026],[62.4145,1.772],[64.2499,1.4414],[65.7546,1.7009],[67.5188,1.6224],[69.2046,1.6281],[70.896,1.7701],[72.7295,1.5048],[74.2976,1.6474]],effects={"knock":[76.0083,0.2563],"bonk":[76.3279,0.6278],"creak":[77.019,0.9],"windup":[77.9824,0.8499],"squeak":[78.8956,0.2752],"scuff":[79.2341,0.69],"swipe":[79.9875,0.96],"click":[81.0108,0.1919],"tin":[81.266,0.4012],"slam":[81.7306,0.8096],"rumble":[82.6035,1.28],"gurgle":[83.9469,0.8965],"drip":[84.9067,0.35],"snap":[85.32,0.269],"ratchet":[85.6524,0.57],"unzip":[86.2857,0.69],"scratch":[87.0391,0.7835],"chink":[87.8859,0.71],"spill":[88.6593,1.26],"tools":[89.9826,0.58],"slide":[90.6259,0.4937],"fizz":[91.1829,1.21],"shutter":[92.4562,0.39],"ding":[92.9096,0.414],"clatter":[93.3869,1.2401],"roll":[94.6904,1.92],"step":[96.6737,0.3501],"stomp":[97.0871,0.8678],"run":[98.0183,1.18]};
 let space,solo,lastGesture=-1,measure=0;
 // All the short calls share a channel with the actors. Don't stack a stale
 // instruction behind a celebration, even when the phone is still decoding.
 const takes={"heckle":[[0.0,2.14],[2.225,2.09],[4.4,2.1],[6.585,1.98],[8.65,2.01],[10.745,1.97],[12.8,2.03],[14.915,2.03],[17.03,2.1],[19.215,1.96],[21.26,2.01],[23.355,2.21],[25.65,1.95],[27.685,1.98],[29.75,2.01],[31.845,2.03],[33.96,2.09],[36.135,2.03],[38.25,2.07],[40.405,2.08],[42.57,2.46],[45.115,2.15],[47.35,1.93],[49.365,2.01],[51.46,1.98],[53.525,2.02],[55.63,2.04],[57.755,1.92]],"ally":[[59.76,1.84],[61.685,1.9],[63.67,1.96],[65.715,2.04],[67.84,2.01],[69.935,2.0],[72.02,2.03],[74.135,1.94],[76.16,1.99],[78.235,1.87],[80.19,1.99],[82.265,2.05],[84.4,2.07],[86.555,2.0],[88.64,1.95],[90.675,1.99],[92.75,2.04],[94.875,2.05],[97.01,1.98],[99.075,2.02],[101.18,2.02],[103.285,2.11]],"hot":[[0.0,2.11],[2.195,2.1],[4.38,2.12],[6.585,2.13],[8.8,2.06],[10.945,2.2],[13.23,2.07],[15.385,2.07],[17.54,2.04],[19.665,2.15],[21.9,2.09],[24.075,2.0],[26.16,2.12],[28.365,2.19],[30.64,2.02],[32.745,2.22],[35.05,2.07],[37.205,2.1],[39.39,2.08],[41.555,2.13],[43.77,2.15],[46.005,2.12]],"hotAlly":[[48.21,2.02],[50.315,1.98],[52.38,2.05],[54.515,2.02],[56.62,2.09],[58.795,2.0],[60.88,2.19],[63.155,1.94],[65.18,1.9],[67.165,1.97],[69.22,2.08],[71.385,2.11],[73.58,2.04],[75.705,1.97],[77.76,1.93],[79.775,1.94],[81.8,2.06],[83.945,2.0]],"stunt":[[0.0,1.54],[1.625,1.72],[3.43,1.77],[5.285,1.6],[6.97,1.74],[8.795,1.67],[10.55,1.75],[12.385,1.93],[14.4,1.8],[16.285,1.65],[18.02,1.68],[19.785,1.6],[21.47,1.55],[23.105,1.48],[24.67,1.75],[26.505,1.8],[28.39,1.8],[30.275,1.78],[32.14,1.64],[33.865,1.59]],"judge":[[0.0,2.44],[2.525,2.51],[5.12,2.44],[7.645,2.5],[10.23,2.52],[12.835,2.57],[15.49,2.54],[18.115,2.51],[20.71,2.57],[23.365,2.45],[25.9,2.5],[28.485,2.43],[31.0,2.4],[33.485,2.52],[36.09,2.44],[38.615,2.49],[41.19,2.51],[43.785,2.52],[46.39,2.5],[48.975,2.51],[51.57,2.4],[54.055,2.48],[56.62,2.52],[59.225,2.38],[61.69,2.46],[64.235,2.51],[66.83,2.51],[69.425,2.33],[71.84,2.5],[74.425,2.4],[76.91,2.5]],"witness":[[79.495,2.57],[82.15,2.61],[84.845,2.76],[87.69,2.68],[90.455,2.82],[93.36,2.78],[96.225,2.78],[99.09,2.84],[102.015,2.75],[104.85,2.72],[107.655,2.58],[110.32,2.77],[113.175,2.91],[116.17,2.7],[118.955,2.64],[121.68,2.66],[124.425,2.59],[127.1,2.72],[129.905,2.75],[132.74,2.67],[135.495,2.69],[138.27,2.73],[141.085,2.44],[143.61,2.67],[146.365,2.76],[149.21,2.75],[152.045,2.62],[154.75,2.56],[157.395,2.76],[160.24,2.53],[162.855,2.62],[165.56,2.77],[168.415,2.6],[171.1,2.7],[173.885,2.68],[176.65,2.82]],"pass":[[0.0,2.03],[2.115,1.98],[4.18,1.89],[6.155,1.92],[8.16,1.98],[10.225,2.08],[12.39,1.88],[14.355,2.02],[16.46,1.87],[18.415,1.92],[20.42,2.02],[22.525,1.89],[24.5,1.81],[26.395,2.03],[28.51,1.85],[30.445,1.95]],"a1":[[0.0,1.63],[1.715,1.55],[3.35,1.57],[5.005,1.4],[6.49,1.45],[8.025,1.43],[9.54,1.39],[11.015,1.47],[12.57,1.35],[14.005,1.36],[15.45,1.52],[17.055,1.38],[18.52,1.48],[20.085,1.55],[21.72,1.22],[23.025,1.43],[24.54,1.26],[25.885,1.36],[27.33,1.6],[29.015,1.29]],"a2":[[30.39,1.55],[32.025,1.32],[33.43,1.41],[34.925,1.45],[36.46,1.53],[38.075,1.47],[39.63,1.4],[41.115,1.41],[42.61,1.55],[44.245,1.6],[45.93,1.54],[47.555,1.52],[49.16,1.45],[50.695,1.37],[52.15,1.58],[53.815,1.54],[55.44,1.42],[56.945,1.42],[58.45,1.38],[59.915,1.57],[61.57,1.59],[63.245,1.63]],"a3":[[64.96,1.57],[66.615,1.55],[68.25,1.54],[69.875,1.26],[71.22,1.58],[72.885,1.58],[74.55,1.48],[76.115,1.53],[77.73,1.43],[79.245,1.53],[80.86,1.33],[82.275,1.41],[83.77,1.3],[85.155,1.56],[86.8,1.52],[88.405,1.42],[89.91,1.44],[91.435,1.63],[93.15,1.67],[94.905,1.41],[96.4,1.67]],"b2":[[98.155,1.62],[99.86,1.41],[101.355,1.59],[103.03,1.5],[104.615,1.38],[106.08,1.45],[107.615,1.6],[109.3,1.42],[110.805,1.58],[112.47,1.4],[113.955,1.58],[115.62,1.39],[117.095,1.33],[118.51,1.41],[120.005,1.46],[121.55,1.51],[123.145,1.54],[124.77,1.51],[126.365,1.5],[127.95,1.28],[129.315,1.43]],"b3":[[130.83,1.51],[132.425,1.52],[134.03,1.54],[135.655,1.54],[137.28,1.61],[138.975,1.52],[140.58,1.54],[142.205,1.61],[143.9,1.5],[145.485,1.53],[147.1,1.61],[148.795,1.61],[150.49,1.53],[152.105,1.49],[153.68,1.61],[155.375,1.4],[156.86,1.62],[158.565,1.43],[160.08,1.38],[161.545,1.67],[163.3,1.47],[164.855,1.25],[166.19,1.65]],"pace":[[167.925,1.23],[169.24,1.11],[170.435,1.18],[171.7,1.26],[173.045,1.19],[174.32,1.21],[175.615,1.14],[176.84,1.23],[178.155,1.27],[179.51,1.15],[180.745,1.23],[182.06,1.18],[183.325,1.04],[184.45,0.91],[185.445,1.15],[186.68,1.16],[187.925,1.15],[189.16,0.97],[190.215,1.26],[191.56,1.02],[192.665,1.04],[193.79,1.15],[195.025,1.14],[196.25,1.2],[197.535,1.24],[198.86,1.2],[200.145,1.27],[201.5,0.98]],"roast":[[202.565,1.74],[204.39,1.73],[206.205,1.81],[208.1,1.79],[209.975,1.69],[211.75,1.85],[213.685,1.71],[215.48,1.67],[217.235,1.79],[219.11,1.76],[220.955,1.73],[222.77,1.69],[224.545,1.74],[226.37,1.8],[228.255,1.79],[230.13,1.61],[231.825,1.78],[233.69,1.76],[235.535,1.8],[237.42,1.77],[239.275,1.7],[241.06,1.76],[242.905,1.85],[244.84,1.7],[246.625,1.75],[248.46,1.79],[250.335,1.64],[252.06,1.73],[253.875,1.72],[255.68,1.75]],"burn":[[257.515,1.79],[259.39,1.9],[261.375,1.86],[263.32,1.96],[265.365,1.78],[267.23,1.97],[269.285,1.84],[271.21,1.91],[273.205,1.98],[275.27,1.89],[277.245,2.29],[279.62,1.9],[281.605,1.92],[283.61,1.91],[285.605,1.95],[287.64,1.9],[289.625,1.85],[291.56,1.83],[293.475,1.93],[295.49,1.91],[297.485,1.94],[299.51,1.87],[301.465,1.85],[303.4,1.94],[305.425,1.87],[307.38,2.05],[309.515,1.71],[311.31,1.82],[313.215,1.73],[315.03,1.76]],"room":[[316.875,0.47],[317.43,1.25],[318.765,0.79],[319.64,1.89]]};

 const banter={"reply":[[0.0,2.51],[2.595,2.48],[5.16,2.49],[7.735,2.27],[10.09,2.4],[12.575,2.29],[14.95,2.47],[17.505,2.41],[20.0,2.29],[22.375,2.36],[24.82,2.41],[27.315,2.52],[29.92,2.26],[32.265,2.42],[34.77,2.4],[37.255,2.34],[39.68,2.37],[42.135,2.44],[44.66,2.44],[47.185,2.42],null,null,null,null,[49.69,2.38],[52.155,2.32],[54.56,2.33],[56.975,2.44],[59.5,2.14],[61.725,2.3]],"relay":[[64.11,2.47],[66.665,2.39],[69.14,2.46],[71.685,1.27],[73.04,2.11],[75.235,2.43],[77.75,2.47],[80.305,2.46],[82.85,2.47],[85.405,2.33],[87.82,2.48],[90.385,2.39],[92.86,2.41],[95.355,2.48],[97.92,2.21],[100.215,2.32],[102.62,2.33],[105.035,2.38],[107.5,2.41],[109.995,2.1],null,null,null,null,[112.18,1.68],[113.945,1.81],[115.84,1.92],[117.845,2.58],[120.51,1.69],[122.285,2.35]]};
 const uncensored={"reply":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[0.0,2.41],[2.495,2.45],[5.03,2.34],[7.455,2.38],null,null,null,null,null,null],"relay":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[9.92,2.31],[12.315,2.29],[14.69,2.4],[17.175,2.2],null,null,null,null,null,null]};
 let generation=0,lead;
 // Keep 24 kHz mono speech at its native rate. The live audio context
 // upsamples only the lines in use instead of the entire cast library.
 let decoder;
 function decode(b){
  if(!decoder){
   try{decoder=new OfflineAudioContext(1,1,24000)}catch{decoder=ctx}
  }
  return decoder.decodeAudioData(b)
 }
 function loadTalk(slot,url){
  if(files[slot])return;
  files[slot]=fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  if(ctx&&ready)ready[slot]=files[slot].then(b=>b&&decode(b)).then(b=>bank[slot]=b).catch(()=>null)
 }
 function prepareTalk(){
  loadTalk(12,'talk20.mp3?v=talk20');
  if(adult)loadTalk(13,'heat20.mp3?v=talk20')
 }

 function hush(who,t){
  if(!who)return;
  const a=who.amp.gain;
  a.cancelScheduledValues(t);a.setTargetAtTime(0,t,.014);
  try{who.src?.stop(t+.07)}catch{}
 }
 let adult=false;
 function language(on){
  adult=on;
  if(on&&files[12])prepareTalk();
  if(!on||files[11])return;
  files[11]=fetch('spicy19.mp3?v=company19').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  if(ctx&&ready)ready[11]=files[11].then(b=>b&&decode(b)).then(b=>bank[11]=b).catch(()=>null)
 }

 // Reject likely speaker bleed without closing the mic while the cast talks.
 const script={"reply":["you suck im three inches tall whats your excuse","oh were swearing now get in line","easy alright hotshot prove it","sorry put me down and well talk","love you too dont make it weird","rigged you control both my arms","help fine follow the light","make me shake it i dare you","you quit ill keep your tiny pants","blame the phone very original","ugly youre looking at your reflection","scared me im made of spare parts","right ill whisper","a crab im the landlord","you promise ive got witnesses","hello oh no you can talk","i heard you the first time","say that again with a straight face","big speech tiny followthrough","all that mouth still your turn","fuck me you bought the game dinner first","easy dont shit yourself champ","sorry doesnt put my ass back on","i missed you you little shit","you called me a loser remember that","still think its easy","you owe me that apology","look whos back for help","your pep talk needs work","youre the one who said it"],"relay":["called us losers check the scoreboard","language there are little bricks here","said it was easy pass the phone","apology accepted phone confiscated","said they loved us then left","called it rigged lost anyway","asked for help we need a second opinion","talked tough folded like a lawn chair","you quit we brought in a replacement","blamed the phone same phone next genius","called us ugly mirrors on the other side","called us scared then ran away","told us to shut up anyway","insulted a crab lost to a crab","made a promise got a witness","said hello time for goodbye","said it twice didnt make it true","we heard that so did the whole room","a speech like that and this is how it ends","who gave this one a microphone","all that shit talk for a handoff","said it was easy fucking adorable","an apology and a body count lovely","the mouth is back hide the good bricks","still blaming the phone","another round with the referee","still love us after that","oh good the motivational speaker","somebodys got a fan club","alright youve got my attention"],"stunt":["chaos bonus","show me that again","instant replay","you found a secret","did you just throw a person","thats a catch","return to sender","now save them","thats a rescue","chain reaction","style points","nice pinch","using your head","no thumbs double points","the crab demands a replay","what a ridiculous save","absolute carnage","i take it back that was art","stunt of the day","you stole the ball"],"heckle":["you gonna play or watch me breathe","youre shaking is it me","oh that finger again","get that thing out of my face","go on shake me i dare you","bet you wont shake it","you missed with your whole hand","put me down slowly","you threw me i live here","everyone saw that","do you practice missing","look me in the eyes both of them","oh you brought the camera","i remember you hands to yourself","you the one who throws people","you came back for me","okay okay you win","i take it back youve got guts","oh you can be gentle","i was absolutely fine up there","you saved me dont tell anyone","did you just nod at me","youre getting cocky","new hands thank god","im still watching you","hey whered you go","you again i missed you slightly","thats my friend you maniac"],"ally":["hes stalling shake the piece","give it a little wiggle","shake your head at them","dont let them rush you","go on mess with them","wait hold it still","look at that you scared them","you called their bluff","two more seconds make it count","you get another shot","careful theyll remember that","i saw that little rescue","they flinch when you come close","you can put them down gently","oh theyre onto you","youre back i told them youd come","look whos being careful now","i like this one keep this one","you two deserve each other","they hate it when you do that","theres still time pull them free","no i saw it too"],"judge":["hey you holding the phone","drag the pearl into my claw","win you keep the phone","three misses or time runs out","pass it let somebody else embarrass us","all right whos up first","next victim","somebody take this phone","new hands please","that was the rehearsal right","we rehearsed did you","was that a move or a cry for help","three tries same thumb interesting","did you swipe that with a ham","the dots were a suggestion apparently","i felt a breeze was that you","hello were in your hand","try moving the expensive rectangle","we aged you watched","i have two claws you had one job","even the crabs doing a face palm","mate the pearl just requested a transfer","did you just throw the cast","thats my colleague you maniac","we do our own stunts apparently","one more move you were right there","snatched defeat from the jaws of competence","you fumbled the victory lap","who handed it back to you","oh good our liabilitys back","the record holder dont get comfortable"],"witness":["stop look at me what was that","can you see me i can see you","dont look at them that was all you","who let you near the controls","no keep going my insurance is great","that thumb needs adult supervision","ive seen better hands on a clock","the floor sends its thanks again","three misses are you playing by smell","at this point the dots are begging","the tutorial just rage quit","your thumbs got a restraining order from the target","are you waiting for me to grow old","i was plastic now im a fossil","any slower and were doing a period piece","ive seen glaciers with better reflexes","somebody check if the player is buffering","great news we outlived the warranty","were people small replaceable people","put me down you discount tornado","our stunt double just joined a union","youve turned a rescue into a crime scene","ive got a family in a different box","your fingers are a workplace hazard","you choked on the last stud","we printed the trophy its a doorstop now","that was a master class in blowing it","whoever passed you the phone is an accomplice","we put your last attempt on the safety video","were changing the locks on the toy box","even the spare parts voted you out","congratulations youve been replaced by a mitten","please hand me to literally anybody else","that was your comeback i want a refund","lets see the footage oh thats damning","right new director pass the phone"],"pass":["pass the phone next player","hand it over you had your chance","pass it to the person laughing","your turn tap when ready","pass the phone let the expert try","give somebody else a turn","pass it we need a new thumb","new player tap to start","you win you keep it","keep the phone go again","you lose you pass it","you beat the record","tie who breaks it","touch to start no pressure","one more and you take the lead","pass it on beat that streak"],"a1":["drag the pearl into the claw","now the other claw","slide the flare between them","pull him out","fit the gear","wind it up","slide the mirror left","turn the sun","find the pink candy","up on the arch","wake the dog","roll the bike right","take a seat","singer to the piano","fly to the chick","chick on the wing","pilot on the right","tow it left","power the left screen","now the right"],"a2":["feed the blue dragon","other mouth","tomato on the left","balance the right","last one in the middle","turn the purple reel","slide the scissors","raft under the roof","parcel on top","fit the high key","middle key","one last key","fire to the smoke","save the map","astronaut on the rails","pull the signal down","spin the right rotor","wire up the horse","eye to the right","bring up the wave","turn the right wheel","crystal under the crown"],"a3":["cross the wire","give her the feather","ride the camel","march left","cap the right jar","lower the shade","horn to the red post","answer the phone","slide the camera out","catch the gold ball","pull them right","now pull left","through the flames","ship to the bowl","lift the dishes","bowl to the left","cup to the right","imp in the bottle","seal it with a coin","cat to the lamp","spider up the thread"],"b2":["message to the antenna","add the pink lens","wrench in the middle","spin the gear","cut the gold stitch","button on the hat","dock the ferry","passenger on deck","charge the bulb","plug it back in","lift the shutter","park the truck","fit the left light","light the other end","pull the train right","raise the lights","actor to the middle","boat to the buoy","grab the lantern","saddle the horse","cross the line"],"b3":["slide the left crate","balance with orange","run to the right","follow with the camera","stack on the right","pair to the middle","plug in the middle","last plug up top","pass the cue card","camera in the middle","mic to the right","all the way across","middle gets the last word","mallet over the pot","smash it down","fix the rim","water the right garden","one more blue brick","pump to the right","add a coin","sell the bottle","load the tape","slide right to play"],"pace":["drag the glowing piece","follow the dots","pull it free","let go","grab it and drag","other way","keep going","all the way","there drop it","three","two","one","time","next","last chance","faster","beautiful","perfect","two in a row","three straight","five straight","ten in a row","you won the lot","last round","on a roll","what a save","overtime","beat the clock"],"roast":["a little further","close ish","wrong end champ","you had one job","oh were counting that","the bricks doing all the work","do you need both thumbs","are you playing with your elbow","my turn give me the phone","that was the tutorial","thats your good hand","even the crabs embarrassed","you lost to furniture","the replays going to court","were putting that in slow motion","the floor wants an autograph","ive seen faster refunds","did the screen move","the brick filed a complaint","your thumbs been traded","were retiring your number zero","im calling your other hand","wow you can be taught","look who found a finger","finally next","lucky again","show off","fine that was filthy","oh now youre good","do it faster"],"burn":["times up walk it off","next victim please","that was painful to watch","well edit that out","you made the clock sad","two misses same thumb","your best move was by accident","i owe the brick an apology","you know this is a touch screen","your thumbs on a warning","im rooting for the timer","did your thumb just rage quit","this is why we glue the sets","who taught you a mitten","youve got the reflexes of soup","the audience just switched sides","even the pity clap stopped","we lost a sponsor","your stunt double quit","were sending in the toe","the instructions just resigned","we tried lowering the bar you missed","theyve asked for a different player","thats going in the trailer","first try suspicious","okay that shut me up","all that for one brick","please be luck","again im not impressed","were still laughing about the last one"],"hot":["oh shit the hands back","you gonna move that damn thing","get your finger out of my face","oh fuck off shake it then","bet you wont shake the bastard","put me down you absolute menace","i pay rent here asshole","holy shit you threw a guy","well that went tits up","you screwed it up again","i saw that shit coming","oh shit you called my bluff","okay that was fucking beautiful","you saved my ass","shit now i owe you one","its you my angry little landlord","oh hell the human catapult","you came back well shit","new hands same bullshit","you broke it i love you","a gentle touch in this economy","youve got some nerve hotshot"],"hotAlly":["shake it call his bullshit","wiggle the damn thing","shake your head tell em no","theyre bluffing fuck with them","breathe its plastic babe","careful thats the union rep","shit thats coming out of payroll","ha you broke the little bastard","two seconds dont blow it","now pull their ass out","damn that was almost tender","thats our entire legal department","oh this is going in the divorce","well hello again trouble","what a spectacular shit show","let go see what happens","oh my god they remember you","i saw nothing were good"]};
 const echoes=[];
 function rememberCue(phrase,span){
  if(!phrase)return;
  echoes.unshift([phrase,performance.now()+1000*span+900]);
  echoes.length=Math.min(echoes.length,4)
 }
 function isEcho(text){
  const t=text.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim().replace(/ +/g,' ');
  if(!t)return false;
  const now=performance.now();
  return echoes.some(([cue,until])=>now<until&&(' '+cue+' ').includes(' '+t+' '))
 }
 function booth(bankName,index,delay=0,speed=1,volume=.75){
  const chat=bankName==='reply'||bankName==='relay';
  const explicit=bankName==='hot'||bankName==='hotAlly'||(chat&&!!uncensored[bankName][index]);
  if(explicit&&!adult)return 0;
  const span=(chat?(explicit?uncensored:banter):takes)[bankName]?.[index];if(!span)return 0;
  if(chat)prepareTalk();
  const [at,len]=span,group=bankName==='room',dur=len/speed;
  if(mute||!ctx||document.hidden)return dur;
  const tag=group?0:++generation,stamp=epoch,time=ctx.currentTime;
  function fire(b){
   const now=ctx.currentTime;
   if(explicit&&!adult||!b||stamp!==epoch||document.hidden||mute||(!group&&generation!==tag)||now-time>1.85+delay)return;
   let when=Math.max(now+.005,time+delay);
   if(!group){
    hush(lead,when);hush(solo,when);solo=null
   }
   const src=ctx.createBufferSource(),amp=ctx.createGain(),stopAt=when+dur;
   src.buffer=b;src.playbackRate.value=speed;
   amp.gain.setValueAtTime(0,when);
   amp.gain.linearRampToValueAtTime(volume,when+.009);
   amp.gain.setValueAtTime(volume,stopAt-.042);
   amp.gain.linearRampToValueAtTime(0,stopAt);
   let o=src.connect(amp);
   if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=group?.18:['roast','burn'].includes(bankName)?.12:-.09;o=o.connect(pan)}
   o.connect(main);o.connect(send);
   const pair=[src,amp];voices.add(pair);
   src.onended=()=>{voices.delete(pair);src.disconnect();amp.disconnect();o.disconnect()};
   if(!group){
    rememberCue(script[bankName]?.[index],stopAt-now);
    lead={amp,src,until:stopAt+.06,when,at,speed}
   }
   src.start(when,at,len)
  }
  const slot=chat?(explicit?13:12):explicit?11:bankName==='ally'||bankName==='heckle'?10:bankName==='stunt'?9:bankName==='pass'?7:['judge','witness'].includes(bankName)?8:6;
  if(bank[slot])fire(bank[slot]);else ready[slot].then(fire);
  return dur
 }
 // Sample only the line currently on air. No microphone or frame history.
 function lips(){
  if(!ctx||mute)return null;
  const now=ctx.currentTime,clip=speaking()?lead:solo;
  if(!clip||now<clip.when||now>=clip.until||!clip.src?.buffer)return 0;
  const b=clip.src.buffer,x=b.getChannelData(0);
  const i=Math.floor((clip.at+Math.floor((now-clip.when)*16)*clip.speed/16)*b.sampleRate);
  let power=0;
  for(let j=i;j<Math.min(x.length,i+Math.floor(.05*b.sampleRate));j+=12)power+=x[j]*x[j];
  const level=power*240/b.sampleRate;
  return level>.016?2:level>.0007?1:0
 }
 function remaining(){return speaking()?Math.max(0,lead.until-ctx.currentTime):0}
 function speaking(){return !!(ctx&&lead&&lead.until>ctx.currentTime)}


 function say(cue,x){
  if(speaking())return;
  const [,id,wait,pitch,rank=0]=cue.split('/').map(Number);
  const slot=id>=80?5:2;
  if(!bank[slot]){
   const e=epoch,t=ctx.currentTime;
   ready[slot].then(b=>{if(b&&e===epoch&&ctx.currentTime-t<1.05&&!mute&&!document.hidden)say(cue,x)});
   return
  }
  const [at,len]=id>=80?replies[id-80]:lines[id],now=ctx.currentTime,when=now+wait;
  const speed=pitch?(id>=80?pitch*1.13:pitch):(id%2===0?.87:1.01)*[.96,1.04,1,.91,1.08][Math.abs(scene+Math.round(x))%5];
  if(solo&&solo.until>when&&id>=60&&rank<6&&solo.until-when>.17)return;
  if(solo&&solo.until>now){
   solo.amp.gain.cancelScheduledValues(now);solo.amp.gain.setTargetAtTime(0,now,.021)
  }
  const src=ctx.createBufferSource(),amp=ctx.createGain(),until=when+len/speed;
  src.buffer=bank[slot];src.playbackRate.value=speed;
  const volume=id>=80?.61:id<60?.55:.43;
  amp.gain.setValueAtTime(0,when);
  amp.gain.linearRampToValueAtTime(volume,when+.006);
  amp.gain.setValueAtTime(volume,until-.04);amp.gain.linearRampToValueAtTime(0,until);
  let o=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.095,-.64,.64);o=o.connect(pan)}
  o.connect(main);o.connect(send);
  if(space){
   space.gain.cancelScheduledValues(now);space.gain.setTargetAtTime(.47,now,.05);
   space.gain.setTargetAtTime(.91,until,.42)
  }
  const pair=[src,amp];voices.add(pair);
  src.onended=()=>{voices.delete(pair);src.disconnect();amp.disconnect();o.disconnect()};
  solo={amp,src,until,when,at,speed};
  src.start(when,at,len)
 }
 // Calls and footsteps belong to the moving cast.
 const pets={1:7,3:0,6:1,8:3,11:11,14:10,18:5,22:6,26:10,27:10,28:10,30:2,44:10,49:10,50:5,58:10};
 function score(a){
  if(!a.hands||!ctx||mute)return;
  if(!a.trouble&&!a.held&&a.step<a.steps.length&&a.t>(last.aside??(2.8+a.i*.217%3))){
   last.aside=a.t+10.3+a.i%7;
   const pet=pets[a.i];
   if(pet!==undefined)play('live/'+pet,-lastX,.26,.94);
   else if(a.cast.some(v=>v.person))play('live/8',-3,.21,1.1,0,false,.84)
  }
  if(a.step!==measure){
   measure=a.step;
   const pet=pets[a.i];
   if(pet!==undefined&&a.step===1)play('live/'+pet,lastX,.41,1.03,.06);
   if(a.i===22&&a.step===2)play('live/5',-3,.26,1.45);
   if(a.i===3&&a.step===2)play('live/0',-4,.21,.82,.86);
   last.aside=a.t+7;
   
  }
  if(!a.held){lastGesture=-1;return}
  const h=a.grip;
  if(lastGesture<0){lastGesture=h;return}
  if(Math.abs(h-lastGesture)<.115)return;
  const dir=h>lastGesture;lastGesture=h;
  const part=a.steps[a.step];
  if(!part)return;
  const tex=part[4]==='spin'?'gears':part[4]===true?'brush':'rub';
  if(a.t-(last.stroke??-1)>.12){last.stroke=a.t;play(tex,lastX,part[4]===true?.056:.13,dir?1.19:.86,0,false,.135)}
 }

 function wake(){
  if(mute)return;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    main=ctx.createGain();space=ctx.createGain();space.connect(main);main.gain.value=.88;
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-11;limit.knee.value=8;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.08;
    main.connect(limit).connect(ctx.destination);
    room=ctx.createConvolver();
    const ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.32),ctx.sampleRate);
    for(let c=0;c<2;c++){
     let y=ir.getChannelData(c);
     for(let j=0;j<y.length;j++)y[j]=(Math.random()*2-1)*(1-j/y.length)**4
    }
    room.buffer=ir;send=ctx.createGain();send.gain.value=.115;send.connect(room).connect(main);
    ready=files.map((f,k)=>f.then(b=>b&&decode(b)).then(b=>{bank[k]=b;return b}).catch(()=>null));
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
 }
 function stop(){
  epoch++;generation++;lead=null;
  if(!ctx)return;
  let t=ctx.currentTime;
  for(const [src,amp] of voices){
   amp.gain.cancelScheduledValues(t);amp.gain.setTargetAtTime(0,t,.005);
   try{src.stop(t+.026)}catch{}
  }
  voices.clear();solo=null
 }
 function enter(i){
  stop();scene=i;measure=0;lastGesture=-1;last={};anchor=undefined;lastX=0;trackTime=0;
  if(send)send.gain.value=[1,10,19,27,28,49].includes(i)?.23:i>30?.073:.14
 }
 function play(key,x,volume=1,rate=1,delay=0,back=false,duration=0){
  if(!ctx||mute||document.hidden||volume<=0)return;
  const id=typeof key==='number'?0:key.startsWith("fx/")?5:key.startsWith("live/")?4:1,b=bank[id],now=ctx.currentTime;
  if(!b){
   const e=epoch;ready[id].then(buf=>{if(e===epoch&&buf&&ctx.currentTime-now<.22)play(key,x,volume,rate,delay,back,duration)});
   return
  }
  if(speaking())volume*=.49;
  if(voices.size>21||volume<.16&&voices.size>10)return;
  let span=id===5?effects[key.slice(3)]:id===4?[Number(key.slice(5))*2.5,2.47]:id?cuts[key]:[offsets[key],offsets[key+1]-offsets[key]-.008];
  if(!span)return;
  let [offset,len]=span;
  if(duration)len=Math.min(len,duration);
  let src=ctx.createBufferSource(),amp=ctx.createGain();
  if(!back)src.buffer=b;
  if(back){
   let tag=key+'/'+len;
   if(!reverse.has(tag)){
    const start=Math.round(offset*b.sampleRate),n=Math.min(Math.floor(len*b.sampleRate),b.length-start);
    const inv=ctx.createBuffer(1,n,b.sampleRate);
    inv.getChannelData(0).set(b.getChannelData(0).slice(start,start+n).reverse());
    reverse.set(tag,inv)
   }
   src.buffer=reverse.get(tag);offset=0
  }
  let speed=cl(rate*(1+.025*Math.sin(++serial*23.7)),.48,2.15);
  src.playbackRate.value=speed;
  const start=now+delay,end=start+len/speed;
  amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(volume,start+.002);
  amp.gain.setValueAtTime(volume,Math.max(start+.003,end-Math.min(.045,len/speed*.25)));
  amp.gain.linearRampToValueAtTime(0,end);
  let out=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.128,-.8,.8);out=out.connect(pan)}
  out.connect(main);out.connect(send);
  const pair=[src,amp];voices.add(pair);src.onended=()=>{voices.delete(pair);src.disconnect();amp.disconnect();out.disconnect()};
  src.start(start,offset,len)
 }
 function hit(x,f,m,k,cue,back=false){
  if(mute||!ctx)return;
  if(!back&&cue==='brush'&&k===3&&f<.7)return; // carry noise comes from the travelled distance
  if(cue?.startsWith("fx/")){
   const volume=cl(Math.sqrt(f)*.43,.09,.68);
   play(cue,x,volume,m,0,back);
   return
  }
  if(cue?.startsWith("voice/")){if(!back)say(cue,x);return}
  const now=ctx.currentTime,vol=cl(Math.sqrt(f)*.33,.105,.74),speed=cl(1.16/Math.sqrt(m),.55,1.65);
  lastX=x;
  if(f<1.1&&now-(last.soft??-1)<.065)return;
  if(f<1.1)last.soft=now;
  const effect=cues[scene]||['pin','latch','rub'];
  const name=cue||effect[+(f>=1.65)];
  if(back){play(cuts[name]?name:k,x,.28,1.45,0,true,.34);return}
  play(k,x,vol*.76,speed);
  if(name==='claw'){
   play('latch',x,.32,1.3);play('glass',x,.41,x>0?1.07:1.31,.047);play('pop',x,.18,1,.155)
  }else if(name==='chop'){play('snip',x,.36,1.33)}
  else if(name==='crown'){play('coin',x,.33,1.04);play('glass',x,.28,1.56,.122)}
  else if(name==='land'){play('thump',x,.26,1.65)}
  else if(name==='drop'){play('splash',x,.28,1.38);play('pop',x,.24,.85,.095)}
  else if(name==='bubble'){play(name,x,.25,1.04)}
  else{
   const long=['gears','tread','swish','splash','embers','crunch'].includes(name);
   const lane=[7,12,23,26,47,54,60].includes(scene);
   const pitch=scene===26?.97+.034*x:lane?1.1+.071*x:cl(speed*.66+.34,.69,1.5);
   if(now-(last[name]??-2)>(long?.27:.066)||f>=2){
    last[name]=now;play(name,x,vol*(long?.68:1.12),pitch,.006,false,long&&f<1.5?.31:0)
   }
  }
  if(scene===57&&f>4)play('coin',x,.34,1.36,.112)
  if(scene===15&&f>=2)play('rattle',-2,.28,.73,.073)
  if(f>=2.5&&name!=='thump')play('thump',x,vol*.52,cl(.98/Math.sqrt(m),.58,1.58),.007)
 }
 function travel(a){
  score(a);
  const s=slide[a.i];if(!s)return;
  const [key,axis,span,name,level]=s,q=a.poses[key]?.[axis];
  if(q===undefined)return;
  if(anchor===undefined)anchor=q;
  if(Math.abs(q-anchor)<span)return;
  const right=q>anchor;anchor=q;
  if(a.t-trackTime<.175)return;
  trackTime=a.t;
  const grain=[name,axis===0?q:0,level,right?1.18:.91];
  play(...grain,0,false,.29);return grain
 }
 function end(ok){
  if(ok){
   if(scene!==1)play(cues[scene][2],lastX,.25,1.14,.047);
   play(6,lastX,.205,1.28,.09);play(4,lastX*.6,.14,1.63,.175)
  }else{
   play('rub',lastX,.19,.82);play(2,lastX,.23,.74,.12);play(0,lastX,.13,.72,.31)
  }
 }
 // A tap in the wings plays the room. Horizontal position selects a
 // real bell from the score, height brings in a lower or upper octave.
 function air(x,y,amount=1){
  if(!ctx||mute||document.hidden)return;
  if(!bank[3]){
   const e=epoch;ready[3].then(b=>{if(b&&e===epoch)air(x,y,amount)});return
  }
  if(voices.size>16)return;
  const now=ctx.currentTime;
  if(now-(last.bell??-1)<.105)return;
  last.bell=now;
  const src=ctx.createBufferSource(),f=ctx.createGain(),p=ctx.createStereoPanner?.();
  src.buffer=bank[3];
  const pitch=y<.37?2:y>.66?.5:1;
  const offset=[38.94,6.38,9.84,20.36,30.04][Math.min(4,Math.floor(cl(x)*5))];
  src.playbackRate.value=pitch;
  const stop=Math.min(1.28,(src.buffer.duration-offset)/pitch-.01);
  f.gain.setValueAtTime(0,now);f.gain.linearRampToValueAtTime(.58*amount,now+.06);
  f.gain.exponentialRampToValueAtTime(.001,now+stop);
  let out=src.connect(f);
  if(p){p.pan.value=cl(x*2-1,-.88,.88);out=out.connect(p)}
  out.connect(space);out.connect(send);
  const pair=[src,f];voices.add(pair);
  src.onended=()=>{voices.delete(pair);src.disconnect();f.disconnect();out.disconnect()};
  src.start(now,offset);src.stop(now+stop+.005)
 }

 function label(){return mute?'Sound off':'Sound on'}
 function toggle(){
  mute=!mute;try{localStorage.setItem('stud-sound',mute?'off':'on')}catch{}
  if(mute)stop();
  if(main)main.gain.setTargetAtTime(mute?0:.88,ctx.currentTime,.015);
  if(!mute){wake();play(0,0,.37,1)}
  $('audioBtn').textContent=label()
 }
 for(let type of ['pointerdown','touchend','keydown','click'])addEventListener(type,wake,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ctx?.suspend().catch(()=>{})}else if(ctx&&!mute)wake()});
 return {rememberCue,isEcho,wake,prepareTalk,language,lips,get audible(){return !mute},stopSpeech(){generation++;if(ctx){hush(lead,ctx.currentTime);hush(solo,ctx.currentTime)}lead=solo=null},enter,play,booth,speaking,remaining,air,hit,travel,end,stop,label,toggle}
})();
