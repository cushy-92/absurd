/* Browser regression tests. All data are fictional; never access Firebase or a real SDO account. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const project = path.resolve(__dirname, '..');
const baseline = process.env.BASELINE_DIR;
const version = fs.readFileSync(path.join(project,'index.html'),'utf8').match(/name="absurd-shell-version" content="(\d+)"/)[1];
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
};

let networkDown = false;
let navigationDelay = 0;
const server = http.createServer((req, res) => {
  // Simulate an unreachable origin without relying on browser-wide CDP offline emulation.
  if (networkDown) { req.socket.destroy(); return; }
  const url = new URL(req.url, 'http://localhost');
  const isBaseline = url.pathname.startsWith('/baseline/');
  const prefix = isBaseline ? '/baseline/' : '/absurd/';
  const root = isBaseline ? baseline : project;
  if (!root || !url.pathname.startsWith(prefix)) { res.writeHead(404).end(); return; }
  let relative = decodeURIComponent(url.pathname.slice(prefix.length));
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  const file = path.resolve(root, relative);
  if (!file.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404).end(); return;
  }
  const send=()=>{
    if(res.destroyed)return;
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  };
  if(navigationDelay && file.endsWith('index.html'))setTimeout(send,navigationDelay);else send();
});

const date = (offset = 0) => {
  const d = new Date(); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10);
};
const today = date();
const future = date(3);
const fixture = {
  transactions: [{ title: 'Тестовый доход', type: 'income', amount: 1000, date: today, repeat: {frequency:'none'} }],
  events: [{ title: 'Тестовое событие', date: today, time: '10:00', endTime: '11:00' }],
  dreams: [{ title: 'Тестовая мечта', note: 'План', when: 'летом' }],
  goals: [{ title: 'Тестовая цель', steps: [{title:'Шаг 1', done:false}], target:1, progress:0 }],
  deadlines: [{title:'Тестовый дедлайн', date:future, time:'23:59', done:false}],
  notes: [{title:'Тестовая заметка', text:'Текст'}],
};
const rows = [{key:'lms:100', title:'Тестовый дедлайн бота', date:future, time:'23:59',
  url:'https://lms.spbstu.ru/mod/assign/view.php?id=100', completed:false}];
const lessons = [{title:'Тестовая пара Политеха', date:today, time:'12:00', endTime:'13:40',
  type:'Практика', place:'Ауд. 100', group:'Тестовая группа'},
  {title:'Тестовая аттестация',date:today,time:'18:00',endTime:'19:00',type:'Зачёт',place:'Ауд. 100',group:'Тестовая группа'}];
const grades = {LMS:[
  {subject:'Тестовый предмет', grade:'5'},
  {subject:'Тестовый курс без баллов',grade:'Нет итогового балла',courseId:128,enrollmentOnly:true},
  {subject:'Тестовый авто прогноз',grade:'82',courseId:129,assessment:'graded',total:{score:82,min:0,max:100},items:[{title:'Другая работа',grade:'82',score:82,min:0,max:100}]},
  {subject:'Тестовый журнал',grade:'14',courseId:127,total:{score:14,min:0,max:20},items:[{title:'Проверочная 1',grade:'14',score:14,min:0,max:20},{title:'Проверочная 2',grade:'Нет оценки',min:0,max:10}],itemsCount:2},
  {subject:'Тестовая аттестация Тестов Иван Иванович (1 курс)',grade:'65',courseId:126,psro:65,finalResult:'pass'},
  {subject:'Тестовый диф зачёт',grade:'82',courseId:130,assessment:'graded',assessmentKind:'diff',finalResult:'4'},
  {subject:'Тестовый курс с формулой',grade:'-',courseId:132,assessment:'graded',weightedRule:{source:'course-rule',terms:[{title:'Первая работа',weight:40,percent:80},{title:'Вторая работа',weight:60,percent:90}]}},
  {subject:'Инженерная графика (тест)',grade:'-',courseId:131,assessment:'graded',assessmentKind:'diff',items:[...Array.from({length:6},(_,i)=>({title:'Практика '+(i+1),grade:i<3?'90':'80',score:i<3?90:80,min:0,max:100})),...['Олимпиада','Посещаемость','Контрольная'].map(title=>({title,grade:'100',score:100,min:0,max:100}))]},
  {subject:'Тестовый экзамен',grade:'87,50',courseId:123,psro:87.5,assessment:'graded',assessmentKind:'exam',
    total:{score:87.5,min:0,max:100},ruleLinks:[{label:'Правила СДО',url:'https://lms.spbstu.ru/mod/page/view.php?id=17'}]},
  {subject:'Основы цифровых технологий (тест)',grade:'5',courseId:124,assessment:'pass',components:{test1:80,test2:70,other:50}},
  {subject:'ОЦТ Авто (тест)',grade:'70',courseId:125,assessment:'pass',octFormula:true,repository:'uploaded',mandatory:true,components:{test1:80,test2:70,other:50}},
],HUM:[],IBSIB:[],$recordbook:{status:'ok',checkedAt:1,lastSuccessAt:1,rows:[
  {subject:'Тестовая аттестация',semester:1,assessmentKind:'pass',control:'Зачёт',finalResult:'pass',date:''},
  {subject:'Отдельная дисциплина зачётки',semester:1,assessmentKind:'exam',control:'Экзамен',finalResult:'5',date:today}
]}};
const uid = 'test-offline-account-123456789';
const botUid = 'test-bot-id';

const mockAuthFor = (group="4731204/60002",gradeFixture=grades,connected=true) => `(() => {
  const data = ${JSON.stringify(fixture)};
  const cached = () => ({ exists:true, state:JSON.parse(localStorage.getItem("mock-cloud-state")||JSON.stringify(data)), savedAt:1 });
  window.__writes = [];
  window.absurdState = {
    accountUid: () => ${JSON.stringify(uid)},
    readCached: cached, read: async () => cached(),
    write: async json => { localStorage.setItem("mock-cloud-state",json); window.__writes.push(JSON.parse(json)); },
  };
  window.absurdAuth = {signOut: async () => {}};
  window.absurdPush = {status:async()=> 'on',enable:async()=>{},disable:async()=>{}};
  window.absurdPolytech = {
    centralUid: ${JSON.stringify(botUid)},
    ownerUid: () => ${JSON.stringify(uid)},
    watchLinks: fn => {fn(${JSON.stringify(connected?botUid:'')});return ()=>{};},
    connectCentral: async ({groupName,portalConsent})=>{window.__connectedFixture={groupName,portalConsent};},
    watchSnapshot: (_, fn) => {fn(${JSON.stringify(rows)}, ${JSON.stringify(lessons)}, ${JSON.stringify(gradeFixture)}, true, 1, ${JSON.stringify(group)});return ()=>{};},
  };
  document.querySelector('.app').inert = false;
  document.querySelector('#mobileNav').inert = false;
  document.getElementById('accountEmail').textContent = 'test@example.invalid';
  window.absurdAuthenticated = true;
  window.absurdAuthChecked = true;
  window.addEventListener('DOMContentLoaded', () => window.dispatchEvent(new Event('absurd:auth-ready')));
})();`;

const expectText = async (page, text) => {
  await page.locator('#content').getByText(text, {exact:false}).filter({visible:true}).first().waitFor({state:'visible'});
};
async function go(page, view, title) {
  await page.evaluate(view => { location.hash = view; }, view);
  await page.locator('#content h1').getByText(title, {exact:true}).count().then(async n => {
    if (!n) await page.locator('#content h1').filter({hasText:title}).waitFor({state:'visible'});
  });
}
async function setup(browser, origin, prefix, edition, mobile, group="4731204/60002",gradeFixture=grades,connected=true) {
  const context = await browser.newContext({
    viewport: mobile ? {width:390,height:844} : {width:1280,height:900},
    timezoneId:'UTC', serviceWorkers:'block', reducedMotion:'reduce',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await context.route('https://**/*', r => r.fulfill({status:200,contentType:'application/javascript',body:''}));
  await context.route('**/vendor/firebase-*-compat.js?*',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
  await context.route('**/auth-client.js?*', r => r.fulfill({status:200,contentType:'application/javascript',body:mockAuthFor(group,gradeFixture,connected)}));
  await page.goto(origin + prefix + edition + '#home');
  await page.locator('#cloudLoading').waitFor({state:'detached'});
  assert.ok(await page.evaluate(async()=>{const fonts=await document.fonts.load('600 16px "Golos Text Variable"','Баллы 3/3');return fonts.length>0&&fonts.every(f=>f.status==='loaded')}));
  assert.ok(await page.evaluate(async()=>{const fonts=await document.fonts.load('700 18px "Manrope Variable"','Баллы 3/3');return fonts.length>0&&fonts.every(f=>f.status==='loaded')}));
  return {context,page,errors};
}

const screens = [
  ['home','В своём ритме.','Тестовая заметка'],
  ['finance','Финансы','Тестовый доход'],
  ['schedule','Календарь','Тестовая пара Политеха'],
  ['dreams','Мечты','Тестовая мечта'],
  ['goals','Цели','Тестовая цель'],
  ['deadlines','Дедлайны','Тестовый дедлайн бота'],
  ['grades','Мои оценки','Тестовый предмет'],
  ['account','Личный аккаунт','test@example.invalid'],
];
async function screensSnapshot(page) {
  const results = {};
  for (const [view,title,sample] of screens) {
    await go(page,view,title);
    await expectText(page,sample);
    results[view] = await page.locator('#content').innerHTML();
  }
  return results;
}
async function create(page, action, fields, after) {
  await page.locator(`#content [data-action="${action}"]`).click();
  const dialog = page.locator('#modal');
  await dialog.waitFor({state:'visible'});
  for (const [name,value] of Object.entries(fields)) {
    await dialog.locator(`[name="${name}"]`).fill(value);
  }
  if(after) await after(dialog);
  await dialog.locator('button[type="submit"]').click();
  await dialog.waitFor({state:'hidden'});
}
async function checkWrites(page, key, title) {
  await page.waitForFunction(([key,title]) => window.__writes.at(-1)?.[key]?.some(x => x.title===title),[key,title]);
}
async function interactions(page, edition) {
  await go(page,'finance','Финансы');
  assert.equal(await page.getByRole('button',{name:'Добавить доход',exact:true}).innerText(),'+');
  await create(page,'income-form',{title:'Новый доход',amount:'250'});
  await expectText(page,'Новый доход');
  await checkWrites(page,'transactions','Новый доход');
  await page.locator('#content [data-finance-tab="expense"]').click();
  assert.equal(await page.getByRole('button',{name:'Добавить расход',exact:true}).innerText(),'+');
  await create(page,'expense-form',{title:'Новый расход',amount:'50'});
  await checkWrites(page,'transactions','Новый расход');
  await go(page,'schedule','Календарь');
  await create(page,'event-form',{title:'Новое событие',time:'15:30',endTime:'16:00'});
  await checkWrites(page,'events','Новое событие');
  const personalAgenda=page.locator('.agenda-personal').filter({hasText:'Новое событие'});
  const uniAgenda=page.locator('.agenda-ruz').first();
  await personalAgenda.waitFor();
  assert.equal(await personalAgenda.locator('.agenda-time-start').innerText(),'15:30');
  const rowStyle=async row=>row.locator('.item-title').evaluate(el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.fontWeight]});
  assert.deepEqual(await rowStyle(personalAgenda),await rowStyle(uniAgenda));
  await go(page,'deadlines','Дедлайны');
  await create(page,'deadline-form',{title:'Новый дедлайн',date:future});
  await checkWrites(page,'deadlines','Новый дедлайн');
  await expectText(page,'Новый дедлайн');
  const manualDeadline=page.locator('.agenda-deadline').filter({hasText:'Новый дедлайн'});
  const botDeadline=page.locator('.agenda-deadline').filter({hasText:'Тестовый дедлайн бота'});
  assert.deepEqual(await rowStyle(manualDeadline),await rowStyle(botDeadline));
  await page.locator('#content [data-polytech-done="lms:100"]').click();
  await page.waitForFunction(() => Boolean(window.__writes.at(-1)?.polytechDone?.['lms:100']));
  const marked = await page.evaluate(() => window.__writes.at(-1).polytechDone['lms:100']);
  assert.equal(typeof marked, edition === 'personal/' ? 'number' : 'boolean');
  await go(page,'goals','Цели');
  assert.equal(await page.getByRole('button',{name:'Новая цель',exact:true}).innerText(),'+');
  await create(page,'goal-form',{title:'Новая цель'});
  await checkWrites(page,'goals','Новая цель');
  await go(page,'dreams','Мечты');
  assert.equal(await page.getByRole('button',{name:'Записать мечту',exact:true}).innerText(),'+');
  await create(page,'dream-form',{title:'Новая мечта'});
  await checkWrites(page,'dreams','Новая мечта');
  await go(page,'home','В своём ритме.');
  await create(page,'note-form',{title:'Новая заметка',note:'Текст заметки'});
  await checkWrites(page,'notes','Новая заметка');
}

async function gradeInteractions(page) {
  await go(page,'grades','Мои оценки');
  const record=page.locator('.recordbook-card');
  await record.waitFor();
  assert.equal(await record.locator('.recordbook-count').count(),0);
  assert.ok(await record.getByText('Отдельная дисциплина зачётки').isVisible());
  assert.equal(await record.locator('.recordbook-semester > summary').first().innerText(),'Семестр 1');
  const confirmed=page.locator('.grade-analysis-card').filter({hasText:'Тестовая аттестация Тестов Иван Иванович (1 курс)'});
  assert.ok(await confirmed.getByText('Итог: Зачёт',{exact:true}).isVisible());
  assert.equal(await confirmed.getByText('Из электронной зачётки').count(),0);
  assert.equal(await confirmed.getByText('Предварительный прогноз',{exact:false}).count(),0);

  await page.locator('.grade-summary h2').filter({hasText:'Успеваемость'}).waitFor();
  const summary=page.locator('.grade-summary');
  assert.equal(await summary.locator('.grade-overview-metric').filter({hasText:'Экзамены'}).locator('strong').innerText(),'1');
  assert.equal(await summary.locator('.grade-overview-metric').filter({hasText:'Диф. зачёты'}).locator('strong').innerText(),'2');
  assert.equal(await summary.locator('.grade-status-line.done-result strong').innerText(),'2');
  const fromSchedule=page.locator('.grade-analysis-card').filter({hasText:'Тестовая аттестация Тестов Иван Иванович (1 курс)'});
  await fromSchedule.getByText('Порог зачёта достигнут',{exact:true}).waitFor();
  const exam=page.locator('.grade-analysis-card').filter({hasText:'Тестовый экзамен'});
  await exam.getByText('До 5: 2,5',{exact:true}).waitFor();
  assert.equal(await page.locator('form[data-grade-config]').count(),0);
  const oct=page.locator('.grade-analysis-card').filter({hasText:'Основы цифровых технологий (тест)'});
  await oct.locator('summary').last().click();
  const form=oct.locator('form[data-grade-oct]');
  await form.locator('input[name="enabled"]').check();
  await form.locator('select[name="repository"]').selectOption('uploaded');
  await form.locator('input[name="mandatory"]').check();
  await form.locator('button[type="submit"]').click();
  await oct.getByText('77/100',{exact:false}).waitFor();
  await page.waitForFunction(()=>Object.values(window.__writes.at(-1)?.gradeAnalytics||{}).some(x=>x.oct?.repository==='uploaded'));
  const automated=page.locator('.grade-analysis-card').filter({hasText:'ОЦТ Авто (тест)'});
  assert.equal(await automated.locator('.grade-oct').evaluate(el=>el.open),false);
  await automated.locator('.grade-oct summary').click();
  await automated.getByText('77/100',{exact:false}).waitFor();
  const graphics=page.locator('.grade-analysis-card').filter({hasText:'Инженерная графика (тест)'});
  assert.equal(await graphics.locator('.grade-graphics').evaluate(el=>el.open),false);
  await graphics.locator('.grade-graphics summary').click();
  const graphicsForm=graphics.locator('form[data-grade-graphics]');
  await graphicsForm.locator('input[name="practice1"]').waitFor();
  assert.equal(await graphicsForm.locator('input[name="practice1"]').inputValue(),'90');
  await graphicsForm.locator('input[name="practice1"]').fill('100');
  await graphicsForm.locator('button[type="submit"]').click();
  await page.waitForFunction(()=>Object.values(window.__writes.at(-1)?.gradeAnalytics||{}).some(x=>x.graphics?.overrides?.practice1===100));
  await graphicsForm.getByRole('button',{name:'Вернуть оценки СДО'}).click();
  assert.equal(await graphicsForm.locator('input[name="practice1"]').inputValue(),'90');
  assert.equal(await page.getByText('Исходные оценки СДО',{exact:true}).count(),0);
  const weighted=page.locator('.grade-analysis-card').filter({hasText:'Тестовый курс с формулой'});
  await weighted.getByText('Формула СДО · 86/100',{exact:true}).click();
  const weightedForm=weighted.locator('form[data-grade-weighted]');
  assert.equal(await weightedForm.locator('input[name="term0"]').inputValue(),'80');
  await weightedForm.locator('input[name="term0"]').fill('100');
  await weightedForm.locator('button[type="submit"]').click();
  await weighted.getByText('Формула СДО · 94/100',{exact:true}).waitFor();
  await weightedForm.getByRole('button',{name:'Сбросить',exact:true}).click();
  await weighted.getByText('Формула СДО · 86/100',{exact:true}).waitFor();
  const legacy=page.locator('.grade-analysis-card').filter({hasText:'Тестовый предмет'});
  assert.equal(await legacy.getByText('Данные СДО',{exact:true}).count(),0);
  assert.equal(await page.locator('.grade-summary a, .grade-analysis-list a').count(),0);
  assert.equal(await legacy.getByText('Расчёт оценки',{exact:true}).count(),0);
  const journal=page.locator('.grade-analysis-card').filter({hasText:'Тестовый журнал'});
  await journal.locator('.grade-analysis-value').getByText('14/20',{exact:true}).waitFor();
  assert.ok(await journal.locator('.grade-analysis-value').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)<=23));
  assert.equal(await journal.getByText('Баллы журнала',{exact:true}).count(),0);
  assert.equal(await journal.getByText('Расчёт оценки',{exact:true}).count(),0);
  assert.equal(await journal.getByRole('progressbar').getAttribute('aria-valuemax'),'20');
  await journal.getByText('Оценки за работы · 2',{exact:true}).click();
  await journal.locator('.grade-item-list').getByText('Проверочная 1',{exact:true}).waitFor();
  await journal.locator('.grade-item-list').getByText('-/10',{exact:true}).waitFor();
  const score=journal.locator('.grade-item-score').getByText('14/20',{exact:true});
  await score.waitFor();
  assert.ok(await score.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=15));
  const scoreStyle=await score.evaluate(el=>{const c=getComputedStyle(el);return [c.fontSize,c.color,c.fontWeight,c.fontFamily]});
  assert.deepEqual(scoreStyle,await journal.locator('.grade-item-score.empty-score').first().evaluate(el=>{const c=getComputedStyle(el);return [c.fontSize,c.color,c.fontWeight,c.fontFamily]}));
  assert.equal(await score.evaluate(el=>getComputedStyle(el).textAlign),'right');
  const noGrade=page.locator('.grade-analysis-card').filter({hasText:'Тестовый курс без баллов'});
  await noGrade.waitFor();
  assert.equal(await noGrade.getByText('Нет итогового балла',{exact:true}).count(),0);

  const autoForecast=page.locator('.grade-analysis-card').filter({hasText:'Тестовый авто прогноз'});
  await autoForecast.getByText('Предварительный прогноз: Оценка 4',{exact:true}).waitFor();
  assert.equal(await autoForecast.getByText('Если баллы журнала совпадают с итоговой шкалой ПСРО.',{exact:true}).count(),0);
  assert.equal(await autoForecast.getByText('Расчёт оценки',{exact:true}).count(),0);
  assert.equal(await page.locator('.grade-management').count(),0);
  const works=journal.locator('.grade-works');
  if(!await works.evaluate(el=>el.open))await works.locator(':scope > summary').click();
  assert.equal(await works.locator('[data-grade-drag], [data-grade-eye]').count(),0);
  assert.equal(await works.locator('.grade-work-note').count(),0);
  assert.equal(await works.locator('.grade-item-title').first().innerText(),'Проверочная 1');
  assert.equal(await works.locator('.grade-item-row').count(),2);
  await autoForecast.locator('.grade-works > summary').click();
  await autoForecast.locator('.grade-item-list').getByText('Другая работа',{exact:true}).waitFor();
  // The order is retained, but dragging controls are no longer exposed.
  assert.equal(await page.locator('.grade-subject-controls [data-grade-drag]').count(),0);
  assert.equal(await page.locator('.grade-subject-controls [data-grade-eye]').count(),grades.LMS.length);
  await noGrade.locator('.grade-subject-controls [data-grade-eye="hide"]').click();
  assert.equal(await noGrade.count(),0);
  assert.equal(await page.locator('.grades-table').getByText('Тестовый курс без баллов',{exact:true}).count(),0);
  await page.waitForFunction(()=>window.__writes.at(-1)?.gradeLayout?.hidden?.length===1);
  await page.reload();
  await page.locator('#cloudLoading').waitFor({state:'detached'});
  await go(page,'grades','Мои оценки');
  assert.equal(await noGrade.count(),0);
  const hiddenCourses=page.locator('.grade-hidden-list[data-hidden-kind="course"]');
  assert.ok(await hiddenCourses.evaluate(el=>el.previousElementSibling.matches('.grade-analysis-list')));
  await hiddenCourses.locator('summary').click();
  await hiddenCourses.getByRole('button',{name:'Показать: Тестовый курс без баллов'}).click();
  await noGrade.waitFor();
  await page.waitForFunction(()=>window.__writes.at(-1)?.gradeLayout?.hidden?.length===0);
  await go(page,'schedule','Календарь');
  assert.ok(await page.locator('#content .entry-head .eyebrow').first().evaluate(el=>getComputedStyle(el).fontFamily.includes('Golos Text Variable')));
  assert.ok(await page.locator('#content h1').evaluate(el=>getComputedStyle(el).fontFamily.includes('Manrope Variable')));
  const meta=page.locator('[data-ruz-details] .item-meta').first();
  await meta.waitFor();
  assert.ok(await meta.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=12));
  await go(page,'account','Личный аккаунт');
  const accountCards=page.locator('.account-stack > .card');
  await page.locator('.account-stack .notification-settings').waitFor();
  const widths=await accountCards.evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));
  assert.ok(widths.length>=3&&widths.every(width=>Math.abs(width-widths[0])<1));
  assert.ok(await page.locator('.account-stack .notification-settings').evaluate(el=>el.getBoundingClientRect().top-el.previousElementSibling.getBoundingClientRect().bottom>=10));
  await page.evaluate(async id=>{
    const cache=await caches.open('absurd-push-history:'+id);
    await cache.put(new URL('test-grade-notification',location.href),new Response(JSON.stringify({body:'Новый результат',kind:'grades',receivedAt:2})));
    await cache.put(new URL('test-deadline-notification',location.href),new Response(JSON.stringify({body:'Тестовый дедлайн',receivedAt:1})));
  },uid);
  await go(page,'notifications','Уведомления');
  await page.locator('#pushHistory a[href="#grades"]').getByText('Оценки Absurd').waitFor();
  await page.locator('#pushHistory a[href="#deadlines"]').getByText('Дедлайны Absurd').waitFor();


}
// Test the real auth-client bootstrap with an isolated, synthetic Firebase session.
// No access to actual account credentials, Firebase, or Moodle is performed.
async function coldStart(browser,origin,prefix,edition,expectedLazy,returning=false){
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
  if(returning)await context.addInitScript(({uid,fixture,botUid,rows,lessons,grades})=>{
    localStorage.setItem('absurd-offline-account',JSON.stringify({uid,email:'test@example.invalid'}));
    localStorage.setItem('absurd-cloud-cache:'+uid,JSON.stringify(fixture));
    localStorage.setItem('absurd-polytech-link:'+uid,JSON.stringify(botUid));
    localStorage.setItem('absurd-polytech-data:'+uid,JSON.stringify({botUid,savedAt:1,snapshot:JSON.stringify([...rows,{key:'$ruz-schedule',kind:'ruz-schedule',groupName:'4731204/60002',weeks:{current:lessons}},{key:'$sdo-grades',portals:grades}])}));
    window.__returningFixture=true;
  },{uid,fixture,botUid,rows,lessons,grades});
  let firestoreRequests=0;
  const start=Date.now();
  const mockSdk=`(()=>{
    const authState={ currentUser:null,onAuthStateChanged(cb){
      window.__verifyFixture=()=>{authState.currentUser={uid:'${uid}',email:'test@example.invalid',emailVerified:true};cb(authState.currentUser);};
      if(window.__returningFixture)setTimeout(window.__verifyFixture,1100);else queueMicrotask(()=>cb(null));
    }};
    const auth=()=>authState;auth.GoogleAuthProvider=class{setCustomParameters(){}};
    window.firebase={SDK_VERSION:'13.3.0',initializeApp(){},auth};
    window.__fixtureFirestore=()=>{ firebase.firestore=()=>({collection(name){return {doc(id){
      const value=name==='absurdState'?{snapshot:JSON.stringify(${JSON.stringify(fixture)})}:undefined;
      return {id,get:async()=>({exists:!!value,data:()=>value}),onSnapshot(opts,cb){queueMicrotask(()=>cb({exists:false,metadata:{fromCache:false,hasPendingWrites:false},data:()=>undefined}));return ()=>{};}};
    }}}});};
  })();`;
  await context.route('https://**/*',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
  await context.route('**/vendor/firebase-*-compat.js?*',async r=>{
    const url=r.request().url();
    let body='';
    if(url.includes('firebase-app-compat.js'))body=mockSdk;
    if(url.includes('firebase-firestore-compat.js')){
      firestoreRequests++;
      await new Promise(resolve=>setTimeout(resolve,returning&&expectedLazy?4000:2200));
      body='window.__fixtureFirestore();';
    }
    await r.fulfill({status:200,contentType:'application/javascript',body});
  });
  try{
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+prefix+edition);
    if(returning){
      await expectText(page,'Тестовая заметка');
      const elapsed=Date.now()-start;
      assert.equal(firestoreRequests,1);
      assert.equal(await page.evaluate(()=>window.absurdAuthenticated),true);
      if(expectedLazy){
        assert.equal(await page.evaluate(()=>window.absurdDataRestoring),true);
        assert.ok(elapsed<2100,'cached view must not wait for data SDK: '+elapsed);
        await page.locator('#offlineNotice').getByText('Подключаюсь',{exact:false}).waitFor();
        await go(page,'grades','Мои оценки');
        await expectText(page,'Тестовый предмет');
        assert.equal(await page.locator('[data-grade-eye]').first().isDisabled(),true);
        await page.waitForFunction(()=>window.absurdDataRestoring===false);
        await page.locator('#offlineNotice').waitFor({state:'hidden'});
      }
      assert.deepEqual(errors,[]);
      console.log('cold restored session:',edition||'root',elapsed+'ms; exactly one data SDK request');
      return elapsed;
    }
    await page.locator('#authScreen').waitFor({state:'visible'});
    const elapsed=Date.now()-start;
    assert.equal(firestoreRequests,expectedLazy?0:1);
    if(expectedLazy){
      assert.ok(elapsed<2000,'cold login screen took '+elapsed+'ms');
      assert.equal(await page.evaluate(()=>window.absurdAuthenticated),false);
      await page.evaluate(()=>{window.__verifyFixture();});
      await page.waitForFunction(()=>window.absurdAuthRestoring===true);
      assert.equal(await page.evaluate(()=>window.absurdAuthenticated),false);
      await expectText(page,'Тестовая заметка');
      assert.equal(await page.evaluate(()=>window.absurdAuthenticated),true);
      assert.equal(firestoreRequests,1);
    }
    assert.deepEqual(errors,[]);
    console.log('cold login:',edition||'root',elapsed+'ms; Firestore transfers before login:',expectedLazy?0:1);
    return elapsed;
  }finally{await context.close()}
}

async function offline(browser,origin) {
  const context = await browser.newContext({timezoneId:'UTC'});
  await context.route('https://**/*',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
  try {
    let page;
    const pages = [];
    const errors=[];
    // Install both scopes online without a real account and seed only fictional offline data.
    for (const edition of ['', 'personal/']) {
      page = await context.newPage();
      pages.push(page);
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(origin+'/absurd/'+edition+'#finance');
      const workerUrl = origin+'/absurd/'+edition+'offline-worker.js?v='+version;
      // Wait for the matching controller, not merely the parent scope or an in-flight installation.
      await page.waitForFunction(expected => navigator.serviceWorker.controller?.scriptURL === expected,
        workerUrl,{timeout:20000});
      const active = await page.evaluate(async()=> (await navigator.serviceWorker.getRegistration())?.active?.scriptURL);
      assert.equal(active,workerUrl);
    }
    const cacheKeys=await page.evaluate(()=>caches.keys());
    assert.ok(cacheKeys.includes('absurd-shell:'+origin+'/absurd/:v'+version));
    assert.ok(cacheKeys.includes('absurd-shell:'+origin+'/absurd/personal/:v'+version));
    for(const edition of ['', 'personal/']) {
      const scope=origin+'/absurd/'+edition;
      const paths=await page.evaluate(async key=>{
        const cache=await caches.open(key);return (await cache.keys()).map(req=>req.url);
      },'absurd-shell:'+scope+':v'+version);
      for(const asset of ['', 'app.css?v='+version, 'app.js?v='+version, 'auth-client.js?v=session-restore-7',...['app','app-check','auth'].map(x=>'vendor/firebase-'+x+'-compat.js?v=13.3.0'),'fonts/golos-text-cyrillic-wght-normal.woff2','fonts/golos-text-latin-wght-normal.woff2','fonts/manrope-cyrillic-wght-normal.woff2','fonts/manrope-latin-wght-normal.woff2'])
        assert.ok(paths.includes(scope+asset),scope+asset);
    }
    navigationDelay=4500;
    for (const [i, edition] of ['', 'personal/'].entries()) {
      const target=pages[i];
      const begin=Date.now();
      await target.reload({waitUntil:'domcontentloaded'});
      const elapsed=Date.now()-begin;
      assert.ok(elapsed>=150&&elapsed<1100,'slow navigation took '+elapsed+'ms');
      assert.equal(await target.evaluate(()=>document.documentElement.hasAttribute('data-offline-shell')),false);
      assert.ok(await target.evaluate(()=>window.firebase?.SDK_VERSION==='13.3.0'));
      console.log('fast cached shell:',edition||'root',elapsed+'ms; simulated origin 4500ms');
    }
    navigationDelay=0;
    for(const p of pages)await p.waitForFunction(()=>window.absurdAuthChecked===true);
    await page.evaluate(({uid,fixture,botUid,rows,lessons,grades})=>{
      const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
      write('absurd-offline-account',{uid,email:'test@example.invalid'});
      write('absurd-cloud-cache:'+uid,fixture);
      write('absurd-cloud-cache:'+uid+':time',1);
      write('absurd-polytech-link:'+uid,botUid);
      write('absurd-polytech-data:'+uid,{botUid,savedAt:1,snapshot:JSON.stringify([
        ...rows,{key:'$ruz-schedule',kind:'ruz-schedule',groupName:'4731204/60002',weeks:{test:lessons}},
        {key:'$sdo-grades',portals:Object.fromEntries(Object.entries(grades).filter(([k])=>k!=='$recordbook')),recordbook:grades.$recordbook}
      ])});
    },{uid,fixture,botUid,rows,lessons,grades});
    // Keep the two installed scopes open, then disconnect the origin itself.
    networkDown = true;
    for (const [i, edition] of ['', 'personal/'].entries()) {
      page = pages[i];
      await page.reload();
      await page.locator('#cloudLoading').waitFor({state:'detached'});
      assert.equal(await page.evaluate(()=>window.absurdOfflineSession),true);
      assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-offline-shell')),true);
      assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(245, 245, 242)');
      await expectText(page,'Тестовый доход');
      assert.ok(await page.evaluate(async()=>{const fonts=await document.fonts.load('600 16px "Golos Text Variable"','Баллы 3/3');return fonts.length>0&&fonts.every(f=>f.status==='loaded')}));
  assert.ok(await page.evaluate(async()=>{const fonts=await document.fonts.load('700 18px "Manrope Variable"','Баллы 3/3');return fonts.length>0&&fonts.every(f=>f.status==='loaded')}));
      await go(page,'grades','Мои оценки');
      await expectText(page,'Тестовый предмет');
      assert.equal(await page.locator('.grade-graphics').count(),1);
      assert.equal(await page.locator('.grade-oct').count(),2);
      await go(page,'schedule','Календарь');
      await expectText(page,'Тестовая пара Политеха');
      assert.ok(await page.locator('#offlineNotice').isVisible());
      // No mutations while offline.
      await page.locator('#content [data-action="event-form"]').click();
      assert.equal(await page.locator('#modal').isVisible(),false);
      assert.ok(await page.locator('#cloudToast').isVisible());
      console.log('offline:',edition||'root','cached shell, styles, scripts, grades and calendar');
    }
    networkDown = false;
    await context.setOffline(true);
    for (const [i, edition] of ['', 'personal/'].entries()) {
      const page = pages[i];
      await page.reload();
      await page.locator('#cloudLoading').waitFor({state:'detached'});
      assert.equal(await page.evaluate(()=>window.absurdOfflineSession),true);
      await expectText(page,'Тестовая пара Политеха');
      console.log('offline connection disabled:',edition||'root');
    }
    // The live SDK intentionally cannot load Google's reCAPTCHA on this isolated fixture.
    // No real Firebase or CAPTCHA interaction is performed.
    assert.deepEqual(errors.filter(error=>error!=='no recaptcha'),[]);
  } finally {
    networkDown = false;
    navigationDelay = 0;
    await context.close();
  }
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({
    headless:true, ...(process.env.CHROMIUM_PATH && {executablePath:process.env.CHROMIUM_PATH}),
    args:['--no-sandbox'],
  });
  try {
    for(const edition of ['', 'personal/']) {
      for(const mobile of [false,true]) {
        const current=await setup(browser,origin,'/absurd/',edition,mobile);
        try {
          const snapshot=await screensSnapshot(current.page);
          if(baseline) {
            const before=await setup(browser,origin,'/baseline/',edition,mobile);
            try {
              assert.deepEqual(snapshot,await screensSnapshot(before.page));
              assert.deepEqual(before.errors,[]);
            } finally {await before.context.close();}
          }
          await interactions(current.page,edition);
          await gradeInteractions(current.page);
          assert.deepEqual(current.errors,[]);
          console.log(edition||'root',mobile?'mobile':'desktop','all eight screens and CRUD passed');
        } finally {await current.context.close();}
      }
    }
    for(const edition of ['', 'personal/']){
      for(const group of ['test-second-group','']){
        const other=await setup(browser,origin,'/absurd/',edition,false,group);
        try{
          await go(other.page,'grades','Мои оценки');
          await expectText(other.page,'Инженерная графика (тест)');
          await expectText(other.page,'Основы цифровых технологий (тест)');
          assert.equal(await other.page.locator('.grade-graphics,.grade-oct').count(),0);
          assert.equal(await other.page.locator('.grade-weighted').count(),1);
          assert.equal(await other.page.locator('form[data-grade-config]').count(),0);
          assert.deepEqual(other.errors,[]);
        }finally{await other.context.close()}
      }
      console.log('special calculator isolation:',edition||'root','other and unknown linked groups');
    }
    for(const edition of ['', 'personal/']){
      const elapsed=await coldStart(browser,origin,'/absurd/',edition,true);
      const restored=await coldStart(browser,origin,'/absurd/',edition,true,true);
      if(baseline){
        const before=await coldStart(browser,origin,'/baseline/',edition,false);
        assert.ok(before-elapsed>1200,'cold startup did not improve enough');
        const restoredBefore=await coldStart(browser,origin,'/baseline/',edition,false,true);
        assert.ok(restoredBefore-restored>500,'cold returning session did not overlap auth and data');
      }
    }
    for(const edition of ['', 'personal/']){
      const planFixture={...grades,$recordbook:{...grades.$recordbook,plan:{workStatus:'ok',programStatus:'ok',work:{"1":[
        {subject:'Тестовый экзамен',semesters:[1],assessmentKind:'exam',control:'Экзамен',hours:108},
        {subject:'Новый предмет из плана',semesters:[1],assessmentKind:'pass',control:'Зачёт',hours:36},
        {subject:'Невыбранный вариант',semesters:[1],assessmentKind:'pass',control:'Зачёт',group:'Выбор'}
      ],"2":[{subject:'Предмет будущего семестра',semesters:[2],assessmentKind:'exam',hours:72}]},program:[]}}};
      const trial=await setup(browser,origin,'/absurd/',edition,true,'4731204/60002',planFixture);
      try{
        await go(trial.page,'grades','Мои оценки');
        const added=trial.page.locator('.grade-analysis-card').filter({hasText:'Новый предмет из плана'});
        await added.waitFor();
        assert.ok(await added.getByText('По учебному плану · зачёт · 36 ч',{exact:false}).isVisible());
        assert.equal(await trial.page.locator('.grade-analysis-card').filter({hasText:'Невыбранный вариант'}).count(),0);
        assert.equal(await trial.page.locator('.grade-analysis-card').filter({hasText:'Предмет будущего семестра'}).count(),0);
        await trial.page.locator('.study-plan-card > summary').click();
        await trial.page.locator('.study-plan-card').getByText('Невыбранный вариант').waitFor();
        assert.deepEqual(trial.errors,[]);
        console.log('study plan:',edition||'root','mandatory missing course and unselected elective checked');
      }finally{await trial.context.close()}
    }
    for(const consent of [false,true]){
      const trial=await setup(browser,origin,'/absurd/','personal/',true,'fixture-group',grades,false);
      try{
        await go(trial.page,'account','Личный аккаунт');
        const form=trial.page.locator('#polytechCentralForm');
        await form.waitFor();
        const check=form.locator('input[name="portalConsent"]');
        assert.equal(await check.isChecked(),false);
        await form.locator('input[name="username"]').fill('synthetic-user');
        await form.locator('input[name="password"]').fill('synthetic-password');
        await form.locator('input[name="groupName"]').fill('fixture-group');
        if(consent)await check.check();
        await form.locator('button[type="submit"]').click();
        await trial.page.waitForFunction(()=>Boolean(window.__connectedFixture));
        assert.deepEqual(await trial.page.evaluate(()=>window.__connectedFixture),{groupName:'fixture-group',portalConsent:consent});
        assert.deepEqual(trial.errors,[]);
        console.log('new account:',consent?'portal opt-in':'Moodle-only');
      }finally{await trial.context.close()}
    }
    await offline(browser,origin);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
