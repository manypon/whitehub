const crypto = require('node:crypto');
const string = (x, max = 500) => typeof x === 'string' ? x.slice(0, max) : '';
const id = x => /^[a-zA-Z0-9_-]{1,80}$/.test(x || '') ? x : crypto.randomUUID();
const date = x => /^\d{4}-\d{2}-\d{2}$/.test(x || '') ? x : '';
const choice = (x, values, fallback) => values.includes(x) ? x : fallback;
const safeList = (x, fn) => Array.isArray(x) ? x.slice(0, 10000).filter(o => o && typeof o === 'object').map(fn) : [];
const common = x => ({id:id(x.id),createdAt:string(x.createdAt,50)||new Date().toISOString()});
const initial = () => ({version:1, accounts:[], snippets:[], tasks:[], mail:[], history:[], settings:{name:'Пользователь',theme:'dark',accent:'amber',motion:true,autoUpdate:true,autoDownload:false,closeToTray:false,density:'comfortable',startPage:'home'}});
function normalize(x) {
  const d=initial();
  if(!x || typeof x!=='object') return d;
  d.accounts=safeList(x.accounts,o=>({...common(o),name:string(o.name,150),username:string(o.username,150),discordId:/^\d{15,22}$/.test(o.discordId||'')?o.discordId:'',notes:string(o.notes,2000)})).filter(o=>o.name.trim());
  d.snippets=safeList(x.snippets,o=>({...common(o),title:string(o.title,180),language:string(o.language,40),tags:string(o.tags,300),code:string(o.code,200000)})).filter(o=>o.title.trim());
  d.tasks=safeList(x.tasks,o=>({...common(o),title:string(o.title,180),notes:string(o.notes,2000),due:date(o.due),priority:choice(o.priority,['low','normal','high'],'normal'),done:o.done===true})).filter(o=>o.title.trim());
  d.mail=safeList(x.mail,o=>({...common(o),label:string(o.label,150),email:string(o.email,254),provider:choice(o.provider,['gmail','outlook','yandex','mailru','proton','other'],'other'),notes:string(o.notes,2000)})).filter(o=>o.email.trim());
  d.history=safeList(x.history,o=>({id:id(o.id),type:choice(o.type,['accounts','snippets','tasks','mail','settings','files'],'settings'),title:string(o.title,180),detail:string(o.detail,180),at:string(o.at,50)})).slice(0,100);
  if(x.settings&&typeof x.settings==='object') d.settings={name:string(x.settings.name,80)||'Пользователь',theme:choice(x.settings.theme,['dark','light'],'dark'),accent:choice(x.settings.accent,['amber','purple','blue','green','pink'],'amber'),motion:x.settings.motion!==false,autoUpdate:x.settings.autoUpdate!==false,autoDownload:x.settings.autoDownload===true,closeToTray:x.settings.closeToTray===true,density:choice(x.settings.density,['comfortable','compact'],'comfortable'),startPage:choice(x.settings.startPage,['home','accounts','snippets','files','tasks','mail','settings'],'home')};
  return d;
}
module.exports={initial,normalize};
