export function initTheme(btn, getLabels = () => ({ dark: 'Mode gelap', light: 'Mode terang' })){
  const root=document.documentElement;
  const set=t=>{
    root.dataset.theme=t;
    btn.setAttribute('aria-pressed',String(t==='dark'));
    const l=getLabels();
    btn.textContent=t==='dark'?l.light:l.dark;
  };
  let t=root.dataset.theme||'light';
  set(t);
  btn.addEventListener('click',()=>{t=t==='dark'?'light':'dark';set(t);try{localStorage.setItem('theme',t)}catch(e){}});
  return ()=>set(t);
}
