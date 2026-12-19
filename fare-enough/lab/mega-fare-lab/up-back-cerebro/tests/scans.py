"""Mobile smoke test for the real scan geometry, transfers and physical fragmentation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e: errors.append(e.text[:350]) if e.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=f=>{window.frame=f;return 1}')
 p.goto(Path(__file__).resolve().parents[1].joinpath('breakaway-v2.html').as_uri()+'?scans',wait_until='domcontentloaded',timeout=90000)
 p.wait_for_function('!!window.yard',polling=150,timeout=90000)
 run=p.evaluate
 assert all(run("window.y=yard;window.s=y.scans;window.t=y.tether;s.ready"))
 assert run("document.querySelectorAll('#sources li').length===9")
 assert run("""s.stock.every(q=>t.bodies.includes(q)&&q.kind==='cargo'&&[q.mass,q.halfX,q.halfY,q.halfZ].every(v=>v>0))""")
 print('All textures and credits loaded. Scans registered.')
 run("""y.renderer.render=()=>{};y.advance(.14);y.draw(.02);window.xyz=q=>{const v=q.root.position.clone();v.y+=q.rise;v.project(y.camera);return [(v.x+1)*195,(1-v.y)*422]};true""")
 print('Target',run('t.target?.name'),run('s.stock.map(q=>[q.name,...xyz(q).map(Math.round)])'))
 assert run('t.peek(...xyz(s.crate))===s.crate')
 assert run('t.tap(...xyz(s.crate))&&t.held===s.crate')
 run('t.drop();y.reset();y.parts.scanLot();y.advance(.18)')
 assert run('t.launch(s.crate,new THREE.Vector3(0,9,0))')
 run('y.advance(3)')
 print('Impact',run('[s.crate.disabled,s.loose.map(q=>[q.disabled,q.root.visible,q.root.position.toArray()])]'))
 assert run('s.crate.disabled&&!s.crate.root.visible&&s.loose.every(q=>!q.disabled&&q.root.visible)')
 assert run('y.smasher.pass(s.loose[0])')
 run('y.advance(6)')
 assert run("y.smasher.made>0")
 run('y.reset()')
 assert run('!s.crate.disabled&&s.crate.root.visible&&s.loose.every(q=>q.disabled&&!q.root.visible)')
 assert run("window.box=s.stock.find(t=>t.scan==='parcel');window.height0=box.halfY;t.launch(box,new THREE.Vector3(0,6,0))")
 run("y.advance(2.3)")
 assert run('box.halfY<height0')
 run('y.reset()')
 assert run('box.halfY===height0')
 assert run("s.axe.root.position.copy(s.crate.root.position);s.axe.root.position.y+=1.6;t.launch(s.axe,new THREE.Vector3(0,-4,0))")
 run("y.advance(.6)")
 assert run("s.crate.disabled&&s.loose.every(q=>q.root.visible)")
 assert not errors,errors
 print('Tap, break, recovery, pressing, cardboard impact and reset passed')
 b.close()
