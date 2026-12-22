    function deadlines(){
      const rows=[...data.deadlines.map((deadline,index)=>({...deadline,index})),...botDeadlines()]
        .sort((a,b)=>a.date.localeCompare(b.date)||Number(Boolean(a.done))-Number(Boolean(b.done))||(a.time||'23:59').localeCompare(b.time||'23:59'));
      const groups=new Map();
      for(const deadline of rows){
        if(deadline.done||(!deadline.reopened&&deadlineStatus(deadline)==='Просрочено'))continue;
        if(!groups.has(deadline.date))groups.set(deadline.date,[]);
        groups.get(deadline.date).push(deadline);
      }
      const renderRow=deadline=>{
        const currentStatus=deadlineStatus(deadline);
        const status=deadline.reopened&&(!currentStatus||currentStatus==='Сегодня')?'Не сдано в СДО':currentStatus;
        if(deadline.fromBot)return `<div class="list-item ${deadline.done?'done':''}"><input class="check" type="checkbox" data-polytech-done="${safe(deadline.key)}" ${deadline.done?'checked':''} ${deadline.completed?'disabled':''} aria-label="Отметить: ${safe(deadline.title)}"><a class="item-copy event-open" href="${safe(deadline.url)}" target="_blank" rel="noopener noreferrer"><span class="item-title">${safe(deadline.title)}</span>${deadlineMetadata(deadline)}</a>${status&&status!=='Сегодня'?`<span class="tag ${status==='Просрочено'?'deadline-late':''}">${status}</span>`:''}</div>`;
        return `<div class="list-item ${deadline.done?'done':''}"><input class="check" type="checkbox" data-deadline-check="${deadline.index}" ${deadline.done?'checked':''} aria-label="Отметить: ${safe(deadline.title)}"><button class="item-copy event-open" type="button" data-edit-deadline="${deadline.index}"><span class="item-title">${safe(deadline.title)}</span>${deadlineMetadata(deadline)}</button>${status&&status!=='Сегодня'?`<span class="tag ${status==='Просрочено'?'deadline-late':''}">${status}</span>`:''}<button class="icon-button" type="button" data-delete="deadline" data-index="${deadline.index}" aria-label="Удалить дедлайн">×</button></div>`;
      };
      const today=todayISO();
      const renderGroups=source=>[...source].map(([date,items])=>`<section class="card schedule-day deadline-list${date===today?' deadline-day-current':''}"><div class="card-head"><div class="today-heading">${calendarDayHeading(date)}${date===today?'<span class="tag deadline-today">СЕГОДНЯ</span>':''}</div><span class="eyebrow">${items.length} ${countLabel(items.length,'дедлайн','дедлайна','дедлайнов')}</span></div><div class="list">${items.map(renderRow).join('')}</div></section>`).join('');
      const dates=deadlineWeekMode==='week'?weekDates(selectedDate('deadlines')):[selectedDate('deadlines')];
      const cards=renderGroups(deadlineWeekMode==='all'?groups:new Map([...groups].filter(([date])=>dates.includes(date))));
      return `<div class="entry-head"><div><div class="eyebrow">сроки задач</div><h1>Дедлайны</h1><p class="page-sub">Следи за сроками и отмечай выполненное.</p>${polytechLoading?'<p class="page-sub" role="status">Загружаем дедлайны PolytexBot…</p>':''}</div><div class="calendar-actions"><a class="button ghost small" href="#grades" data-go="grades">Мои оценки</a><button class="button ghost small" type="button" data-import-deadlines>Импорт</button><button class="button entry-add" type="button" data-action="deadline-form" aria-label="Добавить дедлайн" title="Добавить дедлайн">+</button><input type="file" id="deadlineIcsFile" accept=".ics,text/calendar" hidden></div></div>${weekPicker('deadlines',d=>groups.has(d))}${cards||`<section class="card schedule-day deadline-list">${polytechLoading?'':empty(deadlineWeekMode==='all'?'Нет предстоящих дедлайнов':deadlineWeekMode==='week'?'На этой неделе нет предстоящих дедлайнов':'На этот день нет предстоящих дедлайнов','')}</section>`}`;
    }
