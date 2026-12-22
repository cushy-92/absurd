    function deadlineStatus(deadline, now=new Date()){
      if(deadline.done)return 'Готово';
      if(deadline.date<todayISO()||(deadline.time&&new Date(deadline.date+'T'+deadline.time)<=now))return 'Просрочено';
      return deadline.date===todayISO()?'Сегодня':'';
    }
