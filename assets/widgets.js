// Shared widgets: option payoff diagrams and binomial trees. Used by slides and site.
(function(){
const NS='http://www.w3.org/2000/svg';
function el(n,a,t){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;return e}
function legValue(l,S){const q=l.pos==null?1:l.pos;const p=l.prem||0;
  if(l.type==='call')return q*(Math.max(S-l.K,0)-p);
  if(l.type==='put')return q*(Math.max(l.K-S,0)-p);
  if(l.type==='stock')return q*(S-(l.K||0));
  if(l.type==='bond')return q*((l.K||0)-p);
  return 0}
function payoff(div){
  let legs;try{legs=JSON.parse(div.dataset.legs)}catch(e){div.textContent='[bad payoff spec]';return}
  const r=(div.dataset.range||'0,100').split(',').map(Number);const lo=r[0],hi=r[1];
  const W=860,H=480,L=90,R=30,T=30,B=84;
  const ks=[...new Set(legs.filter(l=>l.K!=null&&l.type!=='bond').map(l=>l.K))].filter(k=>k>lo&&k<hi).sort((a,b)=>a-b);
  const xs=[lo,...ks,hi];
  const total=S=>legs.reduce((s,l)=>s+legValue(l,S),0);
  const showLegs=div.dataset.showlegs==='1';
  let ys=xs.map(total);if(showLegs)legs.forEach(l=>xs.forEach(x=>ys.push(legValue(l,x))));
  let ymin=Math.min(0,...ys),ymax=Math.max(0,...ys);if(ymax-ymin<1e-9){ymax=1;ymin=-1}
  const pad=(ymax-ymin)*0.12;ymin-=pad;ymax+=pad;
  const X=x=>L+(x-lo)/(hi-lo)*(W-L-R),Y=y=>T+(ymax-y)/(ymax-ymin)*(H-T-B);
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,class:'payoff-svg'});
  svg.appendChild(el('line',{x1:L,y1:Y(0),x2:W-R,y2:Y(0),class:'ax'}));
  svg.appendChild(el('line',{x1:L,y1:T,x2:L,y2:H-B,class:'ax'}));
  ks.forEach(k=>{svg.appendChild(el('line',{x1:X(k),y1:T,x2:X(k),y2:H-B,class:'grid'}));svg.appendChild(el('text',{x:X(k),y:H-B+28,class:"tick",'text-anchor':'middle'},'K='+k))});
  [ymin+pad,0,ymax-pad].forEach(v=>{if(Math.abs(v)<1e-9&&v!==0)return;svg.appendChild(el('text',{x:L-12,y:Y(v)+8,class:'tick','text-anchor':'end'},(Math.round(v*100)/100).toString()))});
  const path=f=>xs.map((x,i)=>(i?'L':'M')+X(x).toFixed(1)+' '+Y(f(x)).toFixed(1)).join(' ');
  if(showLegs)legs.forEach((l,i)=>svg.appendChild(el('path',{d:path(S=>legValue(l,S)),class:'leg leg'+(i%4)})));
  svg.appendChild(el('path',{d:path(total),class:'tot'}));
  svg.appendChild(el('text',{x:W-R,y:H-10,class:"lab",'text-anchor':'end'},div.dataset.xlabel||'Stock price at expiration (S_T)'));
  svg.appendChild(el('text',{x:L+10,y:T+6,class:'lab'},div.dataset.ylabel||(legs.some(l=>l.prem)?'Profit':'Payoff')));
  div.innerHTML='';div.appendChild(svg);
  if(div.dataset.title){const c=document.createElement('div');c.className='wcap';c.textContent=div.dataset.title;div.appendChild(c)}
}
function tree(div){
  let spec;try{spec=JSON.parse(div.dataset.tree)}catch(e){div.textContent='[bad tree spec]';return}
  const lv=spec.levels;const n=lv.length;const maxRows=lv[n-1].length;
  const W=Math.max(700,n*330),rowH=spec.rowH||150,H=Math.max(maxRows*rowH,300)+40,bw=spec.boxW||250;
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,class:'tree-svg'});
  const pos=(i,j)=>{const cnt=lv[i].length;const x=40+bw/2+i*((W-80-bw)/Math.max(n-1,1));const span=(cnt-1)*rowH*(maxRows>1?(maxRows-1)/Math.max(cnt-1,1)*Math.min(1,(i+0.0001)/(n-1||1)):1);const y=H/2-span/2+(cnt>1?j*span/(cnt-1):0);return[x,y]};
  for(let i=0;i<n-1;i++)for(let j=0;j<lv[i].length;j++){const[x1,y1]=pos(i,j);[j,j+1].forEach(k=>{if(k<lv[i+1].length){const[x2,y2]=pos(i+1,k);svg.appendChild(el('line',{x1:x1+bw/2,y1,x2:x2-bw/2,y2,class:'edge'}))}})}
  for(let i=0;i<n;i++)lv[i].forEach((t,j)=>{const[x,y]=pos(i,j);const lines=String(t).split('|');const bh=26+lines.length*36;const hl=String(t).startsWith('*');
    svg.appendChild(el('rect',{x:x-bw/2,y:y-bh/2,width:bw,height:bh,rx:14,class:'node'+(hl?' hl':'')}));
    lines.forEach((s,q)=>svg.appendChild(el('text',{x,y:y-bh/2+40+q*36,class:'ntext','text-anchor':'middle'},s.replace(/^\*/,''))))});
  div.innerHTML='';div.appendChild(svg);
  if(div.dataset.title){const c=document.createElement('div');c.className='wcap';c.textContent=div.dataset.title;div.appendChild(c)}
}
window.renderWidgets=function(root){(root||document).querySelectorAll('.payoff:not([data-done])').forEach(d=>{d.dataset.done=1;payoff(d)});(root||document).querySelectorAll('.tree:not([data-done])').forEach(d=>{d.dataset.done=1;tree(d)})};
})();
