
(()=>{
 'use strict';
 const words=window.__catContent.backup;
 const tr=k=>window.__catI18n?.t?.('backup',k,words[k])||words[k];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(origin){
  const mail=origin==='mail';
  const e=mail?'data-cm="export"':'data-action="mood-export"';
  const i=mail?'data-cm="import"':'data-action="mood-import"';
  const file=mail?'catmail-file':'mood-file';
  return `<details class="panel mood-backup-panel cat-backup-panel"><summary class="mood-backup-toggle">${esc(tr('title'))}<span class="mood-backup-chevron" aria-hidden="true"></span></summary><div class="mood-backup-content"><p class="cat-backup-explain">${esc(tr('help'))}</p><div class="cat-backup-actions"><button type="button" class="cat-backup-action primary" ${e}>${esc(tr('export'))}</button><button type="button" class="cat-backup-action" ${i}>${esc(tr('import'))}</button></div><input type="file" id="${file}" accept=".json,application/json" hidden><p class="cat-backup-note">${esc(tr('note'))}</p></div></details>`;
 }
 window.__catBackupPanel={render};
})();
