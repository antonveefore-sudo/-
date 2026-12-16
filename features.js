(() => {
  const $ = (tag, cls, label = '') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = label;
    if (tag === 'button') node.type = 'button';
    return node;
  };
  const web = value => {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch {}
    return '';
  };

  // vCard 3.0 uses CRLF and folds long lines at UTF-8 byte boundaries.
  async function saveCard(links, photo, personal, maxPhone) {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Ерофеев;Антон;;;', 'FN:Антон Ерофеев',
      'ORG:Новые горизонты', 'TITLE:Основатель и руководитель'];
    const esc = str => str.replace(/[\\,;]/g, '\\$&');
    if (web(personal)) lines.push('URL:' + esc(web(personal)));
    if (maxPhone) lines.push('NOTE:MAX — ' + maxPhone);
    for (const [key, , href] of links) {
      if (key === 'phone') lines.push('TEL;TYPE=CELL:' + href.slice(4));
      else if (key === 'email') lines.push('EMAIL;TYPE=INTERNET:' + esc(href.slice(7)));
      else lines.push('URL:' + esc(href));
    }
    if (photo) {
      try {
        const url = new URL(photo, document.baseURI);
        if (url.protocol === 'blob:' || (url.origin === location.origin && /^https?:$/.test(url.protocol))) {
          const image = new Image();
          image.src = url.href;
          await image.decode();
          const canvas = $('canvas','');
          const ratio = Math.min(1, 400 / Math.max(image.width, image.height));
          canvas.width = image.width * ratio;
          canvas.height = image.height * ratio;
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          lines.push('PHOTO;ENCODING=b;TYPE=JPEG:' + canvas.toDataURL('image/jpeg', .85).split(',')[1]);
        }
      } catch { /* Photo is optional. */ }
    }
    const fold = line => {
      let out = '', count = 0;
      for (const c of line) {
        const cp = c.codePointAt(0);
        const size = cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
        if (count + size > 75) { out += '\r\n '; count = 1; }
        out += c;
        count += size;
      }
      return out;
    };
    const file = new Blob([[...lines.map(fold), 'END:VCARD', ''].join('\r\n')], {type:'text/vcard;charset=utf-8'});
    const a = $('a','');
    a.download = 'Anton-Erofeev.vcf';
    a.href = URL.createObjectURL(file);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  function analytics(id) {
    if (!/^[1-9]\d{0,14}$/.test(id) || location.protocol !== 'https:' ||
        self !== top || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return () => {};
    const key = 'ae-analytics-' + id;
    let active = false;
    const goal = name => { if (active) window.ym(Number(id), 'reachGoal', name); };
    const consent = $('aside','ae-consent');
    const allow = $('button','', 'Разрешить');
    const deny = $('button','', 'Отказаться');
    const settings = $('button','ae-settings','Настройки аналитики');
    consent.append($('p','', 'Разрешить Яндекс Метрике собирать статистику посещений, переходов, прокрутки и просмотров видео с помощью cookie?'), allow, deny);
    document.body.append(consent, settings);
    settings.onclick = () => { consent.hidden = false; allow.focus(); };
    function choose(agree) {
      consent.hidden = true;
      try { localStorage.setItem(key, agree ? 'yes' : 'no'); } catch {}
      if (!agree) {
        if (active) { active = false; window.ym(Number(id),'destruct'); }
        return;
      }
      if (active) return;
      active = true;
      if (!window.ym) {
        const ym = window.ym = function () { (ym.a ||= []).push(arguments); };
        ym.l = Date.now();
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://mc.yandex.ru/metrika/tag.js';
        document.head.append(script);
      }
      window.ym(Number(id),'init',{accurateTrackBounce:true, trackLinks:false, clickmap:false, webvisor:false});
    }
    allow.onclick = () => choose(true);
    deny.onclick = () => choose(false);
    try {
      const value = localStorage.getItem(key);
      if (value) choose(value === 'yes');
    } catch {}
    const reached = new Set();
    addEventListener('scroll', () => {
      if (!active) return;
      const range = document.documentElement.scrollHeight - innerHeight;
      for (const depth of [25,50,75,100]) {
        if (range > 0 && scrollY + 1 >= range * depth / 100 && !reached.has(depth)) {
          reached.add(depth);
          goal('scroll_' + depth);
        }
      }
    }, {passive:true});
    for (const event of ['play','ended']) document.addEventListener(event, e => {
      if (e.target instanceof HTMLVideoElement && e.target.closest('#player'))
        goal(event === 'play' ? 'video_play' : 'video_end');
    }, true);
    const section = document.querySelector('[data-recommendations]');
    if (section && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (active && entries.some(e => e.isIntersecting)) {
          goal('recommendations_view');
          observer.disconnect();
        }
      });
      observer.observe(section);
    }
    return goal;
  }

  window.initFeatures = ({contacts:c = {}, metrika = ''}) => {
    if (document.querySelector('#ae-contact')) return;
    const track = analytics(String(metrika).trim());
    const phone = (c.phone || '').replace(/[\s()-]/g,'');
    const links = [
      ['telegram','Telegram',web(c.telegram)], ['whatsapp','WhatsApp',web(c.whatsapp)],
      ['max','MAX',web(c.max)], ['phone','Позвонить',/^\+?\d{7,15}$/.test(phone) && 'tel:' + phone],
      ['email','Написать письмо',/^[^\s@?#:]+@[^\s@?#:]+\.[^\s@?#:]+$/.test(c.email) && 'mailto:' + c.email],
      ['site','Сайт компании',web(c.site)]
    ].filter(row => row[2]);
    const open = $('button','ae-open','Связаться со мной');
    open.setAttribute('aria-haspopup','dialog');
    open.setAttribute('data-contact','');
    const modal = $('dialog','ae-dialog');
    modal.id = 'ae-contact';
    modal.setAttribute('aria-label','Связаться с Антоном Ерофеевым');
    const close = $('button','ae-close','×');
    close.setAttribute('aria-label','Закрыть');
    close.onclick = () => modal.close();
    modal.append(close, $('h2','','Антон Ерофеев'), $('p','','Основатель «Новых горизонтов»'));
    for (const [key, label, href] of links) {
      const a = $('a','ae-link',label);
      a.href = href;
      if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      a.onclick = () => track('contact_' + key);
      modal.append(a);
    }
    const maxPhone = c.max === 'по номеру' && links.some(([key])=>key==='phone') ? phone : '';
    if (maxPhone) {
      const copy = $('button','ae-link ae-max','MAX · Скопировать номер');
      const hint = $('p','',maxPhone);
      hint.setAttribute('role','status');
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(maxPhone);
          hint.textContent = 'Номер скопирован. Вставьте его в поиск MAX.';
          track('contact_max_copy');
        } catch {
          hint.textContent = 'Скопируйте номер для поиска в MAX вручную — ' + maxPhone;
        }
      };
      modal.append(copy,hint);
    }
    if (links.some(([key]) => key !== 'site')) {
      const save = $('button','ae-save','Сохранить контакт');
      save.onclick = () => { track('contact_save'); saveCard(links,c.photo,c.personal,maxPhone); };
      modal.append(save);
    }
    if (links.length) document.body.append(open);
    document.body.append(modal);
    modal.onclick = e => {
      const r = modal.getBoundingClientRect();
      if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) modal.close();
    };
    document.addEventListener('click', e => {
      if (e.target.closest('[data-contact]')) {
        e.preventDefault();
        modal.showModal();
        track('contact_open');
      } else if (!modal.contains(e.target)) {
        const href = e.target.closest('a')?.href;
        if (href?.startsWith('tel:')) track('contact_phone');
        else if (href && href === web(c.site)) track('contact_site');
      }
    });
  };
})();
