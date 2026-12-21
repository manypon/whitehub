'use strict';
const api=window.whitehub;
const $=s=>document.querySelector(s);
const g={home:'⌂',accounts:'◉',snippets:'‹/›',files:'▱',tasks:'☑',mail:'✉',settings:'⚙',search:'⌕',history:'◷',quick:'ϟ',stats:'▥',info:'ⓘ'};
const modules={
 home:{title:'Главная',desc:'Центр управления рабочими инструментами'},
 accounts:{title:'Discord',desc:'Аккаунты и управление устройствами',noun:'аккаунтов',action:'Добавить аккаунт'},
 snippets:{title:'Сниппеты',desc:'Код, шаблоны и скрипты',noun:'сниппетов',action:'Создать сниппет'},
 files:{title:'Файлы',desc:'Работа с локальными папками',action:'Открыть папку'},
 tasks:{title:'Задачи',desc:'Планирование и контроль дел',noun:'задач',action:'Новая задача'},
 mail:{title:'Почты',desc:'Список почтовых ящиков',noun:'почт',action:'Добавить почту'},
 settings:{title:'Настройки',desc:'Персонализация и резервные копии'}
};
const types=['accounts','snippets','files','tasks','mail'];
const providers={gmail:'Gmail',outlook:'Outlook',yandex:'Яндекс Почта',mailru:'Mail.ru',proton:'Proton Mail',other:'Другой сервис'};
const priorities={low:'Низкий',normal:'Обычный',high:'Высокий'};
let data, page='home', fileState=null, filter='',taskFilter='all',toastTimer,modalAction=null,saving=false,queue=Promise.resolve();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph=(k)=>'<span class="glyph" aria-hidden="true">'+esc(g[k]||'◇')+'</span>';
const count=k=>Array.isArray(data[k])?data[k].length:0;
const uid=()=>crypto.randomUUID();
const btn=(label,action,klass='secondary')=>'<button type="button" class="'+klass+'" data-action="'+esc(action)+'">'+esc(label)+'</button>';
const day=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const fmtDate=v=>{if(!v)return 'Без срока';let d=new Date(v+'T00:00:00');return isNaN(d)?v:d.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})};
const fmtTime=v=>{const d=new Date(v);return isNaN(d)?'':d.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
const rowMatch=o=>!filter||Object.values(o).some(v=>typeof v==='string'&&v.toLowerCase().includes(filter.toLowerCase()));
function toast(message,error=false){const t=$('#toast');t.textContent=message;t.classList.toggle('error',error);t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},3800);}
function notifyError(e){toast(e?.message||String(e),true)}
function log(type,title,detail=''){data.history.unshift({id:uid(),type,title,detail,at:new Date().toISOString()});data.history=data.history.slice(0,100)}
function save(){const snapshot=structuredClone(data);const pending=queue.catch(()=>{}).then(()=>api.save(snapshot));queue=pending;return pending.catch(e=>{notifyError(e);throw e})}
function applyTheme(){
 document.body.classList.toggle('light',data.settings.theme==='light');document.body.classList.toggle('reduce-motion',!data.settings.motion);
 const accents={purple:['#b684f7','182,132,247'],blue:['#82aaff','130,170,255'],green:['#73ddbb','115,221,187'],pink:['#ef91b2','239,145,178']};
 const [c,r]=accents[data.settings.accent]||accents.purple;document.documentElement.style.setProperty('--accent',c);document.documentElement.style.setProperty('--accent-rgb',r);
}
function navigate(p){if(!modules[p])return;page=p;filter='';render();$('#content').scrollTop=0;}
function nav(){return ['home',...types,'settings'].map(k=>(k==='settings'?'<div class="nav-separator"></div>':'')+'<button class="nav-btn '+(page===k?'active':'')+'" data-page="'+k+'">'+glyph(k)+'<span>'+modules[k].title+'</span>'+(Array.isArray(data[k])?'<span class="nav-count">'+count(k)+'</span>':'')+'</button>').join('')}
function header(){
 const title=page==='home'?'Добро пожаловать, <span>'+esc(data.settings.name)+'</span>':modules[page].title;
 return '<div class="pagehead"><div><h1>'+title+'</h1><p>'+modules[page].desc+'</p></div><div class="search-wrap">'+glyph('search')+'<input id="search" aria-label="Поиск" placeholder="'+(page==='home'?'Поиск по рабочей области…':'Поиск…')+'" value="'+esc(filter)+'"><kbd>Ctrl K</kbd></div></div>';
}
function empty(kind,title,sub,action){return '<div class="empty">'+glyph(kind)+'<b>'+esc(title)+'</b>'+esc(sub)+(action?'<div class="empty-action">'+action+'</div>':'')+'</div>'}
function panelHead(icon,title,action=''){return '<div class="panel-heading"><h2>'+glyph(icon)+esc(title)+'</h2>'+action+'</div>'}
function render(){
 applyTheme();$('#nav').innerHTML=nav();$('#crumb').textContent=modules[page].title;$('#content').innerHTML=header()+'<div id="view"></div>';renderView();$('#search').addEventListener('input',e=>{filter=e.target.value;renderView()});
}
function renderView(){
 if(!data)return;
 const views={home:homeView,accounts:accountsView,snippets:snippetsView,tasks:tasksView,mail:mailView,files:filesView,settings:settingsView};
 $('#view').innerHTML=views[page]();
}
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
const toolbar=(kind,extra='')=>'<div class="toolbar">'+extra+'<div class="spacer"></div>'+btn('+ '+modules[kind].action,'add:'+kind,'primary')+'</div>';
function recordActions(kind,id,extra=''){return '<div class="record-actions">'+extra+btn('Изменить','edit:'+kind+':'+id)+btn('Удалить','delete:'+kind+':'+id,'danger')+'</div>'}
const noRecords=(kind,title,sub)=>'<div class="panel">'+empty(kind,title,sub,btn(modules[kind].action,'add:'+kind,'primary'))+'</div>';
function accountsView(){
 const records=data.accounts.filter(rowMatch).map(o=>'<article class="record"><div class="record-top"><div class="avatar">'+esc(o.name.slice(0,2).toUpperCase())+'</div><div class="record-title"><h3>'+esc(o.name)+'</h3><small>'+esc(o.username||'Имя пользователя не указано')+'</small></div></div><div class="line"><span class="pill">Локальная запись</span>'+(o.discordId?'<span class="pill">ID: '+esc(o.discordId)+'</span>':'')+'</div>'+(o.notes?'<p>'+esc(o.notes)+'</p>':'')+recordActions('accounts',o.id,btn('Открыть Discord','external:discord'))+'</article>').join('');
 return '<div class="notice">'+glyph('info')+'<div class="notice-text"><b>Управление аккаунтами и сессиями</b>Добавляйте профили вручную. В Discord откройте Настройки пользователя → Устройства, чтобы посмотреть свои активные сеансы и завершить их.</div>'+btn('Открыть Discord','external:discord')+'</div>'+toolbar('accounts',btn('Войти в Discord','external:discordLogin'))+(records?'<div class="list-grid">'+records+'</div>':noRecords('accounts',filter?'Ничего не найдено':'Нет добавленных аккаунтов','Храните имена и Discord ID без паролей и токенов.'));
}
function snippetsView(){
 const records=data.snippets.filter(rowMatch).map(o=>'<article class="record"><div class="record-top"><div class="avatar">'+glyph('snippets')+'</div><div class="record-title"><h3>'+esc(o.title)+'</h3><small>'+esc(o.language||'Текст')+'</small></div></div><pre class="codepreview">'+esc(o.code||'// Пустой сниппет')+'</pre><div class="line">'+(o.tags?o.tags.split(',').filter(Boolean).map(tag=>'<span class="pill">'+esc(tag.trim())+'</span>').join(''):'')+'</div>'+recordActions('snippets',o.id,btn('Копировать код','copy:'+o.id))+'</article>').join('');
 return toolbar('snippets')+(records?'<div class="list-grid">'+records+'</div>':noRecords('snippets',filter?'Ничего не найдено':'В библиотеке нет сниппетов','Сохраните полезный код, заметки и шаблоны.'));
}
function tasksView(){
 let list=data.tasks.filter(rowMatch).filter(o=>taskFilter==='all'||(taskFilter==='done'?o.done:taskFilter==='today'?!o.done&&(!o.due||o.due<=day()):!o.done));
 list.sort((a,b)=>a.done-b.done||({high:0,normal:1,low:2}[a.priority]-{high:0,normal:1,low:2}[b.priority])||(a.due||'9999').localeCompare(b.due||'9999'));
 const records=list.map(o=>'<article class="record task-card '+(o.done?'completed':'')+'"><div class="record-top"><input type="checkbox" aria-label="Выполнено" data-toggle="'+esc(o.id)+'" '+(o.done?'checked':'')+'><div class="record-title"><h3>'+esc(o.title)+'</h3><small>'+esc(fmtDate(o.due))+'</small></div></div><div class="line"><span class="pill '+esc(o.priority)+'">'+priorities[o.priority]+'</span><span class="pill">'+(o.done?'Выполнено':o.due&&o.due<day()?'Просрочено':'Открыто')+'</span></div>'+(o.notes?'<p>'+esc(o.notes)+'</p>':'')+recordActions('tasks',o.id)+'</article>').join('');
 let opts=[['all','Все задачи'],['active','Активные'],['today','На сегодня'],['done','Выполненные']].map(([v,n])=>'<option value="'+v+'" '+(taskFilter===v?'selected':'')+'>'+n+'</option>').join('');
 return toolbar('tasks','<select id="task-filter" aria-label="Фильтр задач">'+opts+'</select><span class="meta">'+data.tasks.filter(o=>o.done).length+' из '+count('tasks')+' выполнено</span>')+(records?'<div class="list-grid">'+records+'</div>':noRecords('tasks','Нет подходящих задач','Создайте задачу или переключите фильтр.'));
}
function mailView(){
 const records=data.mail.filter(rowMatch).map(o=>'<article class="record"><div class="record-top"><div class="avatar">'+glyph('mail')+'</div><div class="record-title"><h3>'+esc(o.label||o.email)+'</h3><small>'+esc(o.email)+'</small></div></div><div class="line"><span class="pill">'+esc(providers[o.provider])+'</span></div>'+(o.notes?'<p>'+esc(o.notes)+'</p>':'')+recordActions('mail',o.id,o.provider!=='other'?btn('Открыть почту','external:'+o.provider):'')+'</article>').join('');
 return '<div class="notice">'+glyph('info')+'<div class="notice-text"><b>Ваши почтовые ящики в одном списке</b>WhiteHub хранит адреса и заметки, а письма открываются в официальном веб-интерфейсе сервиса. Пароли не сохраняются.</div></div>'+toolbar('mail')+(records?'<div class="list-grid">'+records+'</div>':noRecords('mail',filter?'Ничего не найдено':'Почтовые ящики не добавлены','Добавьте адрес и выберите провайдер.'));
}
const size=n=>n<1024?n+' Б':n<1048576?(n/1024).toFixed(1)+' КБ':n<1073741824?(n/1048576).toFixed(1)+' МБ':(n/1073741824).toFixed(1)+' ГБ';
function filesView(){
 const tools='<div class="toolbar">'+btn('Выбрать папку','choose-folder','primary')+(fileState?btn('← Назад','folder-up')+btn('Обновить','folder-refresh')+btn('Показать в Проводнике','folder-reveal'):'')+'</div>';
 if(!fileState)return tools+'<section class="panel">'+empty('files','Выберите рабочую папку','Файловый менеджер показывает содержимое только выбранного каталога.',btn('Выбрать папку','choose-folder','primary'))+'</section>';
 const rows=fileState.items.filter(o=>!filter||o.name.toLowerCase().includes(filter.toLowerCase())).map((o)=>'<tr><td><button class="file-name" data-action="file:'+fileState.items.indexOf(o)+'">'+glyph(o.kind==='folder'?'files':'snippets')+'<span>'+esc(o.name)+'</span></button></td><td>'+esc(o.kind==='folder'?'—':size(o.size))+'</td><td>'+esc(fmtTime(o.modified))+'</td><td>'+btn('…','reveal:'+fileState.items.indexOf(o),'icon-btn')+'</td></tr>').join('');
 return tools+'<section class="panel"><div class="pathbar">'+esc(fileState.root+(fileState.rel?' / '+fileState.rel:''))+'</div>'+(fileState.truncated?'<p class="meta">Показано не более 1500 элементов.</p>':'')+'<table class="file-table"><thead><tr><th>Название</th><th>Размер</th><th>Изменён</th><th>Действие</th></tr></thead><tbody>'+rows+'</tbody></table>'+(rows?'':empty('files','Папка пуста','Или нет файлов по текущему запросу.'))+'</section>';
}
function settingsView(){
 const s=data.settings;
 return '<div class="settings-grid"><section class="panel">'+panelHead('settings','Профиль')+'<form id="settings-form"><div class="field"><label for="profile-name">Имя в приветствии</label><input id="profile-name" name="name" maxlength="80" required value="'+esc(s.name)+'"></div><div class="field"><label for="theme">Тема оформления</label><select name="theme" id="theme"><option value="dark" '+(s.theme==='dark'?'selected':'')+'>Тёмная</option><option value="light" '+(s.theme==='light'?'selected':'')+'>Светлая</option></select></div><div class="field"><label>Акцентный цвет</label><div class="swatches">'+['purple','blue','green','pink'].map(a=>'<button type="button" class="swatch '+(a===s.accent?'active':'')+'" data-accent="'+a+'" aria-label="'+a+'"></button>').join('')+'</div></div><label class="line"><input type="checkbox" name="motion" '+(s.motion?'checked':'')+'> Анимации интерфейса</label><div class="settings-save"><button class="primary" type="submit">Сохранить настройки</button></div></form></section><section class="panel">'+panelHead('files','Резервные копии')+'<p class="meta">Данные сохраняются автоматически на этом компьютере. Экспортируйте список аккаунтов, сниппеты, задачи, почту и настройки в JSON.</p><div class="toolbar">'+btn('Экспорт JSON','backup-export','primary')+btn('Импорт JSON','backup-import')+'</div></section><section class="panel">'+panelHead('info','Конфиденциальность')+'<p class="meta">Не считывает сессии из браузеров или Discord, не хранит пароли, токены и коды входа. Приложение не отправляет данные на сервер.</p></section><section class="panel">'+panelHead('info','О приложении')+'<p class="meta">WhiteHub 1.0.0 · Electron · Windows x64</p><p class="meta">Локальное рабочее пространство с управлением файлами и личными записями.</p></section></div>';
}
const field=(label,key,value='',options={})=>{
 let id='field-'+key, tags='id="'+id+'" name="'+key+'" '+(options.required?'required ':'')+(options.max?'maxlength="'+options.max+'" ':'');
 let input=options.type==='textarea'?'<textarea '+tags+' class="'+(key==='code'?'code':'')+'">'+esc(value)+'</textarea>':options.type==='select'?'<select '+tags+'>'+Object.entries(options.choices).map(([v,n])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':'<input '+tags+' type="'+(options.type||'text')+'" value="'+esc(value)+'" '+(options.pattern?'pattern="'+esc(options.pattern)+'"':'')+'>';
 return '<div class="field"><label for="'+id+'">'+esc(label)+'</label>'+input+'</div>';
};
function modal(title,sub,body,action,submit='Сохранить'){
 $('#modal-title').textContent=title;$('#modal-subtitle').textContent=sub;
 $('#modal-form').innerHTML=body+'<div class="modal-actions">'+btn('Отмена','cancel-modal')+'<button type="submit" class="primary">'+esc(submit)+'</button></div>';
 modalAction=action;$('#overlay').hidden=false;setTimeout(()=>$('#modal-form').querySelector('input,textarea,select,button')?.focus(),30);
}
function closeModal(){if(saving)return;$('#overlay').hidden=true;modalAction=null;}
function edit(kind,id){
 const arr=data[kind];if(!Array.isArray(arr)||kind==='history')return;
 const prev=id?arr.find(o=>o.id===id):null;if(id&&!prev)return;let o=prev||{},body='';
 if(kind==='accounts')body=field('Название / имя *','name',o.name,{required:true,max:150})+field('Имя пользователя Discord','username',o.username,{max:150})+field('Discord ID (необязательно)','discordId',o.discordId,{pattern:'[0-9]{15,22}',max:22})+field('Заметка','notes',o.notes,{type:'textarea',max:2000});
 if(kind==='snippets')body=field('Название *','title',o.title,{required:true,max:180})+field('Язык','language',o.language||'JavaScript',{max:40})+field('Теги через запятую','tags',o.tags,{max:300})+field('Код','code',o.code,{type:'textarea',max:200000});
 if(kind==='tasks')body=field('Задача *','title',o.title,{required:true,max:180})+field('Срок','due',o.due||day(),{type:'date'})+field('Приоритет','priority',o.priority||'normal',{type:'select',choices:priorities})+field('Заметка','notes',o.notes,{type:'textarea',max:2000});
 if(kind==='mail')body=field('Название','label',o.label,{max:150})+field('Адрес почты *','email',o.email,{type:'email',required:true,max:254})+field('Провайдер','provider',o.provider||'gmail',{type:'select',choices:providers})+field('Заметка','notes',o.notes,{type:'textarea',max:2000});
 modal(prev?'Редактирование':modules[kind].action,kind==='accounts'?'Только общедоступные сведения о профиле.':'Изменения сохраняются на этом устройстве.',body,async form=>{
  const values=Object.fromEntries(new FormData(form));const required=kind==='accounts'?'name':kind==='mail'?'email':'title';if(!values[required]?.trim())throw Error('Заполните обязательное поле.');
  for(let k of Object.keys(values))if(k!=='code')values[k]=values[k].trim();
  const next={...o,...values,id:prev?.id||uid(),createdAt:prev?.createdAt||new Date().toISOString()};
  if(kind==='tasks')next.done=prev?.done||false;
  if(prev)arr[arr.indexOf(prev)]=next;else arr.unshift(next);
  log(kind,(prev?'Изменена запись: ':'Добавлена запись: ')+modules[kind].title,next.name||next.title||next.label||next.email);await save();render();toast('Сохранено');
 });
}
function remove(kind,id){
 let arr=data[kind],o=arr?.find(x=>x.id===id);if(!o||kind==='history')return;
 modal('Удалить запись?','Это действие нельзя отменить.','<p>'+esc(o.name||o.title||o.email)+'</p>',async()=>{data[kind]=arr.filter(x=>x.id!==id);log(kind,'Удалена запись',o.name||o.title||o.email);await save();render();toast('Запись удалена')},'Удалить');
}
async function toggle(id,checked){const task=data.tasks.find(t=>t.id===id);if(!task)return;task.done=checked;log('tasks',checked?'Задача выполнена':'Задача открыта снова',task.title);await save();render()}
async function action(a){
 const [verb,k,id]=a.split(':');if(verb==='add')return edit(k);if(verb==='edit')return edit(k,id);if(verb==='delete')return remove(k,id);if(verb==='cancel-modal')return closeModal();
 if(verb==='external')return api.external(k);
 if(verb==='copy'){const o=data.snippets.find(v=>v.id===k);if(o){await api.copy(o.code);toast('Код скопирован');}return;}
 if(verb==='choose-folder'){const r=await api.chooseFolder();if(r){fileState=r;log('files','Открыта рабочая папка',r.root.split(/[\\/]/).pop());await save();navigate('files')}return;}
 if(verb==='folder-up'){if(fileState?.rel){let parts=fileState.rel.split(/[\\/]/);parts.pop();fileState=await api.list(parts.join('/'));renderView();}return;}
 if(verb==='folder-refresh'){if(fileState){fileState=await api.list(fileState.rel);renderView();}return;}
 if(verb==='folder-reveal'){if(fileState)await api.reveal(fileState.rel);return;}
 if(verb==='file'||verb==='reveal'){const o=fileState?.items[Number(k)];if(!o)return;if(verb==='reveal')await api.reveal(o.rel);else if(o.kind==='folder'){fileState=await api.list(o.rel);renderView()}else await api.open(o.rel);return;}
 if(verb==='backup-export'){await queue.catch(()=>{});if(await api.exportBackup())toast('Резервная копия сохранена');return;}
 if(verb==='backup-import'){await queue.catch(()=>{});let imported=await api.importBackup();if(imported){data=imported;render();toast('Данные восстановлены');}return;}
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button');
 if(e.target===$('#overlay'))return closeModal();if(!target)return;
 if(target.dataset.page){navigate(target.dataset.page);return;}
 if(target.dataset.window){api[target.dataset.window]().catch(notifyError);return;}
 if(target.dataset.accent){data.settings.accent=target.dataset.accent;applyTheme();document.querySelectorAll('.swatch').forEach(el=>el.classList.toggle('active',el.dataset.accent===data.settings.accent));save().catch(()=>{});return;}
 if(target.dataset.action)action(target.dataset.action).catch(notifyError);
});
$('#modal-close').addEventListener('click',closeModal);
$('#modal-form').addEventListener('submit',async e=>{e.preventDefault();if(!modalAction||saving)return;saving=true;const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;try{await modalAction(e.target);saving=false;closeModal();}catch(err){notifyError(err);saving=false;submit.disabled=false;}});
document.addEventListener('submit',async e=>{if(e.target.id!=='settings-form')return;e.preventDefault();const f=new FormData(e.target);data.settings.name=String(f.get('name')).trim()||'Пользователь';data.settings.theme=f.get('theme');data.settings.motion=f.has('motion');log('settings','Настройки обновлены');try{await save();render();toast('Настройки сохранены')}catch{}});
document.addEventListener('change',e=>{if(e.target.id==='task-filter'){taskFilter=e.target.value;renderView()}if(e.target.dataset.toggle)toggle(e.target.dataset.toggle,e.target.checked).catch(notifyError)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#search')?.focus()}});
(async()=>{try{if(!api)throw Error('Запустите WhiteHub через Electron.');data=await api.get();render()}catch(e){$('#content').textContent='Не удалось запустить WhiteHub: '+e.message;notifyError(e)}})();
