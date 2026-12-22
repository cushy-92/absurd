    function botDeadlines(){
      return polytechRows.map(row=>({
        ...row, done:row.completed===true||data.polytechDone?.[row.key]===true, fromBot:true
      }));
    }
