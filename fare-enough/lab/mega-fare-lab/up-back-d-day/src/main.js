/* Boot. In a browser D.gfx is true. In Node the same code runs without drawing. */
if(typeof document!=='undefined'&&document.getElementById&&document.getElementById('view')){D.gfx=true;D.init();let last=0;const loop=t=>{requestAnimationFrame(loop);const dt=last?Math.min(.1,(t-last)/1000):D.DT;last=t;if(D.manual)return;D.frame(dt);D.render()};requestAnimationFrame(loop)}
