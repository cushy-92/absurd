    const renderRuzRow=(e,showDate)=>`<div class="list-item ${eventTimePassed(e)?'done':''}"><span class="tiny-icon blue" aria-hidden="true">${icons.schedule}</span><button type="button" class="item-copy event-open" data-ruz-details="${e.ruzIndex}"><span class="item-title">${safe(e.title)}</span><span class="item-meta">${showDate?safe(calendarDateLabel(e.date))+' · ':''}${safe(eventRange(e))} · СПбПУ${e.place?' · '+safe(e.place):''}</span></button></div>`;
    function calendarDateLabel(date){
      const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(new Date(date+'T12:00:00'));
      return weekday.charAt(0).toLocaleUpperCase('ru')+weekday.slice(1)+' · '+formatDate(date);
    }
    function calendarDayHeading(date){
      const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(new Date(date+'T12:00:00'));
      return `<div class="calendar-date-heading"><span class="calendar-weekday">${safe(weekday)}</span><h2><time datetime="${safe(date)}">${safe(formatDate(date))}</time></h2></div>`;
    }

