'use strict';
// One cast per stage. Lead, foil, prop, two bad takes, an aside, a save, a tremor.
const hecklers=(()=>{
const cast=`
King Clack|Diver Jo|pearl|My lunch has better aim.|Two claws. You found the gap.|We pay him in oysters. It shows.|Fine. You can keep both thumbs.|My crown just chipped a tooth!
Kit Frost|The explorer|flare|You thawed the hat. He's still in there.|Any slower and we count as geology.|I packed socks for one winter.|Look at that. A pulse!|An avalanche. Indoors. Lovely.
Brass Pup|The smith|gear|I fetch. You apparently don't.|You put the bark in backwards.|He winds up every time you miss.|That earned you a tail wag.|Who shook the bolts out of my bark?
King Noon|Sun keeper|mirror|You lit my ear. The gate's over there.|A sundial could beat you in a race.|His Majesty tans on one side now.|At last. Noon before dinner.|Somebody just moved noon!
Inspector Mint|The confectioner|sweet|The wrapper solved it first.|You've been outwitted by a gumdrop.|I've seen this lens melt a suspect.|Case closed. Eat the evidence.|That's how you make sprinkles.
Biscuit|The courier|bouquet|I can smell the missed delivery.|You took so long I learned to drive.|The dog signed for it again.|Flowers first. Now we're talking.|Who taught the garage to fetch?
Miss Ivory|The barkeep|piano|I asked for a seat. You gave me a solo.|That note just got barred for life.|He's watering down the applause.|I'll put your name on the marquee.|A whole chord fell in my drink.
Pip|Paper crane|wing|I hatched faster than you folded.|That's a crease I can't explain to Mum.|Please keep the chick right side up.|First flight. Nobody tell gravity.|I just got a second fold!
Captain Skid|Ground crew|tractor|You missed the runway on foot.|I'm logging that as an unscheduled landing.|Even the beacon looked away.|Cleared for takeoff. Barely.|Turbulence before takeoff?
Chief Diver|The operator|cell|That's one very expensive nightlight.|Two minutes below. A lifetime waiting.|The fish are watching a blank screen.|Both screens! I can see my lunch.|The sonar just drew a staircase.
Cinder|Blue keeper|ember|I breathe fire. You blow chances.|Cold dinner again. Brilliant.|Do you know what two hungry dragons cost?|Perfectly toasted. Both sides.|My hiccups usually do that.
Judge Vine|Farmer Red|tomato|That's soup. We're judging balance.|You bruised the only witness.|The middle one's got stage fright.|Three tomatoes. Zero ketchup.|We've gone from salad to salsa.
Madame Snip|The tailor|reel|You cut right through my retirement.|That's the expensive thread screaming.|The purple reel's filing a complaint.|A clean cut. I felt nothing.|There goes a mile of silk.
Raft captain|The brother|parcel|We said roof delivery. You chose river.|Our mail is now technically a sponge.|My brother can't swim in that helmet.|Dry corners. That's a first.|The flood just got a wave machine.
Maestro|The tuner|key|Was that in the key of ouch?|A piano with stairs would help you.|We lost two octaves in rehearsal.|Three keys. Finally a chord.|The bass just changed floors.
Mount Sulk|The surveyor|map|You're making a very local ash cloud.|Great. A map of where the map was.|The other volcano takes bookings.|Paper survived lava. Frame it.|Don't wake my sister!
Major Moon|Mission control|signal|We heard that miss on Earth.|One small step would've covered it.|Red lever. Big helmet. Long silence.|Signal received. Mum says hi.|Gravity came back for its keys!
Copper|The electrician|cable|Even my mane is standing up.|You wired the wrong end of a horse.|He runs on oats and poor decisions.|One horsepower. All accounted for.|That counts as alternating current.
The Eye|Lighthouse keeper|wave|I saw that. I see everything.|You missed a target staring right at you.|We are out of eyedrops.|For once I can blink.|My pupil just did a lap.
Old Tick|The apprentice|crystal|An entire year. For one wheel.|You've invented a watch that says yesterday.|He bills by the century.|Right on the smallest tick.|That skipped February!
The acrobat|The spotter|plume|I'm on a wire. What's your excuse?|That feather nearly weighed a ton.|Our insurance guy walked out.|A landing worth the hat.|Is the wire supposed to applaud?
Humps|The rider|saddle|I'm kneeling. How much lower can I get?|The pyramids were built quicker.|He charges extra for the second hump.|All aboard. Mind the spit.|I think the dunes just sneezed.
Dr Morel|The archivist|mushroom|That sample grew a family waiting.|You've discovered a new strain of clumsy.|Nobody breathe near the yellow shade.|Lid down. Spores contained.|Excellent. Now we're all mushrooms.
Operator|The listener|receiver|That thump was my other ear.|Your pulse is on hold.|I can hear you missing in stereo.|Clear as a heartbeat.|Either that's you or I need a doctor.
The witness|Camera two|orb|You just buried the evidence again.|That belongs in a blooper reel.|I've got a second angle. It's worse.|Both hands in frame. Print it.|That'll cost us a tripod.
Seat seven|The coxswain|oar|Six of us voted you off.|You row like the shore owes you money.|Who's telling the dragon we missed?|Seven dry seats. Count them.|Everybody lean the other other way!
Glassblower|The skipper|hull|That's a lovely ashtray. We ordered a ship.|The boat melted waiting for you.|I can see right through this crew.|Still afloat. Still see-through.|I heard a very expensive tinkle.
Cup bearer|The guest|bowl|We're down to one sip and a rumor.|You've watered my shoes beautifully.|Nobody lick the silverware yet.|Three cups. Nobody thirsty.|Half the reservoir's in my lap!
Penny Imp|The seller|bottle|You paid a penny to let me escape.|I'm keeping the coin and my freedom.|No refunds on loose imps.|Fine. I'll haunt the bottle.|That's my entire house you're rattling!
Threadbare|The spider|lamp|You made a cat look cooperative.|I used up a life watching that.|Eight legs and still no lift.|Lamp lit. Web booked.|I wasn't done with that web!
Officer Ink|The visitor|stamp|Purpose of visit? Missing things?|Your stamp has been denied entry.|My passport expires in three minutes.|Approved. Try the other border.|Who stamped the ceiling?
Last rider|The conductor|bag|My luggage is going on without me.|You missed the train while boarding it.|The red bag got a window seat.|Doors closing. All toes aboard.|That's the express brake!
The watchmaker|The spring|axle|That gear was younger when we started.|A third of a turn. You took a sabbatical.|I just heard a very small swear.|Listen. That's a proper tick.|My minute hand just waved.
Prima|The usher|spotlight|You gave the floor a standing ovation.|I'm dancing in somebody else's light.|Row three just asked for sunglasses.|A spotlight that follows me. Imagine.|That wasn't in the choreography!
Porter Pat|Lost property|case|That suitcase found a better family.|We should put your aim in lost property.|I can hear the china in there.|Twins reunited. Handles intact.|Those were marked fragile.
Rider Three|The mechanic|jacket|Love the jacket. Whose bike is this?|That color clash needs a helmet.|The pedals are purely decorative now.|Matching wheels. Matching sleeves.|Who put cobbles in the shop?
Aunt Bea|The diner|letter|You spilled a whole toast.|Dinner went cold halfway through your entrance.|We saved a seat for that letter.|To the one who couldn't make it.|I wore the good shirt for this.
Paper kid|The subscriber|umbrella|Today's headline is running down the street.|I ordered a paper. That's a puddle.|The crossword is all downhill now.|Dry news. Just how I like it.|Forecast changed to flying papers.
The handler|Ramp crew|trolley|Your parcel just changed terminals.|Those yellow lines are getting lonely.|I hope they packed socks around it.|Right gate. All four wheels.|Carousel's airborne!
Line boss|The packer|can|Another dent. Start a discount shelf.|The can has more job security.|We get paid by the tray, remember?|One can. Factory record.|We sell those still, not sparkling!
The sender|The antenna|lens|The message arrived before your thumb.|One bar and you spent it on that?|I can see the pixels giving up.|Photo sent. Nobody blink.|Now I get five bars sideways.
Chief fitter|The apprentice|spanner|You're tightening my hat.|That axle's been on break longer than me.|The middle gear has trust issues.|Smooth enough to eat off.|Did you leave a nut in there?
Hem|The tailor|button|I'm taking that out of your allowance.|You took a shortcut through the fabric.|I count ten fingers. Check again.|Gold on top. Lovely work.|We've lost the measuring tape!
Pier host|The commuter|ferry|Our ferry now serves the bottom.|You got the passenger's shoes aboard.|I waved so long my arm came off.|All aboard. Even the hat.|That's one way to clear a pier.
Lamp tech|The night guard|bulb|We hired you for a light job.|Three lamps and still no bright ideas.|I know that socket by feel now.|It glows! I can go home.|Who ordered a disco?
Dispatch|Truck driver|shutter|You delivered the truck to the door. Literally.|That bay was green when we started.|Another night shift just started.|Green bay. Zero scratches.|There goes the entire night shift.
Signal chief|The engine|light|You've given us two red lights and a traffic jam.|I can hear the timetable crying.|Nobody move till the windows agree.|Track clear. Whistle away.|I thought we were on rails!
Fly captain|The star|winch|Our star just became a chandelier.|The light got a better entrance.|I said raise the bar once.|Center stage. Cue the roses.|The balcony's in the orchestra!
Buoy keeper|The launch|lantern|We're signaling distress about you.|You sailed past a flashing invitation.|The buoy's still doing all the work.|Light aboard. Harbor clear.|That's a tidal wave with fingerprints.
Photo judge|Chestnut|saddle|We got a lovely picture of last place.|I've seen a faster portrait sitting.|The horse wants to see the negative.|By a nose. An actual nose.|The finish line moved!
Dock boss|The porter|crate|A scale isn't supposed to salute.|Great. All our freight's on one vacation.|I can feel my lunch sliding.|Level enough for coffee.|Your cargo just changed addresses.
Dolly grip|The runner|camera|You filmed a beautiful empty street.|The camera needs a head start.|Can we get a slower actor?|One take. Both knees survived.|Who hired the earthquake?
Proofreader|The printer|proof|That's a color we call expensive.|The match was right under your ink.|We're printing the apology in blue.|Dead match. Run a thousand.|Now every color bleeds!
Sound tech|The roadie|plug|That's the sound of two loose ends.|You plugged silence into silence.|I've got feedback about your feedback.|Clean signal. My ears thank you.|That bass just unplugged itself!
Director|The guest|cue card|You've made a film about cardboard.|The best performance came from the lens cap.|Do I read the card or hide behind it?|Both guests in frame. Cut!|Hold still. This is a documentary!
Guest three|The host|microphone|You gave the last word to the furniture.|Great question. Who has the mic?|I've been nodding for six minutes.|Everyone got a word in. Historic.|You can hear that in the next studio.
The potter|Kiln hand|mallet|You tested the wrong pot to destruction.|We're calling that a limited edition.|I liked it better with a rim.|Put it back before the glaze dries.|That shelf was alphabetized!
East gardener|Pump keeper|pump|One lawn's a lake. One's a biscuit.|Those flowers just put in for a transfer.|I can hear the left tomatoes laughing.|Both gardens drank. Good neighbors.|That's a sprinkler with ambition.
The seller|Bargain hunter|coin|You're bowling with my inventory.|Three coins and you still owe me a bottle.|I think the price just fell.|Sold. Keep the change.|That's a very literal clearance sale.
Tape librarian|The archivist|shuttle|I rewound that miss. Still hurts.|You found the only blank part of the tape.|I'm saving this under avoidable noises.|Playback! Listen to that hiss.|You've just remixed the whole shelf.
`.trim().split('\n').map(row=>row.split('|'));
// Store only IDs of authored jokes. No player text, names or recordings.
const storage='bricklash.lines.1';
let used=new Set(),last=new Map(),timer,end,voice,active=false;
try{used=new Set(JSON.parse(localStorage.getItem(storage)||'[]'))}catch{}
function pick(i,kind,foil,hot,step){
 const [lead,other,p,x,y,aside,win,quake]=cast[i-1],who=foil?other:lead;
 const sets={
  win:[win,'Give the '+p+' a curtain call.','The '+p+' stays. You can come back too.','That '+p+' owes you its career.'],
  shake:[quake,'Did the '+p+' just achieve flight?','Is the '+p+' bolted down?','Gravity lost the '+p+' again!'],
  toss:['The '+p+' gets a seat belt. What about me?','Throw the '+p+' next time!','My stunt double just quit over that '+p+'.'],
  challenge:['Prove it. Start with the '+p+'.','Big talk for someone staring at a '+p+'.','The '+p+' would like a word.'],
  rush:['The '+p+' misses you.','Is the '+p+' on a lunch break?','Your move. The '+p+' gets paid by the hour.'],
  nice:['I forgive you. Ask the '+p+'.','Fine. We share custody of the '+p+'.','All right. You can touch the '+p+'.'],
  loss:[x,y,aside],
  aftershock:[x,y,'You shook the '+p+'. Did that help?','Next time try moving just the '+p+'.'],
  timeout:[x,y,'The '+p+' just celebrated another birthday.','We waited. The '+p+' gave up.'],
  idle:[aside,'Keep an eye on the '+p+'. I know what it did.','I was promised a bigger '+p+'.'],
  miss:[x,y,'What did that '+p+' ever do to you?']
 };
 let pool=sets[kind]||sets.miss;
 // Refer to the actual missed operation, including later steps in three-part sets.
 const task=typeof A!=='undefined'&&A?.i===i?A.steps?.[step]?.[1]?.replace(/[.!]$/,''):null;
 const act=task&&task[0].toLowerCase()+task.slice(1);
 const specific=act&&['loss','miss','timeout','challenge','rush'].includes(kind)?
   ['I said “'+task+'.” Which word got you?', 'We rehearsed this. '+task+'.',
    'Can somebody else '+act+'?', 'New plan. Let the '+p+' supervise.',
    'Next audition, bring someone who can '+act+'.']:[];
 const heat=hot?['Oh hell. ','Damn. ','Well, shit. ']:[];
 const leadin=hot?heat:kind==='win'?['Finally! ','Look at you! ','I take it back. ']:
   kind==='shake'?['Whoa! ','Hold on! ','My teeth! ']:['Hang on. ','For the record. ','Listen. '];
 const details=['loss','miss','timeout','aftershock'].includes(kind)?step?['So close. ','One more move! ']:['Right out of the gate. ']:[];
 const options=[];
 function add(s){if(s.length>92)return;let id=0;for(const c of s)id=(Math.imul(id,31)+c.charCodeAt(0))>>>0;
  if(!used.has(id))options.push({id,text:s,who})}
 const fresh=pool.filter(s=>!last.get(i)?.includes(s));
 function fill(parts,prefixes){for(const line of parts)for(const prefix of prefixes)add(prefix+line)}
 const prefer=kind==='shake'?[quake]:kind==='win'?[win]:kind==='idle'?[aside]:[];
 fill(prefer.filter(v=>fresh.includes(v)),hot?heat:['']);
 if(!options.length)fill(fresh,hot?heat:['']);
 if(!options.length)fill(specific,hot?heat:['']);
 if(!options.length)fill(fresh,[...details,...leadin]);
 if(!options.length)fill(pool,[...details,'',...leadin]);
 if(!options.length){
  const acts=kind==='win'?['promote','pay','thank','applaud','hire']:['hide','rescue','apologize to','check on','warn','insure'];
  const heads=['Somebody','Will somebody please','Can we','Please','Quick,','Could we','Before the next take,','First,','At least','Maybe','For once,','Remind me to'];
  for(const v of acts)for(const h of heads)add(h+' '+v+' the '+p+(/^(Can|Will|Could)/.test(h)?'?':'!'))
 }
 if(!options.length)return null; // retire exhausted material instead of recycling a line
 const line=options[Math.floor(Math.random()*options.length)];
 used.add(line.id);last.set(i,line.text);
 try{localStorage.setItem(storage,JSON.stringify([...used]))}catch{}
 return line
}
function clear(){
 clearTimeout(timer);clearTimeout(end);$('quip').hidden=true;
 if(voice){voice=null;window.speechSynthesis?.cancel()}
 active=false
}
function say(kind,foil=false,delay=0,bank=null){
 clear();
 const line=pick(A.i,kind,foil,audience.spicy,A.step);
 if(!line)return 0;
 const span=cl(.62+line.text.length*.039,1.65,3.75);
 active=true;
 timer=setTimeout(()=>{
  if(document.hidden||nav||party.waiting||director.open){clear();return}
  $('speaker').textContent=line.who;$('words').textContent=line.text;$('quip').hidden=false;
  end=setTimeout(clear,span*1000);
  if(!clicks.audible)return;
  clicks.stopSpeech();
  try{
   const synth=window.speechSynthesis;
   const voices=synth?.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang))||[];
   if(voices.length){
    const u=voice=new SpeechSynthesisUtterance(line.text);
    u.voice=voices[(A.i*3+Number(foil))%voices.length];u.lang=u.voice.lang;
    u.rate=1.19+(A.i%4)*.045;u.pitch=foil?1.34:.8+.08*(A.i%5);
    u.onend=u.onerror=()=>{if(voice===u)voice=null};
    clicks.rememberCue(line.text.toLowerCase().replace(/[^a-z0-9 ]/g,''),span);
    synth.speak(u);return
   }
  }catch{}
  // Without an installed voice keep the comic text, with a one-use studio reaction.
  if(bank){
   const key='clip/'+bank.join('/');
   if(!used.has(key)){used.add(key);try{localStorage.setItem(storage,JSON.stringify([...used]))}catch{}
    clicks.booth(...bank,0,1.12,.83);return}
  }
  clicks.play('fx/squeak',foil?1:-1,.22,.82+Math.random()*.6)
 },delay*1000);
 return span
}
return {say,clear,pick,get active(){return active}}
})();
