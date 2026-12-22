    const dialog=document.createElement('dialog');dialog.id='modal';dialog.style.cssText='border:1px solid #e2e3dd;border-radius:18px;padding:0;width:min(460px,calc(100% - 30px));box-shadow:0 25px 100px #1718162b;color:#171816';dialog.innerHTML=`<form method="dialog" data-kind="" style="padding:23px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><strong id="modalTitle" style="font-size:17px;letter-spacing:-.5px"></strong><button type="button" id="closeModal" aria-label="Закрыть" class="icon-button">×</button></div><div id="modalFields" class="form-row" style="flex-wrap:wrap"></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:19px"><button type="button" class="button ghost small" id="cancelModal">Отмена</button><button type="button" class="button ghost small note-delete" id="deleteNote" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg><span>Удалить заметку</span></button><button class="button small" type="submit">Сохранить</button></div></form>`;document.body.append(dialog);const transactionDetailDialog=document.createElement('dialog');transactionDetailDialog.id='transactionDetailDialog';transactionDetailDialog.style.cssText='border:1px solid #e2e3dd;border-radius:18px;padding:0;width:min(460px,calc(100% - 30px));box-shadow:0 25px 100px #1718162b;color:#171816';document.body.append(transactionDetailDialog);dialog.querySelector('#closeModal').onclick=()=>dialog.close();dialog.querySelector('#cancelModal').onclick=()=>dialog.close();
    dialog.querySelector('#deleteNote').onclick=()=>{
      if(!cloudReady||!noteBeingEdited)return;
      const index=data.notes.indexOf(noteBeingEdited);
      if(index<0){
        alert('Заметка обновилась. Открой её заново, чтобы удалить.');
        return;
      }
      if(!noteDeleteArmed){
        noteDeleteArmed=true;
        $('#deleteNote span').textContent='Подтвердить удаление';
        return;
      }
      data.notes.splice(index,1);
      noteBeingEdited=null;
      dialog.close();
      save();
    };
