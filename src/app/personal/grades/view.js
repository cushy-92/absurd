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
        body=`${empty('Подключи PolytexBot','Оценки из СДО появятся после синхронизации.')}
          <a class="button ghost small" href="#account" data-go="account">Личный аккаунт</a>`;
      }else if(!reports.length){
        body=empty('Оценки ещё не синхронизированы','Они появятся после успешной проверки СДО.');
      }else{
        body=empty('В СДО пока нет оценок','');
      }
      const partial=reports.length>0&&reports.length<3&&polytechBotUid===window.absurdPolytech?.centralUid;
      return `<div class="entry-head"><div><h1>Мои оценки</h1><p class="page-sub">Текущие баллы, правила и сценарии итоговой оценки.</p></div>
        <a class="button ghost small" href="#deadlines" data-go="deadlines">К дедлайнам</a></div>
        ${partial?'<p class="page-sub" role="status">Данные пока получены не со всех порталов СДО.</p>':''}
        ${gradeAnalytics(allRows)}<section class="card grades-card">${body}</section>`;
    }
