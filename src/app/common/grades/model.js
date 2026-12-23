    // University scale applies to confirmed 100-point PSRO/final totals, not any Moodle percentage.
    const gradeScale = { pass:61, good:76, excellent:90 };
    function gradeAssessmentKindFromSchedule(subject,lessons){
      const clean=s=>typeof s==='string'?s.normalize('NFKC').replace(/\s+/g,' ').trim():'';
      const norm=s=>clean(s).toLowerCase().replace(/ё/g,'е');
      const original=clean(subject),name=norm(subject);
      if(!name||!Array.isArray(lessons))return null;
      const matches=[];
      for(const lesson of lessons){
        const title=norm(lesson?.title||lesson?.subject),type=norm(lesson?.type);
        if(!title)continue;
        // Exact discipline name, or a suffix that looks like a teacher's name or a course annotation.
        // Do not match arbitrary subject prefixes such as "История" → "История медицины".
        const suffix=original.slice(title.length).trim();
        const annotated=(name.startsWith(title+' ')||name.startsWith(title+'('))&&
          /^(?:\([^()]{1,100}\)|[А-ЯЁ][а-яё-]+(?: [А-ЯЁ][а-яё-]+){1,2}(?: \([^()]{1,100}\))?)$/.test(suffix);
        if(name!==title&&!annotated)continue;
        // Only explicit assessment types from the official timetable, not regular classes or consultations.
        let kind=null;
        if(type==='экзамен')kind='exam';
        else if(/^(?:дифференцированн(?:ый|ого) зачет|диф\.? зачет|зачет с оценкой)$/.test(type))kind='diff';
        else if(type==='зачет')kind='pass';
        if(kind)matches.push({title,kind,assessment:kind==='pass'?'pass':'graded'});
      }
      if(!matches.length)return null;
      const longest=Math.max(...matches.map(x=>x.title.length));
      const exact=matches.filter(x=>x.title.length===longest);
      const names=new Set(exact.map(x=>x.title)),forms=new Set(exact.map(x=>x.assessment));
      if(names.size!==1||forms.size!==1)return null;
      const kinds=new Set(exact.map(x=>x.kind));
      return kinds.size===1?exact[0].kind:'graded';
    }
    function gradeAssessmentFromSchedule(subject,lessons){
      const kind=gradeAssessmentKindFromSchedule(subject,lessons);
      return kind==='pass'?'pass':kind?'graded':null;
    }
    function gradeAssessmentKind(row,settings={}){
      const valid=['pass','exam','diff','graded'];
      if(['pass','exam','diff'].includes(row?.recordbookKind))return row.recordbookKind;
      if(['pass','exam','diff'].includes(row?.planKind))return row.planKind;
      if(valid.includes(settings.assessment)){
        if(settings.assessment==='graded'&&['exam','diff'].includes(row?.assessmentKind))return row.assessmentKind;
        return settings.assessment;
      }
      if(valid.includes(row?.assessmentKind))return row.assessmentKind;
      return ['pass','graded'].includes(row?.assessment)?row.assessment:'unknown';
    }
    const gradeFinalValues=['pass','fail','5','4','3','2'];
    function gradeFinalResult(row,settings={}){
      if(gradeFinalValues.includes(row?.recordbookResult))return {value:row.recordbookResult,source:"recordbook"};
      if(gradeFinalValues.includes(settings.finalResult))return {value:settings.finalResult,source:'manual'};
      if(gradeFinalValues.includes(String(row?.finalResult)))return {value:String(row.finalResult),source:'sdo'};
      return null;
    }
    function recordbookRows(book){
      if(!book||!Array.isArray(book.rows))return [];
      return book.rows.filter(r=>typeof r?.subject==='string'&&r.subject.trim()&&r.subject.length<=240&&Number.isInteger(r.semester)&&r.semester>=1&&r.semester<=30&&gradeFinalValues.includes(r.finalResult)&&['pass','exam','diff','unknown'].includes(r.assessmentKind));
    }
    const cleanGradeName=s=>typeof s==='string'?s.normalize('NFKC').trim().replace(/\s+/g,' '):'';
    const normGradeName=s=>cleanGradeName(s).toLowerCase().replace(/ё/g,'е').replace(/\s*:\s*/g,' ');
    function gradeSubjectMatches(row,record){
      const source=cleanGradeName(row.subject),official=cleanGradeName(record.subject);
      if(!source||!official)return false;
      if(normGradeName(source)===normGradeName(official))return true;
      const bare=source.replace(/\s*\(\d{1,2}\s*курс\)\s*$/i,'');
      if(normGradeName(bare)===normGradeName(official))return true;
      const teacher=bare.match(/\s+[А-ЯЁ][а-яё-]+\s+[А-ЯЁ][а-яё-]+\s+[А-ЯЁ][а-яё-]+(?:ович|евич|овна|евна)$/u);
      return Boolean(teacher&&normGradeName(bare.slice(0,teacher.index))===normGradeName(official));
    }
    function datedRecordbookRows(book,today){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(today))return [];
      const [y,m]=today.split('-').map(Number);
      const start=m>=9?y+'-09-01':m<=2?(y-1)+'-09-01':y+'-03-01';
      const end=m>=9?(y+1)+'-03-01':m<=2?y+'-03-01':y+'-09-01';
      return recordbookRows(book).filter(r=>typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date>=start&&r.date<end);
    }
    function planRows(raw){
      return Array.isArray(raw)?raw.filter(r=>typeof r?.subject==='string'&&r.subject.trim()&&r.subject.length<=240&&Array.isArray(r.semesters)&&r.semesters.every(v=>Number.isInteger(v)&&v>=1&&v<=30)&&['pass','exam','diff','unknown'].includes(r.assessmentKind)):[];
    }
    function currentPlanSemester(book,today){
      const work=book?.plan?.work;
      if(!work||typeof work!=='object'||Array.isArray(work)||!/^\d{4}-\d{2}-\d{2}$/.test(today))return null;
      const sems=Object.keys(work).map(Number).filter(s=>Number.isInteger(s)&&s>=1&&s<=30&&planRows(work[s]).length).sort((a,b)=>a-b);
      const dated=new Set(datedRecordbookRows(book,today).map(r=>r.semester));
      if(dated.size===1&&sems.includes([...dated][0]))return [...dated][0];
      if(dated.size>0)return null;
      // Current-year work plan is segmented by semester. Fall is odd, spring even.
      const month=Number(today.slice(5,7)),parity=month>=9||month<=2?1:0;
      const candidates=sems.filter(s=>s%2===parity);
      return candidates.length===1&&sems.length<=2?candidates[0]:null;
    }
    function attachStudyPlan(rows,book,today){
      const sem=currentPlanSemester(book,today);
      if(sem===null)return rows;
      const official=planRows(book.plan.work[sem]);
      const names=recordbookRows(book).filter(r=>r.semester===sem);
      const hasSelection=r=>!r.group||rows.some(row=>gradeSubjectMatches(row,r))||names.some(row=>gradeSubjectMatches(row,r));
      const eligible=official.filter(hasSelection);
      const unique=eligible.filter((r,i)=>eligible.findIndex(x=>normGradeName(x.subject)===normGradeName(r.subject)&&x.assessmentKind===r.assessmentKind)===i);
      const result=rows.map(row=>{
        const matches=unique.filter(r=>gradeSubjectMatches(row,r));
        if(matches.length!==1||rows.filter(other=>gradeSubjectMatches(other,matches[0])).length!==1)return row;
        const p=matches[0],k=p.assessmentKind;
        return {...row,planHours:p.hours,planSemester:sem,
           ...(['pass','exam','diff'].includes(k)?{planKind:k,assessmentKind:k,assessment:k==='pass'?'pass':'graded'}:{})};
      });
      for(const p of unique){
        if(rows.some(row=>gradeSubjectMatches(row,p)))continue;
        // When different controls share a subject, keep distinct rows rather than guessing.
        const k=p.assessmentKind;
        result.push({subject:p.subject,grade:'-',portal:'PLAN',key:JSON.stringify(['PLAN',sem,normGradeName(p.subject),k]),
          planOnly:true,planHours:p.hours,planSemester:sem,planKind:k,assessmentKind:k,
          assessment:k==='pass'?'pass':['exam','diff'].includes(k)?'graded':null});
      }
      return result;
    }
    function attachRecordbookResults(rows,book,today){
      const all=recordbookRows(book),dated=datedRecordbookRows(book,today);
      const datedSemesters=new Set(dated.map(r=>r.semester));
      const sem=currentPlanSemester(book,today);
      // A date or a uniquely identified current work-plan semester is required for undated records.
      const current=sem!==null?[...dated,...all.filter(r=>!r.date&&r.semester===sem)]:datedSemesters.size===1?[...dated,...all.filter(r=>!r.date&&datedSemesters.has(r.semester))]:dated;
      const compatible=(row,r)=>r.assessmentKind!=='unknown'&&
        (!row.assessmentKind||row.assessmentKind==='unknown'||row.assessmentKind===r.assessmentKind||row.assessmentKind==='graded'&&['exam','diff'].includes(r.assessmentKind));
      const match=(row,r)=>gradeSubjectMatches(row,r)&&compatible(row,r);
      return rows.map(row=>{
        const matches=current.filter(r=>match(row,r)&&rows.filter(other=>match(other,r)).length===1);
        if(!matches.length||new Set(matches.map(r=>r.semester+':'+r.assessmentKind)).size!==1)return row;
        // Conflicting records with no date have no reliable attempt order.
        if(matches.some(r=>!r.date)&&new Set(matches.map(r=>r.finalResult)).size!==1)return row;
        const latest=matches.map(r=>r.date||'').sort().at(-1);
        const exact=matches.filter(r=>(r.date||'')===latest);
        if(new Set(exact.map(r=>r.finalResult)).size!==1)return row;
        return {...row,recordbookResult:exact[0].finalResult,recordbookKind:exact[0].assessmentKind};
      });
    }
    function gradeSummaryStats(entries){
      const stats={total:entries.length,pass:0,exam:0,diff:0,unknown:0,done:0,failed:0,pending:0,marks:{'5':0,'4':0,'3':0,'2':0,pass:0,fail:0},forecast:{'5':0,'4':0,'3':0,'2':0,pass:0,fail:0},forecastCount:0};
      for(const {row,rules} of entries){
        const kind=gradeAssessmentKind(row,rules);
        stats[['pass','exam','diff'].includes(kind)?kind:'unknown']++;
        const final=gradeFinalResult(row,rules);
        if(final){
          stats.marks[final.value]++;
          if(['pass','5','4','3'].includes(final.value))stats.done++;else stats.failed++;
        }else{
          stats.pending++;
          const p=gradeProjection(row,rules);
          const weights=courseWeightedProjection(row,rules);
          const current=p.current??(weights?weights.current:graphicsForecast(row,rules)?.current??gradeJournalForecast(row,rules)?.current);
          const value=typeof current==='number'?String(current):current==='Зачтено'?'pass':current==='Ниже порога'?'fail':null;
          if(value&&gradeFinalValues.includes(value)){stats.forecast[value]++;stats.forecastCount++}
        }
      }
      return stats;
    }
    function gradePoints(value){
      if(typeof value==='number') return Number.isFinite(value)&&value>=0&&value<=100?value:null;
      if(typeof value!=='string'||!/^\d{1,3}(?:[.,]\d{1,4})?$/.test(value.trim()))return null;
      const n=Number(value.trim().replace(',','.'));
      return Number.isFinite(n)&&n>=0&&n<=100?n:null;
    }
    function gradeBookRange(row){
      const t=row?.total;
      if(!t||![t.score,t.min,t.max].every(n=>typeof n==='number'&&Number.isFinite(n))||t.min<0||t.max<=t.min||t.max>1000||t.score<t.min||t.score>t.max)return null;
      return {score:t.score,min:t.min,max:t.max};
    }
    function gradeBookTotal(row){
      const t=gradeBookRange(row);
      return t&&t.min===0&&t.max===100?gradePoints(t.score):null;
    }
    function gradeGap(target,score){return Math.max(0,Math.round((target-score)*10000)/10000)}
    function gradeByPoints(score){
      return score>=gradeScale.excellent?5:score>=gradeScale.good?4:score>=gradeScale.pass?3:2;
    }
    function gradeProjection(row,settings={}){
      const manual=gradePoints(settings.manualPoints), psro=gradePoints(row?.psro);
      const journal=gradeBookTotal(row);
      const confirmed=settings.basis==='confirmed-total'?(row?.total?journal:gradePoints(row?.grade)):null;
      const source=settings.basis==='manual'&&manual!==null?'manual':psro!==null?'psro':confirmed!==null?'confirmed-total':null;
      const points=source==='manual'?manual:source==='psro'?psro:source==='confirmed-total'?confirmed:null;
      const kind=gradeAssessmentKind(row,settings);
      const assessment=kind==='pass'?'pass':kind==='unknown'?'unknown':'graded';
      const target=assessment==='pass'?gradeScale.pass:assessment==='graded'?gradeScale.excellent:null;
      const extra=gradePoints(settings.extra);
      const projected=points===null||extra===null?null:Math.min(100,Math.round((points+extra)*10000)/10000);
      return {points,source,journal,assessment,target,
        gap:points===null||target===null?null:gradeGap(target,points),
        current:points===null||assessment==='unknown'?null:assessment==='pass'?(points>=gradeScale.pass?'Зачтено':'Ниже порога'):gradeByPoints(points),
        projected, projectedGrade:projected===null||assessment==='unknown'?null:assessment==='pass'?(projected>=gradeScale.pass?'Зачтено':'Ниже порога'):gradeByPoints(projected)};
    }
    // These two hand-built formulas are for the curriculum of the main linked group.
    // The group is supplied by this account’s own authenticated Polytech snapshot.
    function specialGradeCalculatorsForGroup(group){
      return typeof group==="string"&&group.trim()==="4731204/60002";
    }
    function isDigitalTechnologyCourse(subject){
      return typeof subject==='string'&&(/(?:^|[^а-яё])основы\s+цифровых\s+технологий(?:$|[^а-яё])/i.test(subject)||/^ОЦТ(?:$|[^а-яё])/i.test(subject.trim()));
    }
    function isEngineeringGraphicsCourse(subject){
      return typeof subject==='string'&&(/(?:^|[^а-яё])инженерная\s+графика(?:$|[^а-яё])/i.test(subject)||/^Инжграф(?:$|[^а-яё])/i.test(subject.trim()));
    }
    const graphicsFields=[['practice1','Практика 1'],['practice2','Практика 2'],['practice3','Практика 3'],['practice4','Практика 4'],['practice5','Практика 5'],['practice6','Практика 6'],['olympiad','Олимпиада'],['attendance','Посещаемость'],['control','Контрольная']];
    function graphicsSourceValues(row){
      const found={};
      for(const item of Array.isArray(row?.items)?row.items:[]){
        const title=typeof item?.title==='string'?item.title.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim():'';
        const practice=title.match(/^(?:для сдачи работ к практике|практика|практическая работа|задание)\s*(?:№\s*)?([1-6])$/);
        const key=practice?'practice'+practice[1]:/^(?:для сдачи олимпиадных заданий|олимпиада|олимпиадные задания)$/.test(title)?'olympiad':title==='посещаемость'?'attendance':/^(?:контрольная|контрольная работа)$/.test(title)?'control':null;
        const range=gradeBookRange({total:{score:item.score,min:item.min,max:item.max}});
        if(key&&range?.min===0&&range.max===100)(found[key]??=[]).push(range.score);
      }
      return Object.fromEntries(Object.entries(found).filter(([,v])=>v.length===1).map(([k,v])=>[k,v[0]]));
    }
    function graphicsInput(row,settings={}){
      const auto=graphicsSourceValues(row),manual=settings.graphics?.overrides||{};
      return {auto,values:Object.fromEntries(graphicsFields.map(([key])=>[key,gradePoints(manual[key])??gradePoints(auto[key])]))};
    }
    function graphicsWeightedProjection(values){
      const scores=Object.fromEntries(graphicsFields.map(([key])=>[key,gradePoints(values[key])]));
      if(Object.values(scores).some(x=>x===null))return null;
      const tk1=(scores.practice1+scores.practice2+scores.practice3)*.333*.32857;
      const tk2=(scores.practice4+scores.practice5+scores.practice6)*.333*.67143;
      const points=(tk1+tk2)*.66041+scores.olympiad*.1429+scores.attendance*.0714+scores.control*.1143;
      return Math.round(points*100)/100;
    }
    function graphicsForecast(row,settings={}){
      if(row?.specialCalculators!==true||!isEngineeringGraphicsCourse(row?.subject)||settings.graphics?.enabled===false)return null;
      const points=graphicsWeightedProjection(graphicsInput(row,settings).values);
      if(points===null)return null;
      const kind=gradeAssessmentKind(row,settings);
      const current=kind==='pass'?(points>=61?'Зачтено':'Ниже порога'):kind==='unknown'?null:gradeByPoints(points);
      return {points,current};
    }
    function courseWeightTerms(row){
      const rule=row?.weightedRule;
      if(!['course-rule','gradebook','course-rule-graphics'].includes(rule?.source)||!Array.isArray(rule.terms)||rule.terms.length<2||rule.terms.length>24)return null;
      const terms=rule.terms.map(term=>{
        if(typeof term?.title!=='string'||!term.title.trim()||term.title.length>160||typeof term.weight!=='number'||!Number.isFinite(term.weight)||term.weight<0||term.weight>100)return null;
        return {key:'term:'+term.title,title:term.title,weight:term.weight,percent:gradePoints(term.percent)};
      });
      if(terms.some(x=>!x)||new Set(terms.map(x=>x.key)).size!==terms.length)return null;
      const total=terms.reduce((sum,t)=>sum+t.weight,0);
      if(rule.source==='course-rule-graphics'?total<97||total>103:Math.abs(total-100)>.11)return null;
      return {terms,source:rule.source};
    }
    function courseWeightedProjection(row,settings={}){
      const model=courseWeightTerms(row);
      if(!model)return null;
      const overrides=settings.weights?.overrides||{};
      let lower=0,upper=0,missing=0;
      const terms=model.terms.map(term=>{
        const override=Object.hasOwn(overrides,term.key)?gradePoints(overrides[term.key]):null;
        const percent=override??term.percent;
        if(percent===null&&term.weight>0){upper+=term.weight;missing++}
        else {const contribution=(percent??0)*term.weight/100;lower+=contribution;upper+=contribution}
        return {...term,value:percent,override:override!==null};
      });
      const round=n=>Math.min(100,Math.max(0,Math.round(n*100)/100));
      const points=missing?null:round(lower);
      const kind=gradeAssessmentKind(row,settings);
      const current=points===null||kind==='unknown'?null:kind==='pass'?(points>=61?'Зачтено':'Ниже порога'):gradeByPoints(points);
      return {terms,source:model.source,missing,lower:round(lower),upper:round(upper),points,current};
    }
    function gradeJournalForecast(row,settings={}){
      const actual=gradeProjection(row,settings);
      // A raw grade or a non-100-point journal is not a university PSRO.
      // The ОЦТ-specific formula is handled separately, never replaced by a generic estimate.
      if(actual.points!==null||actual.journal===null||actual.assessment==='unknown'||isDigitalTechnologyCourse(row?.subject)||isEngineeringGraphicsCourse(row?.subject)||courseWeightTerms(row))return null;
      const hypothetical=gradeProjection(row,{...settings,basis:'confirmed-total'});
      return {points:hypothetical.points,assessment:hypothetical.assessment,current:hypothetical.current,
        projected:hypothetical.projected,projectedGrade:hypothetical.projectedGrade};
    }
    function weightedCreditProjection(input){
      const test1=gradePoints(input.test1),test2=gradePoints(input.test2),other=gradePoints(input.other);
      if([test1,test2,other].some(value=>value===null)||!['uploaded','missing'].includes(input.repository))return null;
      const base=0.8*((test1+test2)/2)+0.2*other;
      const direction=input.repository==='uploaded'?1:-1;
      const rounded=value=>Math.min(100,Math.max(0,Math.round((value+Number.EPSILON)*1e9)/1e9)).toFixed(0);
      // The course document says 10% of the total; also show a ten-point interpretation when they differ.
      const relative=Number(rounded(base*(1+0.1*direction)));
      const absolute=Number(rounded(base+10*direction));
      const min=Math.min(relative,absolute),max=Math.max(relative,absolute);
      return {base:Math.round(base*100)/100,relative,absolute,min,max,
        enough:min>=61, ambiguous:min<61&&max>=61, gap:Math.max(0,61-min)};
    }

    // Personal presentation preferences, never changes Moodle data.
    function gradeLayoutState(raw){
      const keys=value=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&x.length<=512))].slice(0,2000):[];
      return {order:keys(raw?.order),hidden:keys(raw?.hidden)};
    }
    function gradeLayoutRows(rows,raw){
      const order=gradeLayoutState(raw).order;
      const rank=new Map(order.map((key,index)=>[key,index]));
      return [...rows].sort((a,b)=>(rank.get(a.key)??Infinity)-(rank.get(b.key)??Infinity)||0);
    }
    function gradeVisibleRows(rows,raw){
      const hidden=new Set(gradeLayoutState(raw).hidden);
      return gradeLayoutRows(rows,raw).filter(row=>!hidden.has(row.key));
    }
    function gradeLayoutChange(rows,raw,key,action){
      const state=gradeLayoutState(raw);
      const current=gradeLayoutRows(rows,raw).map(row=>row.key);
      const index=current.indexOf(key);
      if(index<0)return state;
      if(action==='hide')state.hidden=[...new Set([...state.hidden,key])];
      else if(action==='show')state.hidden=state.hidden.filter(x=>x!==key);
      else if(action==='up'||action==='down'){
        const target=index+(action==='up'?-1:1);
        if(target<0||target>=current.length)return state;
        [current[index],current[target]]=[current[target],current[index]];
        const present=new Set(current);
        state.order=[...current,...state.order.filter(x=>!present.has(x))];
      }
      return state;
    }

    function gradeLayoutMove(rows,raw,source,target,after=false){
      const state=gradeLayoutState(raw);
      const current=gradeLayoutRows(rows,state).map(row=>row.key);
      if(source===target||!current.includes(source)||!current.includes(target))return state;
      const next=current.filter(key=>key!==source);
      next.splice(next.indexOf(target)+(after?1:0),0,source);
      const present=new Set(current);
      state.order=[...next,...state.order.filter(key=>!present.has(key))];
      return state;
    }
