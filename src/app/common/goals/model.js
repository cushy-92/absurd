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
