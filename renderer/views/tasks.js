'use strict';
function tasksView(){
 let list=data.tasks.filter(rowMatch).filter(o=>taskFilter==='all'||(taskFilter==='done'?o.done:taskFilter==='today'?!o.done&&(!o.due||o.due<=day()):!o.done));
 list.sort((a,b)=>a.done-b.done||({high:0,normal:1,low:2}[a.priority]-{high:0,normal:1,low:2}[b.priority])||(a.due||'9999').localeCompare(b.due||'9999'));
 const records=list.map(o=>'<article class="record task-card '+(o.done?'completed':'')+'"><div class="record-top"><input type="checkbox" aria-label="Выполнено" data-toggle="'+esc(o.id)+'" '+(o.done?'checked':'')+'><div class="record-title"><h3>'+esc(o.title)+'</h3><small>'+esc(fmtDate(o.due))+'</small></div></div><div class="line"><span class="pill '+esc(o.priority)+'">'+priorities[o.priority]+'</span><span class="pill">'+(o.done?'Выполнено':o.due&&o.due<day()?'Просрочено':'Открыто')+'</span></div>'+(o.notes?'<p>'+esc(o.notes)+'</p>':'')+recordActions('tasks',o.id)+'</article>').join('');
 let opts=[['all','Все задачи'],['active','Активные'],['today','На сегодня'],['done','Выполненные']].map(([v,n])=>'<option value="'+v+'" '+(taskFilter===v?'selected':'')+'>'+n+'</option>').join('');
 return toolbar('tasks','<select id="task-filter" aria-label="Фильтр задач">'+opts+'</select><span class="meta">'+data.tasks.filter(o=>o.done).length+' из '+count('tasks')+' выполнено</span>')+(records?'<div class="list-grid">'+records+'</div>':noRecords('tasks','Нет подходящих задач','Создайте задачу или переключите фильтр.'));
}
