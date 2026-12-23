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
