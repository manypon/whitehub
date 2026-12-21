'use strict';
function snippetsView(){
 const records=data.snippets.filter(rowMatch).map(o=>'<article class="record"><div class="record-top"><div class="avatar">'+glyph('snippets')+'</div><div class="record-title"><h3>'+esc(o.title)+'</h3><small>'+esc(o.language||'Текст')+'</small></div></div><pre class="codepreview">'+esc(o.code||'// Пустой сниппет')+'</pre><div class="line">'+(o.tags?o.tags.split(',').filter(Boolean).map(tag=>'<span class="pill">'+esc(tag.trim())+'</span>').join(''):'')+'</div>'+recordActions('snippets',o.id,btn('Копировать код','copy:'+o.id))+'</article>').join('');
 return toolbar('snippets')+(records?'<div class="list-grid">'+records+'</div>':noRecords('snippets',filter?'Ничего не найдено':'В библиотеке нет сниппетов','Сохраните полезный код, заметки и шаблоны.'));
}
