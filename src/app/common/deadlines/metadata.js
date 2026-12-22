    function deadlineMetadata(deadline){
      const subject=typeof deadline.subject==='string'&&deadline.subject.trim();
      const opening=/^\d{4}-\d{2}-\d{2}$/.test(deadline.openDate)
        ? `Открытие: ${formatDate(deadline.openDate)}${deadline.openTime?' в '+deadline.openTime:''}` : '';
      return `${subject?`<span class="deadline-subject">${safe(subject)}</span>`:''}
        <span class="item-meta deadline-meta"><span>${deadline.time?'До '+safe(deadline.time):'Срок без времени'}</span>
        ${opening?`<span>${safe(opening)}</span>`:''}</span>`;
    }
