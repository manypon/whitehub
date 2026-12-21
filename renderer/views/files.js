'use strict';
function filesView(){
 const tools='<div class="toolbar">'+btn('Выбрать папку','choose-folder','primary')+(fileState?btn('← Назад','folder-up')+btn('Обновить','folder-refresh')+btn('Показать в Проводнике','folder-reveal'):'')+'</div>';
 if(!fileState)return tools+'<section class="panel">'+empty('files','Выберите рабочую папку','Файловый менеджер показывает содержимое только выбранного каталога.',btn('Выбрать папку','choose-folder','primary'))+'</section>';
 const rows=fileState.items.filter(o=>!filter||o.name.toLowerCase().includes(filter.toLowerCase())).map((o)=>'<tr><td><button class="file-name" data-action="file:'+fileState.items.indexOf(o)+'">'+glyph(o.kind==='folder'?'files':'snippets')+'<span>'+esc(o.name)+'</span></button></td><td>'+esc(o.kind==='folder'?'—':size(o.size))+'</td><td>'+esc(fmtTime(o.modified))+'</td><td>'+btn('…','reveal:'+fileState.items.indexOf(o),'icon-btn')+'</td></tr>').join('');
 return tools+'<section class="panel"><div class="pathbar">'+esc(fileState.root+(fileState.rel?' / '+fileState.rel:''))+'</div>'+(fileState.truncated?'<p class="meta">Показано не более 1500 элементов.</p>':'')+'<table class="file-table"><thead><tr><th>Название</th><th>Размер</th><th>Изменён</th><th>Действие</th></tr></thead><tbody>'+rows+'</tbody></table>'+(rows?'':empty('files','Папка пуста','Или нет файлов по текущему запросу.'))+'</section>';
}
