    let noteBeingEdited=null;
    let noteDeleteArmed=false;
    function homeNotes(){
      if(!data.notes.length)return '';
      return `<section aria-labelledby="homeNotesTitle"><div class="section-row"><h2 id="homeNotesTitle">Заметки</h2></div>
        <div class="grid note-grid">${data.notes.map((note,index)=>`<button type="button" class="card note-card" data-note-edit="${index}" aria-label="Редактировать заметку: ${safe(note.title)}"${index===data.notes.length-1?' id="newestNote"':''}><span class="note-card-title">${safe(note.title)}</span><span class="note-card-text">${safe(note.text)}</span></button>`).reverse().join('')}</div></section>`;
    }
    function homeDeadlines(){
      const now=new Date();
      const upcoming=[...data.deadlines,...botDeadlines()]
        .filter(deadline=>deadline.date&&!deadline.done&&deadlineStatus(deadline,now)!=='Просрочено')
        .sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'23:59').localeCompare(b.time||'23:59'))
        .slice(0,2);
      const rows=upcoming.map(deadline=>{
        const due=deadline.date===todayISO()?'Сегодня':formatDate(deadline.date);
        const details=[deadline.subject,due,deadline.time&&'до '+deadline.time].filter(Boolean).join(' · ');
        return `<div class="list-item"><span class="tiny-icon orange" aria-hidden="true">${icons.deadlines}</span>
          <div class="item-copy"><div class="item-title">${safe(deadline.title)}</div><div class="item-meta">${safe(details)}</div></div></div>`;
      }).join('');
      return `<section class="card compact-card"><div class="card-head"><span class="card-title">Ближайшие дедлайны</span><button class="text-link" data-go="deadlines">ВСЕ ДЕДЛАЙНЫ</button></div>
        ${rows?`<div class="list">${rows}</div>`:polytechBotUid&&polytechLoading?'<p class="item-meta" role="status">Загружаем дедлайны…</p>':empty('Нет ближайших дедлайнов','')}</section>`;
    }
    function home(){const s=sums(),todayEvents=overviewToday(),done=todayEvents.filter(eventDone).length;return `<div class="page-head home-head"><div><div class="eyebrow">личное пространство · сегодня</div><h1>В своём ритме.</h1><p class="page-sub">Держи важное рядом. Остальное подождёт.</p></div><div class="home-actions"><button class="button ghost" type="button" data-action="note-form">Сделать заметку</button><button class="button" data-go="schedule">Добавить дело</button></div></div>${budgetWarning()}
      <div class="grid overview-grid"><section class="card hero-card"><h2>Немного порядка.<br>Больше воздуха.</h2><p>Финансы, планы и большие мечты — в одном месте, чтобы проще было двигаться к своему.</p></section>
      <button type="button" class="card stat-card" data-go="finance" aria-label="Открыть раздел «Финансы»"><span class="stat-top"><span class="eyebrow">прогноз остатка за месяц</span><span class="tiny-icon purple">${icons.finance}</span></span><span><span class="stat-value">${data.transactions.length?money(s.balance):'—'}</span><span class="stat-label">${data.transactions.length?`Доходы ${money(s.income)} · расходы ${money(s.expense)} · отложено ${money(s.saving)}`:'Добавь первую запись'}</span></span><span class="stat-hint">ФИНАНСЫ</span></button>
      <button type="button" class="card stat-card" data-go="schedule" aria-label="Открыть раздел «Календарь»"><span class="stat-top"><span class="eyebrow">сегодня</span><span class="tiny-icon calendar-green">${icons.schedule}</span></span><span><span class="stat-value">${done}<span style="font-size:17px;color:#aaa"> / ${todayEvents.length}</span></span><span class="stat-label">${todayEvents.length?'дел выполнено':'план пока чистый'}</span></span><span class="stat-hint">КАЛЕНДАРЬ</span></button>
      <button type="button" class="card stat-card" data-go="dreams" aria-label="Открыть раздел «Мечты»"><span class="stat-top"><span class="eyebrow">мечты</span><span class="tiny-icon blue">${icons.dreams}</span></span><span><span class="stat-value">${data.dreams.length}</span><span class="stat-label">идей в списке</span></span><span class="stat-hint">МЕЧТЫ</span></button>
      <button type="button" class="card stat-card" data-go="goals" aria-label="Открыть раздел «Цели»"><span class="stat-top"><span class="eyebrow">фокус</span><span class="tiny-icon rose">${icons.goals}</span></span><span><span class="stat-value">${data.goals.length}</span><span class="stat-label">целей в движении</span></span><span class="stat-hint">ЦЕЛИ</span></button></div>
      <div class="section-row"><h2>Твой день и фокус</h2><span class="eyebrow">коротко и по делу</span></div>
      <div class="grid below-grid"><section class="card compact-card"><div class="card-head"><span class="card-title">План на сегодня</span><button class="text-link" data-go="schedule">ОТКРЫТЬ</button></div>${todayEvents.length?`<div class="list">${scheduleItems(todayEvents,3)}</div>`:empty('Пока свободно','Добавь пару дел, чтобы собрать день.')}</section>
      <section class="card compact-card"><div class="card-head"><span class="card-title">Ближайшая цель</span><button class="text-link" data-go="goals">ВСЕ ЦЕЛИ</button></div>${data.goals.length?`<div class="list">${goalItems(1)}</div>`:empty('Выбери направление','Одна ясная цель — хорошее начало.')}</section>
      <section class="card compact-card"><div class="card-head"><span class="card-title">Последние финансы</span><button class="text-link" data-go="finance">ОТКРЫТЬ</button></div>${data.transactions.length?`<div class="list">${data.transactions.slice(-2).reverse().map(t=>`<div class="list-item"><span class="tiny-icon ${t.type==='income'?'green':'orange'}">${icons.finance}</span><div class="item-copy"><div class="item-title">${safe(t.title)}</div><div class="item-meta">${safe(t.category||'')}</div></div><span class="money-amount ${t.type==='income'?'positive':'negative'}">${t.type==='income'?'+':'−'}${money(t.amount)}</span></div>`).join('')}</div>`:empty('Здесь будет ясность','Начни учитывать доходы и расходы.')}</section>${homeDeadlines()}</div>${homeNotes()}`}
