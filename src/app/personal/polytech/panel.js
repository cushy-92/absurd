    function polytechPanel(){
      if(!window.absurdPolytech||!window.absurdAuthenticated)return '';
      const centralConnected=polytechBotUid===window.absurdPolytech.centralUid;
      const central=centralConnected?`<div style="margin-top:16px;padding:16px;border:1px solid #dce8c7;border-radius:16px;background:#f7faef">
          <div style="font-weight:700">PolytexBot подключён</div>
          <p class="page-sub" style="margin:6px 0 12px">Расписание, дедлайны и оценки обновляются автоматически.</p>
          <button type="button" class="button ghost small" data-polytech-central-unlink>Отключить PolytexBot</button>
        </div>`:`<form id="polytechCentralForm" method="post" style="display:grid;gap:12px;margin-top:16px">
          <label>Логин СДО<input name="username" autocomplete="username" required maxlength="200"></label>
          <label>Пароль СДО<input name="password" type="password" autocomplete="current-password" required maxlength="500"></label>
          <label>Номер группы<input name="groupName" required maxlength="80"></label>
          <label class="grade-check-label"><input type="checkbox" name="portalConsent" value="yes"> Подключить электронную зачётку и учебный план из моего ЛК СПбПУ</label>
          <p class="item-meta">Бот будет только читать результаты и учебный план твоего аккаунта на my.spbstu.ru. Без галочки подключатся только СДО и расписание.</p>
          <button type="submit" class="button">Подключить PolytexBot</button>
        </form>`;
      return `<section class="card schedule-day" style="max-width:620px"><h2>PolytexBot</h2>
        <p class="page-sub">Один раз введи данные — Absurd будет переносить твои дедлайны из СДО и расписание группы.</p>
        <p class="page-sub" style="margin-top:8px">Логин и пароль шифруются в браузере до отправки. Прочитать их может только закрытый сервис синхронизации.</p>
        ${polytechStatus?`<p class="page-sub" style="margin-top:8px">${safe(polytechStatus)}</p>`:''}
        ${central}
        <p class="page-sub" data-polytech-feedback role="status" hidden></p>
        </section>`;
    }
