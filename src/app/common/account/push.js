    function pushPanel(){
      if(!window.absurdPush||offlineMode())return '';
      return '<section class="card notification-settings"><div><strong>Пуш-уведомления</strong><p class="page-sub">О новых результатах в зачётке и дедлайнах за сутки до срока.</p><p data-push-status class="item-meta" role="status"></p></div><button class="button small" type="button" data-push-toggle disabled>Включить уведомления</button></section>';
    }
    function notifications(){
      const settings=pushPanel()||'<section class="card"><p class="page-sub">Подключись к интернету, чтобы изменить настройки уведомлений.</p></section>';
      return `<div class="entry-head"><h1>Уведомления</h1></div>${settings}<section class="card notification-history"><div class="card-head"><h2 class="card-title">История на этом устройстве</h2></div><div id="pushHistory" aria-live="polite"><p class="page-sub">Загружаем историю…</p></div></section>`;
    }
    async function updatePushHistory(){
      const target=$('#pushHistory');
      if(!target)return;
      const uid=window.absurdState?.accountUid?.();
      try{
        let rows=[];
        if(uid&&'caches' in window){
          const cache=await caches.open('absurd-push-history:'+uid);
          const keys=await cache.keys();
          rows=(await Promise.all(keys.map(async key=>{
            try{return await (await cache.match(key))?.json()}catch{return null}
          }))).filter(row=>typeof row?.body==='string'&&Number.isFinite(row.receivedAt));
        }
        if(!target.isConnected||uid!==window.absurdState?.accountUid?.())return;
        const format=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'});
        target.innerHTML=rows.length
          ? `<div class="list">${rows.sort((a,b)=>b.receivedAt-a.receivedAt).map(row=>`<a class="list-item" href="#${row.kind==='grades'?'grades':'deadlines'}" data-go="${row.kind==='grades'?'grades':'deadlines'}"><span class="tiny-icon orange" aria-hidden="true">${icons.deadlines}</span><span class="item-copy"><span class="item-title">${row.kind==='grades'?'Оценки Absurd':'Дедлайны Absurd'}</span><span class="item-meta">${safe(row.body)}</span></span><time class="notification-time" datetime="${new Date(row.receivedAt).toISOString()}">${format.format(row.receivedAt)}</time></a>`).join('')}</div>`
          : empty('Уведомлений пока нет','Здесь появятся напоминания, которые придут на это устройство.');
      }catch{if(target.isConnected)target.textContent='Не удалось загрузить историю уведомлений.'}
    }
    async function updatePushPanel(){
      const button=$('[data-push-toggle]'),label=$('[data-push-status]');
      if(!button||!label)return;
      try{
        const state=await window.absurdPush.status();
        button.disabled=state!=='on'&&state!=='off';
        button.dataset.pushToggle=state==='on'?'off':'on';
        button.textContent=state==='on'?'Выключить уведомления':'Включить уведомления';
        label.textContent={unsupported:'На iPhone и iPad добавь Absurd на экран «Домой» и открой его оттуда.',denied:'Уведомления заблокированы в настройках устройства.',loading:'Подготавливаем уведомления…',on:'Включены на этом устройстве',off:''}[state];
      }catch{label.textContent='Не удалось проверить настройки уведомлений.'}
    }
    document.addEventListener('click',async event=>{
      const button=event.target.closest('[data-push-toggle]');
      if(!button||button.disabled||offlineMode())return;
      button.disabled=true;
      try{
        await window.absurdPush[button.dataset.pushToggle==='off'?'disable':'enable']();
        await updatePushPanel();
      }catch(error){
        button.disabled=false;
        const label=$('[data-push-status]');
        if(label)label.textContent=error.message||'Не удалось изменить настройки уведомлений.';
      }
    });
