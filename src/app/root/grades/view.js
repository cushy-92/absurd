    function grades(){
      const reports=polytechGrades&&typeof polytechGrades==='object'&&!Array.isArray(polytechGrades)
        ? Object.values(polytechGrades).filter(Array.isArray) : [];
      const allRows=gradeRows();
      const rows=gradeVisibleRows(allRows,data.gradeLayout);
      let body;
      if(rows.length){
        body=`<details class="grade-settings"><summary>Исходные оценки СДО</summary><table class="grades-table"><thead><tr><th scope="col">Предмет</th><th scope="col">Оценка</th></tr></thead>
          <tbody>${rows.map(row=>`<tr><td>${safe(row.subject)}</td><td><span class="grade-value">${safe(row.grade==='Нет итогового балла'?'-':row.grade)}</span></td></tr>`).join('')}</tbody></table></details>`;
      }else if(allRows.length){
        body=empty('Все предметы скрыты','Нужные предметы можно вернуть в разделе скрытых.');
      }else if(polytechLoading){
        body='<p role="status">Загружаем оценки…</p>';
      }else if(!polytechBotUid){
        body=`${empty('Оценки в СДО','Открой официальный учебный портал через личный аккаунт.')}
          <a class="button ghost small" href="#account" data-go="account">Личный аккаунт</a>`;
      }else if(!reports.length){
        body=empty('Оценки ещё не синхронизированы','Они появятся после успешной проверки СДО.');
      }else{
        body=empty('В СДО пока нет оценок','');
      }
      const partial=reports.length>0&&reports.length<3&&polytechBotUid===window.absurdPolytech?.centralUid;
      return `<div class="entry-head schedule-heading"><div class="schedule-title-row grades-title-row"><div class="grades-title"><a class="calendar-tool" href="#deadlines" data-go="deadlines" aria-label="Вернуться к дедлайнам" title="Вернуться к дедлайнам"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg></a><h1>Мои оценки</h1></div></div><p class="page-sub">Текущие баллы, правила и сценарии итоговой оценки.</p></div>
        ${partial?'<p class="page-sub" role="status">Данные пока получены не со всех порталов СДО.</p>':''}
        ${gradeAnalytics(allRows)}<section class="card grades-card">${body}</section>`;
    }
