    const selectedDate=kind=>weekSelection[kind]||todayISO();
    const weekStart=date=>calendarDateAfter(date,-((new Date(date+'T12:00:00Z').getUTCDay()+6)%7));
    const weekDates=date=>Array.from({length:7},(_,i)=>calendarDateAfter(weekStart(date),i));
    function eventsOn(date,all=calendarEvents()){
      return all.filter(e=>e.repeatDays?e.enabled!==false&&date>=(e.startDate||e.date||'0000-00-00')&&e.repeatDays.map(String).includes(String(new Date(date+'T12:00:00Z').getUTCDay())):(e.date||todayISO())===date);
    }
    function weekPicker(kind,hasItems){
      const selected=selectedDate(kind),today=todayISO();
      const fmt=d=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
      const monthDay=d=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
      const pane=offset=>{
        const chosen=calendarDateAfter(selected,offset*7),dates=weekDates(chosen);
        const range=monthDay(dates[0])+' — '+monthDay(dates[6])+', '+dates[6].slice(0,4);
        return `<div class="week-pane" ${offset?'aria-hidden="true" inert':''}><div class="week-range"><strong>${safe(range)}</strong></div><div class="week-days">${dates.map((d,i)=>`<button type="button" class="week-day ${d===today?'is-today':''} ${hasItems(d)?'has-items':''}" data-week-date="${d}" aria-pressed="${d===chosen}" aria-label="${safe(fmt(d))}"><span>${weekdayOptions[i][1]}</span><strong>${Number(d.slice(8))}</strong><i class="week-dot" aria-hidden="true"></i></button>`).join('')}</div></div>`;
      };
      return `<section class="card week-picker ${kind==='deadlines'?'deadline-week':''}" data-week-picker="${kind}" aria-label="Выбор недели">
        <div class="week-slider"><div class="week-track">${pane(-1)}${pane(0)}${pane(1)}</div><button class="icon-button week-arrow week-prev" type="button" data-week-shift="-1" aria-label="Предыдущая неделя">‹</button><button class="icon-button week-arrow week-next" type="button" data-week-shift="1" aria-label="Следующая неделя">›</button></div>
        <div class="week-footer"><button type="button" class="button ghost small" data-week-today>Сегодня</button>${kind==='deadlines'?`<div class="week-mode"><button class="button ghost small" type="button" data-week-mode="day" aria-pressed="${deadlineWeekMode==='day'}">День</button><button class="button ghost small" type="button" data-week-mode="week" aria-pressed="${deadlineWeekMode==='week'}">Неделя</button><button class="button ghost small" type="button" data-week-mode="all" aria-pressed="${deadlineWeekMode==='all'}">Все</button></div>`:''}</div></section>`;
    }
    function shiftWeek(kind,delta){if(kind==='deadlines'&&deadlineWeekMode==='all')deadlineWeekMode='week';weekSelection[kind]=calendarDateAfter(selectedDate(kind),delta*7);renderSafe()}
    document.addEventListener('click',e=>{
      const picker=e.target.closest('[data-week-picker]');if(!picker)return;
      const kind=picker.dataset.weekPicker,shift=e.target.closest('[data-week-shift]'),date=e.target.closest('[data-week-date]'),mode=e.target.closest('[data-week-mode]');
      if(weekAnimating)return;
      if(shift){const slider=picker.querySelector('.week-slider');settleWeek({kind,track:slider.querySelector('.week-track'),width:slider.clientWidth},Number(shift.dataset.weekShift));return}
      if(date){weekSelection[kind]=date.dataset.weekDate;if(kind==='deadlines')deadlineWeekMode='day'}
      else if(e.target.closest('[data-week-today]')){weekSelection[kind]=null;if(kind==='deadlines')deadlineWeekMode='day';}
      else if(mode)deadlineWeekMode=mode.dataset.weekMode;
      else return;
      renderSafe();
    });
    let weekTouch=null,weekAnimating=false;
    const weekTranslate=(track,dx,width)=>{track.style.transform=`translate3d(${-width+dx}px,0,0)`};
    function settleWeek(start,delta){
      if(!start.track.isConnected){weekAnimating=false;return;}
      weekAnimating=true;
      const track=start.track,width=start.width;
      const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:230;
      track.style.transition=`transform ${duration}ms cubic-bezier(.2,.8,.25,1)`;
      weekTranslate(track,-delta*width,width);
      let finished=false;
      const finish=()=>{if(finished)return;finished=true;weekAnimating=false;if(!track.isConnected||page!==start.kind)return;if(delta)shiftWeek(start.kind,delta);else{track.style.transition='';track.style.transform=''}};
      track.addEventListener('transitionend',finish,{once:true});setTimeout(finish,duration+60);
    }
    document.addEventListener('touchstart',e=>{
      const slider=e.target.closest('.week-slider');
      if(!slider||e.touches.length!==1||weekAnimating||e.target.closest('[data-week-shift]'))return;
      const picker=slider.closest('[data-week-picker]'),track=slider.querySelector('.week-track'),t=e.touches[0];
      weekTouch={kind:picker.dataset.weekPicker,track,width:slider.clientWidth,x:t.clientX,y:t.clientY,dx:0,since:performance.now(),axis:null};
    },{passive:true});
    document.addEventListener('touchmove',e=>{
      const start=weekTouch;if(!start||e.touches.length!==1||!start.track.isConnected)return;
      const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
      if(!start.axis&&Math.max(Math.abs(dx),Math.abs(dy))>7)start.axis=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
      if(start.axis!=='x')return;
      if(e.cancelable)e.preventDefault();
      start.dx=Math.max(-start.width,Math.min(start.width,dx));
      start.track.style.transition='none';weekTranslate(start.track,start.dx,start.width);
    },{passive:false});
    document.addEventListener('touchcancel',()=>{const start=weekTouch;weekTouch=null;if(start?.axis==='x')settleWeek(start,0)},{passive:true});
    document.addEventListener('touchend',e=>{
      const start=weekTouch;weekTouch=null;if(!start||start.axis!=='x'||page!==start.kind)return;
      if(e.cancelable)e.preventDefault();
      const dx=start.dx,elapsed=performance.now()-start.since;
      const commit=Math.abs(dx)>start.width*.28||(Math.abs(dx)>40&&elapsed<300);
      settleWeek(start,commit?(dx<0?1:-1):0);
    },{passive:false});
