    const gradePortalLabels={LMS:'СПбПУ',IBSIB:'ИБСиБ',HUM:'Гуманитарный'};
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
    const gradeGripIcon='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5" r="1.8"/><circle cx="15" cy="5" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="19" r="1.8"/><circle cx="15" cy="19" r="1.8"/></svg>';
    const gradeEyeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
    const gradeShowIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    function gradeControlAttrs(kind,key,course){
      return `data-grade-kind="${kind}" data-grade-key="${safe(key)}" data-grade-course="${safe(course||'')}"`;
    }
    function gradeDragHandle(kind,key,course,title){
      return `<button type="button" class="grade-control grade-drag-handle" data-grade-drag ${gradeControlAttrs(kind,key,course)} aria-label="${safe('Перетащить: '+title)}" title="Перетащить (или стрелки ↑ ↓)" ${!cloudReady||offlineMode()?'disabled':''}>${gradeGripIcon}</button>`;
    }
    function gradeEyeButton(kind,key,course,title,show=false){
      return `<button type="button" class="grade-control" data-grade-eye="${show?'show':'hide'}" ${gradeControlAttrs(kind,key,course)} aria-label="${safe((show?'Показать: ':'Скрыть: ')+title)}" title="${show?'Показать':'Скрыть'}" ${!cloudReady||offlineMode()?'disabled':''}>${show?gradeShowIcon:gradeEyeIcon}</button>`;
    }
    function gradeHiddenList(kind,rows,state,course=''){
      const hidden=new Set(state.hidden);
      const items=gradeLayoutRows(rows,state).filter(row=>hidden.has(row.key));
      if(!items.length)return '';
      return `<details class="grade-hidden-list${kind==='course'?' card':''}" data-hidden-kind="${kind}" data-hidden-course="${safe(course)}"><summary>Скрытые ${kind==='course'?'предметы':'работы'} · ${items.length}</summary><div class="grade-management-list">${items.map(row=>`<div class="grade-management-row concealed"><div class="grade-management-name">${safe(row.subject||row.title)}</div>${gradeEyeButton(kind,row.key,course,row.subject||row.title,true)}</div>`).join('')}</div></details>`;
    }
    function gradeSortContext(kind,course){
      if(kind==='course')return {rows:gradeRows(),state:gradeLayoutState(data.gradeLayout)};
      if(kind!=='work')return null;
      const row=gradeRows().find(item=>item.key===course);
      return row?{rows:gradeWorkItems(row),state:gradeWorkConfig(course)}:null;
    }
    function gradeSaveSort(kind,course,state){
      const open=[...document.querySelectorAll('details.grade-works[open]')].map(el=>el.dataset.workCourse);
      const hiddenOpen=[...document.querySelectorAll('.grade-hidden-list[open]')].map(el=>[el.dataset.hiddenKind,el.dataset.hiddenCourse]);
      if(kind==='course')data.gradeLayout=state;
      else{
        const stored=data.gradeWorkLayout&&typeof data.gradeWorkLayout==='object'&&!Array.isArray(data.gradeWorkLayout)?data.gradeWorkLayout:{};
        data.gradeWorkLayout={...stored,[course]:state};
      }
      save();
      for(const details of document.querySelectorAll('details.grade-works')){
        if(open.includes(details.dataset.workCourse)||kind==='work'&&details.dataset.workCourse===course)details.open=true;
      }
      for(const panel of document.querySelectorAll('.grade-hidden-list')){
        if(hiddenOpen.some(([k,c])=>k===panel.dataset.hiddenKind&&c===panel.dataset.hiddenCourse))panel.open=true;
      }
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-eye]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key,gradeEye:action}=button.dataset;
      const ctx=gradeSortContext(kind,course);
      if(!ctx||!ctx.rows.some(row=>row.key===key)||!['hide','show'].includes(action))return;
      gradeSaveSort(kind,course,gradeLayoutChange(ctx.rows,ctx.state,key,action));
    });
    document.addEventListener('keydown',event=>{
      const button=event.target.closest('[data-grade-drag]');
      if(!button||button.disabled||!cloudReady||offlineMode()||!['ArrowUp','ArrowDown'].includes(event.key))return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key}=button.dataset;
      const ctx=gradeSortContext(kind,course);
      if(!ctx)return;
      event.preventDefault();
      const visible=gradeVisibleRows(ctx.rows,ctx.state);
      const index=visible.findIndex(row=>row.key===key);
      const target=visible[index+(event.key==='ArrowUp'?-1:1)];
      if(!target||index<0)return;
      gradeSaveSort(kind,course,gradeLayoutMove(ctx.rows,ctx.state,key,target.key,event.key==='ArrowDown'));
      [...document.querySelectorAll('[data-grade-drag]')].find(el=>el.dataset.gradeKind===kind&&el.dataset.gradeCourse===course&&el.dataset.gradeKey===key)?.focus({preventScroll:true});
    });
    let gradeDrag=null;
    document.addEventListener('pointerdown',event=>{
      const handle=event.target.closest('[data-grade-drag]');
      if(!handle||handle.disabled||!cloudReady||offlineMode()||event.button!==0||gradeDrag)return;
      const item=handle.closest('[data-grade-sort-item]'),list=item?.parentElement;
      if(!item||!list?.hasAttribute('data-grade-sort-list'))return;
      gradeDrag={id:event.pointerId,handle,item,list,x:event.clientX,y:event.clientY,moved:false,target:null,after:false};
      handle.setPointerCapture(event.pointerId);
    });
    function updateGradeDrag(event){
      const d=gradeDrag;
      if(!d||event.pointerId!==d.id)return;
      if(!d.moved&&Math.hypot(event.clientX-d.x,event.clientY-d.y)<6)return;
      d.moved=true;
      d.item.classList.add('grade-dragging');
      if(d.target)d.target.classList.remove('grade-drop-before','grade-drop-after');
      const candidates=[...d.list.children].filter(el=>el!==d.item&&el.hasAttribute('data-grade-sort-item'));
      d.target=candidates.find(el=>{const r=el.getBoundingClientRect();return event.clientY>=r.top&&event.clientY<=r.bottom})||null;
      if(!d.target&&candidates.length){
        if(event.clientY<candidates[0].getBoundingClientRect().top)d.target=candidates[0];
        else if(event.clientY>candidates.at(-1).getBoundingClientRect().bottom)d.target=candidates.at(-1);
      }
      if(d.target){
        const r=d.target.getBoundingClientRect();
        d.after=event.clientY>=r.top+r.height/2;
        d.target.classList.add(d.after?'grade-drop-after':'grade-drop-before');
      }
      if(event.clientY<45)window.scrollBy(0,-18);
      else if(event.clientY>innerHeight-45)window.scrollBy(0,18);
    }
    document.addEventListener('pointermove',updateGradeDrag);
    function finishGradeDrag(event,commit){
      const d=gradeDrag;
      if(!d||event.pointerId!==d.id)return;
      gradeDrag=null;
      d.item.classList.remove('grade-dragging');
      d.target?.classList.remove('grade-drop-before','grade-drop-after');
      if(!commit||!d.moved||!d.target||!d.target.isConnected||!d.item.isConnected)return;
      const {gradeKind:kind,gradeCourse:course,gradeKey:key}=d.handle.dataset;
      const ctx=gradeSortContext(kind,course);
      if(ctx)gradeSaveSort(kind,course,gradeLayoutMove(ctx.rows,ctx.state,key,d.target.dataset.gradeSortItem,d.after));
    }
    document.addEventListener('pointerup',event=>finishGradeDrag(event,true));
    document.addEventListener('pointercancel',event=>finishGradeDrag(event,false));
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
        result.ambiguous?`<strong>${result.min}–${result.max}/100</strong> · разные трактовки надбавки дают разные результаты. Уточни у преподавателя.`:
        `<strong>${result.relative}/100</strong>${result.relative!==result.absolute?` · при трактовке надбавки как 10 баллов: ${result.absolute}/100`:''} · ${result.enough?'По баллам зачёт возможен':`До 61: ${result.gap} балл(ов)`}${!mandatory?' · выполнение всех обязательных работ не подтверждено':''}.`;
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
      const visible=gradeVisibleRows(rows,data.gradeLayout);
      const entries=visible.map(row=>({row,rules:gradeConfig(row.key),projection:gradeProjection(row,gradeConfig(row.key))}));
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
        const itemsCard=items.length?`<details class="grade-settings grade-works" data-work-course="${safe(row.key)}"><summary>Оценки за работы · ${visibleItems.length}${totalItems>visibleItems.length?'/'+totalItems:''}</summary>
        <div class="grade-item-list" data-grade-sort-list="work">${visibleItems.map(item=>{
          const measured=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
          const max=typeof item.max==='number'&&Number.isFinite(item.max)&&item.max>0?'/'+gradeNumber(item.max):'';
          return `<div class="list-item grade-item-row" data-grade-sort-item="${safe(item.key)}">${gradeDragHandle('work',item.key,row.key,item.title)}<div class="grade-item-title">${safe(item.title)}</div><span class="grade-item-score${item.grade==='Нет оценки'?' empty-score':''}" ${item.grade==='Нет оценки'?'title="Нет оценки"':''}>${measured?safe(gradeNumber(measured.score)+max):safe(item.grade==='Нет оценки'?(max?'—'+max:'Нет оценки'):item.grade)}</span>${gradeEyeButton('work',item.key,row.key,item.title)}</div>`;
        }).join('')}</div>${!visibleItems.length?'<p class="page-sub">Все работы скрыты. Их можно вернуть ниже.</p>':''}
        ${gradeHiddenList('work',items,workState,row.key)}<small class="grade-work-note">«Нет оценки» не означает, что работа не сдана. Показаны доступные записи журнала, не сумма за семестр.</small></details>`:'';
        const possible=p.points!==null?p.points:p.journal;
        const hypothetical=possible===null||p.points!==null&&p.assessment!=='unknown'?'':p.assessment==='pass'?
          `До 61: ${gradeNumber(gradeGap(61,possible))}`:p.assessment==='graded'?
          `До 90: ${gradeNumber(gradeGap(90,possible))}`:
          `Если экзамен/диф. зачёт — до 90: ${gradeNumber(gradeGap(90,possible))}; если обычный зачёт — до 61: ${gradeNumber(gradeGap(61,possible))}`;
        return `<article class="card grade-analysis-card" data-grade-sort-item="${safe(row.key)}"><div class="grade-analysis-head"><div class="grade-title"><span class="eyebrow">${safe(gradePortalLabels[row.portal]||row.portal)}</span><h2>${safe(row.subject)}</h2><p class="grade-course-meta">Оценка в СДО: <strong>${safe(missing?'—':row.grade)}</strong>${p.assessment!=='unknown'?' · '+(p.assessment==='pass'?'зачёт':'экзамен / диф. зачёт')+(['pass','graded'].includes(rules.assessment)?' (вручную)':''):''}</p></div><div class="grade-analysis-side"><div class="grade-subject-controls">${gradeDragHandle('course',row.key,'',row.subject)}${gradeEyeButton('course',row.key,'',row.subject)}</div><span class="grade-analysis-value${missing&&!range&&p.points===null?' empty-score':''}">${safe(value)}</span></div></div>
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
      return `<section class="card grade-summary"><div class="eyebrow">учебная аналитика</div><h2>Успеваемость</h2><div class="grade-summary-grid"><div><strong>${entries.length}</strong><span>предметов показано</span></div><div><strong>${journalCount}</strong><span>известна шкала баллов</span></div><div><strong>${formCount}</strong><span>форма аттестации определена</span></div></div><p class="page-sub">Баллы и оценки за работы из СДО. Расчёт итоговой оценки доступен внутри предмета.</p>${graded.length?`<details class="grade-settings"><summary>Ориентир для гранта</summary><p class="page-sub">${excellent}/${graded.length} оценочных дисциплин с подтверждёнными баллами достигли 90. Обычные зачёты не считаются пятёрками; право на грант определяется итоговой ведомостью и условиями программы.</p></details>`:''}</section>${gradeHiddenList('course',rows,gradeLayoutState(data.gradeLayout))}<div class="grade-analysis-list" data-grade-sort-list="course">${cards||empty('Все предметы скрыты','Нужные предметы можно вернуть выше.')}</div>`;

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
