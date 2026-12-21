'use strict';
function homeView(){
 if(filter.trim())return searchResults();
 const cards=types.map(k=>'<button class="feature tone-'+k+'" data-page="'+k+'">'+glyph(k)+(k!=='files'?'<span class="count">'+count(k)+'</span>':'')+'<h2>'+modules[k].title+'</h2><p>'+modules[k].desc+'</p></button>').join('');
 const quick=types.map(k=>'<button class="quick tone-'+k+'" data-action="'+(k==='files'?'choose-folder':'add:'+k)+'">'+glyph(k)+esc(modules[k].action)+'</button>').join('');
 const today=data.tasks.filter(t=>!t.due||t.due<=day()).sort((a,b)=>a.done-b.done).slice(0,7);
 const tasks=today.length?today.map(t=>'<label class="task-row '+(t.done?'done':'')+'"><input type="checkbox" data-toggle="'+esc(t.id)+'" '+(t.done?'checked':'')+'><span>'+esc(t.title)+'</span></label>').join(''):empty('tasks','Задач пока нет','Добавьте первое дело на сегодня.');
 const history=data.history.slice(0,7).map(e=>'<div class="history-row tone-'+esc(e.type)+'">'+glyph(e.type)+'<div class="desc"><strong>'+esc(e.title)+'</strong><small>'+esc(e.detail||'WhiteHub')+'</small></div><time>'+esc(fmtTime(e.at))+'</time></div>').join('')||empty('history','История пока пуста','Здесь появятся добавления, изменения и выполненные задачи.');
 const stats=['accounts','snippets','mail','tasks'].map(k=>'<button class="stat tone-'+k+'" data-page="'+k+'">'+glyph(k)+'<b>'+count(k)+'</b><small>'+modules[k].noun+'</small></button>').join('');
 return '<section class="cards">'+cards+'</section><div class="dash-grid"><div class="dash-col"><section class="panel">'+panelHead('quick','Быстрый доступ')+'<div class="quick-grid">'+quick+'</div></section><section class="panel">'+panelHead('history','Недавняя активность')+history+'</section></div><div class="dash-col"><section class="panel">'+panelHead('tasks','Задачи на сегодня',btn('+','add:tasks','icon-btn'))+tasks+'</section><section class="panel">'+panelHead('stats','Статистика')+'<div class="stats">'+stats+'</div></section></div></div>';
}
function searchResults(){
 let rows=[];
 for(const k of ['accounts','snippets','tasks','mail'])for(const o of data[k].filter(rowMatch))rows.push('<button class="nav-btn" data-action="edit:'+k+':'+esc(o.id)+'">'+glyph(k)+'<span>'+esc(o.name||o.title||o.label||o.email)+'</span><span class="nav-count">'+modules[k].title+'</span></button>');
 return '<section class="panel">'+panelHead('search','Результаты поиска · '+rows.length)+(rows.length?rows.join(''):empty('search','Ничего не найдено','Попробуйте другой запрос.'))+'</section>';
}
