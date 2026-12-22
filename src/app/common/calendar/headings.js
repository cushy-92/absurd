    function agendaClock(start,end='',note=''){
      return `<div class="agenda-clock" aria-label="${safe([start,end,note].filter(Boolean).join(' — '))}"><span class="agenda-time-start">${safe(start||'Без времени')}</span>${end?`<span class="agenda-time-end">${safe(end)}</span>`:''}${note?`<span class="agenda-time-note">${safe(note)}</span>`:''}</div>`;
    }
    function agendaMeta(parts){
      const values=parts.filter(value=>typeof value==='string'&&value.trim());
      return values.length?`<span class="item-meta agenda-meta">${values.map(value=>safe(value)).join(' · ')}</span>`:'';
    }
    function renderRuzRow(e,showDate){
      const parts=[showDate?calendarDateLabel(e.date):'', 'СПбПУ',e.type,e.place];
      return `<div class="list-item agenda-row agenda-ruz ${eventTimePassed(e)?'done':''}">${agendaClock(e.time,e.endTime,e.endDayOffset?'+'+e.endDayOffset+' дн.':'')}<button type="button" class="item-copy event-open agenda-content" data-ruz-details="${e.ruzIndex}"><span class="item-title">${safe(e.title)}</span>${agendaMeta(parts)}</button></div>`;
    }
    function renderPersonalAgendaRow(e,{showDate=false,date=todayISO(),home=false,repeatList=false}={}){
      const repeating=Array.isArray(e.repeatDays)&&e.repeatDays.length>0;
      const done=repeating?(repeatList||home?eventTimePassed(e):eventTimePassed({...e,repeatDays:null,date})):eventDone(e);
      const days=repeating?e.repeatDays.map(Number).sort((a,b)=>((a+6)%7)-((b+6)%7)).map(d=>['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][d]).join(', '):'';
      const meta=repeatList?[days,e.startDate?'с '+formatDate(e.startDate):'']:[showDate&&!repeating?calendarDateLabel(e.date):'',repeating?'Повторяется':'Личное дело'];
      const completion=repeatList?`<button type="button" class="alarm-toggle ${e.enabled===false?'off':''}" data-toggle-event="${e.index}" aria-pressed="${e.enabled!==false}" aria-label="${e.enabled===false?'Включить':'Выключить'} ${safe(e.title)}">${e.enabled===false?'○':'●'}</button>`:repeating?'':`<input class="check" type="checkbox" data-event="${e.index}" ${done?'checked':''} ${!home&&eventTimePassed(e)?'disabled':''} aria-label="Отметить ${safe(e.title)}">`;
      const status=repeatList?`<span class="tag">${e.enabled===false?'выкл.':'вкл.'}</span>`:home?`<span class="tag">${done?(repeating?'прошло':'готово'):'сегодня'}</span>`:'';
      const remove=!home&&(!repeating||repeatList)?`<button class="icon-button" data-delete="event" data-index="${e.index}" aria-label="${repeatList?'Удалить напоминание':'Удалить дело'}">×</button>`:'';
      return `<div class="list-item agenda-row agenda-personal ${done?'done':''}">${agendaClock(e.time,e.endTime,e.endDayOffset?'+'+e.endDayOffset+' дн.':'')}<button type="button" class="item-copy event-open agenda-content" data-event-details="${e.index}"><span class="item-title">${safe(e.title)}</span>${agendaMeta(meta)}</button>${completion||status||remove?`<div class="agenda-actions">${completion}${status}${remove}</div>`:''}</div>`;
    }
    function calendarDateLabel(date){
      const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(new Date(date+'T12:00:00'));
      return weekday.charAt(0).toLocaleUpperCase('ru')+weekday.slice(1)+' · '+formatDate(date);
    }
    function calendarDayHeading(date){
      const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(new Date(date+'T12:00:00'));
      return `<div class="calendar-date-heading"><span class="calendar-weekday">${safe(weekday)}</span><h2><time datetime="${safe(date)}">${safe(formatDate(date))}</time></h2></div>`;
    }

