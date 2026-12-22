    const gradePortals={LMS:'lms.spbstu.ru',IBSIB:'dl-ibmst.spbstu.ru',HUM:'dl-hum.spbstu.ru'};
    const gradePortalLabels={LMS:'Общий СДО',IBSIB:'ИБСиБ',HUM:'Гуманитарный'};
    const gradeNumber=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n);
    const gradeRuleSources=[
      ['Шкала БСО (п. 5.10)','https://www.spbstu.ru/upload/dmo/regulations_use_point_system.pdf'],
      ['Правила СИД (раздел 7)','https://www.spbstu.ru/upload/dmo/regulation_sig.pdf']
    ];
    function gradeRows(){
      if(!polytechGrades||typeof polytechGrades!=='object'||Array.isArray(polytechGrades))return [];
      return Object.entries(polytechGrades).flatMap(([portal,rows])=>Array.isArray(rows)?rows
        .filter(row=>typeof row?.subject==='string'&&typeof row.grade==='string')
        .map(row=>{const code=portal.toUpperCase(),fromSdo=['pass','graded'].includes(row.assessment),fromSchedule=(!fromSdo&&!row.assessmentConflict)?gradeAssessmentFromSchedule(row.subject,ruzLessons):null;return {...row,assessment:fromSdo?row.assessment:fromSchedule,assessmentSource:fromSdo?'sdo':fromSchedule?'schedule':null,portal:code,key:JSON.stringify([code,Number.isSafeInteger(row.courseId)&&row.courseId>0?row.courseId:row.subject])}}):[])
        .sort((a,b)=>a.subject.localeCompare(b.subject,'ru'));
    }
    function gradeConfig(key){
      const saved=data.gradeAnalytics;
      const item=saved&&typeof saved==='object'&&!Array.isArray(saved)&&Object.hasOwn(saved,key)?saved[key]:null;
      return item&&typeof item==='object'&&!Array.isArray(item)?item:{};
    }
    function gradeSourceLink(raw,portal,paths){
      try{
        const u=new URL(raw);
        if(u.protocol!=='https:'||u.host!==gradePortals[portal]||u.username||u.password||!paths.includes(u.pathname))return '';
        const ids=u.searchParams.getAll('id');
        if(ids.length!==1||!/^\d{1,10}$/.test(ids[0]))return '';
        return u.origin+u.pathname+'?id='+ids[0];
      }catch{return ''}
    }
    function gradeReportLink(row){
      if(!Number.isSafeInteger(row.courseId)||row.courseId<=0||!gradePortals[row.portal])return '';
      return 'https://'+gradePortals[row.portal]+'/grade/report/user/index.php?id='+row.courseId;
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
        const src={psro:'ПСРО из СДО',manual:'Введено вручную','confirmed-total':'Подтверждён тобой как итог / ПСРО'};
        const report=gradeReportLink(row);
        const rulesLinks=(Array.isArray(row.ruleLinks)?row.ruleLinks:[]).slice(0,3).map(link=>{
          const url=gradeSourceLink(link?.url,row.portal,['/mod/page/view.php','/mod/book/view.php','/mod/resource/view.php']);
          return url?`<li><a href="${safe(url)}" target="_blank" rel="noopener noreferrer">${safe(link.label||'Правила СДО')}</a></li>`:'';
        }).filter(Boolean).join('');
        const range=gradeBookRange(row);
        const journalValue=range?gradeNumber(range.score)+'/'+gradeNumber(range.max):null;
        const value=p.points===null?(journalValue?'Журнал: '+journalValue:'Шкала не указана'):gradeNumber(p.points)+'/100';
        const badge=p.points===null||p.assessment==='unknown'?'neutral':p.gap===0?'good':'attention';
        const label=p.points===null?(range?'Баллы журнала · не подтверждён итог':'Шкала итоговых баллов неизвестна'):p.assessment==='unknown'?'Уточни форму аттестации':
          p.gap===0?(p.assessment==='pass'?'Порог зачёта достигнут':'90 баллов достигнуты'):`До ${p.assessment==='pass'?'зачёта':'5'}: ${gradeNumber(p.gap)}`;
        const selectedBasis=['manual','confirmed-total'].includes(rules.basis)?rules.basis:'auto';
        const chosenAssessment=['pass','graded'].includes(rules.assessment)?rules.assessment:'unknown';
        const gradeLabel=typeof p.current==='number'?`Расчётная оценка по набранным баллам: ${p.current}`:p.current?('По баллам: '+p.current):'';
        const items=Array.isArray(row.items)?row.items.filter(x=>typeof x?.title==='string'&&typeof x.grade==='string').slice(0,15):[];
        const itemsCard=items.length?`<details class="grade-settings"><summary>Оценки за работы · ${items.length}${Number.isSafeInteger(row.itemsCount)&&row.itemsCount>items.length?' из '+row.itemsCount:''}</summary><div class="grade-item-list">${items.map(item=>{
          const measured=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
          const max=typeof item.max==='number'&&Number.isFinite(item.max)&&item.max>0?' из '+gradeNumber(item.max):'';
          return `<div class="list-item"><div style="min-width:0;overflow-wrap:anywhere">${safe(item.title)}</div><span class="item-meta" style="text-align:right">${measured?safe(gradeNumber(measured.score)+max):safe(item.grade+(item.grade==='Нет оценки'?max:''))}</span></div>`;
        }).join('')}</div><small class="item-meta">«Нет оценки» не означает, что работа не сдана. Показаны доступные записи журнала, не сумма за семестр.</small></details>`:'';
        const raw=gradePoints(row.grade);
        const possible=p.points!==null?p.points:p.journal!==null?p.journal:(!row.total&&raw!==null&&raw>5?raw:null);
        const hypothetical=possible===null||p.points!==null&&p.assessment!=='unknown'?'':p.assessment==='pass'?
          `До 61: ${gradeNumber(gradeGap(61,possible))}`:p.assessment==='graded'?
          `До 90: ${gradeNumber(gradeGap(90,possible))}`:
          `Если экзамен/диф. зачёт — до 90: ${gradeNumber(gradeGap(90,possible))}; если обычный зачёт — до 61: ${gradeNumber(gradeGap(61,possible))}`;
        return `<article class="card grade-analysis-card"><div class="grade-analysis-head"><div class="grade-title"><span class="eyebrow">${safe(gradePortalLabels[row.portal]||row.portal)}</span><h2>${safe(row.subject)}</h2><p class="item-meta">Оценка в СДО: <strong>${safe(row.grade)}</strong></p></div><span class="grade-analysis-value">${safe(value)}</span></div>
          <div class="grade-analysis-info"><span class="grade-analysis-badge ${badge}">${safe(label)}</span>${p.points!==null?`<small>${safe(src[p.source]||'')}</small>`:''}</div>
          ${p.points!==null?`<div class="grade-progress" role="progressbar" aria-label="Накопленные баллы" aria-valuenow="${p.points}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.points}%"></span>${p.target!==null?`<i style="left:${p.target}%"></i>`:''}</div>`:range?`<div class="grade-progress journal-progress" role="progressbar" aria-label="Баллы по журналу СДО" aria-valuenow="${range.score}" aria-valuemin="${range.min}" aria-valuemax="${range.max}"><span style="width:${(range.score-range.min)/(range.max-range.min)*100}%;background:#c9b9e8"></span></div><p class="item-meta">Диапазон текущего журнала: ${gradeNumber(range.min)}–${gradeNumber(range.max)}. Это не обязательно итог за семестр.</p>`:''}
          ${gradeLabel?`<p class="item-meta">${safe(gradeLabel)}. Не итоговая ведомость.</p>`:''}
          ${hypothetical?`<p class="grade-whatif">${p.points===null?'Условно, если цифра СДО — действительно ПСРО / 100: ':'ПСРО есть, форма ещё не определена: '}${safe(hypothetical)}. Это не подтверждённая итоговая оценка.</p>`:''}
          ${p.projected!==null&&p.projectedGrade!==null?`<p class="grade-whatif">Если добавить ${gradeNumber(gradePoints(rules.extra))} баллов: ${gradeNumber(p.projected)}/100 · ${safe(p.projectedGrade)}</p>`:''}
          ${report||rulesLinks?`<div class="grade-source">${report?`<a href="${safe(report)}" target="_blank" rel="noopener noreferrer">Журнал СДО ↗</a>`:''}${rulesLinks?`<ul>${rulesLinks}</ul>`:''}</div>`:''}
          ${itemsCard}
          <details class="grade-settings"><summary>Уточнить правила и смоделировать результат</summary>
            <form data-grade-config="${safe(row.key)}" class="grade-rule-fields">
              ${['pass','graded'].includes(row.assessment)?`<p class="item-meta">Форма аттестации ${row.assessmentSource==='schedule'?'по расписанию Политеха':'из СДО'}: ${row.assessment==='pass'?'зачёт':'экзамен / диф. зачёт'}.</p>`:`<label class="field">Форма аттестации<select name="assessment">${gradeOption('unknown',chosenAssessment,'Не подтверждена')}${gradeOption('graded',chosenAssessment,'Экзамен / дифференцированный зачёт')}${gradeOption('pass',chosenAssessment,'Обычный зачёт')}</select></label>`}
              <label class="field">Какие баллы считать?<select name="basis">${gradeOption('auto',selectedBasis,'Только явный ПСРО из СДО')}${gradeOption('confirmed-total',selectedBasis,'Я подтвердил, что итог СДО — ПСРО / 100')}${gradeOption('manual',selectedBasis,'Ввести подтверждённый итог вручную')}</select></label>
              <div class="grade-field-grid">${gradeScoreField('manualPoints','Подтверждённые баллы',rules.manualPoints)}${gradeScoreField('extra','План дополнительных баллов',rules.extra)}</div>
              <p class="item-meta">90 — ориентир для пятёрки, 61 — для зачёта. Минимум на экзамене и обязательные работы могут изменить итог. Прогноз является сценарным расчётом, а не гарантией.</p>
              <button type="submit" class="button small" data-grade-save ${!cloudReady||offlineMode()?'disabled':''}>Сохранить</button>
            </form></details>
          ${digitalCourseCalculator(row,rules)}</article>`;
      }).join('');
      return `<section class="card grade-summary"><div class="eyebrow">учебная аналитика</div><h2>Успеваемость</h2><div class="grade-summary-grid"><div><strong>${entries.length}</strong><span>предметов в СДО</span></div><div><strong>${journalCount}</strong><span>получена шкала журнала</span></div><div><strong>${formCount}</strong><span>форма аттестации определена</span></div></div><p class="page-sub">По каждому предмету показываем исходные данные, форму аттестации и сколько баллов нужно до соответствующего порога. Итоговая ведомость важнее расчёта.</p>${graded.length?`<details class="grade-settings"><summary>Ориентир для гранта</summary><p class="page-sub">${excellent} из ${graded.length} оценочных дисциплин с подтверждёнными баллами достигли 90. Обычные зачёты не считаются пятёрками; право на грант определяется итоговой ведомостью и условиями программы.</p></details>`:''}<div class="grade-source">${gradeRuleSources.map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`).join('')}</div></section><div class="grade-analysis-list">${cards}</div>`;

    }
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
