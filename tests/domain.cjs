const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
process.env.TZ='UTC';
const RealDate=Date;
class FrozenDate extends RealDate {
  constructor(...args){super(...(args.length?args:['2026-12-14T12:00:00Z']));}
  static now(){return Date.parse('2026-12-14T12:00:00Z');}
}
const test = (name,files,setup,expression,expected) => {
  const source=files.map(read).join('\n');
  const actual=vm.runInNewContext(setup+'\n'+source+'\n'+expression,{Date:FrozenDate});
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),expected,name);
  console.log('PASS',name);
};
const common='src/app/common/';
const today="const todayISO=()=> '2026-12-14';";
test('finance recurring totals',[common+'finance/calculations.js'],today+`
const data={transactions:[
{type:'income', amount:1000, date:'2026-12-14', repeat:{frequency:'none'}},
{type:'expense',amount:100,date:'2026-12-01',repeat:{frequency:'weekly',weekday:1}},
{type:'saving',amount:250,date:'2026-11-10',repeat:{frequency:'monthly',monthDay:10}},
{type:'income',amount:100,date:'2026-11-01',repeat:{frequency:'none'}}
]};
`,'sums()',{income:1000,expense:400,saving:250,out:650,balance:350});
test('calendar date rollover and Moscow schedule time',[common+'calendar/model.js'],today,
'([calendarDateAfter("2026-12-31",1), eventTimePassed({date:"2026-12-14",time:"13:00",endTime:"14:00",fromRuz:true}),eventTimePassed({date:"2026-12-14",time:"13:00",endTime:"14:00"})])',
['2027-01-01',true,false]);
const ics='BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART;VALUE=DATE:20261225\r\nSUMMARY:Дело\\, важное\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:2\r\nDTSTART:20261214T100000\r\nDTEND:20261214T110000\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE\r\nSUMMARY:Пара\r\nEND:VEVENT\r\nEND:VCALENDAR';
test('ICS import all-day and recurring events',[common+'calendar/ics.js'],today,
`parseIcs(${JSON.stringify(ics)})`,[
{title:'Дело, важное',date:'2026-12-25',time:'',note:'',icalUID:'1'},
{title:'Пара',time:'10:00',endTime:'11:00',endDayOffset:0,note:'',repeatDays:['1','3'],startDate:'2026-12-14',enabled:true,icalUID:'2'}
]);
test('deadline status',[common+'deadlines/status.js'],today,
'[{date:"2026-12-13"},{date:"2026-12-14"},{date:"2026-12-15"},{date:"2026-12-13",done:true}].map(x=>deadlineStatus(x))',
['Просрочено','Сегодня','','Готово']);
test('personal deadline reopens after newer SDO pending snapshot',
['src/app/personal/polytech/deadline-state.js'],
'const data={polytechDone:{a:100,b:100,c:100}};const polytechRows=[{key:"a",pendingCheckedAt:101},{key:"b",pendingCheckedAt:99},{key:"c",completed:true,pendingCheckedAt:101}];',
'botDeadlines().map(({done,reopened})=>({done,reopened}))',
[{done:false,reopened:true},{done:true,reopened:false},{done:true,reopened:false}]);
test('public deadline retains existing manual completion',
['src/app/root/polytech/deadline-state.js'],
'const data={polytechDone:{a:true}};const polytechRows=[{key:"a"},{key:"b"},{key:"c",completed:true}];',
'botDeadlines().map(x=>x.done)',[true,false,true]);

test('unverified Moodle total is not PSRO',[common+'grades/model.js'],'',
'gradeProjection({grade:"87",total:{score:87,min:0,max:100}}).points',null);
test('confirmed PSRO gap to 5',[common+'grades/model.js'],'',
'gradeProjection({psro:87.5,assessment:"graded"},{extra:3})',
{points:87.5,source:"psro",journal:null,assessment:"graded",target:90,gap:2.5,current:4,projected:90.5,projectedGrade:5});
test('ungraded credit targets 61',[common+'grades/model.js'],'',
'gradeProjection({psro:60,assessment:"pass"},{extra:1}).projectedGrade',"Зачтено");
test('legacy numeric grade 5 not assumed to be points',[common+'grades/model.js'],'',
'gradeProjection({grade:"5"}).points',null);
test('manual source confirmation and decimal grade thresholds',[common+'grades/model.js'],'',
'gradeProjection({grade:"88,5"},{assessment:"graded",basis:"confirmed-total"}).gap',1.5);
test('weighted credit: repository multiplier and interpretation',[common+'grades/model.js'],'',
'weightedCreditProjection({test1:80,test2:70,other:50,repository:"uploaded"})',
{base:70,relative:77,absolute:80,min:77,max:80,enough:true,ambiguous:false,gap:0});
test('weighted credit ambiguity near threshold',[common+'grades/model.js'],'',
'weightedCreditProjection({test1:52,test2:52,other:52,repository:"uploaded"}).ambiguous',true);
test('weighted credit does not fill missing components',[common+'grades/model.js'],'',
'weightedCreditProjection({test1:80,other:50,repository:"uploaded"})',null);

test('assessment inferred from explicitly named RUZ exam',[common+'grades/model.js'],'',
'gradeAssessmentFromSchedule("Биологические системы Зернов Никита (1 курс)",[{title:"Биологические системы",type:"Экзамен"},{title:"Биологические системы",type:"Консультация"}])','graded');
test('ordinary credit and conflicting timetable form',[common+'grades/model.js'],'',
'[gradeAssessmentFromSchedule("История",[{title:"История",type:"Зачёт"}]),gradeAssessmentFromSchedule("История",[{title:"История",type:"Зачёт"},{title:"История",type:"Экзамен"}])]', ['pass',null]);
test('regular lesson and different subject cannot determine attendance form',[common+'grades/model.js'],'',
'gradeAssessmentFromSchedule("Биология",[{title:"Биология",type:"Практика"},{title:"Химия",type:"Экзамен"}])',null);
test('different discipline suffix not confused with assessment',[common+'grades/model.js'],'',
'gradeAssessmentFromSchedule("История медицины",[{title:"История",type:"Экзамен"}])',null);

test('actual journal range shown without assuming 100 point total',[common+'grades/model.js'],'',
'[gradeBookRange({total:{score:14,min:0,max:20}}),gradeBookTotal({total:{score:14,min:0,max:20}}),gradeProjection({grade:"14",total:{score:14,min:0,max:20}}).points]',
[{score:14,min:0,max:20},null,null]);
test('subject ordering, hidden subjects, new subjects and restoration',[common+'grades/model.js'],'const rows=[{key:"a",subject:"А"},{key:"b",subject:"Б"},{key:"c",subject:"В"}];',
'(()=>{let pref=gradeLayoutChange(rows,{},"b","up");pref=gradeLayoutChange(rows,pref,"a","hide");const hidden=gradeVisibleRows(rows,pref).map(r=>r.key);const fresh=gradeVisibleRows([...rows,{key:"d",subject:"Г"}],pref).map(r=>r.key);pref=gradeLayoutChange(rows,pref,"a","show");return {hidden,fresh,restored:gradeVisibleRows(rows,pref).map(r=>r.key)}})()',
{hidden:["b","c"],fresh:["b","c","d"],restored:["b","a","c"]});
test('automatic conditional forecast only on a known 100-point scale',[common+'grades/model.js'],'',
'[gradeJournalForecast({subject:"Химия",assessment:"graded",total:{score:82,min:0,max:100}}),gradeJournalForecast({subject:"Химия",assessment:"graded",total:{score:14,min:0,max:18}}),gradeJournalForecast({subject:"ОЦТ",assessment:"pass",total:{score:70,min:0,max:100}})]',
[{points:82,assessment:"graded",current:4,projected:null,projectedGrade:null},null,null]);
test('manual correction overrides detected assessment and source',[common+'grades/model.js'],'',
'gradeProjection({assessment:"pass",psro:78},{basis:"manual",manualPoints:91,assessment:"graded"}).current',5);
test('drag arbitrary work and subject positions preserves hidden entries',[common+'grades/model.js'],'const rows=[{key:"a"},{key:"b"},{key:"c"},{key:"d"}];',
'gradeLayoutMove(rows,{hidden:["b"]},"a","d",true)',{order:["b","c","d","a"],hidden:["b"]});
test('exact exam and differential credit types from schedule',[common+'grades/model.js'],'',
'[gradeAssessmentKindFromSchedule("Химия",[{title:"Химия",type:"Экзамен"}]),gradeAssessmentKindFromSchedule("История",[{title:"История",type:"Дифференцированный зачёт"}])]', ['exam','diff']);
test('summary counts actual final marks separately from tentative projections',[common+'grades/model.js'],'const entries=[{row:{assessment:"pass",finalResult:"pass"},rules:{}},{row:{assessment:"graded",assessmentKind:"exam",total:{score:91,min:0,max:100}},rules:{}},{row:{assessment:"graded",assessmentKind:"diff",finalResult:"4"},rules:{}},{row:{grade:"5"},rules:{}}];',
'gradeSummaryStats(entries)',{total:4,pass:1,exam:1,diff:1,unknown:1,done:2,failed:0,pending:2,marks:{'5':0,'4':1,'3':0,'2':0,pass:1,fail:0},forecast:{'5':1,'4':0,'3':0,'2':0,pass:0,fail:0},forecastCount:1});
test('engineering graphics weighted model and incomplete inputs',[common+'grades/model.js'],'const v={practice1:90,practice2:90,practice3:90,practice4:80,practice5:80,practice6:80,olympiad:100,attendance:100,control:100};',
'[graphicsWeightedProjection(v),graphicsWeightedProjection({...v,practice4:null})]',[87.81,null]);
test('engineering graphics automatic sources and manual corrections',[common+'grades/model.js'],'const row={subject:"Инженерная графика",items:[{title:"Для сдачи работ к практике 1",grade:"80",score:80,min:0,max:100},{title:"Задание 6",grade:"95",score:95,min:0,max:100},{title:"Посещаемость",grade:"50",score:50,min:0,max:50}]};',
'[graphicsSourceValues(row),graphicsInput(row,{graphics:{overrides:{practice1:92}}}).values.practice1]',[{practice1:80,practice6:95},92]);
test('source-driven weighting, corrections and unknown-score range',[common+'grades/model.js'],'const row={assessment:"graded",weightedRule:{source:"course-rule",terms:[{title:"A",weight:40,percent:80},{title:"B",weight:60,percent:null}]}};',
'(()=>{const a=courseWeightedProjection(row);const b=courseWeightedProjection(row,{weights:{overrides:{"term:B":90}}});return [a.points,a.lower,a.upper,b.points,b.current]})()',[null,32,92,86,4]);
test('reject incomplete generic weights',[common+'grades/model.js'],'',
'courseWeightTerms({weightedRule:{source:"gradebook",terms:[{title:"A",weight:40,percent:80},{title:"B",weight:40,percent:90}]}})',null);
for (const edition of ['', 'personal/']) {
  const html=read(edition+'index.html');
  const version=html.match(/name="absurd-shell-version" content="(\d+)"/)[1];
  const worker=read(edition+'offline-worker.js');
  const app=read(edition+'app.js');
  assert.ok(html.includes(`./app.css?v=${version}`));
  assert.ok(html.includes(`./app.js?v=${version}`));
  for(const asset of [`app.css?v=${version}`,`app.js?v=${version}`,'auth-client.js?v=session-restore-7']) {
    assert.ok(worker.includes(asset));
    assert.ok(fs.existsSync(path.join(root,edition,asset.split('?')[0])));
  }
  assert.ok(!html.includes('www.gstatic.com/firebasejs/'));
  for(const lib of ['app','app-check','auth']){
    const asset='vendor/firebase-'+lib+'-compat.js?v=13.3.0';
    assert.ok(html.includes('defer src="./'+asset+'"'));
    assert.ok(worker.includes(asset));
    assert.ok(fs.existsSync(path.join(root,edition,asset.split('?')[0])));
  }
  assert.ok(!html.includes('defer src="./vendor/firebase-firestore-compat.js'));
  assert.ok(read(edition+'auth-client.js').includes("script.src = './vendor/firebase-firestore-compat.js?v=13.3.0'"));
  assert.ok(worker.includes('firestoreAsset'));
  assert.ok(app.includes(`offline-worker.js?v=${version}`));
  assert.ok(worker.includes('key.startsWith(cachePrefix) && key !== CACHE'));
  for (const filename of ['app.js','auth-client.js','offline-worker.js']) {
    execFileSync(process.execPath,['--check',path.join(root,edition,filename)],{stdio:'inherit'});
  }
  console.log('PASS generated asset and worker consistency:',edition||'root');
}

test('special calculators require the main linked group',[common+'grades/model.js'],'',
'[specialGradeCalculatorsForGroup("4731204/60002"),specialGradeCalculatorsForGroup("test-second-group"),specialGradeCalculatorsForGroup(""),specialGradeCalculatorsForGroup(null)]',[true,false,false,false]);
test('graphics fallback forecast excluded without main scope',[common+'grades/model.js'],'const row={subject:"Инженерная графика",assessment:"graded"};',
'(()=>{const rules={graphics:{overrides:Object.fromEntries(graphicsFields.map(([k])=>[k,90]))}};return [graphicsForecast(row,rules),graphicsForecast({...row,specialCalculators:true},rules)?.current]})()',[null,4]);

test('record book confirms exact current term only',[common+'grades/model.js'],'const rows=[{subject:"Тест",assessmentKind:"pass"},{subject:"Другой",assessmentKind:"exam"}];const book={rows:[{subject:"Тест",semester:1,assessmentKind:"pass",finalResult:"pass",date:"2026-12-23"},{subject:"Другой",semester:1,assessmentKind:"exam",finalResult:"5",date:"2025-12-23"}]};',
'attachRecordbookResults(rows,book,"2026-12-23").map(r=>gradeFinalResult(r,{finalResult:"4"}))',[{value:"pass",source:"recordbook"},{value:"4",source:"manual"}]);
test('record book does not guess among duplicate courses or conflicts',[common+'grades/model.js'],'const row={subject:"Тест",assessmentKind:"exam"};const book={rows:[{subject:"Тест",semester:1,assessmentKind:"exam",finalResult:"5",date:"2026-12-23"}]};',
'attachRecordbookResults([row,row],book,"2026-12-23").map(r=>gradeFinalResult(r))',[null,null]);

test('undated result matches annotated Moodle name using dated current-semester evidence',[common+'grades/model.js'],'const rows=[{subject:"Учебная история Тестов Иван Иванович (1 курс)",assessmentKind:"pass"},{subject:"Учебная история медицины",assessmentKind:"pass"}];const book={rows:[{subject:"Учебная история",semester:1,assessmentKind:"pass",finalResult:"pass",date:""},{subject:"Другой предмет",semester:1,assessmentKind:"exam",finalResult:"5",date:"2026-12-18"}]};',
'attachRecordbookResults(rows,book,"2026-12-23").map(r=>gradeFinalResult(r))',[{value:"pass",source:"recordbook"},null]);
test('undated prior or ambiguous semester does not override',[common+'grades/model.js'],'const row={subject:"Учебная история",assessmentKind:"pass"};const r={subject:"Учебная история",semester:1,assessmentKind:"pass",finalResult:"pass",date:""};const t={subject:"Другой",semester:2,assessmentKind:"exam",finalResult:"5",date:"2026-12-18"};',
'[gradeFinalResult(attachRecordbookResults([row],{rows:[r]},"2026-12-23")[0]),gradeFinalResult(attachRecordbookResults([row],{rows:[r,t]},"2026-12-23")[0])]',[null,null]);

// Execute the real source's push notification details without sending any notifications.
for(const edition of ['', 'personal/']){
  const worker=read(edition+'offline-worker.js');
  const code=worker.slice(worker.indexOf('function notificationDetails'),worker.indexOf("self.addEventListener('push'"));
  const details=vm.runInNewContext(code+'\n'+
    'JSON.stringify([notificationDetails({kind:"grades",gradeCount:1}),notificationDetails({count:2}),notificationDetails({kind:"grades",count:1})])');
  const [grade,deadline,invalid]=JSON.parse(details);
  assert.equal(grade.target,'grades');assert.equal(grade.kind,'grades');
  assert.equal(deadline.target,'deadlines');assert.equal(invalid,null);
  assert.ok(worker.includes("event.notification.data?.target==='grades'?'./#grades':'./#deadlines'"));
  console.log('PASS push notifications route to the right section:',edition||'root');
}

test('work plan adds mandatory current subjects, not unchecked electives',[common+'grades/model.js'],'const rows=[{subject:"Course A",assessmentKind:"unknown",grade:"70"}];const book={plan:{work:{"1":[{subject:"Course A",semesters:[1],assessmentKind:"exam",hours:108},{subject:"Course B",semesters:[1],assessmentKind:"pass",hours:36},{subject:"Choice C",semesters:[1],assessmentKind:"pass",group:"Options"}],"2":[{subject:"Future",semesters:[2],assessmentKind:"exam"}]}}};','attachStudyPlan(rows,book,"2026-12-24").map(r=>[r.subject,r.assessmentKind,r.planOnly===true,r.planHours])',[["Course A","exam",false,108],["Course B","pass",true,36]]);
test('dated recordbook anchors current study plan',[common+'grades/model.js'],'const book={rows:[{subject:"A",semester:3,assessmentKind:"pass",finalResult:"pass",date:"2026-12-18"}],plan:{work:{"3":[{subject:"A",semesters:[3],assessmentKind:"pass"}],"4":[{subject:"B",semesters:[4],assessmentKind:"exam"}]}}};','currentPlanSemester(book,"2026-12-24")',3);
