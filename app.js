  (()=>{
    const KEY='absurd-routine-v1';
    const blank={transactions:[],events:[],dreams:[],goals:[],deadlines:[],notes:[]};
    const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
    const formatDate=value=>{if(!value)return 'Дата не указана';if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return String(value);return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00'))};
    let data={...blank};let cloudReady=false;let cloudLoadStarted=false;let localRevision=0;let saveQueue=Promise.resolve();
    let page='home';
    let financeType='income';
    const icons={home:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg>',finance:'<svg viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H20v14H5.5A2.5 2.5 0 0 1 3 16.5z"/><path d="M3 8h17M15 12h2M7 5V3h11"/></svg>',schedule:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7"/></svg>',dreams:'<svg viewBox="0 0 24 24"><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42"/><circle cx="12" cy="12" r="4"/></svg>',goals:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="m13 11 6-6"/></svg>',deadlines:'<svg viewBox="0 0 24 24"><path d="M5 21V4m0 1h14l-3 4 3 4H5"/></svg>',account:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.2 3.3-6.5 8-6.5s7.4 2.3 8 6.5"/></svg>'};
    const labels={home:'обзор',finance:'финансы',schedule:'календарь',dreams:'мечты',goals:'цели',deadlines:'дедлайны',grades:'мои оценки',account:'личный аккаунт',notifications:'уведомления'};
    const initialPage=location.hash.slice(1);
    if(Object.hasOwn(labels,initialPage))page=initialPage;
    const $=s=>document.querySelector(s);const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(Math.abs(n))+' ₽';
    let accountSavedAt=0, polytexSavedAt=0;
    const offlineMode=()=>!navigator.onLine||window.absurdOfflineSession===true||window.absurdDataRestoring===true;
    function updateOfflineNotice(){
      const notice=$('#offlineNotice');
      notice.hidden=!offlineMode();
      if(notice.hidden)return;
      const savedAt=Math.max(accountSavedAt,polytexSavedAt);
      const label=savedAt?new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'}).format(new Date(savedAt)):'';
      notice.textContent=(window.absurdDataRestoring?(window.absurdDataRestoreFailed?'Сеть не отвечает. Обнови страницу · Только просмотр':'Подключаюсь · Только просмотр'):'Нет подключения к интернету · Только просмотр')+(label?' · Копия от '+label:'');
    }
    const offlineActions='[data-action],[data-import-ics],[data-import-deadlines],[data-toggle-event],[data-delete],[data-goal],[data-event],[data-deadline-check],[data-polytech-done],[data-goal-step],[data-polytech-central-unlink],[data-polytech-unlink],[data-grade-save],[data-grade-eye],[data-grade-drag],[data-grade-reset],[data-grade-graphics-reset],[data-grade-weight-reset],#deleteNote';
    function blockOffline(event){
      event.preventDefault();
      event.stopImmediatePropagation();
      const toast=$('#cloudToast');
      toast.textContent=window.absurdDataRestoring?'Подожди подключения к серверу.':'Нет подключения к интернету. Изменения доступны после подключения.';
      toast.hidden=false;
      setTimeout(()=>toast.hidden=true,3500);
    }
    document.addEventListener('click',event=>{
      if(offlineMode()&&event.target.closest(offlineActions))blockOffline(event);
    },true);
    document.addEventListener('submit',event=>{
      if(offlineMode()&&event.target.matches('#modal form,#polytechCentralForm,[data-grade-config],[data-grade-oct],[data-grade-graphics],[data-grade-weighted]'))blockOffline(event);
    },true);
    document.addEventListener('change',event=>{
      if(offlineMode()&&event.target.matches(offlineActions))blockOffline(event);
    },true);
    const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function save(){if(offlineMode())return;localRevision++;render();if(!cloudReady)return;const snapshot=JSON.stringify(data);saveQueue=saveQueue.then(()=>window.absurdState.write(snapshot)).catch(()=>{const toast=document.getElementById('cloudToast');if(toast){toast.textContent='Не удалось сохранить. Проверь подключение и повтори действие.';toast.hidden=false;setTimeout(()=>toast.hidden=true,4500)}})}
    function dateLabel(){const d=new Date();return new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'short'}).format(d).replace('.','')}
    $('#today').textContent=dateLabel();
    function empty(title,sub){return `<div class="empty"><strong>${title}</strong>${sub}</div>`}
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
    function scheduleItems(events,limit){return events.slice().sort((a,b)=>(a.time||'').localeCompare(b.time||'')).slice(0,limit).map(e=>e.fromRuz?renderRuzRow(e,false):renderPersonalAgendaRow(e,{home:true})).join('')}
    const icsEscape=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
    const icsUnescape=s=>String(s||'').replace(/\\[nN]/g,'\n').replace(/\\([\\,;])/g,'$1');
    function parseIcsDate(line){if(!line)return null;const value=line.slice(line.indexOf(':')+1).trim();if(/^\d{8}$/.test(value))return{date:`${value.slice(0,4)}-${value.slice(4,6)}-${value.slice(6,8)}`,time:'',allDay:true};const m=value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);if(!m)return null;if(m[7]){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));return{date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,time:`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,allDay:false}}return{date:`${m[1]}-${m[2]}-${m[3]}`,time:`${m[4]}:${m[5]}`,allDay:false}}
    function parseIcs(text){const lines=text.replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/),blocks=[];let current=null;for(const line of lines){if(line==='BEGIN:VEVENT'){current=[];continue}if(line==='END:VEVENT'){if(current)blocks.push(current);current=null;continue}if(current)current.push(line)}const output=[];for(const props of blocks){const get=name=>props.find(line=>line.toUpperCase().startsWith(name+':')||line.toUpperCase().startsWith(name+';')),value=name=>{const line=get(name);return line?line.slice(line.indexOf(':')+1):''},start=parseIcsDate(get('DTSTART'));if(!start)continue;const end=parseIcsDate(get('DTEND'));const endFields=start.time&&end?.time?{endTime:end.time,endDayOffset:Math.max(0,Math.round((Date.parse(end.date)-Date.parse(start.date))/86400000))}:{};const title=icsUnescape(value('SUMMARY'))||'Новое дело',note=icsUnescape(value('DESCRIPTION')),uid=value('UID')||`ics-${start.date}-${title}`,rule=value('RRULE');if(!rule){output.push({title,date:start.date,time:start.time,...endFields,note,icalUID:uid});continue}const opts=Object.fromEntries(rule.split(';').map(part=>{const i=part.indexOf('=');return i<0?[part,'']:[part.slice(0,i),part.slice(i+1)]})),freq=opts.FREQ,interval=Math.max(1,Number(opts.INTERVAL)||1),byDay=(opts.BYDAY||'').split(',').map(code=>({SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6})[code.slice(-2)]).filter(x=>x!==undefined),base=new Date(start.date+'T12:00:00'),baseUtc=Date.UTC(base.getFullYear(),base.getMonth(),base.getDate()),baseDay=base.getDate(),byMonthDay=(opts.BYMONTHDAY||'').split(',').map(Number).filter(Number.isFinite),until=(opts.UNTIL||'').slice(0,8),maxDate=new Date();maxDate.setDate(maxDate.getDate()+366);let count=0;const countLimit=Number(opts.COUNT)||Infinity,cap=Math.min(1100,Math.ceil((maxDate-base)/86400000)+2);if(freq==='WEEKLY'&&interval===1&&!opts.COUNT&&!opts.UNTIL){const weekdays=byDay.length?byDay:[base.getDay()];output.push({title,time:start.time,...endFields,note,repeatDays:weekdays.map(String),startDate:start.date,enabled:true,icalUID:uid});continue}for(let n=0;n<cap;n++){const d=new Date(baseUtc+n*86400000),iso=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`,days=Math.floor(n),weeks=Math.floor(n/7),months=(d.getUTCFullYear()-base.getFullYear())*12+d.getUTCMonth()-base.getMonth(),years=d.getUTCFullYear()-base.getFullYear(),matches=freq==='DAILY'?days%interval===0:freq==='WEEKLY'?Math.floor(weeks/interval)===weeks/interval&&((byDay.length?byDay:[base.getDay()]).includes(d.getUTCDay())):freq==='MONTHLY'?months%interval===0&&(byMonthDay.length?byMonthDay.includes(d.getUTCDate()):d.getUTCDate()===baseDay):freq==='YEARLY'?years%interval===0&&d.getUTCMonth()===base.getMonth()&&d.getUTCDate()===baseDay:false;if(!matches)continue;count++;if(count>countLimit)break;if(until&&iso.replaceAll('-','')>until)break;if(iso<todayISO())continue;output.push({title,date:iso,time:start.time,...endFields,note,icalUID:uid})}}return output}
    function exportIcs(){const weekdays=['SU','MO','TU','WE','TH','FR','SA'],now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const fmt=(date,time)=>{const d=(date||todayISO()).replaceAll('-','');return time?`${d}T${time.replace(':','')}00`:`${d}`};const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//absurd//Schedule//RU','CALSCALE:GREGORIAN','METHOD:PUBLISH'];data.events.forEach((e,i)=>{if(e.enabled===false)return;const recurring=!!e.repeatDays,date=recurring?(e.startDate||e.date||todayISO()):(e.date||todayISO());lines.push('BEGIN:VEVENT',`UID:${icsEscape(e.icalUID||`absurd-${date}-${i}@routine`)}`,`DTSTAMP:${now}`,`${e.time?'DTSTART':'DTSTART;VALUE=DATE'}:${fmt(date,e.time)}`);if(e.time&&e.endTime){lines.push(`DTEND:${fmt(calendarDateAfter(date,e.endDayOffset||0),e.endTime)}`)}else if(!e.time){const end=new Date(date+'T12:00:00');end.setDate(end.getDate()+1);lines.push(`DTEND;VALUE=DATE:${end.getFullYear()}${String(end.getMonth()+1).padStart(2,'0')}${String(end.getDate()).padStart(2,'0')}`)}lines.push(`SUMMARY:${icsEscape(e.title)}`);if(e.note)lines.push(`DESCRIPTION:${icsEscape(e.note)}`);if(recurring)lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${e.repeatDays.map(Number).sort((a,b)=>a-b).map(d=>weekdays[d]).join(',')}`);lines.push('END:VEVENT')});lines.push('END:VCALENDAR');const blob=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='absurd-calendar.ics';a.click();URL.revokeObjectURL(url)}
    async function importIcs(file){
      if(!file)return;
      const events=parseIcs(await file.text());
      if(offlineMode())throw new Error('Нет подключения к интернету.');
      const key=event=>JSON.stringify([event.icalUID,event.repeatDays?null:event.date||'']);
      const existing=new Map(data.events.filter(event=>event.icalUID).map(event=>[key(event),event]));
      let added=0,updated=0;
      for(const event of events){
        const previous=existing.get(key(event));
        if(!previous){
          data.events.push(event);
          existing.set(key(event),event);
          added++;
        }else if(previous.endTime===undefined&&event.endTime&&previous.time===event.time&&(!event.repeatDays||previous.startDate===event.startDate)){
          previous.endTime=event.endTime;
          previous.endDayOffset=event.endDayOffset;
          updated++;
        }
      }
      if(added||updated)save();
      alert(added||updated?`Добавлено: ${added}. Время окончания добавлено к ${updated} событиям.`:'Изменений нет.');
    }
    function personalOpen(kind,index,title){
      return `<button type="button" class="personal-open" data-personal-details="${kind}" data-index="${index}" aria-label="Открыть: ${safe(title)}"></button>`;
    }
    function goalChecklist(goal){
      return Array.isArray(goal.steps)?goal.steps:null;
    }
    function showPersonalDetails(kind,index){
      const record=data[kind==='goal'?'goals':'dreams'][index];
      if(!record)return;
      const panel=$('#transactionDetailDialog'),steps=kind==='goal'?goalChecklist(record):null;
      const checklist=steps?.length?`<ul class="goal-checklist">${steps.map((step,i)=>`<li><label><input class="check" type="checkbox" data-goal-step="${i}" data-index="${index}" ${step.done?'checked':''}><span>${safe(step.title)}</span></label></li>`).join('')}</ul>`:'';
      const body=kind==='dream'
        ? `<p>${safe(record.when||'когда-нибудь')}</p>${record.note?`<p class="event-note">${safe(record.note)}</p>`:''}`
        : `<p data-goal-progress>${record.progress} из ${record.target} шагов</p>${checklist}`;
      panel.innerHTML=`<div class="event-details"><div class="card-head"><span class="eyebrow">${kind==='goal'?'Цель':'Мечта'}</span><button class="icon-button" type="button" data-close-transaction-details aria-label="Закрыть">×</button></div><h2>${safe(record.title)}</h2>${body}<button class="button small" type="button" data-edit-personal="${kind}" data-index="${index}">Редактировать</button></div>`;
      panel.showModal();
    }
    function addGoalStep(step={title:'',done:false},focus=true){
      const row=document.createElement('div');
      row.className='goal-step-field';
      row.dataset.done=String(Boolean(step.done));
      row.innerHTML='<input name="stepTitle" placeholder="Название шага" aria-label="Название шага" required><button class="icon-button" type="button" data-remove-goal-step aria-label="Удалить шаг">×</button>';
      const input=row.querySelector('input');
      input.value=step.title;
      $('#goalStepFields').append(row);
      if(focus)input.focus();
    }
    function goalItems(limit){return data.goals.slice(0,limit).map((g,i)=>`<div class="list-item personal-card">${personalOpen('goal',i,g.title)}<span class="tiny-icon rose">${icons.goals}</span><div class="item-copy"><div class="item-title">${safe(g.title)}</div><div class="goal-progress"><span style="width:${Math.min(100,Math.round(g.progress/Math.max(1,g.target)*100))}%"></span></div><div class="item-meta">${g.progress} / ${g.target} шагов</div></div>${goalChecklist(g)?'':`<div class="goal-controls"><button class="icon-button" data-goal="${i}" data-delta="-1" aria-label="Уменьшить прогресс">−</button><button class="icon-button" data-goal="${i}" data-delta="1" aria-label="Добавить шаг">+</button></div>`}</div>`).join('')}
    function expectedThisMonth(record){const amount=Number(record.amount||0),start=record.date||todayISO(),now=new Date(),year=now.getFullYear(),month=now.getMonth(),days=new Date(year,month+1,0).getDate(),repeat=record.repeat||{frequency:'none'};if(repeat.frequency==='weekly'){let count=0;for(let d=1;d<=days;d++){const date=new Date(year,month,d),iso=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(date.getDay()===Number(repeat.weekday)&&iso>=start)count++}return amount*count}if(repeat.frequency==='monthly'){const day=Number(repeat.monthDay)||Number(start.slice(8,10));return day<=days&&`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`>=start?amount:0}return start.slice(0,7)===`${year}-${String(month+1).padStart(2,'0')}`?amount:0}
    function sums(){let income=0,expense=0,saving=0;data.transactions.forEach(x=>{const amount=expectedThisMonth(x);if(x.type==='income')income+=amount;else if(x.type==='saving')saving+=amount;else expense+=amount});const out=expense+saving;return{income,expense,saving,out,balance:income-out}}
    function budgetWarning(){const {income,out}=sums();return out>income?`<div class="budget-alert" role="alert"><span class="budget-alert-mark">!</span><div><strong>План выше доходов</strong><div>Расходы и накопления превышают доходы на ${money(out-income)}.</div></div></div>`:''}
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
        const due=deadline.date===todayISO()?'Сегодня':new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(deadline.date+'T12:00:00'));
        return `<div class="list-item agenda-row agenda-deadline">${agendaClock(due,deadline.time?'до '+deadline.time:'')}<div class="item-copy agenda-content"><div class="item-title">${safe(deadline.title)}</div>${agendaMeta([deadline.subject|| (deadline.fromBot?'СПбПУ':'Личный дедлайн')])}</div></div>`;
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
    function financeGroups(records, defaultCategory, renderRow){
      const groups=new Map();
      for(const record of records.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))){
        const name=String(record.category||'').trim().replace(/\s+/g,' ')||defaultCategory;
        const key=name.toLocaleLowerCase('ru');
        if(!groups.has(key))groups.set(key,{name,records:[]});
        groups.get(key).records.push(record);
      }
      return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(group=>{
        const total=group.records.reduce((sum,record)=>sum+expectedThisMonth(record),0);
        return `<section class="finance-category"><div class="card-head finance-category-head"><h2>${safe(group.name)}</h2><span class="item-meta">${money(total)} за месяц</span></div><div class="list">${group.records.map(renderRow).join('')}</div></section>`;
      }).join('');
    }
    function deadlineStatus(deadline, now=new Date()){
      if(deadline.done)return 'Готово';
      if(deadline.date<todayISO()||(deadline.time&&new Date(deadline.date+'T'+deadline.time)<=now))return 'Просрочено';
      return deadline.date===todayISO()?'Сегодня':'';
    }
    let polytechRows=[];
    let polytechGrades=null;
    let ruzLessons=[];
    let polytechGroup="";
    let polytechBotUid='';
    let polytechLinkKnown=false;
    let polytechLoading=true;
    let polytechStatus='';
    let stopPolytechLinks=()=>{};
    let stopPolytechDeadlines=()=>{};
    function safeMoodleUrl(url){
      return typeof url==='string'&&/^https:\/\/(?:dl-ibmst|lms|dl-hum)\.spbstu\.ru\/mod\/(?:assign|quiz)\/view\.php\?id=\d+$/.test(url);
    }
    function botDeadlines(){
      return polytechRows.map(row=>({
        ...row, done:row.completed===true||data.polytechDone?.[row.key]===true, fromBot:true
      }));
    }
    function renderPolytech(){
      if(cloudReady&&['deadlines','grades','account','schedule','home'].includes(page)){
        const historyOpen=$('.past-events')?.open;
        renderSafe();
        if(historyOpen&&$('.past-events'))$('.past-events').open=true;
      }
    }
    function startPolytech(){
      stopPolytechLinks();
      if(!window.absurdPolytech)return;
      stopPolytechLinks=window.absurdPolytech.watchLinks(botUid=>{
        if(polytechLinkKnown&&polytechBotUid===botUid)return;
        polytechLinkKnown=true;
        stopPolytechDeadlines();
        polytechBotUid=botUid;
        polytechLoading=Boolean(botUid);
        polytechRows=[];
        polytechGrades=null;
        ruzLessons=[];
        polytechGroup="";
        polytechStatus=botUid?'Ожидаем первую успешную проверку.':'';
        renderPolytech();
        if(!botUid)return;
        stopPolytechDeadlines=window.absurdPolytech.watchSnapshot(botUid,(rows,lessons,gradesByPortal,hasSnapshot,savedAt,group)=>{
          polytechGroup=hasSnapshot&&typeof group==="string"?group:"";
          polytexSavedAt=savedAt||0;
          updateOfflineNotice();
          polytechLoading=false;
          polytechRows=rows.filter(row=>row&&safeMoodleUrl(row.url)&&
            /^\d{4}-\d{2}-\d{2}$/.test(row.date)&&/^\d{2}:\d{2}$/.test(row.time)&&
            typeof row.title==='string'&&/^[a-z0-9.-]+:\d+$/.test(row.key));
          polytechGrades=gradesByPortal;
          ruzLessons=lessons.filter(lesson=>lesson&&typeof lesson.title==='string'&&
            /^\d{4}-\d{2}-\d{2}$/.test(lesson.date)&&
            /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(lesson.time)&&
            /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(lesson.endTime)&&
            lesson.time<lesson.endTime).map(({title,date,time,endTime,type,place,group},ruzIndex)=>({
              title,date,time,endTime,
              type:typeof type==='string'?type:'',
              place:typeof place==='string'?place:'',
              group:typeof group==='string'?group:'',
              ruzIndex,fromRuz:true
            }));
          polytechStatus=!hasSnapshot?'Ожидаем первую успешную проверку.':polytechRows.length?'Дедлайны синхронизированы.':'Пока нет заданий с датой.';
          renderPolytech();
        },()=>{
          polytechLoading=false;
          polytechStatus='Не удалось прочитать дедлайны PolytexBot.';
          renderPolytech();
        });
      },()=>{
        polytechLoading=false;
        polytechStatus='Подключение пока недоступно. Проверь правила Firestore.';
        renderPolytech();
      });
    }
    function personalBotSetup(){
      if(!polytechLinkKnown || offlineMode())return '';
      const upload = `<a class="button small" href="./personal/#account">Подключить PolytexBot</a><p class="page-sub" style="margin-top:8px">Автоматическое подключение расписания, СДО, зачётки и учебного плана в личной версии Absurd.</p><p class="page-sub">В календаре СДО выбери «Экспортировать события», укажи период и нажми «Экспорт». Загрузи полученный файл сюда.</p>
        <button type="button" class="button small" data-import-deadlines>Загрузить дедлайны</button>
        <input type="file" id="deadlineIcsFile" accept=".ics,text/calendar" hidden>
        <p class="item-meta">Разовый импорт. Для новых заданий загрузи свежий файл. Оценки и пуши через бота подключаются отдельно.</p>`;
      if(!window.absurdPolytech.createBotKey)return upload;
      return `${upload}<details style="margin-top:16px">
        <summary style="cursor:pointer;font-weight:700">Автообновление через личного бота</summary>
        <ol style="padding-inline-start:24px;line-height:1.55">
          <li><a href="https://github.com/cushy-92/absurd-polytech-bot" target="_blank" rel="noopener noreferrer"><strong>Открой шаблон бота</strong></a> и создай приватную копию: <strong>Use this template → Create a new repository → Private</strong>.</li>
          <li><strong>Добавь данные в копию.</strong> Открой <strong>Settings → Secrets and variables → Actions</strong>. Во вкладке <strong>Secrets</strong> добавь четыре значения:
            <ul>
              <li><code>SDO_USERNAME</code> — логин СПбПУ</li>
              <li><code>SDO_PASSWORD</code> — пароль СПбПУ</li>
              <li><code>ABSURD_OWNER_UID</code> и <code>ABSURD_BOT_REFRESH_TOKEN</code> — значения по кнопке ниже</li>
            </ul>
            <button type="button" class="button ghost small" data-personal-bot-key>Получить ключи подключения</button>
            <div>Для расписания добавь ссылку на группу во вкладке <strong>Variables</strong> под именем <code>RUZ_GROUP_URL</code>.</div>
          </li>
          <li><strong>Запусти бота.</strong> В копии открой <strong>Actions → Preview Moodle deadlines → Run workflow</strong>. Если GitHub попросит включить запуски, нажми <strong>Enable workflows</strong>.</li>
        </ol>
        <details><summary>Не вижу кнопку Use this template</summary><p class="page-sub">Открой <a href="https://github.com/new/import" target="_blank" rel="noopener noreferrer">Import repository</a>, вставь адрес шаблона и выбери Private.</p></details>
      </details>`;
    }
    function polytechPanel(){
      if(!window.absurdPolytech||!window.absurdAuthenticated)return '';
      const centralConnected=polytechBotUid===window.absurdPolytech.centralUid;
      const connection=centralConnected?`<div style="margin-top:16px"><strong>PolytexBot подключён</strong><p class="page-sub">Действующее подключение сохранено. Настройки подключения доступны в <a href="./personal/#account">личной версии Absurd</a>.</p><button type="button" class="button ghost small" data-polytech-central-unlink>Отключить PolytexBot</button></div>`:polytechBotUid?`<p class="page-sub">Действующая привязка сохранена.</p><button type="button" class="button ghost small" data-polytech-unlink>Отключить бота</button>`:personalBotSetup();
      return `<section class="card schedule-day" style="max-width:620px"><h2>Учёба · СПбПУ</h2>${polytechBotUid?'<p class="page-sub">Бот переносит расписание, дедлайны и оценки.</p>':''}${polytechStatus?`<p class="page-sub">${safe(polytechStatus)}</p>`:''}${connection}</section>`;
    }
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
    window.addEventListener('absurd:cached-ready',startPolytech);
    window.addEventListener('absurd:auth-ready',()=>{polytechLinkKnown=false;startPolytech()});
    window.addEventListener('absurd:auth-checked',()=>{
      if(window.absurdAuthenticated)return;
      stopPolytechLinks();
      stopPolytechDeadlines();
      polytechRows=[];
      polytechGrades=null;
      ruzLessons=[];
      polytechBotUid='';
      polytechLinkKnown=false;
      polytechLoading=true;
      polytechStatus='';
    });
    async function importDeadlines(file){
      if(!file)return;
      const contents=(await file.text()).replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'');
      if(offlineMode())throw new Error('Нет подключения к интернету.');
      if(!/^BEGIN:VCALENDAR\s*$/im.test(contents))throw new Error('Выбери файл календаря .ics.');
      const known=new Set(data.deadlines.map(deadline=>deadline.importKey).filter(Boolean));
      const added=[];
      for(const block of contents.matchAll(/^BEGIN:(VEVENT|VTODO)\r?\n([\s\S]*?)^END:\1\s*$/gim)){
        const kind=block[1].toUpperCase();
        const lines=block[2].split(/\r?\n/);
        const property=name=>lines.find(line=>line.split(/[:;]/,1)[0].toUpperCase()===name);
        const value=name=>{const line=property(name);return line?.slice(line.indexOf(':')+1)||''};
        const start=parseIcsDate(property('DTSTART'));
        const end=parseIcsDate(property('DTEND'));
        const due=kind==='VTODO'?parseIcsDate(property('DUE'))||start:(end?.time?end:start);
        if(!due||value('STATUS').toUpperCase()==='CANCELLED')continue;
        const title=icsUnescape(value('SUMMARY')).trim()||'Новый дедлайн';
        const note=icsUnescape(value('DESCRIPTION'));
        const uid=value('UID');
        const importKey=JSON.stringify(uid?[kind,uid,value('RECURRENCE-ID')]:[kind,due.date,due.time,title,note]);
        if(known.has(importKey))continue;
        known.add(importKey);
        added.push({title,note,date:due.date,time:due.time,done:value('STATUS').toUpperCase()==='COMPLETED',importKey});
      }
      if(!added.length){alert('Новых записей с датой не найдено.');return}
      data.deadlines.push(...added);
      save();
      alert('Добавлено дедлайнов: '+added.length);
    }
    function deadlineMetadata(deadline){
      const subject=typeof deadline.subject==='string'&&deadline.subject.trim();
      const opening=/^\d{4}-\d{2}-\d{2}$/.test(deadline.openDate)
        ? `Открытие: ${formatDate(deadline.openDate)}${deadline.openTime?' в '+deadline.openTime:''}` : '';
      return agendaMeta([subject|| (deadline.fromBot?'СПбПУ':'Личный дедлайн'),opening]);
    }
    function renderDeadlineAgendaRow(deadline,status){
      const complete=deadline.fromBot?`<input class="check" type="checkbox" data-polytech-done="${safe(deadline.key)}" ${deadline.done?'checked':''} ${deadline.completed?'disabled':''} aria-label="Отметить: ${safe(deadline.title)}">`:`<input class="check" type="checkbox" data-deadline-check="${deadline.index}" ${deadline.done?'checked':''} aria-label="Отметить: ${safe(deadline.title)}">`;
      const content=`<span class="item-title">${safe(deadline.title)}</span>${deadlineMetadata(deadline)}`;
      const details=deadline.fromBot?`<a class="item-copy event-open agenda-content" href="${safe(deadline.url)}" target="_blank" rel="noopener noreferrer">${content}</a>`:`<button class="item-copy event-open agenda-content" type="button" data-edit-deadline="${deadline.index}">${content}</button>`;
      const label=status&&status!=='Сегодня'?`<span class="tag ${status==='Просрочено'?'deadline-late':''}">${safe(status)}</span>`:'';
      const remove=deadline.fromBot?'':`<button class="icon-button" type="button" data-delete="deadline" data-index="${deadline.index}" aria-label="Удалить дедлайн">×</button>`;
      return `<div class="list-item agenda-row agenda-deadline ${deadline.done?'done':''}">${deadline.time?`<div class="agenda-clock" aria-label="До ${safe(deadline.time)}"><span class="agenda-time-note">до</span><span class="agenda-time-start">${safe(deadline.time)}</span></div>`:agendaClock('—','без времени')}${details}<div class="agenda-actions">${complete}${label}${remove}</div></div>`;
    }
    // University scale applies to confirmed 100-point PSRO/final totals, not any Moodle percentage.
    const gradeScale = { pass:61, good:76, excellent:90 };
    function gradeAssessmentKindFromSchedule(subject,lessons){
      const clean=s=>typeof s==='string'?s.normalize('NFKC').replace(/\s+/g,' ').trim():'';
      const norm=s=>clean(s).toLowerCase().replace(/ё/g,'е');
      const original=clean(subject),name=norm(subject);
      if(!name||!Array.isArray(lessons))return null;
      const matches=[];
      for(const lesson of lessons){
        const title=norm(lesson?.title||lesson?.subject),type=norm(lesson?.type);
        if(!title)continue;
        // Exact discipline name, or a suffix that looks like a teacher's name or a course annotation.
        // Do not match arbitrary subject prefixes such as "История" → "История медицины".
        const suffix=original.slice(title.length).trim();
        const annotated=(name.startsWith(title+' ')||name.startsWith(title+'('))&&
          /^(?:\([^()]{1,100}\)|[А-ЯЁ][а-яё-]+(?: [А-ЯЁ][а-яё-]+){1,2}(?: \([^()]{1,100}\))?)$/.test(suffix);
        if(name!==title&&!annotated)continue;
        // Only explicit assessment types from the official timetable, not regular classes or consultations.
        let kind=null;
        if(type==='экзамен')kind='exam';
        else if(/^(?:дифференцированн(?:ый|ого) зачет|диф\.? зачет|зачет с оценкой)$/.test(type))kind='diff';
        else if(type==='зачет')kind='pass';
        if(kind)matches.push({title,kind,assessment:kind==='pass'?'pass':'graded'});
      }
      if(!matches.length)return null;
      const longest=Math.max(...matches.map(x=>x.title.length));
      const exact=matches.filter(x=>x.title.length===longest);
      const names=new Set(exact.map(x=>x.title)),forms=new Set(exact.map(x=>x.assessment));
      if(names.size!==1||forms.size!==1)return null;
      const kinds=new Set(exact.map(x=>x.kind));
      return kinds.size===1?exact[0].kind:'graded';
    }
    function gradeAssessmentFromSchedule(subject,lessons){
      const kind=gradeAssessmentKindFromSchedule(subject,lessons);
      return kind==='pass'?'pass':kind?'graded':null;
    }
    function gradeAssessmentKind(row,settings={}){
      const valid=['pass','exam','diff','graded'];
      if(['pass','exam','diff'].includes(row?.recordbookKind))return row.recordbookKind;
      if(['pass','exam','diff'].includes(row?.planKind))return row.planKind;
      if(valid.includes(settings.assessment)){
        if(settings.assessment==='graded'&&['exam','diff'].includes(row?.assessmentKind))return row.assessmentKind;
        return settings.assessment;
      }
      if(valid.includes(row?.assessmentKind))return row.assessmentKind;
      return ['pass','graded'].includes(row?.assessment)?row.assessment:'unknown';
    }
    const gradeFinalValues=['pass','fail','5','4','3','2'];
    function gradeFinalResult(row,settings={}){
      if(gradeFinalValues.includes(row?.recordbookResult))return {value:row.recordbookResult,source:"recordbook"};
      if(gradeFinalValues.includes(settings.finalResult))return {value:settings.finalResult,source:'manual'};
      if(gradeFinalValues.includes(String(row?.finalResult)))return {value:String(row.finalResult),source:'sdo'};
      return null;
    }
    function recordbookRows(book){
      if(!book||!Array.isArray(book.rows))return [];
      return book.rows.filter(r=>typeof r?.subject==='string'&&r.subject.trim()&&r.subject.length<=240&&Number.isInteger(r.semester)&&r.semester>=1&&r.semester<=30&&gradeFinalValues.includes(r.finalResult)&&['pass','exam','diff','unknown'].includes(r.assessmentKind));
    }
    const cleanGradeName=s=>typeof s==='string'?s.normalize('NFKC').trim().replace(/\s+/g,' '):'';
    const normGradeName=s=>cleanGradeName(s).toLowerCase().replace(/ё/g,'е').replace(/\s*:\s*/g,' ');
    function gradeSubjectMatches(row,record){
      const source=cleanGradeName(row.subject),official=cleanGradeName(record.subject);
      if(!source||!official)return false;
      if(normGradeName(source)===normGradeName(official))return true;
      const bare=source.replace(/\s*\(\d{1,2}\s*курс\)\s*$/i,'');
      if(normGradeName(bare)===normGradeName(official))return true;
      const teacher=bare.match(/\s+[А-ЯЁ][а-яё-]+\s+[А-ЯЁ][а-яё-]+\s+[А-ЯЁ][а-яё-]+(?:ович|евич|овна|евна)$/u);
      return Boolean(teacher&&normGradeName(bare.slice(0,teacher.index))===normGradeName(official));
    }
    function datedRecordbookRows(book,today){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(today))return [];
      const [y,m]=today.split('-').map(Number);
      const start=m>=9?y+'-09-01':m<=2?(y-1)+'-09-01':y+'-03-01';
      const end=m>=9?(y+1)+'-03-01':m<=2?y+'-03-01':y+'-09-01';
      return recordbookRows(book).filter(r=>typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date>=start&&r.date<end);
    }
    function planRows(raw){
      return Array.isArray(raw)?raw.filter(r=>typeof r?.subject==='string'&&r.subject.trim()&&r.subject.length<=240&&Array.isArray(r.semesters)&&r.semesters.every(v=>Number.isInteger(v)&&v>=1&&v<=30)&&['pass','exam','diff','unknown'].includes(r.assessmentKind)):[];
    }
    function currentPlanSemester(book,today){
      const work=book?.plan?.work;
      if(!work||typeof work!=='object'||Array.isArray(work)||!/^\d{4}-\d{2}-\d{2}$/.test(today))return null;
      const sems=Object.keys(work).map(Number).filter(s=>Number.isInteger(s)&&s>=1&&s<=30&&planRows(work[s]).length).sort((a,b)=>a-b);
      const dated=new Set(datedRecordbookRows(book,today).map(r=>r.semester));
      if(dated.size===1&&sems.includes([...dated][0]))return [...dated][0];
      if(dated.size>0)return null;
      // Current-year work plan is segmented by semester. Fall is odd, spring even.
      const month=Number(today.slice(5,7)),parity=month>=9||month<=2?1:0;
      const candidates=sems.filter(s=>s%2===parity);
      return candidates.length===1&&sems.length<=2?candidates[0]:null;
    }
    function attachStudyPlan(rows,book,today){
      const sem=currentPlanSemester(book,today);
      if(sem===null)return rows;
      const official=planRows(book.plan.work[sem]);
      const names=recordbookRows(book).filter(r=>r.semester===sem);
      const hasSelection=r=>!r.group||rows.some(row=>gradeSubjectMatches(row,r))||names.some(row=>gradeSubjectMatches(row,r));
      const eligible=official.filter(hasSelection);
      const unique=eligible.filter((r,i)=>eligible.findIndex(x=>normGradeName(x.subject)===normGradeName(r.subject)&&x.assessmentKind===r.assessmentKind)===i);
      const result=rows.map(row=>{
        const matches=unique.filter(r=>gradeSubjectMatches(row,r));
        if(matches.length!==1||rows.filter(other=>gradeSubjectMatches(other,matches[0])).length!==1)return row;
        const p=matches[0],k=p.assessmentKind;
        return {...row,planHours:p.hours,planSemester:sem,
           ...(['pass','exam','diff'].includes(k)?{planKind:k,assessmentKind:k,assessment:k==='pass'?'pass':'graded'}:{})};
      });
      for(const p of unique){
        if(rows.some(row=>gradeSubjectMatches(row,p)))continue;
        // When different controls share a subject, keep distinct rows rather than guessing.
        const k=p.assessmentKind;
        result.push({subject:p.subject,grade:'-',portal:'PLAN',key:JSON.stringify(['PLAN',sem,normGradeName(p.subject),k]),
          planOnly:true,planHours:p.hours,planSemester:sem,planKind:k,assessmentKind:k,
          assessment:k==='pass'?'pass':['exam','diff'].includes(k)?'graded':null});
      }
      return result;
    }
    function attachRecordbookResults(rows,book,today){
      const all=recordbookRows(book),dated=datedRecordbookRows(book,today);
      const datedSemesters=new Set(dated.map(r=>r.semester));
      const sem=currentPlanSemester(book,today);
      // A date or a uniquely identified current work-plan semester is required for undated records.
      const current=sem!==null?[...dated,...all.filter(r=>!r.date&&r.semester===sem)]:datedSemesters.size===1?[...dated,...all.filter(r=>!r.date&&datedSemesters.has(r.semester))]:dated;
      const compatible=(row,r)=>r.assessmentKind!=='unknown'&&
        (!row.assessmentKind||row.assessmentKind==='unknown'||row.assessmentKind===r.assessmentKind||row.assessmentKind==='graded'&&['exam','diff'].includes(r.assessmentKind));
      const match=(row,r)=>gradeSubjectMatches(row,r)&&compatible(row,r);
      return rows.map(row=>{
        const matches=current.filter(r=>match(row,r)&&rows.filter(other=>match(other,r)).length===1);
        if(!matches.length||new Set(matches.map(r=>r.semester+':'+r.assessmentKind)).size!==1)return row;
        // Conflicting records with no date have no reliable attempt order.
        if(matches.some(r=>!r.date)&&new Set(matches.map(r=>r.finalResult)).size!==1)return row;
        const latest=matches.map(r=>r.date||'').sort().at(-1);
        const exact=matches.filter(r=>(r.date||'')===latest);
        if(new Set(exact.map(r=>r.finalResult)).size!==1)return row;
        return {...row,recordbookResult:exact[0].finalResult,recordbookKind:exact[0].assessmentKind};
      });
    }
    function gradeSummaryStats(entries){
      const stats={total:entries.length,pass:0,exam:0,diff:0,unknown:0,done:0,failed:0,pending:0,marks:{'5':0,'4':0,'3':0,'2':0,pass:0,fail:0},forecast:{'5':0,'4':0,'3':0,'2':0,pass:0,fail:0},forecastCount:0};
      for(const {row,rules} of entries){
        const kind=gradeAssessmentKind(row,rules);
        stats[['pass','exam','diff'].includes(kind)?kind:'unknown']++;
        const final=gradeFinalResult(row,rules);
        if(final){
          stats.marks[final.value]++;
          if(['pass','5','4','3'].includes(final.value))stats.done++;else stats.failed++;
        }else{
          stats.pending++;
          const p=gradeProjection(row,rules);
          const weights=courseWeightedProjection(row,rules);
          const current=p.current??(weights?weights.current:graphicsForecast(row,rules)?.current??gradeJournalForecast(row,rules)?.current);
          const value=typeof current==='number'?String(current):current==='Зачтено'?'pass':current==='Ниже порога'?'fail':null;
          if(value&&gradeFinalValues.includes(value)){stats.forecast[value]++;stats.forecastCount++}
        }
      }
      return stats;
    }
    function gradePoints(value){
      if(typeof value==='number') return Number.isFinite(value)&&value>=0&&value<=100?value:null;
      if(typeof value!=='string'||!/^\d{1,3}(?:[.,]\d{1,4})?$/.test(value.trim()))return null;
      const n=Number(value.trim().replace(',','.'));
      return Number.isFinite(n)&&n>=0&&n<=100?n:null;
    }
    function gradeBookRange(row){
      const t=row?.total;
      if(!t||![t.score,t.min,t.max].every(n=>typeof n==='number'&&Number.isFinite(n))||t.min<0||t.max<=t.min||t.max>1000||t.score<t.min||t.score>t.max)return null;
      return {score:t.score,min:t.min,max:t.max};
    }
    function gradeBookTotal(row){
      const t=gradeBookRange(row);
      return t&&t.min===0&&t.max===100?gradePoints(t.score):null;
    }
    function gradeGap(target,score){return Math.max(0,Math.round((target-score)*10000)/10000)}
    function gradeByPoints(score){
      return score>=gradeScale.excellent?5:score>=gradeScale.good?4:score>=gradeScale.pass?3:2;
    }
    function gradeProjection(row,settings={}){
      const manual=gradePoints(settings.manualPoints), psro=gradePoints(row?.psro);
      const journal=gradeBookTotal(row);
      const confirmed=settings.basis==='confirmed-total'?(row?.total?journal:gradePoints(row?.grade)):null;
      const source=settings.basis==='manual'&&manual!==null?'manual':psro!==null?'psro':confirmed!==null?'confirmed-total':null;
      const points=source==='manual'?manual:source==='psro'?psro:source==='confirmed-total'?confirmed:null;
      const kind=gradeAssessmentKind(row,settings);
      const assessment=kind==='pass'?'pass':kind==='unknown'?'unknown':'graded';
      const target=assessment==='pass'?gradeScale.pass:assessment==='graded'?gradeScale.excellent:null;
      const extra=gradePoints(settings.extra);
      const projected=points===null||extra===null?null:Math.min(100,Math.round((points+extra)*10000)/10000);
      return {points,source,journal,assessment,target,
        gap:points===null||target===null?null:gradeGap(target,points),
        current:points===null||assessment==='unknown'?null:assessment==='pass'?(points>=gradeScale.pass?'Зачтено':'Ниже порога'):gradeByPoints(points),
        projected, projectedGrade:projected===null||assessment==='unknown'?null:assessment==='pass'?(projected>=gradeScale.pass?'Зачтено':'Ниже порога'):gradeByPoints(projected)};
    }
    // These two hand-built formulas are for the curriculum of the main linked group.
    // The group is supplied by this account’s own authenticated Polytech snapshot.
    function specialGradeCalculatorsForGroup(group){
      return typeof group==="string"&&group.trim()==="4731204/60002";
    }
    function isDigitalTechnologyCourse(subject){
      return typeof subject==='string'&&(/(?:^|[^а-яё])основы\s+цифровых\s+технологий(?:$|[^а-яё])/i.test(subject)||/^ОЦТ(?:$|[^а-яё])/i.test(subject.trim()));
    }
    function isEngineeringGraphicsCourse(subject){
      return typeof subject==='string'&&(/(?:^|[^а-яё])инженерная\s+графика(?:$|[^а-яё])/i.test(subject)||/^Инжграф(?:$|[^а-яё])/i.test(subject.trim()));
    }
    const graphicsFields=[['practice1','Практика 1'],['practice2','Практика 2'],['practice3','Практика 3'],['practice4','Практика 4'],['practice5','Практика 5'],['practice6','Практика 6'],['olympiad','Олимпиада'],['attendance','Посещаемость'],['control','Контрольная']];
    function graphicsSourceValues(row){
      const found={};
      for(const item of Array.isArray(row?.items)?row.items:[]){
        const title=typeof item?.title==='string'?item.title.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim():'';
        const practice=title.match(/^(?:для сдачи работ к практике|практика|практическая работа|задание)\s*(?:№\s*)?([1-6])$/);
        const key=practice?'practice'+practice[1]:/^(?:для сдачи олимпиадных заданий|олимпиада|олимпиадные задания)$/.test(title)?'olympiad':title==='посещаемость'?'attendance':/^(?:контрольная|контрольная работа)$/.test(title)?'control':null;
        const range=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
        if(key&&range?.min===0&&range.max===100)(found[key]??=[]).push(range.score);
      }
      return Object.fromEntries(Object.entries(found).filter(([,v])=>v.length===1).map(([k,v])=>[k,v[0]]));
    }
    function graphicsInput(row,settings={}){
      const auto=graphicsSourceValues(row),manual=settings.graphics?.overrides||{};
      return {auto,values:Object.fromEntries(graphicsFields.map(([key])=>[key,gradePoints(manual[key])??gradePoints(auto[key])]))};
    }
    function graphicsWeightedProjection(values){
      const scores=Object.fromEntries(graphicsFields.map(([key])=>[key,gradePoints(values[key])]));
      if(Object.values(scores).some(x=>x===null))return null;
      const tk1=(scores.practice1+scores.practice2+scores.practice3)*.333*.32857;
      const tk2=(scores.practice4+scores.practice5+scores.practice6)*.333*.67143;
      const points=(tk1+tk2)*.66041+scores.olympiad*.1429+scores.attendance*.0714+scores.control*.1143;
      return Math.round(points*100)/100;
    }
    function graphicsForecast(row,settings={}){
      if(row?.specialCalculators!==true||!isEngineeringGraphicsCourse(row?.subject)||settings.graphics?.enabled===false)return null;
      const points=graphicsWeightedProjection(graphicsInput(row,settings).values);
      if(points===null)return null;
      const kind=gradeAssessmentKind(row,settings);
      const current=kind==='pass'?(points>=61?'Зачтено':'Ниже порога'):kind==='unknown'?null:gradeByPoints(points);
      return {points,current};
    }
    function courseWeightTerms(row){
      const rule=row?.weightedRule;
      if(!['course-rule','gradebook','course-rule-graphics'].includes(rule?.source)||!Array.isArray(rule.terms)||rule.terms.length<2||rule.terms.length>24)return null;
      const terms=rule.terms.map(term=>{
        if(typeof term?.title!=='string'||!term.title.trim()||term.title.length>160||typeof term.weight!=='number'||!Number.isFinite(term.weight)||term.weight<0||term.weight>100)return null;
        return {key:'term:'+term.title,title:term.title,weight:term.weight,percent:gradePoints(term.percent)};
      });
      if(terms.some(x=>!x)||new Set(terms.map(x=>x.key)).size!==terms.length)return null;
      const total=terms.reduce((sum,t)=>sum+t.weight,0);
      if(rule.source==='course-rule-graphics'?total<97||total>103:Math.abs(total-100)>.11)return null;
      return {terms,source:rule.source};
    }
    function courseWeightedProjection(row,settings={}){
      const model=courseWeightTerms(row);
      if(!model)return null;
      const overrides=settings.weights?.overrides||{};
      let lower=0,upper=0,missing=0;
      const terms=model.terms.map(term=>{
        const override=Object.hasOwn(overrides,term.key)?gradePoints(overrides[term.key]):null;
        const percent=override??term.percent;
        if(percent===null&&term.weight>0){upper+=term.weight;missing++}
        else {const contribution=(percent??0)*term.weight/100;lower+=contribution;upper+=contribution}
        return {...term,value:percent,override:override!==null};
      });
      const round=n=>Math.min(100,Math.max(0,Math.round(n*100)/100));
      const points=missing?null:round(lower);
      const kind=gradeAssessmentKind(row,settings);
      const current=points===null||kind==='unknown'?null:kind==='pass'?(points>=61?'Зачтено':'Ниже порога'):gradeByPoints(points);
      return {terms,source:model.source,missing,lower:round(lower),upper:round(upper),points,current};
    }
    function gradeJournalForecast(row,settings={}){
      const actual=gradeProjection(row,settings);
      // A raw grade or a non-100-point journal is not a university PSRO.
      // The ОЦТ-specific formula is handled separately, never replaced by a generic estimate.
      if(actual.points!==null||actual.journal===null||actual.assessment==='unknown'||isDigitalTechnologyCourse(row?.subject)||isEngineeringGraphicsCourse(row?.subject)||courseWeightTerms(row))return null;
      const hypothetical=gradeProjection(row,{...settings,basis:'confirmed-total'});
      return {points:hypothetical.points,assessment:hypothetical.assessment,current:hypothetical.current,
        projected:hypothetical.projected,projectedGrade:hypothetical.projectedGrade};
    }
    function weightedCreditProjection(input){
      const test1=gradePoints(input.test1),test2=gradePoints(input.test2),other=gradePoints(input.other);
      if([test1,test2,other].some(value=>value===null)||!['uploaded','missing'].includes(input.repository))return null;
      const base=0.8*((test1+test2)/2)+0.2*other;
      const direction=input.repository==='uploaded'?1:-1;
      const rounded=value=>Math.min(100,Math.max(0,Math.round((value+Number.EPSILON)*1e9)/1e9)).toFixed(0);
      // The course document says 10% of the total; also show a ten-point interpretation when they differ.
      const relative=Number(rounded(base*(1+0.1*direction)));
      const absolute=Number(rounded(base+10*direction));
      const min=Math.min(relative,absolute),max=Math.max(relative,absolute);
      return {base:Math.round(base*100)/100,relative,absolute,min,max,
        enough:min>=61, ambiguous:min<61&&max>=61, gap:Math.max(0,61-min)};
    }

    // Personal presentation preferences, never changes Moodle data.
    function gradeLayoutState(raw){
      const keys=value=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&x.length<=512))].slice(0,2000):[];
      return {order:keys(raw?.order),hidden:keys(raw?.hidden)};
    }
    function gradeLayoutRows(rows,raw){
      const order=gradeLayoutState(raw).order;
      const rank=new Map(order.map((key,index)=>[key,index]));
      return [...rows].sort((a,b)=>(rank.get(a.key)??Infinity)-(rank.get(b.key)??Infinity)||0);
    }
    function gradeVisibleRows(rows,raw){
      const hidden=new Set(gradeLayoutState(raw).hidden);
      return gradeLayoutRows(rows,raw).filter(row=>!hidden.has(row.key));
    }
    function gradeLayoutChange(rows,raw,key,action){
      const state=gradeLayoutState(raw);
      const current=gradeLayoutRows(rows,raw).map(row=>row.key);
      const index=current.indexOf(key);
      if(index<0)return state;
      if(action==='hide')state.hidden=[...new Set([...state.hidden,key])];
      else if(action==='show')state.hidden=state.hidden.filter(x=>x!==key);
      else if(action==='up'||action==='down'){
        const target=index+(action==='up'?-1:1);
        if(target<0||target>=current.length)return state;
        [current[index],current[target]]=[current[target],current[index]];
        const present=new Set(current);
        state.order=[...current,...state.order.filter(x=>!present.has(x))];
      }
      return state;
    }

    function gradeLayoutMove(rows,raw,source,target,after=false){
      const state=gradeLayoutState(raw);
      const current=gradeLayoutRows(rows,state).map(row=>row.key);
      if(source===target||!current.includes(source)||!current.includes(target))return state;
      const next=current.filter(key=>key!==source);
      next.splice(next.indexOf(target)+(after?1:0),0,source);
      const present=new Set(current);
      state.order=[...next,...state.order.filter(key=>!present.has(key))];
      return state;
    }
    const gradePortalLabels={LMS:'СПбПУ',IBSIB:'ИБСиБ',HUM:'Гуманитарный',PLAN:'Учебный план'};
    const gradeNumber=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n);
    function gradeRows(){
      if(!polytechGrades||typeof polytechGrades!=='object'||Array.isArray(polytechGrades))return [];
      const rows=Object.entries(polytechGrades).flatMap(([portal,rows])=>Array.isArray(rows)?rows
        .filter(row=>typeof row?.subject==='string'&&typeof row.grade==='string')
        .map(row=>{
          const code=portal.toUpperCase(),fromSdo=['pass','graded'].includes(row.assessment);
          const scheduled=!row.assessmentConflict?gradeAssessmentKindFromSchedule(row.subject,ruzLessons):null;
          const scheduledForm=scheduled==='pass'?'pass':scheduled?'graded':null;
          const assessment=fromSdo?row.assessment:scheduledForm;
          const knownKind=assessment==='pass'?'pass':assessment==='graded'?
            (['exam','diff'].includes(row.assessmentKind)?row.assessmentKind:scheduledForm==='graded'?scheduled:'graded'):null;
          return {...row,specialCalculators:specialGradeCalculatorsForGroup(polytechGroup),assessment,assessmentKind:knownKind,assessmentSource:fromSdo?'sdo':scheduled?'schedule':null,portal:code,key:JSON.stringify([code,Number.isSafeInteger(row.courseId)&&row.courseId>0?row.courseId:row.subject])};
        }):[])
        .sort((a,b)=>a.subject.localeCompare(b.subject,'ru'));
      return attachRecordbookResults(attachStudyPlan(rows,polytechGrades.$recordbook,todayISO()),polytechGrades.$recordbook,todayISO()).sort((a,b)=>a.subject.localeCompare(b.subject,'ru'));
    }
    const gradeGripIcon='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5" r="1.8"/><circle cx="15" cy="5" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="19" r="1.8"/><circle cx="15" cy="19" r="1.8"/></svg>';
    const gradeEyeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
    const gradeShowIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    function gradeControlAttrs(kind,key,course){
      return `data-grade-kind="${kind}" data-grade-key="${safe(key)}" data-grade-course="${safe(course||'')}"`;
    }
    function gradeDragHandle(kind,key,course,title){
      return `<button type="button" class="grade-control grade-drag-handle" data-grade-drag ${gradeControlAttrs(kind,key,course)} aria-label="${safe('Перетащить: '+title)}" title="Перетащить (или стрелки ↑ ↓)" ${!cloudReady||offlineMode()?'disabled':''}>${gradeGripIcon}</button>`;
    }
    function gradeEyeButton(kind,key,course,title,show=false){
      return `<button type="button" class="grade-control" data-grade-eye="${show?'show':'hide'}" ${gradeControlAttrs(kind,key,course)} aria-label="${safe((show?'Показать: ':'Скрыть: ')+title)}" title="${show?'Показать':'Скрыть'}" ${!cloudReady||offlineMode()?'disabled':''}>${show?gradeShowIcon:gradeEyeIcon}</button>`;
    }
    function gradeHiddenList(kind,rows,state,course=''){
      const hidden=new Set(state.hidden);
      const items=gradeLayoutRows(rows,state).filter(row=>hidden.has(row.key));
      if(!items.length)return '';
      return `<details class="grade-hidden-list${kind==='course'?' card':''}" data-hidden-kind="${kind}" data-hidden-course="${safe(course)}"><summary>Скрытые ${kind==='course'?'предметы':'работы'} · ${items.length}</summary><div class="grade-management-list">${items.map(row=>`<div class="grade-management-row concealed"><div class="grade-management-name">${safe(row.subject||row.title)}</div>${gradeEyeButton(kind,row.key,course,row.subject||row.title,true)}</div>`).join('')}</div></details>`;
    }
    function gradeSortContext(kind){
      return kind==='course'?{rows:gradeRows(),state:gradeLayoutState(data.gradeLayout)}:null;
    }
    function gradeSaveSort(kind,course,state){
      if(kind!=='course')return;
      const open=[...document.querySelectorAll('details.grade-works[open]')].map(el=>el.dataset.workCourse);
      const hiddenOpen=!!document.querySelector('.grade-hidden-list[open]');
      data.gradeLayout=state;
      save();
      for(const details of document.querySelectorAll('details.grade-works')){
        if(open.includes(details.dataset.workCourse))details.open=true;
      }
      const hiddenPanel=document.querySelector('.grade-hidden-list');
      if(hiddenPanel&&hiddenOpen)hiddenPanel.open=true;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-eye]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key,gradeEye:action}=button.dataset;
      const ctx=gradeSortContext(kind,course);
      if(!ctx||!ctx.rows.some(row=>row.key===key)||!['hide','show'].includes(action))return;
      gradeSaveSort(kind,course,gradeLayoutChange(ctx.rows,ctx.state,key,action));
    });
    document.addEventListener('keydown',event=>{
      const button=event.target.closest('[data-grade-drag]');
      if(!button||button.disabled||!cloudReady||offlineMode()||!['ArrowUp','ArrowDown'].includes(event.key))return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key}=button.dataset;
      const ctx=gradeSortContext(kind,course);
      if(!ctx)return;
      event.preventDefault();
      const visible=gradeVisibleRows(ctx.rows,ctx.state);
      const index=visible.findIndex(row=>row.key===key);
      const target=visible[index+(event.key==='ArrowUp'?-1:1)];
      if(!target||index<0)return;
      gradeSaveSort(kind,course,gradeLayoutMove(ctx.rows,ctx.state,key,target.key,event.key==='ArrowDown'));
      [...document.querySelectorAll('[data-grade-drag]')].find(el=>el.dataset.gradeKind===kind&&el.dataset.gradeCourse===course&&el.dataset.gradeKey===key)?.focus({preventScroll:true});
    });
    let gradeDrag=null;
    document.addEventListener('pointerdown',event=>{
      const handle=event.target.closest('[data-grade-drag]');
      if(!handle||handle.disabled||!cloudReady||offlineMode()||event.button!==0||gradeDrag)return;
      const item=handle.closest('[data-grade-sort-item]'),list=item?.parentElement;
      if(!item||!list?.hasAttribute('data-grade-sort-list'))return;
      gradeDrag={id:event.pointerId,handle,item,list,x:event.clientX,y:event.clientY,moved:false,target:null,after:false};
      handle.setPointerCapture(event.pointerId);
    });
    function updateGradeDrag(event){
      const d=gradeDrag;
      if(!d||event.pointerId!==d.id)return;
      if(!d.moved&&Math.hypot(event.clientX-d.x,event.clientY-d.y)<6)return;
      d.moved=true;
      d.item.classList.add('grade-dragging');
      if(d.target)d.target.classList.remove('grade-drop-before','grade-drop-after');
      const candidates=[...d.list.children].filter(el=>el!==d.item&&el.hasAttribute('data-grade-sort-item'));
      d.target=candidates.find(el=>{const r=el.getBoundingClientRect();return event.clientY>=r.top&&event.clientY<=r.bottom})||null;
      if(!d.target&&candidates.length){
        if(event.clientY<candidates[0].getBoundingClientRect().top)d.target=candidates[0];
        else if(event.clientY>candidates.at(-1).getBoundingClientRect().bottom)d.target=candidates.at(-1);
      }
      if(d.target){
        const r=d.target.getBoundingClientRect();
        d.after=event.clientY>=r.top+r.height/2;
        d.target.classList.add(d.after?'grade-drop-after':'grade-drop-before');
      }
      if(event.clientY<45)window.scrollBy(0,-18);
      else if(event.clientY>innerHeight-45)window.scrollBy(0,18);
    }
    document.addEventListener('pointermove',updateGradeDrag);
    function finishGradeDrag(event,commit){
      const d=gradeDrag;
      if(!d||event.pointerId!==d.id)return;
      gradeDrag=null;
      d.item.classList.remove('grade-dragging');
      d.target?.classList.remove('grade-drop-before','grade-drop-after');
      if(!commit||!d.moved||!d.target||!d.target.isConnected||!d.item.isConnected)return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key}=d.handle.dataset;
      const ctx=gradeSortContext(kind,course);
      if(ctx)gradeSaveSort(kind,course,gradeLayoutMove(ctx.rows,ctx.state,key,d.target.dataset.gradeSortItem,d.after));
    }
    document.addEventListener('pointerup',event=>finishGradeDrag(event,true));
    document.addEventListener('pointercancel',event=>finishGradeDrag(event,false));
    function gradeConfig(key){
      const saved=data.gradeAnalytics;
      const item=saved&&typeof saved==='object'&&!Array.isArray(saved)&&Object.hasOwn(saved,key)?saved[key]:null;
      return item&&typeof item==='object'&&!Array.isArray(item)?item:{};
    }
    const gradeOption=(value,current,title)=>`<option value="${safe(value)}"${value===current?' selected':''}>${safe(title)}</option>`;
    function gradeScoreField(name,title,value,placeholder='0–100',fromSdo=false){
      const number=gradePoints(value);
      return `<label class="field">${safe(title)}${fromSdo?' · СДО':''}<input name="${name}" type="number" min="0" max="100" step="any" value="${number??''}" placeholder="${safe(placeholder)}" ${fromSdo?'readonly':''}></label>`;
    }
    function digitalCourseCalculator(row,config){
      if(!row.specialCalculators||!isDigitalTechnologyCourse(row.subject))return '';
      const oct=config.oct&&typeof config.oct==='object'?config.oct:{};
      const components=row.components&&typeof row.components==='object'?row.components:{};
      const enabled=oct.enabled===true||(oct.enabled!==false&&row.octFormula===true);
      const repository=['uploaded','missing'].includes(row.repository)?row.repository:oct.repository;
      const mandatory=row.mandatory===true||oct.mandatory===true;
      const input={
        test1:gradePoints(components.test1)??gradePoints(oct.test1),
        test2:gradePoints(components.test2)??gradePoints(oct.test2),
        other:gradePoints(components.other)??gradePoints(oct.other),
        repository
      };
      const result=enabled?weightedCreditProjection(input):null;
      const message=!result?'Заполни недостающие оценки и статус репозитория.':
        result.ambiguous?`<strong>${result.min}–${result.max}/100</strong> · разные трактовки надбавки дают разные результаты. Уточни у преподавателя.`:
        `<strong>${result.relative}/100</strong>${result.relative!==result.absolute?` · при трактовке надбавки как 10 баллов: ${result.absolute}/100`:''} · ${result.enough?'По баллам зачёт возможен':`До 61: ${result.gap} балл(ов)`}${!mandatory?' · выполнение всех обязательных работ не подтверждено':''}.`;
      return `<details class="grade-settings grade-oct"><summary>ОЦТ · специальный калькулятор зачёта</summary>
        <p class="page-sub">Прогноз: 80% среднего КР + 20% «Прочего» с поправкой за репозиторий.</p>
        <form data-grade-oct="${safe(row.key)}" class="grade-rule-fields">
          <label class="grade-check-label"><input type="checkbox" name="enabled" ${enabled?'checked':''}> Использовать указанную формулу ОЦТ</label>
          <div class="grade-field-grid">${gradeScoreField('test1','КР 1',input.test1,'0–100',gradePoints(components.test1)!==null)}${gradeScoreField('test2','КР 2',input.test2,'0–100',gradePoints(components.test2)!==null)}${gradeScoreField('other','Блок «Прочее»',input.other,'0–100',gradePoints(components.other)!==null)}</div>
          <label class="field">Практики в репозитории ${['uploaded','missing'].includes(row.repository)?'· СДО':''}<select name="repository" ${['uploaded','missing'].includes(row.repository)?'disabled':''}>${gradeOption('unknown',input.repository||'unknown','Не знаю / не подтверждено')}${gradeOption('uploaded',input.repository,'Все выгружены')}${gradeOption('missing',input.repository,'Не выгружены')}</select></label>
          <label class="grade-check-label"><input type="checkbox" name="mandatory" ${mandatory?'checked':''} ${row.mandatory===true?'disabled':''}> Все обязательные работы выполнены ${row.mandatory===true?'(СДО)':''}</label>
          <p class="grade-calc-output" aria-live="polite">${message}</p>
          <button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать и сохранить</button>
        </form></details>`;
    }
    function weightedCourseCalculator(row,config){
      const result=courseWeightedProjection(row,config);
      if(!result)return '';
      const source=result.source==='gradebook'?'По весам журнала СДО':'По правилам курса в СДО';
      const display=result.points===null?`${gradeNumber(result.lower)}–${gradeNumber(result.upper)}/100`:`${gradeNumber(result.points)}/100`;
      return `<details class="grade-settings grade-weighted"><summary>Формула СДО · ${safe(display)}</summary>
        <div class="grade-editor-snapshot"><div><span>${source}</span><strong>${safe(display)}</strong></div><span>${result.missing?'Без оценки: '+result.missing:'Предварительный итог'}</span></div>
        <form data-grade-weighted="${safe(row.key)}" class="grade-rule-fields">
          <div class="grade-weight-terms">${result.terms.map((term,index)=>`<label class="grade-weight-term"><span>${safe(term.title)}<small>Вес: ${gradeNumber(term.weight)}%</small></span><input type="number" name="term${index}" min="0" max="100" step="any" value="${term.value??''}" placeholder="—" aria-label="${safe(term.title+': процент баллов')}" ${!cloudReady||offlineMode()?'readonly':''}><span>%</span></label>`).join('')}</div>
          <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать</button><button type="button" class="button ghost small" data-grade-weight-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Сбросить</button></div>
        </form></details>`;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-weight-reset]');
      if(!button||button.disabled||!cloudReady||offlineMode())return;
      const key=button.dataset.gradeWeightReset;
      if(!gradeRows().some(row=>row.key===key))return;
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...gradeConfig(key),weights:{overrides:{}}}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-weighted]')].find(el=>el.dataset.gradeWeighted===key);
      if(replacement)replacement.closest('details').open=true;
    });
    function graphicsCalculator(row,config){
      if(!row.specialCalculators||!isEngineeringGraphicsCourse(row.subject))return '';
      const {auto,values}=graphicsInput(row,config);
      const enabled=config.graphics?.enabled!==false;
      const result=enabled?graphicsWeightedProjection(values):null;
      const forecast=graphicsForecast(row,config);
      return `<details class="grade-settings grade-graphics"><summary>Инженерная графика · специальный калькулятор</summary>
        <p class="page-sub">Прогноз по таблице инжграфа от 19.12.</p>
        <form data-grade-graphics="${safe(row.key)}" class="grade-rule-fields">
          <label class="grade-check-label"><input type="checkbox" name="enabled" ${enabled?'checked':''}> Использовать формулу инжграфа</label>
          <div class="grade-field-grid">${graphicsFields.map(([key,title])=>gradeScoreField(key,title+(gradePoints(auto[key])!==null&&gradePoints(config.graphics?.overrides?.[key])===null?' · СДО':''),values[key])).join('')}</div>
          <p class="grade-calc-output" aria-live="polite">${result!==null?`<strong>${gradeNumber(result)}/100</strong>${forecast?.current!==null&&forecast?.current!==undefined?' · '+safe(typeof forecast.current==='number'?'Оценка '+forecast.current:forecast.current):''}`:'Недостающие баллы можно указать здесь.'}</p>
          <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать и сохранить</button><button type="button" class="button ghost small" data-grade-graphics-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Вернуть оценки СДО</button></div>
        </form></details>`;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-graphics-reset]');
      if(!button||button.disabled||!cloudReady||offlineMode())return;
      const key=button.dataset.gradeGraphicsReset;
      if(!gradeRows().some(row=>row.key===key&&row.specialCalculators&&isEngineeringGraphicsCourse(row.subject)))return;
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...gradeConfig(key),graphics:{enabled:true,overrides:{}}}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-graphics]')].find(el=>el.dataset.gradeGraphics===key);
      if(replacement)replacement.closest('details').open=true;
    });
    const gradeKindLabel=kind=>({pass:'зачёт',exam:'экзамен',diff:'диф. зачёт',graded:'оценочная аттестация'}[kind]||'');
    const gradeFinalLabel=value=>({pass:'Зачёт',fail:'Не зачтено','5':'5','4':'4','3':'3','2':'2'}[value]||'');
    function recordbookPanel(){
      const book=polytechGrades?.$recordbook;
      if(!book||typeof book!=='object')return '';
      const rows=recordbookRows(book),semesters=[...new Set(rows.map(r=>r.semester))].sort((a,b)=>b-a);
      const status=book.status==='ok'?'Данные электронной зачётки':rows.length?'Последние полученные данные':'Зачётка пока не получена';
      const stamp=Number.isFinite(book.lastSuccessAt)?' · '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(book.lastSuccessAt)):'';
      const warning=book.status==='ok'?'':book.status==='auth-rejected'?'Личный кабинет отклонил вход.':book.status==='group-mismatch'?'Не удалось однозначно определить зачётку этой группы.':'Личный кабинет временно недоступен.';
      return `<section class="card recordbook-card"><div class="card-head"><div><h2 class="card-title">Электронная зачётка</h2><p class="page-sub">${safe(status+stamp)}</p></div></div>
        ${warning?'<p class="page-sub" role="status">'+safe(warning)+'</p>':''}
        ${semesters.length?semesters.map((sem,index)=>`<details class="grade-settings recordbook-semester"${index===0?' open':''}><summary>Семестр ${sem}</summary><div class="grade-item-list">${rows.filter(r=>r.semester===sem).map(r=>`<div class="list-item grade-item-row"><div><div class="grade-item-title">${safe(r.subject)}</div><p class="item-meta">${safe(r.control||'')}${/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')?' · '+safe(formatDate(r.date)):''}</p></div><span class="grade-item-score">${safe(r.finalResult==='pass'?'Зачтено':gradeFinalLabel(r.finalResult))}</span></div>`).join('')}</div></details>`).join(''):book.status==='ok'?'<p class="page-sub">В зачётке пока нет выставленных результатов.</p>':''}
        ${book.partial?'<p class="page-sub">Показаны последние доступные записи.</p>':''}</section>`;
    }
    function studyPlanPanel(){
      const book=polytechGrades?.$recordbook,plan=book?.plan;
      if(!plan||typeof plan!=='object')return '';
      const work=plan.work&&typeof plan.work==='object'&&!Array.isArray(plan.work)?plan.work:{};
      const program=planRows(plan.program),current=currentPlanSemester(book,todayISO());
      const terms=[...new Set([...Object.keys(work).map(Number).filter(x=>Number.isInteger(x)&&x>=1&&x<=30),...program.flatMap(r=>r.semesters)])].sort((a,b)=>a-b);
      const rowHtml=(r,yearPlan)=>`<div class="list-item grade-item-row"><div><div class="grade-item-title">${safe(r.subject)}</div><p class="item-meta">${safe(r.control||'Вид аттестации не указан')}${r.group?' · '+safe(r.group):''}</p></div><span class="grade-item-score">${Number.isFinite(r.hours)?gradeNumber(r.hours)+' ч'+(!yearPlan&&r.semesters.length>1?' всего':''):'—'}</span></div>`;
      const ordered=current?[current,...terms.filter(n=>n!==current)]:terms;
      return `<details class="card study-plan-card"><summary><span class="card-title">Учебный план</span><span class="page-sub">${current?'Текущий семестр: '+current:'По семестрам'}</span></summary>
        ${plan.workStatus!=='ok'&&plan.programStatus!=='ok'?'<p class="page-sub">Не удалось обновить учебный план.</p>':''}
        ${ordered.map(sem=>{
          const annual=planRows(work[sem]),list=annual.length?annual:program.filter(r=>r.semesters.includes(sem));
          if(!list.length)return '';
          return `<details class="grade-settings study-plan-semester"${sem===current?' open':''}><summary>Семестр ${sem}${sem===current?' · Сейчас':''}</summary><div class="grade-item-list">${list.map(r=>rowHtml(r,Boolean(annual.length))).join('')}</div></details>`;
        }).join('')}
        ${program.some(r=>!r.semesters.length)?`<details class="grade-settings study-plan-semester"><summary>Без указанного семестра</summary><div class="grade-item-list">${program.filter(r=>!r.semesters.length).map(r=>rowHtml(r,false)).join('')}</div></details>`:''}
        ${plan.partial?'<p class="page-sub">План отображён частично.</p>':''}</details>`;
    }
    function gradeOverview(entries,totalRows){
      const stats=gradeSummaryStats(entries);
      const metric=(label,value,extra='')=>`<div class="grade-overview-metric"><span>${label}</span><strong>${value}</strong>${extra?'<small>'+safe(extra)+'</small>':''}</div>`;
      const count=(label,value,style)=>`<div class="grade-status-line ${style}"><span class="grade-status-dot"></span><span>${label}</span><strong>${value}</strong></div>`;
      const marks=(values,compact=false)=>`<div class="grade-marks${compact?' compact':''}">${[['5','5','excellent'],['4','4','good'],['3','3','fair'],['2','2','bad'],['pass','Зачёт','good'],['fail','Незачёт','bad']].map(([key,title,style])=>`<div class="grade-mark-tile ${style}"><span>${title}</span><strong>${values[key]}</strong></div>`).join('')}</div>`;
      const ratio=value=>stats.total?value/stats.total*100:0;
      const hidden=totalRows-stats.total;
      return `<section class="card grade-summary">
        <div class="eyebrow">учебная аналитика</div><h2>Успеваемость</h2>
        <div class="grade-overview-grid">${metric('Предметы',stats.total,hidden?'Скрыто: '+hidden:'')}${metric('Зачёты',stats.pass)}${metric('Экзамены',stats.exam)}${metric('Диф. зачёты',stats.diff)}</div>
        ${stats.unknown?`<p class="grade-overview-note">Тип аттестации ещё не определён: ${stats.unknown}</p>`:''}
        <div class="grade-overview-results"><div class="grade-result-status"><h3>Результаты аттестации</h3>
          <div class="grade-result-bar" role="img" aria-label="Сдано: ${stats.done}, не сдано: ${stats.failed}, без результата: ${stats.pending}"><i class="done-result" style="width:${ratio(stats.done)}%"></i><i class="fail-result" style="width:${ratio(stats.failed)}%"></i><i class="pending-result" style="width:${ratio(stats.pending)}%"></i></div>
          ${count('Сдано',stats.done,'done-result')}${count('Не сдано',stats.failed,'fail-result')}${count('Нет результата',stats.pending,'pending-result')}</div>
          <div class="grade-result-marks"><h3>Итоговые оценки</h3>${marks(stats.marks)}</div></div>
        ${stats.forecastCount?`<details class="grade-settings grade-overview-prediction"><summary>Предварительный прогноз · ${stats.forecastCount}</summary>${marks(stats.forecast,true)}</details>`:''}
      </section>`;
    }
    function gradeAnalytics(rows){
      if(!rows.length)return '';
      const visible=gradeVisibleRows(rows,data.gradeLayout);
      const entries=visible.map(row=>({row,rules:gradeConfig(row.key),projection:gradeProjection(row,gradeConfig(row.key))}));
      const cards=entries.map(({row,rules,projection:p})=>{
        const src={psro:'ПСРО из СДО',manual:'Твой итоговый балл','confirmed-total':'Подтверждён тобой как итог / ПСРО'};
        const formula=courseWeightedProjection(row,rules);
        const estimate=formula&&formula.current!==null?{...formula,projected:null,projectedGrade:null}:gradeJournalForecast(row,rules);
        const final=gradeFinalResult(row,rules),kind=gradeAssessmentKind(row,rules);
        const range=gradeBookRange(row);
        const journalValue=range?gradeNumber(range.score)+'/'+gradeNumber(range.max):null;
        const missing=!row.grade.trim()||['-','–','—','Нет итогового балла'].includes(row.grade.trim());
        const value=p.points===null?(journalValue?journalValue:missing?'-':row.grade):gradeNumber(p.points)+'/100';
        const badge=p.points===null||p.assessment==='unknown'?'neutral':p.gap===0?'good':'attention';
        const label=p.points===null?'':p.assessment==='unknown'?'Баллы для расчёта':
          p.gap===0?(p.assessment==='pass'?'Порог зачёта достигнут':'90 баллов достигнуты'):`До ${p.assessment==='pass'?'зачёта':'5'}: ${gradeNumber(p.gap)}`;
        const gradeLabel=result=>typeof result==='number'?'Оценка '+result:result==='Зачтено'?'Зачёт':result==='Ниже порога'?'Ниже порога зачёта':'';
        const result=p.current!==null?p.current:estimate?.current;
        const predicted=estimate?estimate.projected: p.projected;
        const predictedGrade=estimate?estimate.projectedGrade:p.projectedGrade;
        const items=Array.isArray(row.items)?row.items.filter(item=>typeof item?.title==='string'&&typeof item.grade==='string').slice(0,15):[];
        const totalItems=Math.max(items.length,Number.isSafeInteger(row.itemsCount)?row.itemsCount:0);
        const itemsCard=items.length?`<details class="grade-settings grade-works" data-work-course="${safe(row.key)}"><summary>Оценки за работы · ${items.length}${totalItems>items.length?'/'+totalItems:''}</summary>
        <div class="grade-item-list">${items.map(item=>{
          const measured=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
          const max=typeof item.max==='number'&&Number.isFinite(item.max)&&item.max>0?'/'+gradeNumber(item.max):'';
          return `<div class="list-item grade-item-row"><div class="grade-item-title">${safe(item.title)}</div><span class="grade-item-score${item.grade==='Нет оценки'?' empty-score':''}" ${item.grade==='Нет оценки'?'title="Нет оценки"':''}>${measured?safe(gradeNumber(measured.score)+max):safe(item.grade==='Нет оценки'?'-'+max:item.grade)}</span></div>`;
        }).join('')}</div></details>`:'';
        return `<article class="card grade-analysis-card" data-grade-sort-item="${safe(row.key)}"><div class="grade-analysis-head"><div class="grade-title"><span class="eyebrow">${safe(gradePortalLabels[row.portal]||row.portal)}</span><h2>${safe(row.subject)}</h2><p class="grade-course-meta">${row.planOnly?'По учебному плану':'Оценка на СДО: <strong>'+safe(missing?'-':row.grade)+'</strong>'}${kind!=='unknown'?' · '+gradeKindLabel(kind):''}${Number.isFinite(row.planHours)?' · '+gradeNumber(row.planHours)+' ч':''}</p></div><div class="grade-analysis-side"><div class="grade-subject-controls">${gradeEyeButton('course',row.key,'',row.subject)}</div><span class="grade-analysis-value${missing&&!range&&p.points===null?' empty-score':''}">${safe(value)}</span></div></div>
          ${label?`<div class="grade-analysis-info"><span class="grade-analysis-badge ${badge}">${safe(label)}</span>${p.points!==null?`<small>${safe(src[p.source]||'')}</small>`:''}</div>`:''}
          ${p.points!==null?`<div class="grade-progress" role="progressbar" aria-label="Накопленные баллы" aria-valuenow="${p.points}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.points}%"></span>${p.target!==null?`<i style="left:${p.target}%"></i>`:''}</div>`:range?`<div class="grade-progress journal-progress" role="progressbar" aria-label="Баллы по журналу СДО" aria-valuenow="${range.score}" aria-valuemin="${range.min}" aria-valuemax="${range.max}"><span style="width:${(range.score-range.min)/(range.max-range.min)*100}%;background:#c9b9e8"></span></div>`:''}
          ${final?`<div class="grade-forecast"><strong>Итог: ${safe(gradeFinalLabel(final.value))}</strong>${final.source==='recordbook'?'':`<span>${final.source==='manual'?'Внесено вручную':'Результат из СДО'}</span>`}</div>`:gradeLabel(result)?`<div class="grade-forecast"><strong>${estimate?'Предварительный прогноз':'Расчёт по баллам'}: ${safe(gradeLabel(result))}</strong>${estimate?'':'<span>Не итоговая ведомость.</span>'}</div>`:''}
          ${!final&&predicted!==null&&predictedGrade!==null&&predicted!==undefined&&predictedGrade!==undefined?`<p class="grade-whatif">Если добавить ${gradeNumber(gradePoints(rules.extra))} баллов: ${gradeNumber(predicted)}/100 · ${safe(predictedGrade)}</p>`:''}
          ${itemsCard}
          ${formula?weightedCourseCalculator(row,rules):digitalCourseCalculator(row,rules)+graphicsCalculator(row,rules)}</article>`;
      }).join('');
      return `${gradeOverview(entries,rows.length)}<div class="grade-analysis-list" data-grade-sort-list="course">${cards||empty('Все предметы скрыты','Нужные предметы можно вернуть ниже.')}</div>${gradeHiddenList('course',rows,gradeLayoutState(data.gradeLayout))}`;

    }

    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-reset]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const key=button.dataset.gradeReset;
      if(!gradeRows().some(row=>row.key===key))return;
      const previous=gradeConfig(key);
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,basis:'auto',assessment:'unknown',finalResult:'auto',manualPoints:null,extra:null}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-config]')].find(el=>el.dataset.gradeConfig===key);
      if(replacement)replacement.closest('details').open=true;
    });
    document.addEventListener('submit',event=>{
      const form=event.target;
      const key=form.dataset?.gradeConfig||form.dataset?.gradeOct||form.dataset?.gradeGraphics||form.dataset?.gradeWeighted;
      if(!key)return;
      event.preventDefault();
      const row=gradeRows().find(row=>row.key===key);
      if(!cloudReady||offlineMode()||!row)return;
      if(form.dataset.gradeGraphics!==undefined&&(!row.specialCalculators||!isEngineeringGraphicsCourse(row.subject)))return;
      if(form.dataset.gradeOct!==undefined&&(!row.specialCalculators||!isDigitalTechnologyCourse(row.subject)))return;
      const values=new FormData(form),previous=gradeConfig(key);
      if(form.dataset.gradeWeighted!==undefined){
        const model=courseWeightTerms(row);if(!model)return;
        const overrides={};model.terms.forEach((term,index)=>{const value=gradePoints(values.get('term'+index));if(value!==null&&value!==term.percent)overrides[term.key]=value;});
        data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,weights:{overrides}}};save();
        const replacement=[...document.querySelectorAll('form[data-grade-weighted]')].find(el=>el.dataset.gradeWeighted===key);
        if(replacement)replacement.closest('details').open=true;
        return;
      }
      if(form.dataset.gradeGraphics!==undefined){
        const auto=graphicsSourceValues(row),overrides={};
        for(const [name] of graphicsFields){const value=gradePoints(values.get(name));if(value!==null&&value!==gradePoints(auto[name]))overrides[name]=value;}
        data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,graphics:{enabled:values.has('enabled'),overrides}}};save();
        const replacement=[...document.querySelectorAll('form[data-grade-graphics]')].find(el=>el.dataset.gradeGraphics===key);
        if(replacement)replacement.closest('details').open=true;
        return;
      }
      const component=name=>gradePoints(row.components?.[name])!==null?null:gradePoints(values.get(name));
      const settings=form.dataset.gradeConfig!==undefined?{...previous,
        assessment:['pass','graded','exam','diff'].includes(values.get('assessment'))?values.get('assessment'):'unknown',
        finalResult:gradeFinalValues.includes(values.get('finalResult'))?values.get('finalResult'):'auto',
        basis:gradePoints(values.get('manualPoints'))!==null?'manual':values.has('confirmJournal')?'confirmed-total':'auto',
        manualPoints:gradePoints(values.get('manualPoints')),extra:gradePoints(values.get('extra'))
      }:{...previous,oct:{enabled:values.has('enabled'),test1:component('test1'),test2:component('test2'),
        other:component('other'),repository:['uploaded','missing'].includes(row.repository)?'unknown':['uploaded','missing'].includes(values.get('repository'))?values.get('repository'):'unknown',mandatory:row.mandatory===true?false:values.has('mandatory')}};
      const open=form.closest('details')?.classList.contains('grade-oct')?'grade-oct':'grade-settings';
      data.gradeAnalytics={...data.gradeAnalytics,[key]:settings};save();
      // Preserve the expanded editor after saving.
      const replacement=[...document.querySelectorAll('form[data-grade-config],form[data-grade-oct]')].find(el=>(el.dataset.gradeConfig||el.dataset.gradeOct)===key&&el.closest('details')?.classList.contains(open)&&Boolean(el.dataset.gradeOct)===Boolean(form.dataset.gradeOct));
      if(replacement)replacement.closest('details').open=true;
    });
    function grades(){
      const reports=polytechGrades&&typeof polytechGrades==='object'&&!Array.isArray(polytechGrades)
        ? Object.values(polytechGrades).filter(Array.isArray) : [];
      const allRows=gradeRows();
      const rows=gradeVisibleRows(allRows,data.gradeLayout);
      let body='';
      if(allRows.length){
        // The individual cards already contain the source scores.
      }else if(polytechLoading){
        body='<p role="status">Загружаем оценки…</p>';
      }else if(!polytechBotUid){
        body=`${empty('Оценки в СДО','Открой официальный учебный портал через личный аккаунт.')}
          <a class="button ghost small" href="#account" data-go="account">Личный аккаунт</a>`;
      }else if(!reports.length){
        body=empty('Оценки ещё не синхронизированы','Они появятся после успешной проверки СДО.');
      }else{
        body=empty('В СДО пока нет оценок','');
      }
      const partial=reports.length>0&&reports.length<3&&polytechBotUid===window.absurdPolytech?.centralUid;
      return `<div class="entry-head schedule-heading"><div class="schedule-title-row grades-title-row"><div class="grades-title"><a class="calendar-tool" href="#deadlines" data-go="deadlines" aria-label="Вернуться к дедлайнам" title="Вернуться к дедлайнам"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg></a><h1>Мои оценки</h1></div></div><p class="page-sub">Текущие баллы, правила и сценарии итоговой оценки.</p></div>
        ${partial?'<p class="page-sub" role="status">Данные пока получены не со всех порталов СДО.</p>':''}
        ${recordbookPanel()}${studyPlanPanel()}${gradeAnalytics(allRows)}${body?`<section class="card grades-card">${body}</section>`:''}`;
    }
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
    function finance(){const type=financeType,isIncome=type==='income',isSaving=type==='saving',isPositive=isIncome||isSaving,records=data.transactions.map((t,index)=>({...t,index})).filter(t=>t.type===type),total=records.reduce((sum,t)=>sum+expectedThisMonth(t),0),title=isSaving?'накопления':isIncome?'доходы':'расходы',action=isSaving?'Отложить деньги':`Добавить ${isIncome?'доход':'расход'}`,sectionTitle=isSaving?'Накопления':isIncome?'Поступления':'Расходы';return `<div class="entry-head"><div><div class="eyebrow">планируй деньги удобно</div><h1>Финансы</h1><p class="page-sub">Учитывай доходы, расходы и то, что откладываешь.</p></div><button class="button entry-add" type="button" data-action="${type}-form" aria-label="${safe(action)}" title="${safe(action)}">+</button></div>${budgetWarning()}<div class="segment" role="tablist" aria-label="Раздел финансов"><button type="button" role="tab" aria-selected="${isIncome}" class="segment-button ${isIncome?'active':''}" data-finance-tab="income">Доходы</button><button type="button" role="tab" aria-selected="${type==='expense'}" class="segment-button ${type==='expense'?'active':''}" data-finance-tab="expense">Расходы</button><button type="button" role="tab" aria-selected="${isSaving}" class="segment-button ${isSaving?'active':''}" data-finance-tab="saving">Накопления</button></div><div class="entry-stats"><div class="mini-stat"><div class="v ${isPositive?'positive':'negative'}">${money(total)}</div><div class="l">${title} за этот месяц</div></div><div class="mini-stat"><div class="v">${records.length}</div><div class="l">записей</div></div></div><section class="card"><div class="card-head"><span class="card-title">${sectionTitle}</span><span class="eyebrow">${records.length} ${records.length===1?'запись':'записей'}</span></div>${records.length?financeGroups(records,isIncome?'Доход':isSaving?'Накопления':'Расход',t=>{const r=t.repeat||{frequency:'none'},when=r.frequency==='weekly'?repeatDayLabel(r.weekday):r.frequency==='monthly'?'Каждое '+(r.monthDay||Number((t.date||'').slice(8,10)))+'-е число':formatDate(t.date);return `<div class="list-item transaction-row"><button type="button" class="transaction-open" data-transaction-details="${t.index}" aria-label="Подробнее: ${safe(t.title)}"><span class="tiny-icon ${isIncome?'green':isSaving?'purple':'orange'}">${icons.finance}</span><span class="item-copy"><span class="item-title">${safe(t.title)}</span><span class="item-meta">${safe(when)}${r.frequency!=='none'&&t.date?' · с '+safe(formatDate(t.date)):''}</span></span><span class="money-amount ${isPositive?'positive':'negative'}">${isPositive?'+':'−'}${money(t.amount)}</span></button><button class="icon-button" data-delete="transaction" data-index="${t.index}" aria-label="Удалить запись">×</button></div>`}):empty(isSaving?'Пока нет накоплений':isIncome?'Пока нет доходов':'Пока нет расходов',isSaving?'Добавь сумму, которую откладываешь, и выбери дату или повтор.':isIncome?'Добавь поступление и выбери, когда оно повторяется.':'Добавь трату и выбери, когда она повторяется.')}</section>`}
    function showTransactionDetails(index){const t=data.transactions[index];if(!t)return;const typeLabel=t.type==='income'?'Доход':t.type==='saving'?'Накопление':'Расход',r=t.repeat||{frequency:'none'},schedule=r.frequency==='weekly'?`${repeatDayLabel(r.weekday)}${t.date?' · начиная с '+formatDate(t.date):''}`:r.frequency==='monthly'?`Каждое ${r.monthDay||Number((t.date||'').slice(8,10))}-е число${t.date?' · начиная с '+formatDate(t.date):''}`:`Разово · ${formatDate(t.date)}`,category=t.category||(t.type==='income'?'Доход':t.type==='saving'?'Накопления':'Расход'),amountPrefix=t.type==='expense'?'−':'+';const dialog=$('#transactionDetailDialog');dialog.innerHTML=`<div style="padding:24px;min-width:min(420px,calc(100vw - 40px))"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div class="eyebrow">${typeLabel}</div><button class="icon-button" type="button" data-close-transaction-details aria-label="Закрыть">×</button></div><h2 style="font-size:22px;margin:14px 0 6px;overflow-wrap:anywhere">${safe(t.title)}</h2><div class="money-amount ${t.type==='expense'?'negative':'positive'}" style="font-size:20px;margin-bottom:20px">${amountPrefix}${money(t.amount)}</div><div style="display:grid;gap:12px;padding:16px;background:#f5f5f2;border-radius:12px"><div><div class="eyebrow">Дата и повтор</div><div style="margin-top:4px">${safe(schedule)}</div></div><div><div class="eyebrow">Категория</div><div style="margin-top:4px">${safe(category)}</div></div></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px"><button class="button small" type="button" data-edit-transaction="${index}">Редактировать</button></div></div>`;dialog.showModal()}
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

    const weekSelection={schedule:null,deadlines:null};
    let deadlineWeekMode='all';
    let deadlineHistory=false;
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
    function schedule(){
      const today=todayISO(),date=selectedDate('schedule'),all=calendarEvents(),todayEvents=eventsOn(date,all).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),repeat=all.filter(e=>e.repeatDays).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
      const eventRows=(items,showDate=false)=>`<div class="list">${items.map(e=>e.fromRuz?renderRuzRow(e,showDate):renderPersonalAgendaRow(e,{showDate,date})).join('')}</div>`;
      const todayMarkup=`<section class="card schedule-day ${date===today?'today-schedule':''}"><div class="card-head"><div class="today-heading">${calendarDayHeading(date)}${date===today?'<span class="tag today-badge">СЕГОДНЯ</span>':''}</div><span class="eyebrow">${todayEvents.length} ${countLabel(todayEvents.length,'дело','дела','дел')}</span></div>${todayEvents.length?eventRows(todayEvents):empty(date===today?'Сегодня у вас нет дел':'В этот день нет дел','')}</section>`;
      const repeatMarkup=repeat.length?`<section class="card schedule-day"><div class="card-head"><h2>Повторяются</h2><span class="eyebrow">${repeat.length} ${countLabel(repeat.length,'напоминание','напоминания','напоминаний')}</span></div><div class="list">${repeat.map(e=>renderPersonalAgendaRow(e,{repeatList:true,date})).join('')}</div></section>`:'';
      return `<div class="entry-head schedule-heading"><div class="eyebrow">планируй разово или по повторам</div><div class="schedule-title-row"><h1>Календарь</h1><div class="schedule-tools"><button class="calendar-tool " type="button" data-import-ics aria-label="Импорт календаря" title="Импорт календаря"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg></button><button class="calendar-tool " type="button" data-export-ics aria-label="Экспорт календаря" title="Экспорт календаря"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/></svg></button><button class="calendar-tool calendar-tool-add" type="button" data-action="event-form" aria-label="Добавить дело" title="Добавить дело"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><input id="icsFile" type="file" accept=".ics,text/calendar" hidden></div></div><p class="page-sub">Выбирай день и планируй свою неделю.</p></div>${weekPicker('schedule',d=>eventsOn(d,all).length)}${todayMarkup}${repeatMarkup}`;
    }
    document.addEventListener('click',event=>{
      const control=event.target.closest('[data-ruz-details]');
      if(!control)return;
      const lesson=ruzLessons[Number(control.dataset.ruzDetails)];
      if(!lesson)return;
      const dialog=$('#transactionDetailDialog');
      const notes=[lesson.type,lesson.place,lesson.group].filter(value=>typeof value==='string'&&value).map(value=>`<p>${safe(value)}</p>`).join('');
      dialog.innerHTML=`<div class="event-details"><div class="card-head"><span class="eyebrow">Расписание СПбПУ</span><button class="icon-button" type="button" data-close-transaction-details aria-label="Закрыть">×</button></div><h2>${safe(lesson.title)}</h2><p><strong>${safe(eventRange(lesson))} (МСК)</strong><br>${safe(formatDate(lesson.date))}</p>${notes}</div>`;
      dialog.showModal();
    });
    function dreams(){return `<div class="entry-head"><div><div class="eyebrow">мечты и желания</div><h1>Мечты</h1><p class="page-sub">Записывай то, чего хочется.</p></div><button class="button entry-add" type="button" data-action="dream-form" aria-label="Записать мечту" title="Записать мечту">+</button></div>${data.dreams.length?`<div class="grid section-grid">${data.dreams.map((d,i)=>`<section class="card dream-card personal-card">${personalOpen('dream',i,d.title)}<div class="dream-mark tiny-icon purple" aria-hidden="true">${icons.dreams}</div><div class="item-title">${safe(d.title)}</div><div class="item-meta">${safe(d.note||'У этой мечты ещё нет плана — и это нормально.')}</div><div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center"><span class="tag">${safe(d.when||'когда-нибудь')}</span><button class="icon-button" data-delete="dream" data-index="${i}" aria-label="Удалить мечту">×</button></div></section>`).join('')}</div>`:`<section class="card"><div class="dream-mark tiny-icon purple dream-mark-large" aria-hidden="true">${icons.dreams}</div><h2 style="font-size:20px;letter-spacing:-.8px;margin:0 0 7px">А если всё получится?</h2><div style="color:var(--muted);font-size:12px;line-height:1.6;max-width:400px">Сюда можно записать любое желание — поездку, навык, смелый проект или просто больше времени для себя.</div><button class="button" style="margin-top:20px" data-action="dream-form">Записать первую мечту</button></section>`}`}
    function goals(){return `<div class="entry-head"><div><div class="eyebrow">ясный ориентир</div><h1>Цели</h1><p class="page-sub">Запиши цель и отмечай выполненные шаги.</p></div><button class="button entry-add" type="button" data-action="goal-form" aria-label="Новая цель" title="Новая цель">+</button></div>${data.goals.length?`<div class="grid section-grid">${data.goals.map((g,i)=>`<section class="card personal-card">${personalOpen('goal',i,g.title)}<div class="card-head"><span class="tiny-icon rose">${icons.goals}</span><button class="icon-button" data-delete="goal" data-index="${i}" aria-label="Удалить цель">×</button></div><div style="font-weight:700;margin-top:17px">${safe(g.title)}</div><div class="item-meta" style="margin-top:6px">${!g.target?'Добавь шаги':g.target-g.progress>0?`Ещё ${g.target-g.progress} ${g.target-g.progress===1?'шаг':'шага'} до результата`:'Цель достигнута — классно!'}</div><div class="goal-progress" style="height:7px;margin-top:14px"><span style="width:${Math.min(100,Math.round(g.progress/Math.max(1,g.target)*100))}%"></span></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span class="item-meta">${g.progress} из ${g.target} шагов</span>${goalChecklist(g)?'':`<div class="goal-controls"><button class="icon-button" data-goal="${i}" data-delta="-1" aria-label="Уменьшить прогресс">−</button><button class="icon-button" data-goal="${i}" data-delta="1" aria-label="Добавить шаг">+</button></div>`}</div><button class="button ghost small" style="margin-top:14px" data-ai-goal="${i}">Разобрать с ChatGPT</button></section>`).join('')}</div>`:`<section class="card"><div class="eyebrow">одна цель за раз</div><h2 style="font-size:21px;letter-spacing:-1px;margin:13px 0 7px">Тебе не нужен идеальный план.</h2><div style="color:var(--muted);font-size:12px;line-height:1.6;max-width:420px">Выбери то, что важно сейчас. Определи несколько шагов — и отмечай каждый по пути.</div><button class="button" style="margin-top:20px" data-action="goal-form">Добавить цель</button></section>`}`}
    async function askChatGPTAboutGoal(index){const g=data.goals[index];if(!g)return;const promptText=`Помоги мне продвинуться к цели.

Моя цель: ${g.title}
Текущий прогресс: ${g.progress} из ${g.target} шагов.

Предложи конкретный следующий шаг и простой план из небольших действий. Учитывай, что план должен быть реалистичным; если не хватает информации, сначала задай один уточняющий вопрос.`;window.open('https://chatgpt.com/','_blank','noopener,noreferrer');try{await navigator.clipboard.writeText(promptText);const toast=document.getElementById('cloudToast');toast.textContent='Запрос скопирован. Вставь его в открывшийся ChatGPT. Данные сами не отправляются.';toast.hidden=false;setTimeout(()=>toast.hidden=true,6000)}catch{window.prompt('Скопируй запрос и вставь его в ChatGPT:',promptText)}}
    function form(kind,editIndex=null){let cfg;if(kind==='note'){cfg={title:'Новая заметка',fields:`<label class="field">Название заметки<input name="title" maxlength="120" required></label><label class="field">Заметка<textarea class="note-input" name="note" rows="5" maxlength="4000" required></textarea></label>`}}else if(kind==='income'||kind==='expense'||kind==='saving'){const isIncome=kind==='income',isSaving=kind==='saving';cfg={title:isSaving?'Новое накопление':isIncome?'Новый доход':'Новый расход',fields:`<label class="field">${isIncome?'Источник дохода':isSaving?'На что откладываешь?':'На что потратишь?'}<input name="title" placeholder="${isIncome?'Например, стипендия':isSaving?'Например, на поездку':'Например, продукты'}" required></label><label class="field">Сумма, ₽<input name="amount" type="number" min="0.01" step="0.01" placeholder="0" required></label><label class="field">Повтор<select name="frequency" data-frequency><option value="none">Разово</option><option value="weekly">Каждую неделю</option><option value="monthly">Каждый месяц</option></select></label><label class="field" data-date-field><span data-date-label>Дата</span><input name="date" type="date" value="${todayISO()}" required></label><label class="field repeat-weekly" hidden>День недели<select name="weekday">${weekdayOptions.map(([v])=>`<option value="${v}" ${v==='0'?'selected':''}>${repeatDayLabel(v)}</option>`).join('')}</select></label><label class="field repeat-monthly" hidden>Число месяца<input name="monthDay" type="number" min="1" max="31" value="10"><small>Например, 10 — ${isIncome?'выплата':isSaving?'пополнение':'списание'} каждого месяца.</small></label><details class="optional-fields"><summary>Категория</summary><label class="field">Категория <small>Необязательно</small><input name="category" placeholder="${isIncome?'Например, стипендия':isSaving?'Например, отпуск':'Например, продукты'}"></label></details>`}}else if(kind==='event'){cfg={title:'Новое дело',fields:`<label class="field">Что нужно сделать?<input name="title" placeholder="Например, пара или встреча" required></label><div class="segment" style="margin:0 0 4px" role="group" aria-label="Тип расписания"><button type="button" class="segment-button active" data-schedule-mode="once">Разово</button><button type="button" class="segment-button" data-schedule-mode="repeat">Повторять</button></div><div data-event-once class="field date-field-group"><span>На какие дни?</span><div id="eventDates" class="date-inputs"><input name="eventDate" type="date" value="${todayISO()}" required aria-label="Дата дела"></div><button class="button ghost small" type="button" data-add-date>+ Ещё день</button></div><fieldset data-event-repeat class="field" hidden style="border:0;padding:0;margin:0"><legend>Повторять по дням</legend><div class="weekday-picks">${weekdayOptions.map(([v,l])=>`<label><input type="checkbox" name="repeatDay" value="${v}" disabled>${l}</label>`).join('')}</div><small>Можно выбрать несколько дней недели.</small><div class="repeat-error" hidden>Выбери хотя бы один день.</div><label class="field">Начать с<input name="repeatStart" type="date" value="${todayISO()}" disabled required></label></fieldset><label class="field">Начало<input name="time" type="time"></label><label class="field">Окончание <small>Необязательно</small><input name="endTime" type="time"></label><label class="field">Заметка <small>Необязательно</small><textarea name="note" rows="4" placeholder="Подробности события"></textarea></label>`}}else if(kind==='deadline'){const record=Number.isInteger(editIndex)?data.deadlines[editIndex]:null;cfg={title:record?'Редактировать дедлайн':'Новый дедлайн',fields:`<label class="field">Задача<input name="title" value="${safe(record?.title||'')}" required></label><label class="field">Предмет <small>Необязательно</small><input name="subject" maxlength="240" value="${safe(record?.subject||'')}"></label><label class="field">Дата сдачи<input name="date" type="date" value="${safe(record?.date||todayISO())}" required></label><label class="field">Время <small>Необязательно</small><input name="time" type="time" value="${safe(record?.time||'')}"></label><label class="field">Дата открытия <small>Необязательно</small><input type="date" name="openDate" value="${safe(record?.openDate||'')}"></label><label class="field">Время открытия <small>Необязательно</small><input type="time" name="openTime" value="${safe(record?.openTime||'')}"></label><label class="field">Заметка <small>Необязательно</small><textarea name="note" rows="4">${safe(record?.note||'')}</textarea></label>`}}else if(kind==='dream'){cfg={title:'Новая мечта',fields:`<label class="field">О чём мечтаешь?<input name="title" placeholder="Поездка, навык, проект…" required></label><label class="field">Почему это важно?<small>Необязательно</small><input name="note" placeholder="Короткая заметка"></label><label class="field">Когда-нибудь, этим летом…<small>Необязательно</small><input name="when" placeholder="Когда хотелось бы"></label>`}}else{cfg={title:'Новая цель',fields:`<label class="field">Чего хочешь достичь?<input name="title" placeholder="Например, выучить тему" required></label><div class="field"><span>Шаги</span><div id="goalStepFields" class="goal-step-fields"></div><button class="button ghost small" type="button" data-add-goal-step>+ Добавить шаг</button></div>`}}$('#modalFields').innerHTML=cfg.fields;const formEl=$('#modal form');formEl.dataset.kind=(kind==='income'||kind==='expense'||kind==='saving')?'finance':kind;formEl.dataset.financeType=kind;const editingEvent=kind==='event'&&Number.isInteger(editIndex)?data.events[editIndex]:null;delete formEl.dataset.eventEditIndex;const existing=formEl.dataset.kind==='finance'&&Number.isInteger(editIndex)?data.transactions[editIndex]:null;if(existing){formEl.dataset.editIndex=String(editIndex);const set=(name,value)=>{const input=formEl.querySelector(`[name="${name}"]`);if(input)input.value=value??''};set('title',existing.title);set('amount',existing.amount);set('date',existing.date||todayISO());set('frequency',existing.repeat?.frequency||'none');set('weekday',existing.repeat?.weekday??0);set('monthDay',existing.repeat?.monthDay??(Number((existing.date||'').slice(8,10))||10));set('category',existing.category||'');const optional=formEl.querySelector('.optional-fields');if(optional&&existing.category)optional.open=true}else{delete formEl.dataset.editIndex}$('#modalTitle').textContent=existing?`Редактировать ${kind==='income'?'доход':kind==='saving'?'накопление':'расход'}`:cfg.title;delete formEl.dataset.personalEditIndex;delete formEl.dataset.deadlineEditIndex;if(kind==='deadline'&&Number.isInteger(editIndex))formEl.dataset.deadlineEditIndex=String(editIndex);
    noteBeingEdited=kind==='note'&&Number.isInteger(editIndex)?data.notes[editIndex]??null:null;
    $('#cancelModal').hidden=Boolean(noteBeingEdited);
    $('#deleteNote').hidden=!noteBeingEdited;
    noteDeleteArmed=false;
    $('#deleteNote span').textContent='Удалить заметку';
    if(noteBeingEdited){
      $('#modalTitle').textContent='Редактировать заметку';
      formEl.elements.namedItem('title').value=noteBeingEdited.title;
      formEl.elements.namedItem('note').value=noteBeingEdited.text;
    }
    if(kind==='goal'||kind==='dream'){
      const record=Number.isInteger(editIndex)?data[kind==='goal'?'goals':'dreams'][editIndex]:null;
      if(record){
        formEl.dataset.personalEditIndex=String(editIndex);
        $('#modalTitle').textContent=kind==='goal'?'Редактировать цель':'Редактировать мечту';
        formEl.elements.namedItem('title').value=record.title;
        if(kind==='dream'){
          formEl.elements.namedItem('note').value=record.note||'';
          formEl.elements.namedItem('when').value=record.when||'';
        }
      }
      if(kind==='goal')for(const step of (record?.steps||[]))addGoalStep(step,false);
    }
    if(kind==='event'){formEl.dataset.scheduleMode='once';setScheduleMode('once');if(editingEvent){
      formEl.dataset.eventEditIndex=String(editIndex);
      $('#modalTitle').textContent='Редактировать событие';
      formEl.querySelector('[data-add-date]').hidden=true;
      for(const [name,value] of Object.entries({title:editingEvent.title,eventDate:editingEvent.date||todayISO(),repeatStart:editingEvent.startDate||todayISO(),time:editingEvent.time,endTime:editingEvent.endTime,note:editingEvent.note})){
        formEl.elements.namedItem(name).value=value||'';
      }
      if(editingEvent.repeatDays){
        setScheduleMode('repeat');
        for(const box of formEl.querySelectorAll('[name="repeatDay"]'))box.checked=editingEvent.repeatDays.map(String).includes(box.value);
      }
    }}if(kind==='income'||kind==='expense'||kind==='saving')setFinanceFrequency(formEl.querySelector('[data-frequency]').value);$('#modal').showModal();$('#modal form [name="title"]').focus()}
    function setScheduleMode(mode){const formEl=$('#modal form'),once=formEl.querySelector('[data-event-once]'),repeat=formEl.querySelector('[data-event-repeat]');if(!once||!repeat)return;formEl.dataset.scheduleMode=mode;once.hidden=mode!=='once';repeat.hidden=mode!=='repeat';once.querySelectorAll('input').forEach(x=>x.disabled=mode!=='once');repeat.querySelectorAll('input').forEach(x=>x.disabled=mode!=='repeat');const start=repeat.querySelector('[name=repeatStart]');if(start)start.disabled=mode!=='repeat';formEl.querySelectorAll('[data-schedule-mode]').forEach(b=>b.classList.toggle('active',b.dataset.scheduleMode===mode))}
    function setFinanceFrequency(value){const formEl=$('#modal form'),weekly=formEl.querySelector('.repeat-weekly'),monthly=formEl.querySelector('.repeat-monthly');if(!weekly||!monthly)return;weekly.hidden=value!=='weekly';monthly.hidden=value!=='monthly';weekly.querySelector('select').disabled=value!=='weekly';monthly.querySelector('input').disabled=value!=='monthly';const label=formEl.querySelector('[data-date-label]');if(label)label.textContent=value==='none'?'Дата':'Начать с даты'}
    function account(){const email=$('#accountEmail').textContent.trim()||'—';const initial=(email[0]||'A').toUpperCase();return `<div class="entry-head"><div><div class="eyebrow">профиль</div><h1>Личный аккаунт</h1></div></div><div class="account-stack"><section class="card"><div style="display:flex;align-items:center;gap:14px"><div class="avatar" style="width:48px;height:48px;font-size:16px">${safe(initial)}</div><div><div style="font-weight:700;word-break:break-word">${safe(email)}</div><div class="item-meta" style="margin-top:5px">Email подтверждён</div></div></div><p class="item-meta" style="margin:20px 0 16px;line-height:1.6">Ваши цели сохраняются в этом аккаунте.</p><button class="button ghost small" type="button" data-account-logout>Выйти из аккаунта</button><p id="offlineReady" class="item-meta" role="status" hidden></p></section>${polytechPanel()}${pushPanel()}</div>`}
    function pushPanel(){
      if(!window.absurdPush||offlineMode())return '';
      return '<section class="card notification-settings"><div><strong>Пуш-уведомления</strong><p class="page-sub">О новых результатах в зачётке и дедлайнах за сутки до срока.</p><p data-push-status class="item-meta" role="status"></p></div><button class="button small" type="button" data-push-toggle disabled>Включить уведомления</button></section>';
    }
    function notifications(){
      const settings=pushPanel()||'<section class="card"><p class="page-sub">Подключись к интернету, чтобы изменить настройки уведомлений.</p></section>';
      return `<div class="entry-head"><h1>Уведомления</h1></div>${settings}<section class="card notification-history"><div class="card-head"><h2 class="card-title">История на этом устройстве</h2></div><div id="pushHistory" aria-live="polite"><p class="page-sub">Загружаем историю…</p></div></section>`;
    }
    async function updatePushHistory(){
      const target=$('#pushHistory');
      if(!target)return;
      const uid=window.absurdState?.accountUid?.();
      try{
        let rows=[];
        if(uid&&'caches' in window){
          const cache=await caches.open('absurd-push-history:'+uid);
          const keys=await cache.keys();
          rows=(await Promise.all(keys.map(async key=>{
            try{return await (await cache.match(key))?.json()}catch{return null}
          }))).filter(row=>typeof row?.body==='string'&&Number.isFinite(row.receivedAt));
        }
        if(!target.isConnected||uid!==window.absurdState?.accountUid?.())return;
        const format=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'});
        target.innerHTML=rows.length
          ? `<div class="list">${rows.sort((a,b)=>b.receivedAt-a.receivedAt).map(row=>`<a class="list-item" href="#${row.kind==='grades'?'grades':'deadlines'}" data-go="${row.kind==='grades'?'grades':'deadlines'}"><span class="tiny-icon orange" aria-hidden="true">${icons.deadlines}</span><span class="item-copy"><span class="item-title">${row.kind==='grades'?'Оценки Absurd':'Дедлайны Absurd'}</span><span class="item-meta">${safe(row.body)}</span></span><time class="notification-time" datetime="${new Date(row.receivedAt).toISOString()}">${format.format(row.receivedAt)}</time></a>`).join('')}</div>`
          : empty('Уведомлений пока нет','Здесь появятся напоминания, которые придут на это устройство.');
      }catch{if(target.isConnected)target.textContent='Не удалось загрузить историю уведомлений.'}
    }
    async function updatePushPanel(){
      const button=$('[data-push-toggle]'),label=$('[data-push-status]');
      if(!button||!label)return;
      try{
        const state=await window.absurdPush.status();
        button.disabled=state!=='on'&&state!=='off';
        button.dataset.pushToggle=state==='on'?'off':'on';
        button.textContent=state==='on'?'Выключить уведомления':'Включить уведомления';
        label.textContent={unsupported:'На iPhone и iPad добавь Absurd на экран «Домой» и открой его оттуда.',denied:'Уведомления заблокированы в настройках устройства.',loading:'Подготавливаем уведомления…',on:'Включены на этом устройстве',off:''}[state];
      }catch{label.textContent='Не удалось проверить настройки уведомлений.'}
    }
    document.addEventListener('click',async event=>{
      const button=event.target.closest('[data-push-toggle]');
      if(!button||button.disabled||offlineMode())return;
      button.disabled=true;
      try{
        await window.absurdPush[button.dataset.pushToggle==='off'?'disable':'enable']();
        await updatePushPanel();
      }catch(error){
        button.disabled=false;
        const label=$('[data-push-status]');
        if(label)label.textContent=error.message||'Не удалось изменить настройки уведомлений.';
      }
    });
    function render(){const titles={home:'Обзор',finance:'Финансы',schedule:'Календарь',dreams:'Мечты',goals:'Цели',deadlines:'Дедлайны',account:'Личный аккаунт'};$('#crumb').textContent=labels[page];$('#content').innerHTML=({home,finance,schedule,dreams,goals,deadlines,grades,account,notifications}[page])();document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',(page==='grades'?'deadlines':page)===b.dataset.page));}
    function navigate(p){if(!labels[p])return;page=p;history.replaceState(null,'','#'+p);renderSafe();window.scrollTo({top:0,behavior:'smooth'})}
    document.addEventListener('click',event=>{
      const card=event.target.closest('[data-note-edit]');
      if(!card)return;
      const index=Number(card.dataset.noteEdit);
      if(data.notes[index])form('note',index);
    });
    function bind(){document.addEventListener('click',e=>{if(e.target.closest('[data-account-logout]')){window.absurdAuth?.signOut();return}const go=e.target.closest('[data-go]');if(go){e.preventDefault();navigate(go.dataset.go);return}const deadlineTab=e.target.closest('[data-deadline-tab]');if(deadlineTab){deadlineHistory=deadlineTab.dataset.deadlineTab==='history';renderSafe();return}const financeTab=e.target.closest('[data-finance-tab]');if(financeTab){financeType=financeTab.dataset.financeTab;render();return}const mode=e.target.closest('[data-schedule-mode]');if(mode){setScheduleMode(mode.dataset.scheduleMode);return}if(e.target.closest('[data-import-ics]')){$('#icsFile').click();return}if(e.target.closest('[data-export-ics]')){exportIcs();return}const personal=e.target.closest('[data-personal-details]');if(personal){showPersonalDetails(personal.dataset.personalDetails,Number(personal.dataset.index));return}const editPersonal=e.target.closest('[data-edit-personal]');if(editPersonal){$('#transactionDetailDialog').close();form(editPersonal.dataset.editPersonal,Number(editPersonal.dataset.index));return}if(e.target.closest('[data-add-goal-step]')){addGoalStep();return}const removeStep=e.target.closest('[data-remove-goal-step]');if(removeStep){removeStep.closest('.goal-step-field').remove();return}const deadline=e.target.closest('[data-edit-deadline]');if(deadline){form('deadline',Number(deadline.dataset.editDeadline));return}if(e.target.closest('[data-import-deadlines]')){$('#deadlineIcsFile').click();return}const editEvent=e.target.closest('[data-edit-event]');if(editEvent){$('#transactionDetailDialog').close();form('event',Number(editEvent.dataset.editEvent));return}const eventDetails=e.target.closest('[data-event-details]')||(!e.target.closest('button,input')&&e.target.closest('.list-item')?.querySelector('[data-event-details]'));if(eventDetails){showEventDetails(Number(eventDetails.dataset.eventDetails));return}const editTransaction=e.target.closest('[data-edit-transaction]');if(editTransaction){const index=Number(editTransaction.dataset.editTransaction),record=data.transactions[index];$('#transactionDetailDialog').close();if(record)form(record.type,index);return}if(e.target.closest('[data-close-transaction-details]')){$('#transactionDetailDialog').close();return}const transactionDetails=e.target.closest('[data-transaction-details]');if(transactionDetails){showTransactionDetails(Number(transactionDetails.dataset.transactionDetails));return}const addDate=e.target.closest('[data-add-date]');if(addDate){const input=document.createElement('input');input.type='date';input.name='eventDate';input.value=todayISO();input.required=true;input.setAttribute('aria-label','Дополнительная дата дела');$('#eventDates').append(input);return}const toggle=e.target.closest('[data-toggle-event]');if(toggle){const event=data.events[Number(toggle.dataset.toggleEvent)];event.enabled=event.enabled===false;save();return}const nav=e.target.closest('[data-page]');if(nav){navigate(nav.dataset.page);return}const act=e.target.closest('[data-action]');if(act){form(act.dataset.action.replace('-form',''));return}const del=e.target.closest('[data-delete]');if(del){data[{transaction:'transactions',event:'events',dream:'dreams',goal:'goals',deadline:'deadlines'}[del.dataset.delete]].splice(Number(del.dataset.index),1);save();return}const aiGoal=e.target.closest('[data-ai-goal]');if(aiGoal){askChatGPTAboutGoal(Number(aiGoal.dataset.aiGoal));return}const goal=e.target.closest('[data-goal]');if(goal){const g=data.goals[Number(goal.dataset.goal)];g.progress=Math.max(0,Math.min(g.target,g.progress+Number(goal.dataset.delta)));save()}});document.addEventListener('change',e=>{if(e.target.matches('#deadlineIcsFile')){const file=e.target.files?.[0];e.target.value='';importDeadlines(file).catch(error=>alert('Не удалось импортировать дедлайны: '+error.message));return}if(e.target.matches('[data-deadline-check]')){const deadline=data.deadlines[Number(e.target.dataset.deadlineCheck)];if(deadline){deadline.done=e.target.checked;save()}return}if(e.target.matches('[data-goal-step]')){const goal=data.goals[Number(e.target.dataset.index)],step=goal?.steps?.[Number(e.target.dataset.goalStep)];if(step){step.done=e.target.checked;goal.progress=goal.steps.filter(item=>item.done).length;$('#transactionDetailDialog [data-goal-progress]').textContent=goal.progress+' из '+goal.target+' шагов';save()}return}if(e.target.matches('#icsFile')){importIcs(e.target.files?.[0]).catch(err=>alert('Не удалось прочитать файл календаря: '+err.message));e.target.value=''}if(e.target.matches('[data-event]')){data.events[Number(e.target.dataset.event)].done=e.target.checked;save()}if(e.target.matches('[data-frequency]'))setFinanceFrequency(e.target.value)});$('#modal form').addEventListener('submit',e=>{e.preventDefault();const formEl=e.currentTarget,f=new FormData(formEl),v=Object.fromEntries(f.entries());if(formEl.dataset.kind==='finance'){const type=formEl.dataset.financeType,updated={type,title:v.title.trim(),amount:Number(v.amount),category:v.category.trim()||(type==='income'?'Доход':type==='saving'?'Накопления':'Расход'),date:v.date,repeat:{frequency:v.frequency||'none',weekday:Number(v.weekday||0),monthDay:Number(v.monthDay||10)}},editIndex=Number(formEl.dataset.editIndex);if(formEl.dataset.editIndex!==undefined&&Number.isInteger(editIndex)&&data.transactions[editIndex])data.transactions[editIndex]={...data.transactions[editIndex],...updated};else data.transactions.push(updated)}if(formEl.dataset.kind==='event'){
      const editing=formEl.dataset.eventEditIndex!==undefined;
      const index=Number(formEl.dataset.eventEditIndex);
      const previous=editing?data.events[index]:null;
      const time=v.time||'',endTime=v.endTime||'';
      if(endTime&&!time){alert('Укажи время начала.');return}
      const endDayOffset=endTime?(previous?.endTime===endTime&&previous?.time===time?(previous.endDayOffset||0):Number(endTime<time)):0;
      const updated={title:v.title.trim(),time,endTime,endDayOffset,note:v.note||'',done:previous?.done||false};
      if(previous?.icalUID)updated.icalUID=previous.icalUID;
      if(formEl.dataset.scheduleMode==='repeat'){
        const days=f.getAll('repeatDay');
        if(!days.length){formEl.querySelector('.repeat-error').hidden=false;return}
        const event={...updated,repeatDays:days,startDate:v.repeatStart||todayISO(),enabled:previous?.enabled!==false};
        if(editing)data.events[index]=event;else data.events.push(event);
      }else{
        const dates=[...new Set(f.getAll('eventDate').filter(Boolean))];
        if(editing)data.events[index]={...updated,date:dates[0]};
        else for(const date of dates)data.events.push({...updated,date});
      }
    }if(formEl.dataset.kind==='deadline'){
      const index=Number(formEl.dataset.deadlineEditIndex);
      const previous=data.deadlines[index];
      const deadline={...previous,title:v.title.trim(),subject:v.subject.trim(),date:v.date,time:v.time||'',
        openDate:v.openDate||'',openTime:v.openDate?v.openTime:'',note:v.note||'',done:Boolean(previous?.done)};
      if(previous)data.deadlines[index]=deadline;else data.deadlines.push(deadline);
    }if(formEl.dataset.kind==='note'){
      const title=v.title.trim(),text=v.note.trim();
      if(!cloudReady||!title||!text){
        alert(cloudReady?'Заполни название и текст заметки.':'Дождись загрузки аккаунта.');
        return;
      }
      if(noteBeingEdited){
        const index=data.notes.indexOf(noteBeingEdited);
        if(index<0){
          alert('Заметка обновилась. Открой её заново, чтобы сохранить изменения.');
          return;
        }
        data.notes[index]={...noteBeingEdited,title,text};
      }else{
        data.notes.push({title,text});
        requestAnimationFrame(()=>$('#newestNote')?.scrollIntoView({block:'nearest'}));
      }
    }if(formEl.dataset.kind==='dream'){
      const dream={title:v.title.trim(),note:v.note||'',when:v.when||'когда-нибудь'};
      if(formEl.dataset.personalEditIndex===undefined)data.dreams.push(dream);
      else data.dreams[Number(formEl.dataset.personalEditIndex)]=dream;
    }if(formEl.dataset.kind==='goal'){
      const index=Number(formEl.dataset.personalEditIndex),previous=data.goals[index];
      const steps=[...formEl.querySelectorAll('.goal-step-field')].map(row=>({title:row.querySelector('input').value.trim(),done:row.dataset.done==='true'}));
      if(steps.some(step=>!step.title)){alert('Укажи название каждого шага.');return}
      const goal={...previous,title:v.title.trim()};
      if(steps.length||!previous||goalChecklist(previous)){
        goal.steps=steps;
        goal.target=steps.length;
        goal.progress=steps.filter(step=>step.done).length;
      }
      if(previous)data.goals[index]=goal;else data.goals.push(goal);
    }$('#modal').close();formEl.reset();save()});}
    const dialog=document.createElement('dialog');dialog.id='modal';dialog.style.cssText='border:1px solid #e2e3dd;border-radius:18px;padding:0;width:min(460px,calc(100% - 30px));box-shadow:0 25px 100px #1718162b;color:#171816';dialog.innerHTML=`<form method="dialog" data-kind="" style="padding:23px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><strong id="modalTitle" style="font-size:17px;letter-spacing:-.5px"></strong><button type="button" id="closeModal" aria-label="Закрыть" class="icon-button">×</button></div><div id="modalFields" class="form-row" style="flex-wrap:wrap"></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:19px"><button type="button" class="button ghost small" id="cancelModal">Отмена</button><button type="button" class="button ghost small note-delete" id="deleteNote" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg><span>Удалить заметку</span></button><button class="button small" type="submit">Сохранить</button></div></form>`;document.body.append(dialog);const transactionDetailDialog=document.createElement('dialog');transactionDetailDialog.id='transactionDetailDialog';transactionDetailDialog.style.cssText='border:1px solid #e2e3dd;border-radius:18px;padding:0;width:min(460px,calc(100% - 30px));box-shadow:0 25px 100px #1718162b;color:#171816';document.body.append(transactionDetailDialog);dialog.querySelector('#closeModal').onclick=()=>dialog.close();dialog.querySelector('#cancelModal').onclick=()=>dialog.close();
    dialog.querySelector('#deleteNote').onclick=()=>{
      if(!cloudReady||!noteBeingEdited)return;
      const index=data.notes.indexOf(noteBeingEdited);
      if(index<0){
        alert('Заметка обновилась. Открой её заново, чтобы удалить.');
        return;
      }
      if(!noteDeleteArmed){
        noteDeleteArmed=true;
        $('#deleteNote span').textContent='Подтвердить удаление';
        return;
      }
      data.notes.splice(index,1);
      noteBeingEdited=null;
      dialog.close();
      save();
    };
    const navGlassColors={home:'#d6fa58',finance:'#d9d0ff',schedule:'#d6fa58',dreams:'#c7e6ff',goals:'#f3c3d4',deadlines:'#ffd5bb'};
    let glassDrag=null,glassSuppressUntil=0;
    function glassPosition(nav,button,x=null,stretch=1){
      const capsule=nav.querySelector('.nav-glass-capsule');if(!capsule)return;capsule.hidden=!button;if(!button)return;
      const bounds=nav.getBoundingClientRect(),rect=button.getBoundingClientRect();
      const width=rect.width;if(!width)return;
      const buttons=[...nav.querySelectorAll('button[data-page]')],first=buttons[0].getBoundingClientRect(),last=buttons.at(-1).getBoundingClientRect();
      const center=x===null?rect.left+width/2:Math.max(first.left+width/2,Math.min(last.right-width/2,x));
      capsule.style.width=width+'px';capsule.style.transform='translate3d('+(center-bounds.left-nav.clientLeft-width/2)+'px,0,0)';
      capsule.style.setProperty('--glass-color',navGlassColors[button.dataset.page]||'#d6fa58');
      capsule.style.setProperty('--lens-stretch',String(stretch));
      for(const b of buttons){
        const box=b.getBoundingClientRect(),distance=Math.abs(center-box.left-box.width/2);
        const intensity=x===null?0:Math.max(0,1-distance/(width*.9));
        b.style.setProperty('--lens-scale',String(1+intensity*.18));
        b.style.setProperty('--lens-lift',(-intensity*2)+'px');
        b.classList.toggle('lens-hover',x!==null&&b===button);
      }
    }
    function initNav(){
      const nav=$('#mobileNav'),source=[...document.querySelectorAll('#sideNav [data-page]')];
      if(!nav.querySelector('.nav-glass-capsule')){
        nav.innerHTML='<span class="nav-glass-capsule" aria-hidden="true"></span>'+source.map(b=>`<button data-page="${b.dataset.page}"><span class="nav-icon">${icons[b.dataset.page]}</span><span class="nav-caption">${b.textContent.trim()}</span></button>`).join('');
      }
      const active=page==='grades'?'deadlines':page;
      nav.querySelectorAll('button[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===active);if(b.dataset.page===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
      if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'));
    }
    function bindGlassNav(){
      const nav=$('#mobileNav');
      const nearest=x=>[...nav.querySelectorAll('button[data-page]')].reduce((best,b)=>{const r=b.getBoundingClientRect(),dist=Math.abs(x-r.left-r.width/2);return !best||dist<best.dist?{b,dist}:best},null)?.b;
      nav.addEventListener('pointerdown',e=>{
        if(e.pointerType!=='touch'&&e.pointerType!=='pen'||!e.isPrimary||!e.target.closest('button[data-page]'))return;
        glassDrag={id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastTime:performance.now(),moved:false};
        nav.classList.add('glass-pressed');
        glassPosition(nav,nearest(e.clientX),e.clientX);
      });
      nav.addEventListener('pointermove',e=>{
        const d=glassDrag;if(!d||e.pointerId!==d.id)return;
        if(!d.moved&&Math.abs(e.clientX-d.startX)<6)return;
        if(!d.moved){d.moved=true;nav.setPointerCapture(e.pointerId);nav.classList.add('glass-dragging')}
        const b=nearest(e.clientX);if(b){const now=performance.now(),speed=Math.abs(e.clientX-d.lastX)/Math.max(8,now-d.lastTime);d.lastX=e.clientX;d.lastTime=now;d.target=b;glassPosition(nav,b,e.clientX,1+Math.min(.24,speed*.10))}
      });
      const finish=(e,cancel)=>{const d=glassDrag;if(!d||e.pointerId!==d.id)return;glassDrag=null;nav.classList.remove('glass-dragging','glass-pressed');
        if(d.moved){glassSuppressUntil=performance.now()+500;if(!cancel&&d.target){navigate(d.target.dataset.page);return}}
        glassPosition(nav,nav.querySelector('button.active'));
      };
      nav.addEventListener('pointerup',e=>finish(e,false));nav.addEventListener('pointercancel',e=>finish(e,true));nav.addEventListener('lostpointercapture',e=>{if(e.target===nav)finish(e,true)});
      nav.addEventListener('click',e=>{if(performance.now()<glassSuppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
      window.addEventListener('resize',()=>{if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'))});
      if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'))}).observe(nav);
    }
    bindGlassNav();
    function updateOfflineReady(){
      const label=$('#offlineReady');
      if(!label)return;
      const ready=!offlineMode()&&navigator.serviceWorker?.controller?.scriptURL===new URL('./offline-worker.js?v=53',location.href).href&&window.absurdState?.readCached()?.exists;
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
    if('serviceWorker' in navigator&&!offlineMode()) navigator.serviceWorker.register('./offline-worker.js?v=53').catch(()=>{});
    const calendarClock=()=>todayISO()+':'+[...data.events,...ruzLessons].map(event=>Number(eventTimePassed(event))).join('')+':'+[...data.deadlines,...botDeadlines()].map(deadline=>deadlineStatus(deadline)).join('|');
    let lastCalendarClock=calendarClock();
    function refreshCalendarClock(){
      const current=calendarClock();
      if(current===lastCalendarClock)return;
      lastCalendarClock=current;
      if(page!=='schedule'&&page!=='home'&&page!=='deadlines')return;
      const historyOpen=$('.past-events')?.open;
      renderSafe();
      if(historyOpen&&$('.past-events'))$('.past-events').open=true;
    }
    setInterval(refreshCalendarClock,1000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCalendarClock()});
    const applyCloudResult=result=>{data={...blank,...result.state};data.events=(data.events||[]).map(e=>({...e,date:e.date||todayISO()}));data.deadlines=data.deadlines||[];if(!Array.isArray(data.notes))data.notes=[];accountSavedAt=result.savedAt||0;updateOfflineNotice()};
    const showCloudError=()=>{const loading=document.getElementById('cloudLoading');if(loading){loading.innerHTML='Не получилось загрузить данные аккаунта.<br><br>Проверь подключение и попробуй ещё раз.<br><br><button id="retryCloudLoad" type="button" style="border:0;border-radius:10px;background:#171816;color:white;padding:10px 14px;cursor:pointer">Повторить</button>';document.getElementById('retryCloudLoad')?.addEventListener('click',()=>{cloudLoadStarted=false;loadCloudState()},{once:true})}};
    const loadCloudState=async()=>{
      if(cloudLoadStarted)return;
      cloudLoadStarted=true;
      const cached=window.absurdState.readCached?.();
      if(offlineMode()&&!cached?.exists){
        cloudLoadStarted=false;
        const loading=$('#cloudLoading');
        if(loading)loading.textContent='Нет подключения к интернету. Подключитесь к сети, чтобы загрузить данные аккаунта.';
        return;
      }
      if(cached?.exists){
        applyCloudResult(cached);cloudReady=true;document.getElementById('cloudLoading')?.remove();renderSafe();
        if(offlineMode())return;
        const revisionBeforeRefresh=localRevision;
        window.absurdState.read().then(result=>{if(localRevision!==revisionBeforeRefresh)return;if(result.exists){applyCloudResult(result);renderSafe()}}).catch(()=>{});
        return;
      }
      try{const result=await window.absurdState.read();applyCloudResult(result);if(!result.exists){let legacy=null;try{legacy=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}if(legacy&&Array.isArray(legacy.transactions)&&Array.isArray(legacy.events)&&Array.isArray(legacy.dreams)&&Array.isArray(legacy.goals)&&confirm('В этом браузере найдены старые данные без аккаунта. Перенести их в этот аккаунт?')){data={...blank,...legacy};data.events=(data.events||[]).map(e=>({...e,date:e.date||todayISO()}));localStorage.removeItem(KEY);}}cloudReady=true;document.getElementById('cloudLoading')?.remove();renderSafe();if(!result.exists&&Object.values(data).some(items=>items.length))save()}catch{cloudLoadStarted=false;showCloudError()}
    };
    window.addEventListener('offline',updateOfflineNotice);
    window.addEventListener('online',()=>{
      updateOfflineNotice();
      if(window.absurdOfflineSession||window.absurdDataRestoring)return;
      if(!window.absurdAuthenticated)return;
      if(!cloudReady){loadCloudState();return}
      const revision=localRevision;
      saveQueue.then(()=>window.absurdState.read()).then(result=>{
        if(revision===localRevision&&window.absurdAuthenticated){applyCloudResult(result);renderSafe()}
      }).catch(()=>{});
    });
    window.addEventListener('absurd:offline-copy-saved',()=>{
      accountSavedAt=window.absurdState.readCached().savedAt||accountSavedAt;
      updateOfflineNotice();
    });
    window.addEventListener('absurd:auth-checked',()=>{if(!window.absurdAuthenticated)document.getElementById('cloudLoading')?.remove()});if(window.absurdAuthChecked&&!window.absurdAuthenticated)document.getElementById('cloudLoading')?.remove();setTimeout(()=>{if(!window.absurdAuthChecked&&!window.absurdAuthenticated&&!window.absurdAuthRestoring){const screen=document.getElementById('authScreen');if(screen)screen.hidden=false;const message=document.getElementById('authMessage');if(message)message.textContent='Не удалось проверить вход. Проверь подключение и попробуй войти ещё раз.';document.getElementById('cloudLoading')?.remove()}},8000);window.addEventListener('absurd:cached-ready',loadCloudState);window.addEventListener('absurd:data-retry-needed',updateOfflineNotice);window.addEventListener('absurd:auth-ready',()=>{if(cloudReady){cloudLoadStarted=false;updateOfflineNotice()}loadCloudState()});if(window.absurdAuthenticated)loadCloudState();
    window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(labels[h])navigate(h)});
    if(window.absurdAuthenticated)startPolytech();
  })();
