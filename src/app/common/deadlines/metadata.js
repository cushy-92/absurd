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
