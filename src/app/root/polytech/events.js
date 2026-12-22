    document.addEventListener('click',async event=>{
      const keyButton=event.target.closest('[data-personal-bot-key]');
      if(keyButton){
        if(!polytechLinkKnown || polytechBotUid || offlineMode())return;
        keyButton.disabled=true;
        const owner=window.absurdPolytech.ownerUid();
        try{
          const key=await window.absurdPolytech.createBotKey();
          if(window.absurdPolytech.ownerUid()!==owner || key.ownerUid!==owner)return;
          window.prompt('Скопируй в GitHub Secret ABSURD_OWNER_UID',key.ownerUid);
          window.prompt('Скопируй в GitHub Secret ABSURD_BOT_REFRESH_TOKEN. Чтобы получить новый ключ, отключи личного бота и подключи снова.',key.refreshToken);
        }catch{alert('Не удалось создать ключ. Проверь подключение и подтверждение почты.');}
        finally{keyButton.disabled=false;}
        return;
      }
      const centralUnlink=event.target.closest('[data-polytech-central-unlink]');
      if(centralUnlink){
        if(!confirm('Отключить PolytexBot и удалить сохранённые данные синхронизации?'))return;
        centralUnlink.disabled=true;
        try{await window.absurdPolytech.disconnectCentral();polytechStatus='';}
        catch{alert('Не удалось отключить СПбПУ. Попробуй ещё раз.');centralUnlink.disabled=false;}
        return;
      }
      if(!event.target.closest('[data-polytech-unlink]'))return;
      try{await window.absurdPolytech.unlink();}
      catch{alert('Не удалось отключить бота.');}
    });
    document.addEventListener('change',event=>{
      const key=event.target.dataset?.polytechDone;
      if(!key||!cloudReady||!polytechRows.some(row=>row.key===key&&!row.completed))return;
      data.polytechDone??={};
      if(event.target.checked)data.polytechDone[key]=true;
      else delete data.polytechDone[key];
      save();
    });
