    function deadlines(){
      const rows=[...data.deadlines.map((deadline,index)=>({...deadline,index})),...botDeadlines()]
        .sort((a,b)=>a.date.localeCompare(b.date)||Number(Boolean(a.done))-Number(Boolean(b.done))||(a.time||'23:59').localeCompare(b.time||'23:59'));
      const groups=new Map();
      for(const deadline of rows){
        const archived=deadline.done||deadlineStatus(deadline)==='Просрочено';
        if(archived!==deadlineHistory)continue;
        if(!groups.has(deadline.date))groups.set(deadline.date,[]);
        groups.get(deadline.date).push(deadline);
      }
      const renderRow=deadline=>{
        const status=deadlineStatus(deadline);
        return renderDeadlineAgendaRow(deadline,status);
      };
      const today=todayISO();
      const renderGroups=source=>[...source].map(([date,items])=>`<section class="card schedule-day deadline-list${deadlineHistory?' deadline-history-day':''}${date===today?' deadline-day-current':''}"><div class="card-head"><div class="today-heading">${calendarDayHeading(date)}${date===today?'<span class="tag deadline-today">СЕГОДНЯ</span>':''}</div><span class="eyebrow">${items.length} ${countLabel(items.length,'дедлайн','дедлайна','дедлайнов')}</span></div><div class="list">${items.map(renderRow).join('')}</div></section>`).join('');
      const dates=deadlineWeekMode==='week'?weekDates(selectedDate('deadlines')):[selectedDate('deadlines')];
      const cards=renderGroups(deadlineHistory?new Map([...groups].reverse()):deadlineWeekMode==='all'?groups:new Map([...groups].filter(([date])=>dates.includes(date))));
      return `<div class="entry-head schedule-heading"><div class="eyebrow">сроки задач</div><div class="schedule-title-row"><h1>Дедлайны</h1><div class="schedule-tools"><a class="calendar-tool grades-tool" href="#grades" data-go="grades" aria-label="Мои оценки" title="Мои оценки"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h3m3 2 2 2 3-4"/></svg></a><button class="calendar-tool" type="button" data-import-deadlines aria-label="Импорт дедлайнов" title="Импорт дедлайнов"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg></button><button class="calendar-tool calendar-tool-add" type="button" data-action="deadline-form" aria-label="Добавить дедлайн" title="Добавить дедлайн"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><input type="file" id="deadlineIcsFile" accept=".ics,text/calendar" hidden></div></div><p class="page-sub">Следи за сроками и отмечай выполненное.</p>${polytechLoading?'<p class="page-sub" role="status">Загружаем дедлайны PolytexBot…</p>':''}</div>${`<div class="segment deadline-tabs" role="tablist" aria-label="Дедлайны"><button type="button" role="tab" aria-selected="${!deadlineHistory}" class="segment-button ${!deadlineHistory?'active':''}" data-deadline-tab="current">Актуальные</button><button type="button" role="tab" aria-selected="${deadlineHistory}" class="segment-button ${deadlineHistory?'active':''}" data-deadline-tab="history">История</button></div>`}${deadlineHistory?'':weekPicker('deadlines',d=>groups.has(d))}${cards||`<section class="card schedule-day deadline-list">${polytechLoading?'':empty(deadlineHistory?'История пока пуста':deadlineWeekMode==='all'?'Нет предстоящих дедлайнов':deadlineWeekMode==='week'?'На этой неделе нет предстоящих дедлайнов':'На этот день нет предстоящих дедлайнов','')}</section>`}`;
    }
