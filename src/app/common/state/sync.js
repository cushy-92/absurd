    const applyCloudResult=result=>{data={...blank,...result.state};data.events=(data.events||[]).map(e=>({...e,date:e.date||todayISO()}));data.deadlines=data.deadlines||[];if(!Array.isArray(data.notes))data.notes=[];accountSavedAt=result.savedAt||0;updateOfflineNotice()};
    const showCloudError=()=>{const loading=document.getElementById('cloudLoading');if(loading){loading.innerHTML='Не получилось загрузить данные аккаунта.<br><br>Проверь подключение и попробуй ещё раз.<br><br><button id="retryCloudLoad" type="button" style="border:0;border-radius:10px;background:#171816;color:white;padding:10px 14px;cursor:pointer">Повторить</button>';document.getElementById('retryCloudLoad')?.addEventListener('click',()=>{cloudLoadStarted=false;loadCloudState()},{once:true})}};
    const loadCloudState=async()=>{
      if(cloudLoadStarted)return;
      cloudLoadStarted=true;
      const cached=window.absurdState.readCached?.();
      if(offlineMode()&&!cached?.exists){
        cloudLoadStarted=false;
        const loading=$('#cloudLoading');
        if(loading)loading.textContent='Нет подключения к интернету. Подключитесь к сети, чтобы загрузить данные аккаунта.';
        return;
      }
      if(cached?.exists){
        applyCloudResult(cached);cloudReady=true;document.getElementById('cloudLoading')?.remove();renderSafe();
        if(offlineMode())return;
        const revisionBeforeRefresh=localRevision;
        window.absurdState.read().then(result=>{if(localRevision!==revisionBeforeRefresh)return;if(result.exists){applyCloudResult(result);renderSafe()}}).catch(()=>{});
        return;
      }
      try{const result=await window.absurdState.read();applyCloudResult(result);if(!result.exists){let legacy=null;try{legacy=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}if(legacy&&Array.isArray(legacy.transactions)&&Array.isArray(legacy.events)&&Array.isArray(legacy.dreams)&&Array.isArray(legacy.goals)&&confirm('В этом браузере найдены старые данные без аккаунта. Перенести их в этот аккаунт?')){data={...blank,...legacy};data.events=(data.events||[]).map(e=>({...e,date:e.date||todayISO()}));localStorage.removeItem(KEY);}}cloudReady=true;document.getElementById('cloudLoading')?.remove();renderSafe();if(!result.exists&&Object.values(data).some(items=>items.length))save()}catch{cloudLoadStarted=false;showCloudError()}
    };
    window.addEventListener('offline',updateOfflineNotice);
    window.addEventListener('online',()=>{
      updateOfflineNotice();
      if(window.absurdOfflineSession||window.absurdDataRestoring)return;
      if(!window.absurdAuthenticated)return;
      if(!cloudReady){loadCloudState();return}
      const revision=localRevision;
      saveQueue.then(()=>window.absurdState.read()).then(result=>{
        if(revision===localRevision&&window.absurdAuthenticated){applyCloudResult(result);renderSafe()}
      }).catch(()=>{});
    });
    window.addEventListener('absurd:offline-copy-saved',()=>{
      accountSavedAt=window.absurdState.readCached().savedAt||accountSavedAt;
      updateOfflineNotice();
    });
    window.addEventListener('absurd:auth-checked',()=>{if(!window.absurdAuthenticated)document.getElementById('cloudLoading')?.remove()});if(window.absurdAuthChecked&&!window.absurdAuthenticated)document.getElementById('cloudLoading')?.remove();setTimeout(()=>{if(!window.absurdAuthChecked&&!window.absurdAuthenticated&&!window.absurdAuthRestoring){const screen=document.getElementById('authScreen');if(screen)screen.hidden=false;const message=document.getElementById('authMessage');if(message)message.textContent='Не удалось проверить вход. Проверь подключение и попробуй войти ещё раз.';document.getElementById('cloudLoading')?.remove()}},8000);window.addEventListener('absurd:cached-ready',loadCloudState);window.addEventListener('absurd:data-retry-needed',updateOfflineNotice);window.addEventListener('absurd:auth-ready',()=>{if(cloudReady){cloudLoadStarted=false;updateOfflineNotice()}loadCloudState()});if(window.absurdAuthenticated)loadCloudState();
    window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(labels[h])navigate(h)});
    if(window.absurdAuthenticated)startPolytech();
  })();
