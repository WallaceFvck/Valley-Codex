(() => {
  if (top !== self || location.hostname !== 'www.google.com') return;
  const hint = 'Stardew Valley 1.6 PC. Answer concisely in {{lang}}, using localized game names. Prefer {{origin}} as a source. Do not invent details.';
  const selector = 'textarea.ITIRGe,textarea[placeholder*="Pergunte"]';
  function prepare(field) {
    if (!field || !field.value.trim() || field.value.includes(hint)) return;
    const value = field.value;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(field, value + '\n\n' + hint);
    field.dispatchEvent(new Event('input', {bubbles:true}));
    setTimeout(() => {
      if (field.isConnected && field.value.endsWith(hint)) {
        setter.call(field, value);
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }, 900);
  }
  window.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches?.(selector)) prepare(e.target);
  }, true);
  window.addEventListener('click', e => {
    const b = e.target.closest?.('button,[role=button]');
    if (!b || !/Enviar|Send|Submit|Senden|Envoyer|Invia|送信|보내기|전송|Küldés|Отправить|Gönder|发送|Pesquisar/i.test(b.getAttribute('aria-label') || b.title || '')) return;
    prepare([...document.querySelectorAll(selector)].find(t=>t.offsetWidth && t.value.trim()));
  }, true);
  function clean(node) {
    if (node.nodeType === 3) {
      if (/^(Atualizações|Updates)$/i.test(node.data.trim())) {
        const control=node.parentElement?.closest('button,[role="button"],[role="tab"],summary,a, [jsaction]');
        if (control && !control.closest('.codex-sources,.UAbVe') &&
            /^(Atualizações|Updates)$/i.test(control.textContent.trim()))
          control.setAttribute('data-codex-updates','');
      }
      if (node.data.includes(hint) && !node.parentElement?.closest('script,style,textarea,[contenteditable]'))
        node.data = node.data.replace(hint,'').trimEnd();
    } else if(node.nodeType === 1) {
      const walk = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) clean(walk.currentNode);
    }
  }
  new MutationObserver(records=>{
    for (const r of records) {
      if (r.type==='characterData') clean(r.target);
      else r.addedNodes.forEach(clean);
    }
  }).observe(document,{subtree:true,childList:true,characterData:true});
})();

(() => {
  if (top !== self || location.hostname !== 'www.google.com') return;
  const links = 'a[href],area[href],[role="link"]';
  const source=/\s*[-–—|·:]\s*(?:Stardew Valley Wiki|Wiki (?:de |do )?Stardew Valley)(?:\s*[-–—|·:]\s*.*)?$/i;
  function wiki(el) {
    try {
      let u = new URL(el.getAttribute('href') || el.dataset.url || '',location.href);
      const label=(el.getAttribute('aria-label')||el.textContent||'').trim();
      const title=label.replace(source,'').trim();
      if(u.hostname==='www.google.com' && ['/url','/goto'].includes(u.pathname)){
        const raw=u.searchParams.get('url')||u.searchParams.get('q')||'';
        if(/^https?:\/\//i.test(raw))u=new URL(raw);
        else {
          if(!source.test(label)||!title||title.length>150)return;
          return {name:title,href:'{{origin}}mediawiki/index.php?search='+encodeURIComponent(title)+'&go=Go'};
        }
      }
      if(!['http:','https:'].includes(u.protocol)||u.port||u.username||u.password||!/(^|\.)stardewvalleywiki\.com$/i.test(u.hostname))return;
      u.protocol='https:';
      return {name:title||decodeURIComponent(u.pathname.slice(1)).replaceAll('_',' '),href:u.href};
    } catch { return false; }
  }
  function mark(el) {
    if (!el.matches(links)) return;
    if(!el.closest('.codex-sources')){
      const turn=el.closest('.Zkbeff');
      if(turn && !waiting.has(turn)){
        waiting.add(turn);
        setTimeout(()=>{waiting.delete(turn);if(turn.isConnected)compact(turn);},120);
      }
    }
    if ((el.closest('.Zkbeff') && !el.closest('.codex-sources')) || !wiki(el)) {
      el.setAttribute('data-codex-disabled','');
      el.setAttribute('aria-disabled','true');
      el.tabIndex=-1;
    } else if (el.hasAttribute('data-codex-disabled')) {
      el.removeAttribute('data-codex-disabled');
      el.removeAttribute('aria-disabled');
      el.removeAttribute('tabindex');
    }
  }
  const waiting=new WeakSet();
  function compact(turn){
    const items=new Map();
    for(const link of turn.querySelectorAll('a[href]:not(.codex-sources a)')){
      const ref=wiki(link);
      if(ref?.name && !/^(?:Stardew Valley Wiki$|(?:Category|Categoria|File|Arquivo):)/i.test(ref.name)){
        const id=ref.name.toLocaleLowerCase().replaceAll('_',' ');
        if(!items.has(id) || !ref.href.includes('?search='))items.set(id,ref);
      }
    }
    let nav=turn.querySelector(':scope > .codex-sources');
    const sig=JSON.stringify([...items.values()]);
    if(nav?.dataset.list===sig)return;
    if(!items.size){nav?.remove();return;}
    if(!nav){
      nav=document.createElement('nav');
      nav.className='codex-sources';
      nav.setAttribute('aria-label','Wiki');
      turn.append(nav);
    }
    nav.dataset.list=sig;
    const title=document.createElement('b');
    title.textContent='Wiki';
    nav.replaceChildren(title);
    for(const ref of items.values()){
      const a=document.createElement('a');
      a.href=ref.href;a.textContent=ref.name;a.title='Wiki → '+ref.name;
      nav.append(a);
    }
  }
  new MutationObserver(records=>{
    for (const r of records) {
      if (r.type==='attributes') mark(r.target);
      for(const el of r.addedNodes) if(el.nodeType===1){
        mark(el);
        el.querySelectorAll(links).forEach(mark);
      }
    }
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['href','data-url','role','aria-label']});

  function blockSources(e) {
    const target=e.target;
    if (!target.closest?.('.Zkbeff,mark') ||
        target.closest('.codex-sources,.UAbVe,textarea,input,[contenteditable="true"]')) return;
    if (e.type.startsWith('key') && !['Enter',' '].includes(e.key)) return;
    if (['click','auxclick','dragstart'].includes(e.type) || e.type.startsWith('key'))
      e.preventDefault();
    e.stopImmediatePropagation();
  }
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','auxclick','keydown','keyup','dragstart'])
    window.addEventListener(type,blockSources,true);
  function filter(e) {
    if (e.type==='keydown' && e.key!=='Enter') return;
    const el=e.target.closest?.(links);
    if (!el) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const ref=wiki(el);
    if(ref && e.type!=='dragstart')window.chrome.webview.postMessage(ref.href);
  }
  for(const type of ['click','auxclick','keydown','dragstart']) window.addEventListener(type,filter,true);
})();

(() => {
  if(top!==self || location.hostname!=='www.google.com') return;
  let auto=null, lastInput=0;
  // An actual edit always takes precedence over a delayed automatic request.
  const edited=new WeakSet();
  window.addEventListener('input', e=>{
    if(e.isTrusted && e.target===auto) edited.add(auto);
  },true);
  window.codexAsk = encoded => {
    const field=[...document.querySelectorAll('textarea.ITIRGe,textarea[placeholder*="Pergunte"]')].find(x=>x.offsetWidth && !x.disabled);
    if(!field) return null;
    const question=new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
    if(edited.has(field)){
      edited.delete(field);
      auto=null;
      return false;
    }
    if(field.value.trim() && (field.value!==question || auto!==field)) return false;
    if(document.readyState!=='complete')return null;
    const composer=field.closest('.UAbVe') || document;
    if([...composer.querySelectorAll('[aria-label="Parar"],[aria-label="Stop"]')].some(b=>b.offsetWidth))return null;
    if(!field.value.trim()){
      auto=field;
      field.focus();
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,question);
      field.dispatchEvent(new Event('input',{bubbles:true}));
      lastInput=performance.now();
      return null;
    }
    const send=[...composer.querySelectorAll('button[aria-label],[role=button][aria-label]')].find(b=>b.offsetWidth && !b.disabled && b.ariaDisabled!=='true' && /^(Enviar|Send|Submit|Senden|Envoyer|Invia|送信|보내기|전송|Küldés|Отправить|Gönder|发送)( |$)/i.test(b.ariaLabel));
    if(!send){
      if(performance.now()-lastInput>1000){
        field.dispatchEvent(new Event('input',{bubbles:true}));
        lastInput=performance.now();
      }
      return null;
    }
    auto=null;
    window.codexStartTurn?.();
    send.click();
    return true;
  };
})();

(() => {
 if(top!==self || location.hostname!=='www.google.com')return;
 let previous='',count=0,last='',since=0;
 const turns=()=>[...document.querySelectorAll('.Zkbeff')].filter(x=>x.offsetWidth && !x.parentElement.closest('.Zkbeff'));
 window.codexStartTurn=()=>{
  const all=turns(); count=all.length;
  previous=all.at(-1)?.innerText||'';last='';since=0;
 };
 window.codexRead=()=>{
  const all=turns(),node=all.at(-1);
  if(!node||all.length<=count && node.innerText===previous)return null;
  if([...document.querySelectorAll('[aria-label="Parar"],[aria-label="Stop"]')].some(x=>x.offsetWidth))return null;
  const links=[...node.querySelectorAll('.codex-sources a')].map(a=>[a.textContent,a.href]).slice(0,6);
  const parts=[...node.children].filter(x=>x.offsetWidth>5 && !x.matches('h3.iMqumd,.codex-sources,button'));
  let text=parts.map(x=>x.innerText).join('\n').replace(/\u00a0/g,' ').trim();
  const footer=node.querySelector('.v4bSkd')?.innerText?.trim();
  if(footer)text=text.split(footer)[0].trim();
  text=text.split(/\n(?:A IA pode cometer erros|AI can make mistakes|Wiki\s*\n)/i)[0].trim();
  text=text.replace(/\s*\[(?:Início|Fim) do texto destacado\]\s*|\s*\[(?:Start|End) of highlighted text\]\s*/gi,' ').replace(/ +([.,;?!])/g,'$1').trim();
  if(!text)return null;
  if(text!==last){since=performance.now();last=text;return null}
  if(performance.now()-since<1650)return null;
  const block=text.match(/VC-BEGIN([\s\S]*?)VC-END/i);
  if(block)text=block[1].trim();
  else if(/VC-BEGIN/i.test(text))return null;
  // Filter before the reply reaches the chat, planner or diary import.
  text=text.replace(/(?:google\s*(?:ai\s*mode|ai|ia)?|modo ia|ai mode|\bgemini\b)/ig,'{{3}}');
  return {text:text.slice(0,16000),links};
 };
})();
