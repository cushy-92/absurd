    document.addEventListener('click',async event=>{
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
    document.addEventListener('submit',async event=>{
      if(event.target.id!=='polytechCentralForm')return;
      event.preventDefault();
      const form=event.target,button=form.querySelector('[type="submit"]'),feedback=$('[data-polytech-feedback]');
      button.disabled=true;feedback.hidden=false;feedback.textContent='Шифрую данные и подключаю СПбПУ…';
      try{
        const values=new FormData(form);
        await window.absurdPolytech.connectCentral({username:values.get('username'),password:values.get('password'),groupName:values.get('groupName'),portalConsent:values.get('portalConsent')==='yes'});
        form.elements.password.value='';
        polytechStatus='PolytexBot подключён. Первая синхронизация появится после ближайшей проверки.';
        renderSafe();
      }catch(error){
        feedback.textContent=error?.message||'Не удалось подключить СПбПУ.';
        button.disabled=false;
      }
    });
    document.addEventListener('change',event=>{
      const key=event.target.dataset?.polytechDone;
      if(!key||!cloudReady||!polytechRows.some(row=>row.key===key&&!row.completed))return;
      data.polytechDone??={};
      if(event.target.checked)data.polytechDone[key]=Date.now();
      else delete data.polytechDone[key];
      save();
      renderPolytech();
    });
