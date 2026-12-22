    function financeGroups(records, defaultCategory, renderRow){
      const groups=new Map();
      for(const record of records.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))){
        const name=String(record.category||'').trim().replace(/\s+/g,' ')||defaultCategory;
        const key=name.toLocaleLowerCase('ru');
        if(!groups.has(key))groups.set(key,{name,records:[]});
        groups.get(key).records.push(record);
      }
      return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(group=>{
        const total=group.records.reduce((sum,record)=>sum+expectedThisMonth(record),0);
        return `<section class="finance-category"><div class="card-head finance-category-head"><h2>${safe(group.name)}</h2><span class="item-meta">${money(total)} за месяц</span></div><div class="list">${group.records.map(renderRow).join('')}</div></section>`;
      }).join('');
    }
