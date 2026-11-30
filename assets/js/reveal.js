const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function count(n){
  const m=String(n.dataset.count).match(/^(\D*)(\d+)(\D*)$/);
  if(!m)return;
  const [,pre,num,suf]=m,to=+num;
  if(reduce){n.textContent=pre+to+suf;return}
  let s=null;
  const step=t=>{s??=t;const p=Math.min((t-s)/900,1);n.textContent=pre+Math.round(to*p)+suf;if(p<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
export function initReveal(){
  const items=document.querySelectorAll('.card:not(.in),[data-reveal]');
  const show=t=>{t.classList.add('in');t.querySelectorAll('[data-count]').forEach(count)};
  if(reduce||!('IntersectionObserver' in window)){items.forEach(show);return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting&&e.boundingClientRect.top>=0)return;
    show(e.target);io.unobserve(e.target);
  }),{threshold:.1});
  items.forEach(i=>io.observe(i));
}