    const gradePortalLabels={LMS:'Общий СДО',IBSIB:'ИБСиБ',HUM:'Гуманитарный'};
    const gradeNumber=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n);
    function gradeRows(){
      if(!polytechGrades||typeof polytechGrades!=='object'||Array.isArray(polytechGrades))return [];
      return Object.entries(polytechGrades).flatMap(([portal,rows])=>Array.isArray(rows)?rows
        .filter(row=>typeof row?.subject==='string'&&typeof row.grade==='string')
        .map(row=>{const code=portal.toUpperCase(),fromSdo=['pass','graded'].includes(row.assessment),fromSchedule=(!fromSdo&&!row.assessmentConflict)?gradeAssessmentFromSchedule(row.subject,ruzLessons):null;return {...row,assessment:fromSdo?row.assessment:fromSchedule,assessmentSource:fromSdo?'sdo':fromSchedule?'schedule':null,portal:code,key:JSON.stringify([code,Number.isSafeInteger(row.courseId)&&row.courseId>0?row.courseId:row.subject])}}):[])
        .sort((a,b)=>a.subject.localeCompare(b.subject,'ru'));
    }
    function gradeWorkConfig(courseKey){
      const stored=data.gradeWorkLayout;
      return gradeLayoutState(stored&&typeof stored==='object'&&!Array.isArray(stored)&&Object.hasOwn(stored,courseKey)?stored[courseKey]:null);
    }
    function gradeWorkManagement(row,items,state){
      const ordered=gradeLayoutRows(items,state);
      const hidden=new Set(state.hidden);
      const hiddenCount=ordered.filter(item=>hidden.has(item.key)).length;
      const disabled=!cloudReady||offlineMode();
      return `<details class="grade-work-management" data-work-course="${safe(row.key)}"><summary>Настроить список работ${hiddenCount?' · скрыто '+hiddenCount:''}</summary>
        <p class="page-sub">Меняй порядок стрелками или скрывай работы. Баллы и итог в СДО не меняются.</p>
        <div class="grade-management-list">${ordered.map((item,index)=>{
          const concealed=hidden.has(item.key);
          const btn=(action,text,label,locked=false)=>`<button type="button" class="button ghost small grade-layout-action" data-grade-layout="${action}" data-grade-key="${safe(item.key)}" data-grade-course="${safe(row.key)}" aria-label="${safe(label+': '+item.title)}" ${disabled||locked?'disabled':''}>${text}</button>`;
          return `<div class="grade-management-row${concealed?' concealed':''}"><div class="grade-management-name">${safe(item.title)}${concealed?'<small>Скрыта</small>':''}</div>
            <div class="grade-management-actions">${btn('up','↑','Выше',index===0)}${btn('down','↓','Ниже',index===ordered.length-1)}${concealed?btn('show','Показать','Показать'):btn('hide','Скрыть','Скрыть')}</div></div>`;
        }).join('')}</div></details>`;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-layout]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const row=gradeRows().find(item=>item.key===button.dataset.gradeCourse);
      if(!row)return;
      const items=gradeWorkItems(row),key=button.dataset.gradeKey,action=button.dataset.gradeLayout;
      if(!items.some(item=>item.key===key)||!['up','down','hide','show'].includes(action))return;
      // Preserve current open grade details across the normal account-state render.
      const open=[...document.querySelectorAll('details.grade-works[open]')].map(el=>el.dataset.workCourse);
      const state=data.gradeWorkLayout&&typeof data.gradeWorkLayout==='object'&&!Array.isArray(data.gradeWorkLayout)?data.gradeWorkLayout:{};
      data.gradeWorkLayout={...state,[row.key]:gradeLayoutChange(items,gradeWorkConfig(row.key),key,action)};
      save();
      for(const details of document.querySelectorAll('details.grade-works')){
        if(open.includes(details.dataset.workCourse))details.open=true;
      }
      const panel=[...document.querySelectorAll('.grade-work-management')].find(el=>el.dataset.workCourse===row.key);
      if(!panel)return;
      panel.closest('.grade-works').open=true;
      panel.open=true;
      const nextAction=action==='hide'?'show':action==='show'?'hide':action;
      const next=[...panel.querySelectorAll('[data-grade-layout]')].find(el=>el.dataset.gradeKey===key&&el.dataset.gradeLayout===nextAction);
      if(next&&!next.disabled)next.focus({preventScroll:true});
    });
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
      if(!isDigitalTechnologyCourse(row.subject))return '';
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
        result.ambiguous?`<strong>${result.min}–${result.max} из 100</strong> · разные трактовки надбавки дают разные результаты. Уточни у преподавателя.`:
        `<strong>${result.relative} из 100</strong>${result.relative!==result.absolute?` · при трактовке надбавки как 10 баллов: ${result.absolute}`:''} · ${result.enough?'По баллам зачёт возможен':`До 61: ${result.gap} балл(ов)`}${!mandatory?' · выполнение всех обязательных работ не подтверждено':''}.`;
      return `<details class="grade-settings grade-oct" ${enabled?'open':''}><summary>ОЦТ · специальный калькулятор зачёта</summary>
        <p class="page-sub">Правила осени 2026: 80% среднего двух КР + 20% блока «Прочее», затем поправка за выгрузку практик, округление и порог 61. Правила должны действовать для твоей группы. Если формула найдена в СДО, она включается автоматически. В документе противоречат друг другу максимумы за отдельные компоненты «Прочего», поэтому берём готовый балл блока, не складываем его части.</p>
        <form data-grade-oct="${safe(row.key)}" class="grade-rule-fields">
          <label class="grade-check-label"><input type="checkbox" name="enabled" ${enabled?'checked':''}> Использовать указанную формулу ОЦТ</label>
          <div class="grade-field-grid">${gradeScoreField('test1','КР 1',input.test1,'0–100',gradePoints(components.test1)!==null)}${gradeScoreField('test2','КР 2',input.test2,'0–100',gradePoints(components.test2)!==null)}${gradeScoreField('other','Блок «Прочее»',input.other,'0–100',gradePoints(components.other)!==null)}</div>
          <label class="field">Практики в репозитории ${['uploaded','missing'].includes(row.repository)?'· СДО':''}<select name="repository" ${['uploaded','missing'].includes(row.repository)?'disabled':''}>${gradeOption('unknown',input.repository||'unknown','Не знаю / не подтверждено')}${gradeOption('uploaded',input.repository,'Все выгружены')}${gradeOption('missing',input.repository,'Не выгружены')}</select></label>
          <label class="grade-check-label"><input type="checkbox" name="mandatory" ${mandatory?'checked':''} ${row.mandatory===true?'disabled':''}> Все обязательные работы выполнены ${row.mandatory===true?'(СДО)':''}</label>
          <p class="grade-calc-output" aria-live="polite">${message}</p>
          <button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать и сохранить</button>
        </form></details>`;
    }
    function gradeAnalytics(rows){
      if(!rows.length)return '';
      const entries=rows.map(row=>({row,rules:gradeConfig(row.key),projection:gradeProjection(row,gradeConfig(row.key))}));
      const graded=entries.filter(item=>item.projection.assessment==='graded'&&item.projection.points!==null);
      const excellent=graded.filter(item=>item.projection.points>=90).length;
      const journalCount=entries.filter(item=>gradeBookRange(item.row)!==null||item.projection.points!==null).length;
      const formCount=entries.filter(item=>item.projection.assessment!=='unknown').length;
      const cards=entries.map(({row,rules,projection:p})=>{
        const src={psro:'ПСРО из СДО',manual:'Твой итоговый балл','confirmed-total':'Подтверждён тобой как итог / ПСРО'};
        const estimate=gradeJournalForecast(row,rules);
        const range=gradeBookRange(row);
        const journalValue=range?gradeNumber(range.score)+'/'+gradeNumber(range.max):null;
        const missing=!row.grade.trim()||['-','–','—','Нет итогового балла'].includes(row.grade.trim());
        const value=p.points===null?(journalValue?'Журнал: '+journalValue:missing?'—':row.grade):gradeNumber(p.points)+'/100';
        const badge=p.points===null||p.assessment==='unknown'?'neutral':p.gap===0?'good':'attention';
        const label=p.points===null?(range?'Баллы журнала':missing?'Нет итогового балла':'Данные СДО'):p.assessment==='unknown'?'Баллы для расчёта':
          p.gap===0?(p.assessment==='pass'?'Порог зачёта достигнут':'90 баллов достигнуты'):`До ${p.assessment==='pass'?'зачёта':'5'}: ${gradeNumber(p.gap)}`;
        const selectedBasis=['manual','confirmed-total'].includes(rules.basis)?rules.basis:'auto';
        const chosenAssessment=['pass','graded'].includes(rules.assessment)?rules.assessment:'unknown';
        const gradeLabel=result=>typeof result==='number'?'Оценка '+result:result==='Зачтено'?'Зачёт':result==='Ниже порога'?'Ниже порога зачёта':'';
        const result=p.current!==null?p.current:estimate?.current;
        const predicted=estimate?estimate.projected: p.projected;
        const predictedGrade=estimate?estimate.projectedGrade:p.projectedGrade;
        const items=gradeWorkItems(row),workState=gradeWorkConfig(row.key),visibleItems=gradeVisibleRows(items,workState);
        const totalItems=Math.max(items.length,Number.isSafeInteger(row.itemsCount)?row.itemsCount:0);
        const itemsCard=items.length?`<details class="grade-settings grade-works" data-work-course="${safe(row.key)}"><summary>Оценки за работы · ${visibleItems.length}${totalItems>visibleItems.length?' из '+totalItems:''}</summary>
        <div class="grade-item-list">${visibleItems.map(item=>{
          const measured=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
          const max=typeof item.max==='number'&&Number.isFinite(item.max)&&item.max>0?' из '+gradeNumber(item.max):'';
          return `<div class="list-item grade-item-row"><div class="grade-item-title">${safe(item.title)}</div><span class="grade-item-score${item.grade==='Нет оценки'?' empty-score':''}">${measured?safe(gradeNumber(measured.score)+max):safe(item.grade+(item.grade==='Нет оценки'?max:''))}</span></div>`;
        }).join('')}</div>${!visibleItems.length?'<p class="page-sub">Все работы скрыты. Их можно вернуть ниже.</p>':''}
        ${gradeWorkManagement(row,items,workState)}<small class="grade-work-note">«Нет оценки» не означает, что работа не сдана. Показаны доступные записи журнала, не сумма за семестр.</small></details>`:'';
        const possible=p.points!==null?p.points:p.journal;
        const hypothetical=possible===null||p.points!==null&&p.assessment!=='unknown'?'':p.assessment==='pass'?
          `До 61: ${gradeNumber(gradeGap(61,possible))}`:p.assessment==='graded'?
          `До 90: ${gradeNumber(gradeGap(90,possible))}`:
          `Если экзамен/диф. зачёт — до 90: ${gradeNumber(gradeGap(90,possible))}; если обычный зачёт — до 61: ${gradeNumber(gradeGap(61,possible))}`;
        return `<article class="card grade-analysis-card"><div class="grade-analysis-head"><div class="grade-title"><span class="eyebrow">${safe(gradePortalLabels[row.portal]||row.portal)}</span><h2>${safe(row.subject)}</h2><p class="grade-course-meta">Оценка в СДО: <strong>${safe(missing?'—':row.grade)}</strong>${p.assessment!=='unknown'?' · '+(p.assessment==='pass'?'зачёт':'экзамен / диф. зачёт')+(['pass','graded'].includes(rules.assessment)?' (вручную)':''):''}</p></div><span class="grade-analysis-value${missing&&!range&&p.points===null?' empty-score':''}">${safe(value)}</span></div>
          <div class="grade-analysis-info"><span class="grade-analysis-badge ${badge}">${safe(label)}</span>${p.points!==null?`<small>${safe(src[p.source]||'')}</small>`:''}</div>
          ${p.points!==null?`<div class="grade-progress" role="progressbar" aria-label="Накопленные баллы" aria-valuenow="${p.points}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.points}%"></span>${p.target!==null?`<i style="left:${p.target}%"></i>`:''}</div>`:range?`<div class="grade-progress journal-progress" role="progressbar" aria-label="Баллы по журналу СДО" aria-valuenow="${range.score}" aria-valuemin="${range.min}" aria-valuemax="${range.max}"><span style="width:${(range.score-range.min)/(range.max-range.min)*100}%;background:#c9b9e8"></span></div>`:''}
          ${gradeLabel(result)?`<div class="grade-forecast"><strong>${estimate?'Предварительный прогноз':'Расчёт по баллам'}: ${safe(gradeLabel(result))}</strong><span>${estimate?'Если баллы журнала совпадают с итоговой шкалой ПСРО.':'Не итоговая ведомость.'}</span></div>`:''}
          ${predicted!==null&&predictedGrade!==null&&predicted!==undefined&&predictedGrade!==undefined?`<p class="grade-whatif">Если добавить ${gradeNumber(gradePoints(rules.extra))} баллов: ${gradeNumber(predicted)}/100 · ${safe(predictedGrade)}</p>`:''}
          ${itemsCard}
          <details class="grade-settings"><summary>Расчёт и корректировка итоговой оценки</summary>
            ${p.points===null?`<p class="item-meta">${range?`Шкала журнала: ${gradeNumber(range.min)}–${gradeNumber(range.max)}.`:missing?'СДО пока не передал итоговый балл.':'СДО передал значение без шкалы.'} Итоговые баллы ПСРО отдельно не переданы.${!estimate?' Для точного расчёта нужны итог из 100 и правила предмета.':''}</p>`:''}
            ${hypothetical?`<p class="grade-whatif">${p.points===null?'Если баллы журнала соответствуют ПСРО: ':'При выборе формы аттестации: '}${safe(hypothetical)}. Это прогноз, не оценка из ведомости.</p>`:''}
            <form data-grade-config="${safe(row.key)}" class="grade-rule-fields">
              ${['pass','graded'].includes(row.assessment)?`<p class="item-meta">Автоматически определено ${row.assessmentSource==='schedule'?'по расписанию Политеха':'из СДО'}: ${row.assessment==='pass'?'зачёт':'экзамен / диф. зачёт'}.</p>`:''}
              <label class="field">Форма аттестации<select name="assessment">${gradeOption('unknown',chosenAssessment,'Автоматически')}${gradeOption('graded',chosenAssessment,'Экзамен / дифференцированный зачёт')}${gradeOption('pass',chosenAssessment,'Обычный зачёт')}</select></label>
              <label class="field">Режим расчёта<select name="basis">${gradeOption('auto',selectedBasis,'Автоматически по данным СДО')}${gradeOption('confirmed-total',selectedBasis,'Баллы журнала точно равны ПСРО / 100')}${gradeOption('manual',selectedBasis,'Мой итоговый балл из 100')}</select></label>
              <div class="grade-field-grid">${gradeScoreField('manualPoints','Свой итоговый балл',rules.manualPoints)}${gradeScoreField('extra','План дополнительных баллов',rules.extra)}</div>
              <p class="item-meta">90 — ориентир для пятёрки, 61 — для зачёта. Минимум на экзамене и обязательные работы могут изменить итог. Прогноз является сценарным расчётом, а не гарантией.</p>
              <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Сохранить расчёт</button><button type="button" class="button ghost small" data-grade-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Вернуть автоматический</button></div>
            </form></details>
          ${digitalCourseCalculator(row,rules)}</article>`;
      }).join('');
      return `<section class="card grade-summary"><div class="eyebrow">учебная аналитика</div><h2>Успеваемость</h2><div class="grade-summary-grid"><div><strong>${entries.length}</strong><span>предметов в СДО</span></div><div><strong>${journalCount}</strong><span>известна шкала баллов</span></div><div><strong>${formCount}</strong><span>форма аттестации определена</span></div></div><p class="page-sub">Баллы и оценки за работы из СДО. Расчёт итоговой оценки доступен внутри предмета.</p>${graded.length?`<details class="grade-settings"><summary>Ориентир для гранта</summary><p class="page-sub">${excellent} из ${graded.length} оценочных дисциплин с подтверждёнными баллами достигли 90. Обычные зачёты не считаются пятёрками; право на грант определяется итоговой ведомостью и условиями программы.</p></details>`:''}</section><div class="grade-analysis-list">${cards}</div>`;

    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-reset]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const key=button.dataset.gradeReset;
      if(!gradeRows().some(row=>row.key===key))return;
      const previous=gradeConfig(key);
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,basis:'auto',assessment:'unknown',manualPoints:null,extra:null}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-config]')].find(el=>el.dataset.gradeConfig===key);
      if(replacement)replacement.closest('details').open=true;
    });
    document.addEventListener('submit',event=>{
      const form=event.target;
      const key=form.dataset?.gradeConfig||form.dataset?.gradeOct;
      if(!key)return;
      event.preventDefault();
      const row=gradeRows().find(row=>row.key===key);
      if(!cloudReady||offlineMode()||!row)return;
      const values=new FormData(form),previous=gradeConfig(key);
      const component=name=>gradePoints(row.components?.[name])!==null?null:gradePoints(values.get(name));
      const settings=form.dataset.gradeConfig!==undefined?{...previous,
        assessment:['pass','graded'].includes(values.get('assessment'))?values.get('assessment'):'unknown',
        basis:['manual','confirmed-total'].includes(values.get('basis'))?values.get('basis'):'auto',
        manualPoints:gradePoints(values.get('manualPoints')),extra:gradePoints(values.get('extra'))
      }:{...previous,oct:{enabled:values.has('enabled'),test1:component('test1'),test2:component('test2'),
        other:component('other'),repository:['uploaded','missing'].includes(row.repository)?'unknown':['uploaded','missing'].includes(values.get('repository'))?values.get('repository'):'unknown',mandatory:row.mandatory===true?false:values.has('mandatory')}};
      const open=form.closest('details')?.classList.contains('grade-oct')?'grade-oct':'grade-settings';
      data.gradeAnalytics={...data.gradeAnalytics,[key]:settings};save();
      // Preserve the expanded editor after saving.
      const replacement=[...document.querySelectorAll('form[data-grade-config],form[data-grade-oct]')].find(el=>(el.dataset.gradeConfig||el.dataset.gradeOct)===key&&el.closest('details')?.classList.contains(open)&&Boolean(el.dataset.gradeOct)===Boolean(form.dataset.gradeOct));
      if(replacement)replacement.closest('details').open=true;
    });
