'use strict';
// Plates are permanent route IDs. Lamps describe equipment offered by the host,
// never a claim that a webcam, network session or gamepad is connected.
const Dash=(()=>{
 const art={
  stick:['Thumb stick','M3 16h18l-1 5H4zM12 16V9m-4-4a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
  touch:['Touch','M9 13V5a1.6 1.6 0 0 1 3.2 0v6-2a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v4l-3 6H9l-6-7a2 2 0 0 1 3-2l3 2M5 8a6 6 0 0 1 11-5'],
  pad:['Gamepad','M7 6h10q3 0 4 5l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-5 4-5ZM6 11h4m-2-2v4m7-1h.5m2-2h.5'],
  hand:['Hand tracking','M2 7V2h5m10 0h5v5M2 17v5h5m10 0h5v-5M7 9v5l3 5h5l3-5V8m-8 4V6m3 6V4m3 8V6'],
  head:['Head tracking','M6 21v-5c-6-7 0-15 7-13q5 1 5 6l3 5h-4v4h-4v3M9 9h6m-3-3v6'],
  press:['Smasher / press','M3 21V3h18v18M7 4h10v4H7zM12 8v4m-5 0h10M6 20h12m-10-3 2-2 3 2 2-2 2 2'],
  garage:['Garage','M2 21V8l10-6 10 6v13M6 21V10h12v11M6 13h12m-12 4h12'],
  coop:['Co-op','M2 20v-3q0-4 5-4t5 4v3M12 17q0-4 5-4t5 4v3M4 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0m10 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  studs:['Brick tools','M3 9h18v11H3zM5 9V5h5v4m4 0V5h5v4M7 15h10'],
  damage:['Vehicle damage','M2 9h3v8H2m3-6h4l3-4h6l3 4v7h-3l-1-2h-6l-2 2H5m9-14-4 8h5l-4 9'],
  mount:['CARVE swap','M2 6h19l-4-4m4 16H3l4 4M4 11h4m8 0h4M9 9v5h6V9z'],
  wrench:['Garage tools','M14 9a6 6 0 0 1 7-7l-4 4 1 3 3 1 2-2a6 6 0 0 1-8 5L7 21a3 3 0 0 1-4-4l8-8z'],
  speed:['Performance','M3 18a10 10 0 1 1 18 0H3zm9-4 5-7M5 13h1m1-5 1 1m4-4v1m6 7h1'],
  road:['Route','M3 22 9 2m6 0 6 20M12 4v2m0 4v3m0 4v4'],
  wheel:['Wheel','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m4 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0m6-6v6l-5 3m5-3 5 3'],
  camera:['Camera','M2 7h5l2-3h6l2 3h5v13H2zm6 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
  sky:['Sky','M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0m5-10v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'],
  steering:['Steering','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m1-2h18M4 12l6 3 1 6m9-9-6 3-1 6']
 };
 const numbers={
 one:'OY-047',forge:'FG-048',wheel:'LW-001',country:'XC-001',v2:'BV-002',mountain:'MT-026',bet:'BB-007',chorus:'WC-005',slop:'SF-001',feeder:'SF-002',breakaway:'BV-001',cerebro:'UB-004',garden:'SG-001',rain:'AR-001',
 coast:'CV-001',jump:'CV-002',shock:'CV-003',cross:'CV-004',old:'CT-002',contact:'CT-004',
 paris:'FR-014',impact:'IM-001',highway:'HW-001',exc:'HW-032',truck:'HW-014',
 river:'LR-001',preview:'LR-002',leonidas:'LN-300',rocky:'RT-001',ldraw:'LR-003',porch:'BP-001',technic:'TC-001',dig:'TC-032',tow:'TC-014',loader:'TC-027',garage:'TC-004',
 silt:'SL-001',swarm:'SL-002',choir:'DC-001',attack:'DC-002',turn:'OT-001',orbit:'OT-008',rise:'OT-009',bench:'OT-010',office:'CB-001',road:'CB-002',head:'HB-001',jib:'CB-003',pilot:'AX-001',sled:'LN-002',reel:'BB-300'
 };
 const mounts=['one','country','v2','mountain'];
 const crew='breakaway v2 mountain bet slop feeder chorus';
 const withLamp={
  stick:'one forge wheel',pad:'one forge',hand:crew+' office road head jib',head:crew+' office road head jib paris impact highway truck exc',
  press:crew+' one forge country wheel cerebro',garage:crew+' coast jump shock cross paris',coop:crew,
  studs:crew+' rocky ldraw porch technic dig tow loader garage office road head jib',
  damage:crew+' one forge country cerebro jump shock cross highway impact truck exc river preview rocky ldraw porch technic dig tow loader garage',
  mount:mounts.join(' '),touch:'one forge wheel country garden rain cerebro '+crew+' coast jump shock cross paris impact highway truck exc silt swarm choir attack river preview leonidas rocky ldraw porch technic dig tow loader garage turn orbit rise bench office road head jib'
 };
 const keys=['touch','stick','pad','hand','head','press','garage','coop','studs','damage','mount'];
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+art[k][1]+'"/></svg>';
 function spec(id){
  const tag=numbers[id],r=records[id],lights=keys.filter(k=>withLamp[k].split(' ').includes(id));
  return {id,tag,code:tag.split('-')[0],make:({one:'Up Back',turn:'Mechanisms',office:'Motion studies',river:'Up Back'})[id]||r.group,model:r.title,lights,mount:mounts.includes(id)}
 }
 const plate=id=>'<span class="regplate">'+numbers[id]+'</span>';
 const lamps=(id,list=keys)=>list.map(k=>{
  const on=spec(id).lights.includes(k);
  const label=art[k][0]+(on?' · Equipped':' · Unlisted');
  return '<span class="lamp '+(on?'on':'')+'" role="img" title="'+label+'" aria-label="'+label+'">'+svg(k)+'</span>'
 }).join('');
 const badge=id=>'<span class="dash-id">'+plate(id)+'<span class="lamp-set">'+lamps(id,spec(id).lights)+'</span></span>';
 const name=k=>art[k][0];
 return {spec,keys,mounts,plate,lamps,badge,svg,name}
})();
