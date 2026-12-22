    const dayNames=['воскресенье','понедельник','вторник','среду','четверг','пятницу','субботу'];
    const repeatDayLabel=d=>({0:'Каждое воскресенье',1:'Каждый понедельник',2:'Каждый вторник',3:'Каждую среду',4:'Каждый четверг',5:'Каждую пятницу',6:'Каждую субботу'})[Number(d)];
    const countLabel=(n,a,b,c)=>{const x=n%100;return x>=11&&x<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c};
    const weekdayOptions=[['1','Пн'],['2','Вт'],['3','Ср'],['4','Чт'],['5','Пт'],['6','Сб'],['0','Вс']];
    function occursToday(e){return e.repeatDays?e.enabled!==false&&(!e.startDate||todayISO()>=e.startDate)&&e.repeatDays.includes(String(new Date().getDay())):e.date===todayISO()}
    function calendarDateAfter(date, days){
      const shifted=new Date(date+'T12:00:00Z');
      shifted.setUTCDate(shifted.getUTCDate()+days);
      return shifted.toISOString().slice(0,10);
    }
    function eventRange(event){
      if(!event.time)return 'Без времени';
      if(!event.endTime)return event.time;
      const days=event.endDayOffset||0;
      return event.time+' – '+event.endTime+(days?' (+'+days+' дн.)':'');
    }
    function showEventDetails(index){
      const event=data.events[index];
      if(!event)return;
      const dialog=$('#transactionDetailDialog');
      const date=event.repeatDays
        ? weekdayOptions.filter(([day])=>event.repeatDays.map(String).includes(day)).map(([,label])=>label).join(', ')+' · с '+formatDate(event.startDate||event.date)
        : formatDate(event.date);
      dialog.innerHTML=`<div class="event-details"><div class="card-head"><span class="eyebrow">Событие</span><button class="icon-button" type="button" data-close-transaction-details aria-label="Закрыть">×</button></div><h2>${safe(event.title)}</h2><p><strong>${safe(eventRange(event))}</strong><br>${safe(date)}</p>${event.note?`<p class="event-note">${safe(event.note)}</p>`:''}<button class="button small" type="button" data-edit-event="${index}">Редактировать</button></div>`;
      dialog.showModal();
    }
    function eventTimePassed(event, now = new Date()) {
      if (event.repeatDays && !occursToday(event)) return false;
      const today = todayISO();
      const date = event.repeatDays ? today : (event.date || today);
      if (!event.time) return date < today;
      const endDate=calendarDateAfter(date, event.endDayOffset||0);
      const zone=event.fromRuz?'+03:00':'';
      return new Date(endDate+'T'+(event.endTime||event.time)+zone).getTime() <= now.getTime();
    }
    function eventDone(event){return Boolean(event.done) || eventTimePassed(event)}
    function calendarEvents(){
      const subject=title=>String(title||'').normalize('NFKC').toLocaleLowerCase('ru')
        .replace(/\s*[—–-]\s*(?:практика|лекция|лекции|лабораторная(?: работа)?)\s*$/u,'')
        .replace(/\s+/gu,' ').trim();
      const personal=data.events.map((event,index)=>({...event,index})).filter(event=>{
        if(event.repeatDays||!event.date||!event.time)return true;
        return !ruzLessons.some(lesson=>lesson.date===event.date&&lesson.time===event.time&&
          (!event.endTime||lesson.endTime===event.endTime)&&
          subject(lesson.title)===subject(event.title));
      });
      return [...personal,...ruzLessons];
    }
    function overviewToday(){
      return calendarEvents().filter(occursToday);
    }
    function scheduleItems(events,limit){return events.slice().sort((a,b)=>(a.time||'').localeCompare(b.time||'')).slice(0,limit).map(e=>e.fromRuz?renderRuzRow(e,false):e.repeatDays?`<div class="list-item ${eventTimePassed(e)?'done':''}"><span class="tiny-icon orange">${icons.schedule}</span><button type="button" class="item-copy event-open" data-event-details="${e.index}"><span class="item-title">${safe(e.title)}</span><span class="item-meta">${safe(eventRange(e))} · повтор</span></button><span class="tag">${eventTimePassed(e)?'прошло':'сегодня'}</span></div>`:`<div class="list-item ${eventDone(e)?'done':''}"><input class="check" type="checkbox" data-event="${e.index}" ${eventDone(e)?'checked':''} aria-label="Отметить ${safe(e.title)}"><button type="button" class="item-copy event-open" data-event-details="${e.index}"><span class="item-title">${safe(e.title)}</span><span class="item-meta">${safe(eventRange(e))}</span></button><span class="tag">${eventDone(e)?'готово':'сегодня'}</span></div>`).join('')}
