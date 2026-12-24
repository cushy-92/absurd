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
