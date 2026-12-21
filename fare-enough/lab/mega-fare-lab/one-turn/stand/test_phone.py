"""Optional Playwright test. A mock Web Bluetooth peripheral, no radio needed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as engine:
    browser=engine.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if 'CHROMIUM' in os.environ else {}))
    page=browser.new_page(viewport={'width':390,'height':840})
    page.add_init_script("""
      window.writes=[];
      const ch = new EventTarget();
      ch.startNotifications=async()=>ch;
      ch.writeValueWithResponse=async(bytes)=>{
        if(bytes[0]!==6)throw Error('Invalid opcode');
        window.writes.push(new TextDecoder().decode(bytes.slice(1)));
      };
      window.pushLine = msg => {
        ch.value=new DataView(new Uint8Array([1,...new TextEncoder().encode(msg)]).buffer);
        ch.dispatchEvent(new Event('characteristicvaluechanged'));
      };
      const d = new EventTarget();
      d.gatt={connect:async()=>d.gatt,disconnect:()=>{},connected:true,
        getPrimaryService:async()=>({getCharacteristic:async()=>ch})};
      Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>d}});
    """)
    page.goto(Path(__file__).with_name('phone.html').resolve().as_uri())
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    page.click('#pair')
    page.wait_for_function("document.querySelector('#meter').textContent.includes('waiting')")
    page.evaluate("pushLine('HO');pushLine('ME INDEX\\nEYE 61\\n')")
    page.wait_for_timeout(550)
    page.evaluate("pushLine('EYE 58\\n')")
    page.click('#arm')
    page.wait_for_function("writes.includes('.H')")
    page.evaluate("pushLine('READY 1\\nIDLE 1\\n')")
    page.click('button:has-text("Joyful")')
    page.evaluate("document.querySelector('#vend').click();document.querySelector('#vend').click()")
    page.wait_for_function("writes.includes('V1\\n')")
    page.evaluate("pushLine('RUN 1\\nVER');pushLine('IFY\\nOK 1\\nREADY 2\\n')")
    assert page.is_enabled('#vend')
    assert page.evaluate("writes.filter(m=>m.startsWith('V')).length===1 && writes.every(m=>['.','.H','V1\\n'].includes(m))")
    page.click('#stop')
    page.wait_for_function("writes.includes('X')")
    assert not page.is_enabled('#vend')
    print('PASS · fragmented status, heartbeat, manual arm, one vend on double tap, no mood on wire, stop')
    browser.close()
