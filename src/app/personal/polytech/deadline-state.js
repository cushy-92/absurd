    function botDeadlines(){
      return polytechRows.map(row=>{
        const markedAt=data.polytechDone?.[row.key];
        const manuallyDone=markedAt===true||typeof markedAt==='number';
        const reopened=row.completed!==true&&manuallyDone&&Number.isFinite(row.pendingCheckedAt)&&
          row.pendingCheckedAt>(markedAt===true?0:markedAt);
        return {...row, done:row.completed===true||(manuallyDone&&!reopened), reopened, fromBot:true};
      });
    }
