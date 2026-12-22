    function bind(){document.addEventListener('click',e=>{if(e.target.closest('[data-account-logout]')){window.absurdAuth?.signOut();return}const go=e.target.closest('[data-go]');if(go){e.preventDefault();navigate(go.dataset.go);return}/* @deadline-tab-handler */const financeTab=e.target.closest('[data-finance-tab]');if(financeTab){financeType=financeTab.dataset.financeTab;render();return}const mode=e.target.closest('[data-schedule-mode]');if(mode){setScheduleMode(mode.dataset.scheduleMode);return}if(e.target.closest('[data-import-ics]')){$('#icsFile').click();return}if(e.target.closest('[data-export-ics]')){exportIcs();return}const personal=e.target.closest('[data-personal-details]');if(personal){showPersonalDetails(personal.dataset.personalDetails,Number(personal.dataset.index));return}const editPersonal=e.target.closest('[data-edit-personal]');if(editPersonal){$('#transactionDetailDialog').close();form(editPersonal.dataset.editPersonal,Number(editPersonal.dataset.index));return}if(e.target.closest('[data-add-goal-step]')){addGoalStep();return}const removeStep=e.target.closest('[data-remove-goal-step]');if(removeStep){removeStep.closest('.goal-step-field').remove();return}const deadline=e.target.closest('[data-edit-deadline]');if(deadline){form('deadline',Number(deadline.dataset.editDeadline));return}if(e.target.closest('[data-import-deadlines]')){$('#deadlineIcsFile').click();return}const editEvent=e.target.closest('[data-edit-event]');if(editEvent){$('#transactionDetailDialog').close();form('event',Number(editEvent.dataset.editEvent));return}const eventDetails=e.target.closest('[data-event-details]')||(!e.target.closest('button,input')&&e.target.closest('.list-item')?.querySelector('[data-event-details]'));if(eventDetails){showEventDetails(Number(eventDetails.dataset.eventDetails));return}const editTransaction=e.target.closest('[data-edit-transaction]');if(editTransaction){const index=Number(editTransaction.dataset.editTransaction),record=data.transactions[index];$('#transactionDetailDialog').close();if(record)form(record.type,index);return}if(e.target.closest('[data-close-transaction-details]')){$('#transactionDetailDialog').close();return}const transactionDetails=e.target.closest('[data-transaction-details]');if(transactionDetails){showTransactionDetails(Number(transactionDetails.dataset.transactionDetails));return}const addDate=e.target.closest('[data-add-date]');if(addDate){const input=document.createElement('input');input.type='date';input.name='eventDate';input.value=todayISO();input.required=true;input.setAttribute('aria-label','Дополнительная дата дела');$('#eventDates').append(input);return}const toggle=e.target.closest('[data-toggle-event]');if(toggle){const event=data.events[Number(toggle.dataset.toggleEvent)];event.enabled=event.enabled===false;save();return}const nav=e.target.closest('[data-page]');if(nav){navigate(nav.dataset.page);return}const act=e.target.closest('[data-action]');if(act){form(act.dataset.action.replace('-form',''));return}const del=e.target.closest('[data-delete]');if(del){data[{transaction:'transactions',event:'events',dream:'dreams',goal:'goals',deadline:'deadlines'}[del.dataset.delete]].splice(Number(del.dataset.index),1);save();return}const aiGoal=e.target.closest('[data-ai-goal]');if(aiGoal){askChatGPTAboutGoal(Number(aiGoal.dataset.aiGoal));return}const goal=e.target.closest('[data-goal]');if(goal){const g=data.goals[Number(goal.dataset.goal)];g.progress=Math.max(0,Math.min(g.target,g.progress+Number(goal.dataset.delta)));save()}});document.addEventListener('change',e=>{if(e.target.matches('#deadlineIcsFile')){const file=e.target.files?.[0];e.target.value='';importDeadlines(file).catch(error=>alert('Не удалось импортировать дедлайны: '+error.message));return}if(e.target.matches('[data-deadline-check]')){const deadline=data.deadlines[Number(e.target.dataset.deadlineCheck)];if(deadline){deadline.done=e.target.checked;save()}return}if(e.target.matches('[data-goal-step]')){const goal=data.goals[Number(e.target.dataset.index)],step=goal?.steps?.[Number(e.target.dataset.goalStep)];if(step){step.done=e.target.checked;goal.progress=goal.steps.filter(item=>item.done).length;$('#transactionDetailDialog [data-goal-progress]').textContent=goal.progress+' из '+goal.target+' шагов';save()}return}if(e.target.matches('#icsFile')){importIcs(e.target.files?.[0]).catch(err=>alert('Не удалось прочитать файл календаря: '+err.message));e.target.value=''}if(e.target.matches('[data-event]')){data.events[Number(e.target.dataset.event)].done=e.target.checked;save()}if(e.target.matches('[data-frequency]'))setFinanceFrequency(e.target.value)});$('#modal form').addEventListener('submit',e=>{e.preventDefault();const formEl=e.currentTarget,f=new FormData(formEl),v=Object.fromEntries(f.entries());if(formEl.dataset.kind==='finance'){const type=formEl.dataset.financeType,updated={type,title:v.title.trim(),amount:Number(v.amount),category:v.category.trim()||(type==='income'?'Доход':type==='saving'?'Накопления':'Расход'),date:v.date,repeat:{frequency:v.frequency||'none',weekday:Number(v.weekday||0),monthDay:Number(v.monthDay||10)}},editIndex=Number(formEl.dataset.editIndex);if(formEl.dataset.editIndex!==undefined&&Number.isInteger(editIndex)&&data.transactions[editIndex])data.transactions[editIndex]={...data.transactions[editIndex],...updated};else data.transactions.push(updated)}if(formEl.dataset.kind==='event'){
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
