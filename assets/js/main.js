import {initTheme} from './theme.js';
import {initReveal} from './reveal.js';
import {initParallax} from './parallax.js';
import {initGallery} from './gallery.js';
import {I18N} from './i18n.js';

const $=(s,r=document)=>r.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const load=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
const link=(txt,href,cls)=>{const a=el('a',cls,txt);a.href=href;if(/^https?:|\.pdf$/i.test(href)){a.target='_blank';a.rel='noopener noreferrer'}return a};
const chips=(box,list)=>{if(list?.length){const r=el('div','row');list.forEach(t=>r.append(el('span','chip',t)));box.append(r)}};
const dlg=$('#dlg'),body=$('#dlg-body');
let quizTimer=null,lang='id',refreshTheme=null;
const stopQuizTimer=()=>{if(quizTimer){clearInterval(quizTimer);quizTimer=null}};
const tr=()=>I18N[lang]||I18N.id;

async function init(){
  try{const saved=localStorage.getItem('lang');if(saved==='en'||saved==='id')lang=saved}catch(e){}
  refreshTheme=initTheme($('#theme'),()=>({dark:tr().darkMode,light:tr().lightMode}));
  document.querySelectorAll('#lang-switch button[data-lang]').forEach(b=>{
    b.addEventListener('click',()=>{if(b.dataset.lang!==lang)setLanguage(b.dataset.lang)});
  });
  await applyLanguage(lang);
  decorate();
  initSpy();
  $('#year').textContent=new Date().getFullYear();
  $('#dlg-close').addEventListener('click',()=>dlg.close());
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  dlg.addEventListener('close',stopQuizTimer);
  initReveal();
  initParallax();
}

async function setLanguage(next){
  lang=next==='en'?'en':'id';
  try{localStorage.setItem('lang',lang)}catch(e){}
  await applyLanguage(lang);
  initReveal();
}

async function applyLanguage(l){
  const t=I18N[l]||I18N.id;
  document.documentElement.lang=l;
  document.title=t.title;
  const metaDesc=$('meta[name="description"]');
  if(metaDesc)metaDesc.setAttribute('content',t.metaDesc);
  document.querySelectorAll('#lang-switch button[data-lang]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.lang===l));
  });
  if(refreshTheme)refreshTheme();
  const skip=$('.skip');if(skip)skip.textContent=t.skip;
  const nav=$('header nav');if(nav)nav.setAttribute('aria-label',t.navLabel);
  const menu=$('#menu');if(menu)menu.textContent=t.menu;
  const cv=$('#cv');if(cv)cv.textContent=t.downloadCv;
  const heroProj=$('#hero a[href="#project"]');if(heroProj)heroProj.textContent=t.viewProjects;
  const heroContact=$('#hero-contact');if(heroContact)heroContact.textContent=t.contactMe;
  const backTop=$('footer a[href="#top"]');if(backTop)backTop.textContent=t.backToTop;
  const dlgClose=$('#dlg-close');if(dlgClose)dlgClose.textContent=t.close;

  Object.entries(t.sections).forEach(([id,cfg])=>{
    const sec=document.getElementById(id);
    if(!sec)return;
    sec.dataset.nav=cfg.nav;
    const h2=sec.querySelector('h2');if(h2)h2.textContent=cfg.title;
    const ghost=sec.querySelector('.ghost');if(ghost&&cfg.ghost!==undefined)ghost.textContent=cfg.ghost;
    if(id==='project'&&cfg.filterLabel){const f=$('#filters');if(f)f.setAttribute('aria-label',cfg.filterLabel)}
    if(id==='galeri'){
      const hint=sec.querySelector('p.mono');if(hint)hint.textContent=cfg.hint;
      const gv=$('#gal-view');if(gv)gv.setAttribute('aria-label',cfg.aria);
    }
    if(id==='kontak'){
      const p=sec.querySelector('p');if(p)p.textContent=cfg.desc;
    }
  });

  const suffix=l==='en'?'-en':'';
  const [site,projects]=await Promise.all([load(`data/site${suffix}.json`),load(`data/projects${suffix}.json`)]);
  if(site)renderSite(site);
  renderProjects((projects||[]).filter(p=>p.visible!==false));
  buildNav();
}

function renderSite(s){
  const t=tr();
  document.querySelectorAll('[data-site]').forEach(n=>{const v=s[n.dataset.site];if(v)n.textContent=v});
  const contacts=[['Email',s.email&&'mailto:'+s.email],['LinkedIn',s.linkedin],['GitHub',s.github]].filter(c=>c[1]);
  const box=$('#contacts');
  box.replaceChildren();
  contacts.forEach(([lbl,h])=>box.append(link(lbl,h,'btn alt')));
  if(s.cv){const a=$('#cv');a.href=s.cv;a.target='_blank';a.rel='noopener noreferrer';a.hidden=false;box.append(link(t.viewCv,s.cv,'btn'))}
  const hasContact=contacts.length>0||!!s.cv;
  $('#kontak').hidden=!hasContact;
  $('#hero-contact').hidden=!hasContact;
  const on=k=>s.sections?.[k]&&s[k]?.length;
  [['achievements','achievements'],['now','now'],['experience','experience'],['stack','stack'],['journey','journey'],['gallery','galeri']].forEach(([k,id])=>{const n=document.getElementById(id);if(n)n.hidden=!on(k)});
  $('#stats').replaceChildren();
  if(on('achievements'))s.achievements.forEach(a=>{
    const d=el('div','card stat');
    const b=el('b',null,a.value);
    if(/^\D*\d+\D*$/.test(String(a.value)))b.dataset.count=a.value;
    d.append(b,el('span',null,a.label));
    $('#stats').append(d);
  });
  $('#journey-list').replaceChildren();
  ['journey'].forEach(k=>{if(on(k))s[k].forEach(i=>{
    const li=el('li','card');
    li.append(el('h3',null,i.title));
    const meta=[i.org,i.period].filter(Boolean).join(' / ');
    if(meta)li.append(el('p','mono',meta));
    if(i.text)li.append(el('p',null,i.text));
    $('#'+k+'-list').append(li);
  })});
  $('#stack-list').replaceChildren();
  if(on('stack'))s.stack.forEach(item=>$('#stack-list').append(el('span','chip',item)));
  if(on('gallery'))initGallery({view:$('#gal-view'),track:$('#gal-track'),items:s.gallery,onOpen:zoom});
  $('#now-list').replaceChildren();
  if(on('now'))s.now.slice(0,5).forEach(n=>{
    const li=el('li');
    li.append(el('span','mono',n.date||''));
    const b=el('div','nb');
    if(n.tag)b.append(el('span','tag',n.tag));
    b.append(el('p',null,n.text));
    if(n.link)b.append(link(t.learnMore,n.link,'more'));
    li.append(b);
    $('#now-list').append(li);
  });
  $('#experience-list').replaceChildren();
  if(on('experience'))s.experience.forEach(i=>{
    const li=el('li','card exp'+(i.photos?.length?' has-ph':''));
    const tx=el('div','exp-t');
    tx.append(el('h3',null,i.title));
    const meta=[i.org,i.period].filter(Boolean).join(' / ');
    if(meta)tx.append(el('p','mono',meta));
    if(i.text)tx.append(el('p',null,i.text));
    li.append(tx);
    if(i.photos?.length){
      const ph=el('div','exp-p');
      i.photos.forEach(src=>{
        const alt=`${t.docPrefix}${i.title}`;
        const b=el('button','ph');
        b.type='button';b.setAttribute('aria-label',t.zoomPhoto);
        const im=el('img');im.src=src;im.alt=alt;im.loading='lazy';
        b.append(im);
        b.addEventListener('click',()=>zoom(src,alt));
        ph.append(b);
      });
      li.append(ph);
    }
    $('#experience-list').append(li);
  });
}

function renderProjects(list){
  if(!list.length){$('#project').hidden=true;return}
  $('#project').hidden=false;
  const cats=[...new Set(list.map(p=>p.category).filter(Boolean))];
  const f=$('#filters');
  f.replaceChildren();
  if(cats.length>1)[tr().allFilter,...cats].forEach((c,i)=>{
    const b=el('button','chip'+(i?'':' on'),c);
    b.type='button';
    b.addEventListener('click',()=>{
      f.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      draw(i?list.filter(p=>p.category===c):list);
    });
    f.append(b);
  });
  draw(list);
}

function draw(list){
  const g=$('#project-list');
  g.replaceChildren();
  list.forEach(p=>{
    const c=el('article','card project in');
    const fig=el('div','shot');
    if(p.image){
      const im=el('img');
      im.src=p.image;im.alt=p.imageAlt||`${tr().previewPrefix}${p.title}`;im.loading='lazy';
      fig.append(im);
    }else{
      fig.classList.add('empty');
      fig.append(el('span',null,p.title.charAt(0)));
    }
    c.append(fig);
    const info=el('div','info');
    if(p.label)info.append(el('span','tag'+(p.status==='soon'?' soon':''),p.label));
    info.append(el('h3',null,p.title),el('p',null,p.summary||''));
    chips(info,p.stack);
    const b=el('button','btn sm',tr().viewDetails);
    b.type='button';
    b.addEventListener('click',()=>openDetail(p));
    info.append(b);
    c.append(info);
    g.append(c);
  });
}

function zoom(src,alt){
  body.replaceChildren();
  const im=el('img','zoom');im.src=src;im.alt=alt;
  body.append(im);
  dlg.showModal();
  dlg.scrollTop=0;
}

function openDetail(p){
  body.replaceChildren();
  const h=el('h2',null,p.title);h.id='dlg-title';
  body.append(h,el('p',null,p.summary||''));
  if(p.gallery?.length){
    const gl=el('div','gallery');
    p.gallery.forEach(s=>{const im=el('img');im.src=s;im.alt=`${tr().previewPrefix}${p.title}`;im.loading='lazy';gl.append(im)});
    body.append(gl);
  }
  chips(body,p.stack);
  const row=el('div','row');
  [['Demo',p.links?.demo],['Repo',p.links?.repo]].forEach(([t,u])=>{if(u)row.append(link(t,u,'btn alt'))});
  if(p.game){const g=el('button','btn',tr().playGame);g.type='button';g.addEventListener('click',startQuiz);row.append(g)}
  body.append(row);
  dlg.showModal();
  dlg.scrollTop=0;
}

function ellaSvg(mood='happy'){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 80 80');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('ella');
  if(mood==='excited')svg.classList.add('jump');
  if(mood==='sad')svg.classList.add('shake');
  const eyeRy=mood==='thinking'?'2':'3.5';
  const blush=mood==='excited'?'0.85':mood==='sad'?'0.2':'0.55';
  const mouth=mood==='excited'?'M30 44 Q40 53 50 44':mood==='sad'?'M33 50 Q40 43 47 50':mood==='thinking'?'M34 47 Q40 47 46 47':'M33 44 Q40 50 47 44';
  svg.innerHTML=`<ellipse cx="15" cy="44" rx="11" ry="14" fill="#2BA8A2"/><ellipse cx="15" cy="44" rx="7" ry="9" fill="#8ad6d1"/><ellipse cx="65" cy="44" rx="11" ry="14" fill="#2BA8A2"/><ellipse cx="65" cy="44" rx="7" ry="9" fill="#8ad6d1"/><circle cx="40" cy="38" r="24" fill="#3CC4BD"/><ellipse cx="31" cy="34" rx="5.5" ry="6.5" fill="#fff"/><ellipse cx="32" cy="35" rx="3.5" ry="${eyeRy}" fill="#0b1a19"/><circle cx="33" cy="34" r="1.2" fill="#fff"/><ellipse cx="49" cy="34" rx="5.5" ry="6.5" fill="#fff"/><ellipse cx="50" cy="35" rx="3.5" ry="${eyeRy}" fill="#0b1a19"/><circle cx="51" cy="34" r="1.2" fill="#fff"/><ellipse cx="24" cy="42" rx="5" ry="3" fill="#FFD23F" fill-opacity="${blush}"/><ellipse cx="56" cy="42" rx="5" ry="3" fill="#FFD23F" fill-opacity="${blush}"/><path d="${mouth}" stroke="#0b1a19" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  return svg;
}

async function startQuiz(){
  stopQuizTimer();
  const qz=tr().quiz;
  const suffix=lang==='en'?'-en':'';
  const qs=await load(`data/quiz${suffix}.json`);
  if(!qs?.length){body.replaceChildren(el('p',null,qz.unavailable));return}
  const TIME=15,XP_PER=10,KEYS=['A','B','C','D'];
  let i=0,benar=0,salah=0,xp=0;
  const show=()=>{
    stopQuizTimer();
    body.replaceChildren();
    dlg.scrollTop=0;
    if(i>=qs.length){
      const pct=Math.round((benar/qs.length)*100);
      const head=el('div','quiz-ella');
      head.append(ellaSvg(pct>=60?'excited':'happy'),el('h2',null,qz.doneTitle));
      const stats=el('div','quiz-stat');
      stats.append(el('span','chip',`+${xp} XP`),el('span','chip',`${qz.correct}: ${benar}`),el('span','chip',`${qz.wrong}: ${salah}`),el('span','chip',`${qz.score}: ${pct}%`));
      const r=el('button','btn',qz.playAgain);
      r.type='button';
      r.addEventListener('click',()=>{i=0;benar=0;salah=0;xp=0;show()});
      body.append(head,el('p',null,qz.summary(benar,qs.length)),stats,r);
      r.focus();
      return;
    }
    const q=qs[i];
    let left=TIME,done=false;
    const head=el('div','quiz-head');
    const top=el('div','quiz-top');
    const progTxt=el('span','mono',qz.progress(i+1,qs.length));
    const timerTxt=el('span','mono',`⏱ ${left}s`);
    const xpBadge=el('span','quiz-xp',`★ ${xp} XP`);
    top.append(progTxt,timerTxt,xpBadge);
    const pBar=el('div','quiz-bar'),pFill=el('div','quiz-fill');
    pFill.style.width=`${(i/qs.length)*100}%`;
    pBar.append(pFill);
    const tBar=el('div','quiz-bar quiz-tbar'),tFill=el('div','quiz-tfill');
    tFill.style.width='100%';
    tBar.append(tFill);
    head.append(top,pBar,tBar);

    const ellaWrap=el('div','quiz-ella');
    let ella=ellaSvg('happy');
    const qTitle=el('h2',null,q.q);
    ellaWrap.append(ella,qTitle);

    const fb=el('p','fb');
    fb.setAttribute('aria-live','polite');
    fb.hidden=true;

    const setMood=m=>{const next=ellaSvg(m);ella.replaceWith(next);ella=next};
    const nextBtn=()=>{
      const n=el('button','btn',i+1<qs.length?qz.next:qz.seeResult);
      n.type='button';
      n.addEventListener('click',()=>{i++;show()});
      body.append(n);
      n.focus();
    };
    const lock=(chosen,timedOut=false)=>{
      if(done)return;
      done=true;
      stopQuizTimer();
      const btns=[...body.querySelectorAll('.opt')];
      btns.forEach((x,idx)=>{
        x.disabled=true;
        if(idx===q.answer)x.classList.add(chosen===q.answer?'ok':'reveal');
      });
      const ok=chosen===q.answer;
      if(ok){
        benar++;xp+=XP_PER;
        xpBadge.textContent=`★ ${xp} XP`;
        xpBadge.classList.add('pop');
        setMood('excited');
        fb.textContent=qz.correctFb(XP_PER);
        fb.classList.remove('no');
      }else{
        salah++;
        if(chosen>=0)btns[chosen]?.classList.add('no');
        setMood('sad');
        fb.textContent=(timedOut?qz.timeUp:qz.wrongFb)+`${qz.answerPrefix}${q.options[q.answer]}`;
        fb.classList.add('no');
      }
      fb.hidden=false;
      nextBtn();
    };

    body.append(head,ellaWrap);
    q.options.forEach((o,k)=>{
      const b=el('button','opt');
      b.type='button';
      b.append(el('span','opt-k',KEYS[k]||String(k+1)),el('span',null,o));
      b.addEventListener('click',()=>lock(k));
      body.append(b);
    });
    body.append(fb);

    quizTimer=setInterval(()=>{
      left--;
      timerTxt.textContent=`⏱ ${left}s`;
      const pct=(left/TIME)*100;
      tFill.style.width=`${pct}%`;
      tFill.classList.toggle('danger',pct<=30);
      tFill.classList.toggle('warn',pct>30&&pct<=55);
      if(left===5)setMood('thinking');
      if(left<=0)lock(-1,true);
    },1000);
  };
  show();
}

function decorate(){
  const ghost={tentang:'Tentang',achievements:'Hasil',project:'Project',now:'Progres',experience:'Kerja',stack:'Stack',journey:'Jejak',galeri:'Galeri',kontak:''};
  const deco={project:'ring o3',now:'disc o1',experience:'ring o3',galeri:'ring o4',achievements:'disc o2',stack:'disc o1',journey:'ring o3'};
  document.querySelectorAll('section[data-nav]').forEach(s=>{
    const add=(cls,speed,txt)=>{
      const n=el('span','lyr '+cls,txt);
      n.dataset.speed=speed;n.setAttribute('aria-hidden','true');
      s.prepend(n);
    };
    if(deco[s.id]&&!s.querySelector('.ring,.disc'))add(deco[s.id],-.2);
    if(ghost[s.id]&&!s.querySelector('.ghost'))add('ghost sg',.3,ghost[s.id]);
    if(!s.querySelector('.dots'))add('dots',.45);
  });
}
function initSpy(){
  const links=[...document.querySelectorAll('#links a')];
  if(!links.length||!('IntersectionObserver' in window))return;
  const map=new Map(links.map(a=>[a.getAttribute('href').slice(1),a]));
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    links.forEach(a=>{a.classList.remove('on');a.removeAttribute('aria-current')});
    const a=map.get(e.target.id);
    if(a){a.classList.add('on');a.setAttribute('aria-current','true')}
  }),{rootMargin:'-45% 0px -50% 0px'});
  map.forEach((a,id)=>{const s=document.getElementById(id);if(s)io.observe(s)});
}

function buildNav(){
  const ul=$('#links');
  ul.replaceChildren();
  document.querySelectorAll('section[data-nav]:not([hidden])').forEach(s=>{
    const li=el('li');li.append(link(s.dataset.nav,'#'+s.id));ul.append(li);
  });
  if(buildNav.done)return;
  buildNav.done=true;
  const closeNav=()=>{
    $('header').classList.remove('open');
    $('#menu').setAttribute('aria-expanded','false');
  };
  $('#menu').addEventListener('click',e=>{
    const o=$('header').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded',String(o));
  });
  ul.addEventListener('click',closeNav);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
  document.addEventListener('click',e=>{if(!$('header').contains(e.target))closeNav()});
}

init();