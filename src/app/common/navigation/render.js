    function render(){const titles={home:'Обзор',finance:'Финансы',schedule:'Календарь',dreams:'Мечты',goals:'Цели',deadlines:'Дедлайны',account:'Личный аккаунт'};$('#crumb').textContent=labels[page];$('#content').innerHTML=({home,finance,schedule,dreams,goals,deadlines,grades,account,notifications}[page])();document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',(page==='grades'?'deadlines':page)===b.dataset.page));}
    function navigate(p){if(!labels[p])return;page=p;history.replaceState(null,'','#'+p);renderSafe();window.scrollTo({top:0,behavior:'smooth'})}
    document.addEventListener('click',event=>{
      const card=event.target.closest('[data-note-edit]');
      if(!card)return;
      const index=Number(card.dataset.noteEdit);
      if(data.notes[index])form('note',index);
    });
