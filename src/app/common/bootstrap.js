    function updateOfflineReady(){
      const label=$('#offlineReady');
      if(!label)return;
      const ready=!offlineMode()&&navigator.serviceWorker?.controller?.scriptURL===new URL('./offline-worker.js?v=@VERSION@',location.href).href&&window.absurdState?.readCached()?.exists;
      label.hidden=!ready;
      if(ready)label.textContent='Офлайн-копия готова на этом устройстве';
    }
    function renderSafe(){
      const email=$('#accountEmail').textContent.trim();
      $('#accountLabel').title=email;
      $('#sidebarAvatar').textContent=(email[0]||'A').toUpperCase();
      render();initNav();updateOfflineReady();updatePushPanel();updatePushHistory();
    }
    navigator.serviceWorker?.addEventListener('controllerchange',updatePushPanel);
    navigator.serviceWorker?.addEventListener('message',event=>{
      if(event.data?.type==='absurd-push-history')updatePushHistory();
    });
    window.addEventListener('focus',updatePushHistory);
    navigator.serviceWorker?.addEventListener('controllerchange',updateOfflineReady);
    // Navigation updates both desktop and mobile state.
    const navFn=navigate;navigate=(p)=>{page=p;history.replaceState(null,'','#'+p);renderSafe();window.scrollTo({top:0,behavior:'smooth'})};
    bind();
    renderSafe();
    updateOfflineNotice();
    if('serviceWorker' in navigator&&!offlineMode()) navigator.serviceWorker.register('./offline-worker.js?v=@VERSION@').catch(()=>{});
