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
