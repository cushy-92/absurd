    const gradePortalLabels={LMS:'СПбПУ',IBSIB:'ИБСиБ',HUM:'Гуманитарный'};
    const gradeNumber=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n);
    function gradeRows(){
      if(!polytechGrades||typeof polytechGrades!=='object'||Array.isArray(polytechGrades))return [];
      const rows=Object.entries(polytechGrades).flatMap(([portal,rows])=>Array.isArray(rows)?rows
        .filter(row=>typeof row?.subject==='string'&&typeof row.grade==='string')
        .map(row=>{
          const code=portal.toUpperCase(),fromSdo=['pass','graded'].includes(row.assessment);
          const scheduled=!row.assessmentConflict?gradeAssessmentKindFromSchedule(row.subject,ruzLessons):null;
          const scheduledForm=scheduled==='pass'?'pass':scheduled?'graded':null;
          const assessment=fromSdo?row.assessment:scheduledForm;
          const knownKind=assessment==='pass'?'pass':assessment==='graded'?
            (['exam','diff'].includes(row.assessmentKind)?row.assessmentKind:scheduledForm==='graded'?scheduled:'graded'):null;
          return {...row,specialCalculators:specialGradeCalculatorsForGroup(polytechGroup),assessment,assessmentKind:knownKind,assessmentSource:fromSdo?'sdo':scheduled?'schedule':null,portal:code,key:JSON.stringify([code,Number.isSafeInteger(row.courseId)&&row.courseId>0?row.courseId:row.subject])};
        }):[])
        .sort((a,b)=>a.subject.localeCompare(b.subject,'ru'));
      return attachRecordbookResults(rows,polytechGrades.$recordbook,todayISO());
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
    function gradeSortContext(kind){
      return kind==='course'?{rows:gradeRows(),state:gradeLayoutState(data.gradeLayout)}:null;
    }
    function gradeSaveSort(kind,course,state){
      if(kind!=='course')return;
      const open=[...document.querySelectorAll('details.grade-works[open]')].map(el=>el.dataset.workCourse);
      const hiddenOpen=!!document.querySelector('.grade-hidden-list[open]');
      data.gradeLayout=state;
      save();
      for(const details of document.querySelectorAll('details.grade-works')){
        if(open.includes(details.dataset.workCourse))details.open=true;
      }
      const hiddenPanel=document.querySelector('.grade-hidden-list');
      if(hiddenPanel&&hiddenOpen)hiddenPanel.open=true;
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
      if(!row.specialCalculators||!isDigitalTechnologyCourse(row.subject))return '';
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
      return `<details class="grade-settings grade-oct"><summary>ОЦТ · специальный калькулятор зачёта</summary>
        <p class="page-sub">Прогноз: 80% среднего КР + 20% «Прочего» с поправкой за репозиторий.</p>
        <form data-grade-oct="${safe(row.key)}" class="grade-rule-fields">
          <label class="grade-check-label"><input type="checkbox" name="enabled" ${enabled?'checked':''}> Использовать указанную формулу ОЦТ</label>
          <div class="grade-field-grid">${gradeScoreField('test1','КР 1',input.test1,'0–100',gradePoints(components.test1)!==null)}${gradeScoreField('test2','КР 2',input.test2,'0–100',gradePoints(components.test2)!==null)}${gradeScoreField('other','Блок «Прочее»',input.other,'0–100',gradePoints(components.other)!==null)}</div>
          <label class="field">Практики в репозитории ${['uploaded','missing'].includes(row.repository)?'· СДО':''}<select name="repository" ${['uploaded','missing'].includes(row.repository)?'disabled':''}>${gradeOption('unknown',input.repository||'unknown','Не знаю / не подтверждено')}${gradeOption('uploaded',input.repository,'Все выгружены')}${gradeOption('missing',input.repository,'Не выгружены')}</select></label>
          <label class="grade-check-label"><input type="checkbox" name="mandatory" ${mandatory?'checked':''} ${row.mandatory===true?'disabled':''}> Все обязательные работы выполнены ${row.mandatory===true?'(СДО)':''}</label>
          <p class="grade-calc-output" aria-live="polite">${message}</p>
          <button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать и сохранить</button>
        </form></details>`;
    }
    function weightedCourseCalculator(row,config){
      const result=courseWeightedProjection(row,config);
      if(!result)return '';
      const source=result.source==='gradebook'?'По весам журнала СДО':'По правилам курса в СДО';
      const display=result.points===null?`${gradeNumber(result.lower)}–${gradeNumber(result.upper)}/100`:`${gradeNumber(result.points)}/100`;
      return `<details class="grade-settings grade-weighted"><summary>Формула СДО · ${safe(display)}</summary>
        <div class="grade-editor-snapshot"><div><span>${source}</span><strong>${safe(display)}</strong></div><span>${result.missing?'Без оценки: '+result.missing:'Предварительный итог'}</span></div>
        <form data-grade-weighted="${safe(row.key)}" class="grade-rule-fields">
          <div class="grade-weight-terms">${result.terms.map((term,index)=>`<label class="grade-weight-term"><span>${safe(term.title)}<small>Вес: ${gradeNumber(term.weight)}%</small></span><input type="number" name="term${index}" min="0" max="100" step="any" value="${term.value??''}" placeholder="—" aria-label="${safe(term.title+': процент баллов')}" ${!cloudReady||offlineMode()?'readonly':''}><span>%</span></label>`).join('')}</div>
          <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать</button><button type="button" class="button ghost small" data-grade-weight-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Сбросить</button></div>
        </form></details>`;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-weight-reset]');
      if(!button||button.disabled||!cloudReady||offlineMode())return;
      const key=button.dataset.gradeWeightReset;
      if(!gradeRows().some(row=>row.key===key))return;
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...gradeConfig(key),weights:{overrides:{}}}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-weighted]')].find(el=>el.dataset.gradeWeighted===key);
      if(replacement)replacement.closest('details').open=true;
    });
    function graphicsCalculator(row,config){
      if(!row.specialCalculators||!isEngineeringGraphicsCourse(row.subject))return '';
      const {auto,values}=graphicsInput(row,config);
      const enabled=config.graphics?.enabled!==false;
      const result=enabled?graphicsWeightedProjection(values):null;
      const forecast=graphicsForecast(row,config);
      return `<details class="grade-settings grade-graphics"><summary>Инженерная графика · специальный калькулятор</summary>
        <p class="page-sub">Прогноз по таблице инжграфа от 19.12.</p>
        <form data-grade-graphics="${safe(row.key)}" class="grade-rule-fields">
          <label class="grade-check-label"><input type="checkbox" name="enabled" ${enabled?'checked':''}> Использовать формулу инжграфа</label>
          <div class="grade-field-grid">${graphicsFields.map(([key,title])=>gradeScoreField(key,title+(gradePoints(auto[key])!==null&&gradePoints(config.graphics?.overrides?.[key])===null?' · СДО':''),values[key])).join('')}</div>
          <p class="grade-calc-output" aria-live="polite">${result!==null?`<strong>${gradeNumber(result)}/100</strong>${forecast?.current!==null&&forecast?.current!==undefined?' · '+safe(typeof forecast.current==='number'?'Оценка '+forecast.current:forecast.current):''}`:'Недостающие баллы можно указать здесь.'}</p>
          <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Пересчитать и сохранить</button><button type="button" class="button ghost small" data-grade-graphics-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Вернуть оценки СДО</button></div>
        </form></details>`;
    }
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-graphics-reset]');
      if(!button||button.disabled||!cloudReady||offlineMode())return;
      const key=button.dataset.gradeGraphicsReset;
      if(!gradeRows().some(row=>row.key===key&&row.specialCalculators&&isEngineeringGraphicsCourse(row.subject)))return;
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...gradeConfig(key),graphics:{enabled:true,overrides:{}}}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-graphics]')].find(el=>el.dataset.gradeGraphics===key);
      if(replacement)replacement.closest('details').open=true;
    });
    const gradeKindLabel=kind=>({pass:'зачёт',exam:'экзамен',diff:'диф. зачёт',graded:'оценочная аттестация'}[kind]||'');
    const gradeFinalLabel=value=>({pass:'Зачёт',fail:'Не зачтено','5':'5','4':'4','3':'3','2':'2'}[value]||'');
    function recordbookPanel(){
      const book=polytechGrades?.$recordbook;
      if(!book||typeof book!=='object')return '';
      const rows=recordbookRows(book),semesters=[...new Set(rows.map(r=>r.semester))].sort((a,b)=>b-a);
      const status=book.status==='ok'?'Данные электронной зачётки':rows.length?'Последние полученные данные':'Зачётка пока не получена';
      const stamp=Number.isFinite(book.lastSuccessAt)?' · '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(book.lastSuccessAt)):'';
      const warning=book.status==='ok'?'':book.status==='auth-rejected'?'Личный кабинет отклонил вход.':book.status==='group-mismatch'?'Не удалось однозначно определить зачётку этой группы.':'Личный кабинет временно недоступен.';
      return `<section class="card recordbook-card"><div class="card-head"><div><h2 class="card-title">Электронная зачётка</h2><p class="page-sub">${safe(status+stamp)}</p></div><strong class="recordbook-count">${rows.length}</strong></div>
        ${warning?'<p class="page-sub" role="status">'+safe(warning)+'</p>':''}
        ${semesters.length?semesters.map((sem,index)=>`<details class="grade-settings recordbook-semester"${index===0?' open':''}><summary>Семестр ${sem} · ${rows.filter(r=>r.semester===sem).length}</summary><div class="grade-item-list">${rows.filter(r=>r.semester===sem).map(r=>`<div class="list-item grade-item-row"><div><div class="grade-item-title">${safe(r.subject)}</div><p class="item-meta">${safe(r.control||'')}${/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')?' · '+safe(formatDate(r.date)):''}</p></div><span class="grade-item-score">${safe(r.finalResult==='pass'?'Зачтено':gradeFinalLabel(r.finalResult))}</span></div>`).join('')}</div></details>`).join(''):book.status==='ok'?'<p class="page-sub">В зачётке пока нет выставленных результатов.</p>':''}
        ${book.partial?'<p class="page-sub">Показаны последние доступные записи.</p>':''}</section>`;
    }
    function gradeOverview(entries,totalRows){
      const stats=gradeSummaryStats(entries);
      const metric=(label,value,extra='')=>`<div class="grade-overview-metric"><span>${label}</span><strong>${value}</strong>${extra?'<small>'+safe(extra)+'</small>':''}</div>`;
      const count=(label,value,style)=>`<div class="grade-status-line ${style}"><span class="grade-status-dot"></span><span>${label}</span><strong>${value}</strong></div>`;
      const marks=(values,compact=false)=>`<div class="grade-marks${compact?' compact':''}">${[['5','5','excellent'],['4','4','good'],['3','3','fair'],['2','2','bad'],['pass','Зачёт','good'],['fail','Незачёт','bad']].map(([key,title,style])=>`<div class="grade-mark-tile ${style}"><span>${title}</span><strong>${values[key]}</strong></div>`).join('')}</div>`;
      const ratio=value=>stats.total?value/stats.total*100:0;
      const hidden=totalRows-stats.total;
      return `<section class="card grade-summary">
        <div class="eyebrow">учебная аналитика</div><h2>Успеваемость</h2>
        <div class="grade-overview-grid">${metric('Предметы',stats.total,hidden?'Скрыто: '+hidden:'')}${metric('Зачёты',stats.pass)}${metric('Экзамены',stats.exam)}${metric('Диф. зачёты',stats.diff)}</div>
        ${stats.unknown?`<p class="grade-overview-note">Тип аттестации ещё не определён: ${stats.unknown}</p>`:''}
        <div class="grade-overview-results"><div class="grade-result-status"><h3>Результаты аттестации</h3>
          <div class="grade-result-bar" role="img" aria-label="Сдано: ${stats.done}, не сдано: ${stats.failed}, без результата: ${stats.pending}"><i class="done-result" style="width:${ratio(stats.done)}%"></i><i class="fail-result" style="width:${ratio(stats.failed)}%"></i><i class="pending-result" style="width:${ratio(stats.pending)}%"></i></div>
          ${count('Сдано',stats.done,'done-result')}${count('Не сдано',stats.failed,'fail-result')}${count('Нет результата',stats.pending,'pending-result')}</div>
          <div class="grade-result-marks"><h3>Итоговые оценки</h3>${marks(stats.marks)}</div></div>
        ${stats.forecastCount?`<details class="grade-settings grade-overview-prediction"><summary>Предварительный прогноз · ${stats.forecastCount}</summary>${marks(stats.forecast,true)}</details>`:''}
      </section>`;
    }
    function gradeAnalytics(rows){
      if(!rows.length)return '';
      const visible=gradeVisibleRows(rows,data.gradeLayout);
      const entries=visible.map(row=>({row,rules:gradeConfig(row.key),projection:gradeProjection(row,gradeConfig(row.key))}));
      const cards=entries.map(({row,rules,projection:p})=>{
        const src={psro:'ПСРО из СДО',manual:'Твой итоговый балл','confirmed-total':'Подтверждён тобой как итог / ПСРО'};
        const formula=courseWeightedProjection(row,rules);
        const estimate=formula&&formula.current!==null?{...formula,projected:null,projectedGrade:null}:gradeJournalForecast(row,rules);
        const final=gradeFinalResult(row,rules),kind=gradeAssessmentKind(row,rules);
        const range=gradeBookRange(row);
        const journalValue=range?gradeNumber(range.score)+'/'+gradeNumber(range.max):null;
        const missing=!row.grade.trim()||['-','–','—','Нет итогового балла'].includes(row.grade.trim());
        const value=p.points===null?(journalValue?journalValue:missing?'-':row.grade):gradeNumber(p.points)+'/100';
        const badge=p.points===null||p.assessment==='unknown'?'neutral':p.gap===0?'good':'attention';
        const label=p.points===null?'':p.assessment==='unknown'?'Баллы для расчёта':
          p.gap===0?(p.assessment==='pass'?'Порог зачёта достигнут':'90 баллов достигнуты'):`До ${p.assessment==='pass'?'зачёта':'5'}: ${gradeNumber(p.gap)}`;
        const selectedBasis=['manual','confirmed-total'].includes(rules.basis)?rules.basis:'auto';
        const chosenAssessment=['pass','graded','exam','diff'].includes(rules.assessment)?rules.assessment:'unknown';
        const chosenFinal=gradeFinalValues.includes(rules.finalResult)?rules.finalResult:'auto';
        const gradeLabel=result=>typeof result==='number'?'Оценка '+result:result==='Зачтено'?'Зачёт':result==='Ниже порога'?'Ниже порога зачёта':'';
        const result=p.current!==null?p.current:estimate?.current;
        const predicted=estimate?estimate.projected: p.projected;
        const predictedGrade=estimate?estimate.projectedGrade:p.projectedGrade;
        const items=Array.isArray(row.items)?row.items.filter(item=>typeof item?.title==='string'&&typeof item.grade==='string').slice(0,15):[];
        const totalItems=Math.max(items.length,Number.isSafeInteger(row.itemsCount)?row.itemsCount:0);
        const itemsCard=items.length?`<details class="grade-settings grade-works" data-work-course="${safe(row.key)}"><summary>Оценки за работы · ${items.length}${totalItems>items.length?'/'+totalItems:''}</summary>
        <div class="grade-item-list">${items.map(item=>{
          const measured=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
          const max=typeof item.max==='number'&&Number.isFinite(item.max)&&item.max>0?'/'+gradeNumber(item.max):'';
          return `<div class="list-item grade-item-row"><div class="grade-item-title">${safe(item.title)}</div><span class="grade-item-score${item.grade==='Нет оценки'?' empty-score':''}" ${item.grade==='Нет оценки'?'title="Нет оценки"':''}>${measured?safe(gradeNumber(measured.score)+max):safe(item.grade==='Нет оценки'?'-'+max:item.grade)}</span></div>`;
        }).join('')}</div></details>`:'';
        return `<article class="card grade-analysis-card" data-grade-sort-item="${safe(row.key)}"><div class="grade-analysis-head"><div class="grade-title"><span class="eyebrow">${safe(gradePortalLabels[row.portal]||row.portal)}</span><h2>${safe(row.subject)}</h2><p class="grade-course-meta">Оценка на СДО: <strong>${safe(missing?'-':row.grade)}</strong>${kind!=='unknown'?' · '+gradeKindLabel(kind):''}</p></div><div class="grade-analysis-side"><div class="grade-subject-controls">${gradeDragHandle('course',row.key,'',row.subject)}${gradeEyeButton('course',row.key,'',row.subject)}</div><span class="grade-analysis-value${missing&&!range&&p.points===null?' empty-score':''}">${safe(value)}</span></div></div>
          ${label?`<div class="grade-analysis-info"><span class="grade-analysis-badge ${badge}">${safe(label)}</span>${p.points!==null?`<small>${safe(src[p.source]||'')}</small>`:''}</div>`:''}
          ${p.points!==null?`<div class="grade-progress" role="progressbar" aria-label="Накопленные баллы" aria-valuenow="${p.points}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.points}%"></span>${p.target!==null?`<i style="left:${p.target}%"></i>`:''}</div>`:range?`<div class="grade-progress journal-progress" role="progressbar" aria-label="Баллы по журналу СДО" aria-valuenow="${range.score}" aria-valuemin="${range.min}" aria-valuemax="${range.max}"><span style="width:${(range.score-range.min)/(range.max-range.min)*100}%;background:#c9b9e8"></span></div>`:''}
          ${final?`<div class="grade-forecast"><strong>Итог: ${safe(gradeFinalLabel(final.value))}</strong><span>${final.source==='recordbook'?'Из электронной зачётки':final.source==='manual'?'Внесено вручную':'Результат из СДО'}</span></div>`:gradeLabel(result)?`<div class="grade-forecast"><strong>${estimate?'Предварительный прогноз':'Расчёт по баллам'}: ${safe(gradeLabel(result))}</strong>${estimate?'':'<span>Не итоговая ведомость.</span>'}</div>`:''}
          ${predicted!==null&&predictedGrade!==null&&predicted!==undefined&&predictedGrade!==undefined?`<p class="grade-whatif">Если добавить ${gradeNumber(gradePoints(rules.extra))} баллов: ${gradeNumber(predicted)}/100 · ${safe(predictedGrade)}</p>`:''}
          ${itemsCard}
          <details class="grade-settings"><summary>Расчёт оценки</summary>
            <form data-grade-config="${safe(row.key)}" class="grade-rule-fields grade-simple-editor">
              <div class="grade-editor-snapshot"><div><span>${p.points!==null?'Баллы для расчёта':estimate?'Предварительный балл':'Итоговые баллы'}</span><strong>${p.points!==null?gradeNumber(p.points)+'/100':estimate?.points!==null&&estimate?.points!==undefined?gradeNumber(estimate.points)+'/100':'—'}</strong></div><span>${p.source==='manual'?'Свой балл':p.source==='psro'?'ПСРО из СДО':'Автоматически'}</span></div>
              <div class="grade-editor-grid">
                <label class="field">Аттестация<select name="assessment">${gradeOption('unknown',chosenAssessment,'Автоматически')}${gradeOption('exam',chosenAssessment,'Экзамен')}${gradeOption('diff',chosenAssessment,'Диф. зачёт')}${gradeOption('pass',chosenAssessment,'Зачёт')}${chosenAssessment==='graded'?gradeOption('graded',chosenAssessment,'Оценочная аттестация'):''}</select></label>
                <label class="field">Фактический итог<select name="finalResult">${gradeOption('auto',chosenFinal,'Автоматически')}${gradeFinalValues.map(value=>gradeOption(value,chosenFinal,gradeFinalLabel(value))).join('')}</select></label>
                ${gradeScoreField('manualPoints','Исправить балл (необязательно)',selectedBasis==='manual'?rules.manualPoints:null,'—')}
                ${gradeScoreField('extra','Добавить для прогноза',rules.extra,'—')}
              </div>
              ${p.journal!==null||selectedBasis==='confirmed-total'?`<label class="grade-check-label"><input type="checkbox" name="confirmJournal" ${selectedBasis==='confirmed-total'?'checked':''}> Считать баллы журнала итоговыми</label>`:''}
              <div class="grade-correction-actions"><button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Сохранить</button><button type="button" class="button ghost small" data-grade-reset="${safe(row.key)}" ${!cloudReady||offlineMode()?'disabled':''}>Сбросить</button></div>
            </form></details>
          ${formula?weightedCourseCalculator(row,rules):digitalCourseCalculator(row,rules)+graphicsCalculator(row,rules)}</article>`;
      }).join('');
      return `${gradeOverview(entries,rows.length)}<div class="grade-analysis-list" data-grade-sort-list="course">${cards||empty('Все предметы скрыты','Нужные предметы можно вернуть ниже.')}</div>${gradeHiddenList('course',rows,gradeLayoutState(data.gradeLayout))}`;

    }

    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-grade-reset]');
      if(!button||!cloudReady||offlineMode()||button.disabled)return;
      const key=button.dataset.gradeReset;
      if(!gradeRows().some(row=>row.key===key))return;
      const previous=gradeConfig(key);
      data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,basis:'auto',assessment:'unknown',finalResult:'auto',manualPoints:null,extra:null}};
      save();
      const replacement=[...document.querySelectorAll('form[data-grade-config]')].find(el=>el.dataset.gradeConfig===key);
      if(replacement)replacement.closest('details').open=true;
    });
    document.addEventListener('submit',event=>{
      const form=event.target;
      const key=form.dataset?.gradeConfig||form.dataset?.gradeOct||form.dataset?.gradeGraphics||form.dataset?.gradeWeighted;
      if(!key)return;
      event.preventDefault();
      const row=gradeRows().find(row=>row.key===key);
      if(!cloudReady||offlineMode()||!row)return;
      if(form.dataset.gradeGraphics!==undefined&&(!row.specialCalculators||!isEngineeringGraphicsCourse(row.subject)))return;
      if(form.dataset.gradeOct!==undefined&&(!row.specialCalculators||!isDigitalTechnologyCourse(row.subject)))return;
      const values=new FormData(form),previous=gradeConfig(key);
      if(form.dataset.gradeWeighted!==undefined){
        const model=courseWeightTerms(row);if(!model)return;
        const overrides={};model.terms.forEach((term,index)=>{const value=gradePoints(values.get('term'+index));if(value!==null&&value!==term.percent)overrides[term.key]=value;});
        data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,weights:{overrides}}};save();
        const replacement=[...document.querySelectorAll('form[data-grade-weighted]')].find(el=>el.dataset.gradeWeighted===key);
        if(replacement)replacement.closest('details').open=true;
        return;
      }
      if(form.dataset.gradeGraphics!==undefined){
        const auto=graphicsSourceValues(row),overrides={};
        for(const [name] of graphicsFields){const value=gradePoints(values.get(name));if(value!==null&&value!==gradePoints(auto[name]))overrides[name]=value;}
        data.gradeAnalytics={...data.gradeAnalytics,[key]:{...previous,graphics:{enabled:values.has('enabled'),overrides}}};save();
        const replacement=[...document.querySelectorAll('form[data-grade-graphics]')].find(el=>el.dataset.gradeGraphics===key);
        if(replacement)replacement.closest('details').open=true;
        return;
      }
      const component=name=>gradePoints(row.components?.[name])!==null?null:gradePoints(values.get(name));
      const settings=form.dataset.gradeConfig!==undefined?{...previous,
        assessment:['pass','graded','exam','diff'].includes(values.get('assessment'))?values.get('assessment'):'unknown',
        finalResult:gradeFinalValues.includes(values.get('finalResult'))?values.get('finalResult'):'auto',
        basis:gradePoints(values.get('manualPoints'))!==null?'manual':values.has('confirmJournal')?'confirmed-total':'auto',
        manualPoints:gradePoints(values.get('manualPoints')),extra:gradePoints(values.get('extra'))
      }:{...previous,oct:{enabled:values.has('enabled'),test1:component('test1'),test2:component('test2'),
        other:component('other'),repository:['uploaded','missing'].includes(row.repository)?'unknown':['uploaded','missing'].includes(values.get('repository'))?values.get('repository'):'unknown',mandatory:row.mandatory===true?false:values.has('mandatory')}};
      const open=form.closest('details')?.classList.contains('grade-oct')?'grade-oct':'grade-settings';
      data.gradeAnalytics={...data.gradeAnalytics,[key]:settings};save();
      // Preserve the expanded editor after saving.
      const replacement=[...document.querySelectorAll('form[data-grade-config],form[data-grade-oct]')].find(el=>(el.dataset.gradeConfig||el.dataset.gradeOct)===key&&el.closest('details')?.classList.contains(open)&&Boolean(el.dataset.gradeOct)===Boolean(form.dataset.gradeOct));
      if(replacement)replacement.closest('details').open=true;
    });
