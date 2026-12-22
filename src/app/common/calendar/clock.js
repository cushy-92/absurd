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
