const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const executablePath=process.env.WHITEHUB_CHROMIUM_PATH;
 const browser=await chromium.launch({headless:true,...(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage']}:{} )});
 const p=await browser.newPage({viewport:{width:1440,height:880}});
 let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.addInitScript(()=>{let db={version:1,accounts:[],snippets:[],tasks:[],mail:[],history:[],settings:{name:'Пользователь',theme:'dark',accent:'amber',motion:true,autoUpdate:true,autoDownload:false,closeToTray:false,density:'comfortable',startPage:'home'}};window.whitehub={get:async()=>structuredClone(db),version:async()=> '1.1.0.0',protection:async()=>({available:true,encrypted:true,provider:'Windows DPAPI'}),updateStatus:async()=>({status:'idle',message:'Не проверено',progress:0}),checkUpdate:async()=>({status:'available',version:'1.1.0.1',canDownload:true,message:'Доступно новое обновление.',progress:0}),downloadUpdate:async()=>({status:'ready',version:'1.1.0.1',canDownload:true,message:'Файл проверен.',progress:100}),revealUpdate:async()=>true,releasePage:async()=>true,hide:async()=>true,save:async x=>{db=structuredClone(x);return true},minimize:async()=>{},maximize:async()=>{},close:async()=>{},copy:async()=>true,external:async()=>true,chooseFolder:async()=>({root:'C:\\Projects',rel:'',items:[{name:'test.txt',kind:'file',size:1024,rel:'test.txt',modified:new Date().toISOString()}]}),list:async()=>({root:'C:\\Projects',rel:'',items:[]}),open:async()=>true,reveal:async()=>true,exportBackup:async()=>true,importBackup:async()=>null};});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../renderer/index.html')).href);
 await p.locator('.feature').first().waitFor();
 async function add(type,fields){await p.locator('[data-action="add:'+type+'"]').first().click();for(const [k,v] of Object.entries(fields))await p.locator('#field-'+k).fill(v);await p.locator('#modal-form button[type=submit]').click();await p.locator('#overlay').waitFor({state:'hidden'});}
 await add('accounts',{name:'Test Account',username:'testname',discordId:'123456789012345678'});
 await add('snippets',{title:'Example snippet',code:'const n = 42;'});
 await add('tasks',{title:'Test Task'});
 await add('mail',{label:'Test mail',email:'test@example.com'});
 await p.locator('.task-row input').check();await p.waitForTimeout(100);
 assert.equal(await p.locator('.task-row.done').count(),1);
 await p.locator('#search').fill('Example snippet');assert.ok(await p.getByText('Example snippet',{exact:true}).isVisible());
 await p.locator('#search').fill('');
 if(process.env.WHITEHUB_SCREENSHOT){await p.waitForTimeout(3900);await p.screenshot({path:process.env.WHITEHUB_SCREENSHOT});}
 await p.locator('nav [data-page="snippets"]').click();
 assert.ok(await p.getByText('Example snippet',{exact:true}).isVisible());
 await p.locator('[data-action^="edit:snippets:"]').click();
 await p.locator('#field-title').fill('Updated snippet');await p.locator('#modal-form button[type=submit]').click();await p.locator('#overlay').waitFor({state:'hidden'});
 assert.ok(await p.getByText('Updated snippet',{exact:true}).isVisible());
 await p.locator('[data-action^="delete:snippets:"]').click();await p.locator('#modal-form button[type=submit]').click();await p.locator('#overlay').waitFor({state:'hidden'});assert.equal(await p.locator('article.record').count(),0);
 await p.locator('nav [data-page="files"]').click();await p.locator('[data-action="choose-folder"]').first().click();await p.getByText('test.txt').waitFor();
 await p.locator('nav [data-page="settings"]').click();await p.locator('#theme').selectOption('light');await p.getByRole('button',{name:'Сохранить настройки'}).click();await p.waitForTimeout(100);assert.ok(await p.locator('body.light').count());
 await p.locator('#density').selectOption('compact');await p.locator('input[name="closeToTray"]').check();await p.getByRole('button',{name:'Сохранить настройки'}).click();await p.waitForTimeout(100);assert.ok(await p.locator('body.compact').count());assert.ok(await p.locator('input[name="closeToTray"]').isChecked());
 assert.ok(await p.getByText('Шифрование включено',{exact:true}).isVisible());
 await p.getByRole('button',{name:'Проверить обновления'}).click();await p.getByRole('button',{name:'Скачать установщик'}).waitFor();await p.getByRole('button',{name:'Скачать установщик'}).click();await p.getByRole('button',{name:'Открыть папку обновления'}).waitFor();assert.ok(await p.locator('#update-card-body').getByText('Файл проверен.',{exact:true}).isVisible());
 await p.locator('nav [data-page="home"]').click();assert.ok(await p.locator('.feature').first().isVisible());
 assert.deepEqual(errors,[]);await browser.close();console.log('Renderer UI smoke tests passed (mocked Electron IPC).');
})().catch(e=>{console.error(e);process.exit(1)});
