    let polytechRows=[];
    let polytechGrades=null;
    let ruzLessons=[];
    let polytechGroup="";
    let polytechBotUid='';
    let polytechLinkKnown=false;
    let polytechLoading=true;
    let polytechStatus='';
    let stopPolytechLinks=()=>{};
    let stopPolytechDeadlines=()=>{};
    function safeMoodleUrl(url){
      return typeof url==='string'&&/^https:\/\/(?:dl-ibmst|lms|dl-hum)\.spbstu\.ru\/mod\/(?:assign|quiz)\/view\.php\?id=\d+$/.test(url);
    }
