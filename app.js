'use strict';
const main=document.querySelector('main');
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const src=v=>/^(https:\/\/|media\/|blob:)/.test(v)?esc(v):'';
const photo=(s,t)=>src(s)?`<img class="shot" loading="lazy" src="${src(s)}" alt="${esc(t)}">`:'';
const copy=t=>esc(t).split('\n\n').map(p=>'<p>'+p+'</p>').join('');
const play='<svg viewBox="0 0 24 24" width="21" aria-hidden="true"><path fill="currentColor" d="M7 4L20 12 7 20Z"/></svg>';
function render(d){
 const {hero:h,bio,team,company:c,contacts:k}=d;
 const projects=d.projects.filter(p=>src(p.video)),reviews=d.reviews.filter(r=>r.name&&r.text);
 const label=t=>'<small>'+esc(t)+'</small>';
 const story=(id,name,a)=>`<section id="${id}" class="split"><div>${label(name)}<h2>${esc(a.title)}</h2>${photo(a.photo,a.title)}</div><div>${copy(a.text)}</div></section>`;
 const link=src(k.site)?`<a class="out" href="${src(k.site)}" target="_blank" rel="noopener">Сайт компании ↗</a>`:'';
 const logo=src(d.logo)?`<img class="logo" src="${src(d.logo)}" alt="Новые горизонты">`:'Новые горизонты';
 document.title=d.seo.title;
 main.innerHTML=`
 <div id="top">
 <img class="cover" src="${src(h.poster)||'media/moscow.jpg'}" fetchpriority="high" alt="">
 ${src(h.video)?'<video class="cover" muted loop playsinline preload="none"></video>':''}
 <header><a href="#company">${logo}</a>
 <nav id="links"><a href="#about">Обо мне</a><a href="#company">Компания</a>${projects.length?'<a href="#projects">Проекты</a>':''}<a href="#values">Принципы</a><a href="#team">Команда</a><a href="#contact">Контакты</a></nav>
 <span class="city"><svg width="17" height="21" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 22S2 14 2 9a8 8 0 1116 0c0 5-8 13-8 13Z"/><circle cx="10" cy="9" r="3"/></svg>Москва</span>
 <button id="menu" aria-expanded="false" aria-controls="links">Меню</button></header>
 <div class="intro">${label(h.subtitle)}<h1>${esc(h.title)}</h1>
 <div class="motto">${esc(h.motto)}</div>
 ${projects.length?`<button class="watch" data-film="0"><i>${play}</i>Смотреть проекты</button>`:''}</div>
 <div class="bottom"><a href="#about"><span>↓</span>Листайте вниз</a>${src(h.video)?'<button id="pause">Включить видео</button>':''}</div>
 </div>
 ${story('about','Обо мне',bio)}
 <section id="company">${label('Инженерная компания')}<h2>${esc(c.title)}</h2>
 <div class="stats">${c.stats.map(s=>`<div><strong>${esc(s.value)}</strong>${esc(s.label)}</div>`).join('')}</div>
 <div class="split"><div>${copy(c.text)}${link}</div><div>${copy(c.services)}</div></div></section>
 ${projects.length?`<section id="projects">${label('Избранные проекты')}<h2>Инженерия моими глазами</h2>
 <div class="films">${projects.map((p,i)=>`<button data-film="${i}"><span>${photo(p.poster,'')}<i>${play}</i></span>${esc(p.title)}</button>`).join('')}</div></section>`:''}
 <section id="values">${label('Как я работаю')}<h2>Мои принципы</h2>
 ${d.principles.map((a,i)=>`<details ${i?'':'open'}><summary>${esc(a.title)}</summary>${copy(a.text)}</details>`).join('')}</section>
 ${story('team','Люди',team)}
 ${reviews.length?`<section data-recommendations><h2>Рекомендации партнёров</h2>${reviews.map(r=>`<article>${photo(r.photo,r.name)}${copy(r.text)}<b>${esc(r.name)}</b> · ${esc(r.role)}</article>`).join('')}</section>`:''}
 <section id="life">${label('Личное')}<h2>За пределами бизнеса</h2>
 <div class="life">${d.life.map(a=>`<article>${photo(a.photo,a.title)}<h3>${esc(a.title)}</h3>${copy(a.text)}</article>`).join('')}</div></section>
 <section id="contact">${label('Контакты')}<h2>Давайте знакомиться</h2>
 <p>Буду рад обсудить ваш проект или встретиться за чашкой кофе.</p>
 ${/^\+?\d+$/.test(k.phone)?`<a class="phone" href="tel:${esc(k.phone)}">${esc(k.phone.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/,'$1 $2 $3-$4-$5'))}</a>`:''}
 <button class="out" data-contact>Все способы связи ↗</button>
 <footer><a href="#top">${logo}</a>${link}<a href="#top">Наверх ↑</a></footer></section>
 <dialog id="player"><div><button class="close" aria-label="Закрыть">×</button><video controls playsinline></video><p></p><button class="next">Следующий проект →</button></div></dialog>`;
 const $=s=>main.querySelector(s),menu=$('#menu'),nav=$('nav');
 function toggle(on){nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on);menu.textContent=on?'Закрыть':'Меню'}
 menu.onclick=()=>toggle(!nav.classList.contains('open'));
 nav.onclick=()=>toggle(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
 const bg=$('video.cover'),pause=$('#pause');
 if(bg){
   bg.onplay=()=>pause.textContent='Пауза';
   bg.onpause=()=>pause.textContent='Включить видео';
   bg.onerror=()=>{bg.hidden=true;pause.hidden=true};
   pause.onclick=()=>{if(!bg.src)bg.src=h.video;bg.paused?bg.play().catch(()=>{}):bg.pause()};
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData)pause.click();
 }
 const dialog=$('#player'),film=$('#player video'),caption=$('#player p');
 let current=0,resume=false;
 function show(i){
  current=i;
  const item=projects[i];
  if(!dialog.open){resume=bg&&!bg.paused;bg?.pause();dialog.showModal()}
  film.poster=item.poster||'';film.src=item.video;caption.textContent=[item.title,item.text].filter(Boolean).join(' · ');
  film.play().catch(()=>{});
 }
 film.onerror=()=>{if(dialog.open)caption.textContent='Видео временно недоступно. Попробуйте следующий проект.'};
 main.querySelectorAll('[data-film]').forEach(b=>b.onclick=()=>show(+b.dataset.film));
 $('.next').onclick=()=>show((current+1)%projects.length);
 $('.next').hidden=projects.length<2;
 $('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onclose=()=>{film.pause();film.removeAttribute('src');film.load();if(resume)bg.play().catch(()=>{})};
 window.initFeatures(d);
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
if(window.parent!==window&&location.search==='?preview=1'){
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='preview')render(e.data.data)});
}else if(document.querySelector('#initial'))render(JSON.parse(document.querySelector('#initial').textContent));
else if(location.protocol==='file:')location.replace('dist/index.html');
else fetch('content.json',{cache:'no-store'}).then(r=>r.json()).then(render).catch(()=>main.insertAdjacentHTML('beforeend','<p>Не удалось загрузить страницу. Обновите её.</p>'));
