    async function importDeadlines(file){
      if(!file)return;
      const contents=(await file.text()).replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'');
      if(offlineMode())throw new Error('Нет подключения к интернету.');
      if(!/^BEGIN:VCALENDAR\s*$/im.test(contents))throw new Error('Выбери файл календаря .ics.');
      const known=new Set(data.deadlines.map(deadline=>deadline.importKey).filter(Boolean));
      const added=[];
      for(const block of contents.matchAll(/^BEGIN:(VEVENT|VTODO)\r?\n([\s\S]*?)^END:\1\s*$/gim)){
        const kind=block[1].toUpperCase();
        const lines=block[2].split(/\r?\n/);
        const property=name=>lines.find(line=>line.split(/[:;]/,1)[0].toUpperCase()===name);
        const value=name=>{const line=property(name);return line?.slice(line.indexOf(':')+1)||''};
        const start=parseIcsDate(property('DTSTART'));
        const end=parseIcsDate(property('DTEND'));
        const due=kind==='VTODO'?parseIcsDate(property('DUE'))||start:(end?.time?end:start);
        if(!due||value('STATUS').toUpperCase()==='CANCELLED')continue;
        const title=icsUnescape(value('SUMMARY')).trim()||'Новый дедлайн';
        const note=icsUnescape(value('DESCRIPTION'));
        const uid=value('UID');
        const importKey=JSON.stringify(uid?[kind,uid,value('RECURRENCE-ID')]:[kind,due.date,due.time,title,note]);
        if(known.has(importKey))continue;
        known.add(importKey);
        added.push({title,note,date:due.date,time:due.time,done:value('STATUS').toUpperCase()==='COMPLETED',importKey});
      }
      if(!added.length){alert('Новых записей с датой не найдено.');return}
      data.deadlines.push(...added);
      save();
      alert('Добавлено дедлайнов: '+added.length);
    }
