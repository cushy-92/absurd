    function personalBotSetup(){
      if(!polytechLinkKnown || offlineMode())return '';
      const upload = `<a class="button small" href="./personal/#account">Подключить PolytexBot</a><p class="page-sub" style="margin-top:8px">Автоматическое подключение расписания, СДО, зачётки и учебного плана в личной версии Absurd.</p><p class="page-sub">В календаре СДО выбери «Экспортировать события», укажи период и нажми «Экспорт». Загрузи полученный файл сюда.</p>
        <button type="button" class="button small" data-import-deadlines>Загрузить дедлайны</button>
        <input type="file" id="deadlineIcsFile" accept=".ics,text/calendar" hidden>
        <p class="item-meta">Разовый импорт. Для новых заданий загрузи свежий файл. Оценки и пуши через бота подключаются отдельно.</p>`;
      if(!window.absurdPolytech.createBotKey)return upload;
      return `${upload}<details style="margin-top:16px">
        <summary style="cursor:pointer;font-weight:700">Автообновление через личного бота</summary>
        <ol style="padding-inline-start:24px;line-height:1.55">
          <li><a href="https://github.com/cushy-92/absurd-polytech-bot" target="_blank" rel="noopener noreferrer"><strong>Открой шаблон бота</strong></a> и создай приватную копию: <strong>Use this template → Create a new repository → Private</strong>.</li>
          <li><strong>Добавь данные в копию.</strong> Открой <strong>Settings → Secrets and variables → Actions</strong>. Во вкладке <strong>Secrets</strong> добавь четыре значения:
            <ul>
              <li><code>SDO_USERNAME</code> — логин СПбПУ</li>
              <li><code>SDO_PASSWORD</code> — пароль СПбПУ</li>
              <li><code>ABSURD_OWNER_UID</code> и <code>ABSURD_BOT_REFRESH_TOKEN</code> — значения по кнопке ниже</li>
            </ul>
            <button type="button" class="button ghost small" data-personal-bot-key>Получить ключи подключения</button>
            <div>Для расписания добавь ссылку на группу во вкладке <strong>Variables</strong> под именем <code>RUZ_GROUP_URL</code>.</div>
          </li>
          <li><strong>Запусти бота.</strong> В копии открой <strong>Actions → Preview Moodle deadlines → Run workflow</strong>. Если GitHub попросит включить запуски, нажми <strong>Enable workflows</strong>.</li>
        </ol>
        <details><summary>Не вижу кнопку Use this template</summary><p class="page-sub">Открой <a href="https://github.com/new/import" target="_blank" rel="noopener noreferrer">Import repository</a>, вставь адрес шаблона и выбери Private.</p></details>
      </details>`;
    }
    function polytechPanel(){
      if(!window.absurdPolytech||!window.absurdAuthenticated)return '';
      const centralConnected=polytechBotUid===window.absurdPolytech.centralUid;
      const connection=centralConnected?`<div style="margin-top:16px"><strong>PolytexBot подключён</strong><p class="page-sub">Действующее подключение сохранено. Настройки подключения доступны в <a href="./personal/#account">личной версии Absurd</a>.</p><button type="button" class="button ghost small" data-polytech-central-unlink>Отключить PolytexBot</button></div>`:polytechBotUid?`<p class="page-sub">Действующая привязка сохранена.</p><button type="button" class="button ghost small" data-polytech-unlink>Отключить бота</button>`:personalBotSetup();
      return `<section class="card schedule-day" style="max-width:620px"><h2>Учёба · СПбПУ</h2>${polytechBotUid?'<p class="page-sub">Бот переносит расписание, дедлайны и оценки.</p>':''}${polytechStatus?`<p class="page-sub">${safe(polytechStatus)}</p>`:''}${connection}</section>`;
    }
