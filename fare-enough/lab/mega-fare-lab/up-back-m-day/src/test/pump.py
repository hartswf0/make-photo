# steps the page's clock by hand, so a slow computer sees the same game
INIT="""(()=>{const real=window.requestAnimationFrame.bind(window);let q=[],t=0,man=false;window.requestAnimationFrame=f=>{if(!man)return real(x=>{t=Math.max(t,x);f(x)});q.push(f);return q.length};window.__man=()=>{man=true};window.__pump=(n,ms=22)=>{for(let i=0;i<n;i++){t+=ms;const a=q;q=[];for(const f of a)f(t)}}})()"""
