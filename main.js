const {app,BrowserWindow,ipcMain,dialog,shell,clipboard,safeStorage,Tray,Menu,nativeImage} = require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {normalize,initial}=require('./store');
const {makeProtectedStore}=require('./lib/protected-store');
const {createUpdateService,RELEASE_PAGE}=require('./lib/updates');
const {version:releaseVersion}=require('./release-version.json');
app.setName('WhiteHub');
let win, rootFolder=null, data=initial(), saveChain=Promise.resolve(),tray=null,isQuitting=false,quitPending=false;
const appIcon=path.join(__dirname,'assets','whitehub.png');
const storePath=()=>path.join(app.getPath('userData'),'whitehub.json');
let protectedStore,updater,updateTimer;
const protection={available:()=>safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||safeStorage.getSelectedStorageBackend()!=='basic_text'),encrypt:s=>safeStorage.encryptString(s),decrypt:b=>safeStorage.decryptString(b)};
const external={
  discord:'https://discord.com/app', discordLogin:'https://discord.com/login',
  discordHelp:'https://support.discord.com/', gmail:'https://mail.google.com/',
  outlook:'https://outlook.live.com/mail/',yandex:'https://mail.yandex.ru/',
  mailru:'https://e.mail.ru/',proton:'https://mail.proton.me/'
};
async function persist(next){
 const payload=normalize(next);
 const operation=saveChain.catch(()=>{}).then(async()=>{
  await protectedStore.save(payload); data=payload;
  return true;
 });
 saveChain=operation; return operation;
}
async function load(){
 protectedStore=makeProtectedStore(storePath(),protection);
 const result=await protectedStore.load();data=result.data;
}
function checkSender(e){if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Запрос отклонён');}
function handle(name,fn){ipcMain.handle(name,async(e,...args)=>{checkSender(e);return fn(...args);});}
async function safePath(rel=''){
 if(!rootFolder)throw Error('Сначала выберите папку');
 const root=await fs.realpath(rootFolder);
 if(typeof rel!=='string'||path.isAbsolute(rel))throw Error('Недопустимый путь');
 const target=await fs.realpath(path.resolve(root,rel));
 const inside=path.relative(root,target);
 if(inside.startsWith('..'+path.sep)||inside==='..'||path.isAbsolute(inside))throw Error('Путь вне выбранной папки');
 return target;
}
async function listing(rel=''){
 const target=await safePath(rel);
 const entries=await fs.readdir(target,{withFileTypes:true});
 const items=await Promise.all(entries.slice(0,1500).map(async entry=>{
  if(entry.isSymbolicLink()) return null;
  let info;try{info=await fs.stat(path.join(target,entry.name));}catch{return null;}
  if(!entry.isDirectory()&&!entry.isFile())return null;
  return {name:entry.name,kind:entry.isDirectory()?'folder':'file',size:entry.isFile()?info.size:0,modified:info.mtime.toISOString(),rel:path.join(rel,entry.name)};
 }));
 return {root:rootFolder,rel,items:items.filter(Boolean).sort((a,b)=>(a.kind==='folder'?0:1)-(b.kind==='folder'?0:1)||a.name.localeCompare(b.name,'ru')),truncated:entries.length>1500};
}
function register(){
 handle('app:version',()=>releaseVersion);
 handle('store:get',()=>data);
 handle('updates:status',()=>updater.get());
 handle('updates:check',()=>updater.check({force:true}));
 handle('updates:download',()=>updater.download());
 handle('updates:reveal',async()=>{const file=await updater.verifiedFile();shell.showItemInFolder(file);return true;});
 handle('updates:page',()=>shell.openExternal(RELEASE_PAGE));
 handle('store:protection',()=>({available:protectedStore.available(),encrypted:protectedStore.available(),provider:process.platform==='win32'?'Windows DPAPI':'Системное хранилище'}));
 handle('store:save',next=>persist(next));
 handle('window:min',()=>win.minimize());
 handle('window:max',()=>win.isMaximized()?win.unmaximize():win.maximize());
 handle('window:close',()=>win.close());
 handle('window:hide',()=>{if(tray){win.hide();return true;}return false;});
 handle('system:copy',v=>{if(typeof v!=='string'||v.length>200000)throw Error('Некорректный текст');clipboard.writeText(v);return true;});
 handle('system:external',key=>{if(!Object.hasOwn(external,key))throw Error('Недопустимая ссылка');return shell.openExternal(external[key]);});
 handle('files:choose',async()=>{const r=await dialog.showOpenDialog(win,{properties:['openDirectory']});if(r.canceled)return null;rootFolder=r.filePaths[0];return listing();});
 handle('files:list',listing);
 handle('files:reveal',async rel=>{const target=await safePath(rel); const s=await fs.stat(target);s.isDirectory()?await shell.openPath(target):shell.showItemInFolder(target);return true;});
 handle('files:open',async rel=>{const target=await safePath(rel);const s=await fs.stat(target);if(!s.isFile())throw Error('Выберите файл');const result=await shell.openPath(target);if(result)throw Error(result);return true;});
 handle('backup:export',async()=>{await saveChain.catch(()=>{});const confirm=await dialog.showMessageBox(win,{type:'warning',title:'Экспорт открытого JSON',message:'Резервная копия JSON не зашифрована. Храните её в защищённом месте.',buttons:['Отмена','Экспортировать'],defaultId:0,cancelId:0});if(confirm.response!==1)return false;const r=await dialog.showSaveDialog(win,{defaultPath:'WhiteHub-backup.json',filters:[{name:'JSON',extensions:['json']}]});if(r.canceled)return false;await fs.writeFile(r.filePath,JSON.stringify(data,null,2),'utf8');return true;});
 handle('backup:import',async()=>{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'JSON',extensions:['json']}]});if(r.canceled)return null;let stat=await fs.stat(r.filePaths[0]);if(stat.size>20*1024*1024)throw Error('Резервная копия слишком большая');let parsed=JSON.parse(await fs.readFile(r.filePaths[0],'utf8'));if(parsed?.version!==1||!Array.isArray(parsed.tasks)||!Array.isArray(parsed.snippets)||!Array.isArray(parsed.accounts)||!Array.isArray(parsed.mail))throw Error('Это не резервная копия WhiteHub v1');const confirmation=await dialog.showMessageBox(win,{type:'warning',buttons:['Отмена','Заменить данные'],defaultId:0,cancelId:0,title:'Восстановление',message:'Заменить текущие данные содержимым резервной копии?'});if(confirmation.response!==1)return null;await persist(parsed);return data;});
}
function setupUpdates(){
 updater=createUpdateService({current:releaseVersion,folder:path.join(app.getPath('userData'),'updates'),onState:state=>{if(win&&!win.isDestroyed())win.webContents.send('updates:changed',state);}});
 const tick=async()=>{if(!data.settings.autoUpdate)return;const state=await updater.check();if(data.settings.autoDownload&&state.status==='available'&&state.canDownload&&process.platform==='win32')await updater.download()};
 setTimeout(()=>tick().catch(()=>{}),2500).unref();
 updateTimer=setInterval(()=>tick().catch(()=>{}),6*60*60*1000);updateTimer.unref();
}
function showWindow(){
 if(!app.isReady()||!updater||isQuitting)return;
 if(!win){createWindow();return;}
 if(win.isMinimized())win.restore();
 win.show();win.focus();
}
function createTray(){
 try{
  const image=nativeImage.createFromPath(appIcon).resize({width:24,height:24});
  if(image.isEmpty())return;
  tray=new Tray(image);
  tray.setToolTip('WhiteHub');
  tray.setContextMenu(Menu.buildFromTemplate([
   {label:'Открыть WhiteHub',click:showWindow},
   {label:'Проверить обновления',click:()=>{showWindow();updater.check({force:true}).catch(()=>{});}},
   {type:'separator'},
   {label:'Выход',click:()=>app.quit()}
  ]));
  tray.on('click',showWindow);
 }catch(err){console.warn('Tray unavailable:',err.message);tray=null;}
}
function createWindow(){
 win=new BrowserWindow({width:1440,height:880,minWidth:920,minHeight:620,frame:false,show:false,icon:appIcon,backgroundColor:'#101116',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 win.loadFile(path.join(__dirname,'renderer','index.html'));
 win.once('ready-to-show',()=>win.show());
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 win.on('close',e=>{if(!isQuitting&&data.settings.closeToTray&&tray){e.preventDefault();win.hide();}});
 win.on('closed',()=>{win=null;rootFolder=null;});
}
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',showWindow);
 app.on('activate',()=>{if(app.isReady()&&updater)showWindow();});
 app.on('before-quit',e=>{isQuitting=true;if(!quitPending){e.preventDefault();quitPending=true;clearInterval(updateTimer);saveChain.catch(()=>{}).finally(()=>{tray?.destroy();tray=null;app.quit();});}});
 app.whenReady().then(async()=>{try{await load();setupUpdates();register();createTray();createWindow();}catch(err){dialog.showErrorBox('WhiteHub: данные не открыты','Исходный файл сохранён без изменений. '+err.message);app.quit();}});
 app.on('window-all-closed',()=>app.quit());
}
