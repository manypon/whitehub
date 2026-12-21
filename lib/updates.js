'use strict';
const fs=require('node:fs/promises');
const {createReadStream}=require('node:fs');
const {createHash,randomUUID}=require('node:crypto');
const path=require('node:path');
const REPO='manypon/whitehub';
const RELEASE_PAGE='https://github.com/'+REPO+'/releases/latest';
const API='https://api.github.com/repos/'+REPO+'/releases/latest';
const MAX=400*1024*1024;
const VERSION=/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
function compare(a,b){
  if(!VERSION.test(a)||!VERSION.test(b))throw new Error('Invalid release version');
  const av=a.split('.').map(Number),bv=b.split('.').map(Number);
  for(let i=0;i<4;i++){if(av[i]!==bv[i])return av[i]>bv[i]?1:-1}
  return 0;
}
function releaseAsset(release,current){
 if(!release||release.draft||release.prerelease||typeof release.tag_name!=='string'||!release.tag_name.startsWith('v'))return null;
 const version=release.tag_name.slice(1);
 if(!VERSION.test(version)||compare(version,current)<=0)return null;
 const name='WhiteHub-'+version+'-Setup-x64.exe',checksumName=name+'.sha256';
 const items=Array.isArray(release.assets)?release.assets:[];
 const base='https://github.com/'+REPO+'/releases/download/v'+version+'/';
 const find=n=>items.find(a=>a&&a.name===n&&a.browser_download_url===base+n);
 const asset=find(name),checksum=find(checksumName);
 const valid=asset&&checksum&&Number.isSafeInteger(asset.size)&&asset.size>0&&asset.size<=MAX&&Number.isSafeInteger(checksum.size)&&checksum.size<=1024&&checksum.size>0;
 return {version,name,url:base+name,checksumUrl:base+checksumName,size:valid?asset.size:0,digest:valid&&typeof asset.digest==='string'?asset.digest:null,downloadable:!!valid};
}
function parseChecksum(text,name){
 const m=/^([a-fA-F0-9]{64})[ \t]+\*?([^\r\n]+)\r?\n?$/.exec(text);
 if(!m||m[2]!==name)throw Error('Некорректная контрольная сумма обновления.');
 return m[1].toLowerCase();
}
function trustedAssetResponse(response){
 const u=new URL(response.url);
 return u.protocol==='https:'&&['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com'].includes(u.hostname);
}
async function hashFile(file){
 const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');
}
function createUpdateService({current,folder,fetchImpl=fetch,onState=()=>{},platform=process.platform}){
 let state={status:'idle',current,version:null,progress:0,message:'Обновления ещё не проверялись.',canDownload:false,checkedAt:null};
 let latest=null,checking=null,downloading=null,readyFile=null,readyHash=null,lastCheck=0;
 const set=(patch)=>{state={...state,...patch};onState({...state});return {...state};};
 const get=()=>({...state});
 const request=(url,options={})=>fetchImpl(url,{headers:{'User-Agent':'WhiteHub-updater','Accept':'application/octet-stream'},signal:AbortSignal.timeout(options.timeout||15000),redirect:options.metadata?'error':'follow',...options.init});
 async function check({force=false}={}){
  if(downloading)return get();if(checking)return checking;if(!force&&state.status==='ready')return get();
  if(!force&&lastCheck&&Date.now()-lastCheck<60_000)return get();
  checking=(async()=>{
   try{
    lastCheck=Date.now();set({status:'checking',message:'Проверяем официальный GitHub Releases…'});
    const response=await request(API,{metadata:true,init:{headers:{'User-Agent':'WhiteHub-updater','Accept':'application/vnd.github+json'}}});
    if(!response.ok)throw Error('GitHub недоступен (HTTP '+response.status+').');
    const text=await response.text();if(Buffer.byteLength(text)>2*1024*1024)throw Error('Ответ GitHub слишком большой.');
    const candidate=releaseAsset(JSON.parse(text),current);const checkedAt=new Date().toISOString();
    if(!candidate){latest=null;return set({status:'current',version:null,canDownload:false,progress:0,message:'Установлена актуальная версия.',checkedAt});}
    latest=candidate;
    if(readyFile&&readyHash&&state.version===candidate.version){
     try{if(await hashFile(readyFile)===readyHash)return set({status:'ready',version:candidate.version,canDownload:true,progress:100,message:'Обновление проверено и готово к установке.',checkedAt});}catch{}
    }
    readyFile=null;readyHash=null;
    return set({status:'available',version:candidate.version,canDownload:candidate.downloadable,progress:0,message:candidate.downloadable?'Доступно новое обновление.':'Откройте страницу релиза, чтобы скачать обновление.',checkedAt});
   }catch(e){return set({status:'error',message:e.message||'Не удалось проверить обновления.',checkedAt:new Date().toISOString()});}
   finally{checking=null;}
  })();
  return checking;
 }
 async function download(){
  if(downloading)return downloading;
  if(platform!=='win32')throw Error('Автоматическое скачивание установщика доступно на Windows.');
  if(!latest?.downloadable||!['available','ready','error'].includes(state.status))throw Error('Нет подходящего обновления для скачивания.');
  const item={...latest};
  downloading=(async()=>{
   let tmp,handle;
   try{
    set({status:'downloading',progress:0,message:'Скачиваем и проверяем установщик…'});
    const hashResponse=await request(item.checksumUrl);
    if(!hashResponse.ok||!trustedAssetResponse(hashResponse))throw Error('Не удалось получить контрольную сумму из GitHub.');
    const hashText=await hashResponse.text();if(hashText.length>1024)throw Error('Контрольная сумма слишком большая.');
    const expected=parseChecksum(hashText,item.name);
    if(item.digest&&item.digest!=='sha256:'+expected)throw Error('Контрольные суммы GitHub не совпадают.');
    await fs.mkdir(folder,{recursive:true});
    const dest=path.join(folder,item.name);
    const cached=await fs.stat(dest).catch(()=>null);
    if(cached?.isFile()&&cached.size===item.size&&await hashFile(dest)===expected){
     await fs.writeFile(dest+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\n');
     readyFile=dest;readyHash=expected;return set({status:'ready',progress:100,message:'Обновление проверено. Откройте установщик самостоятельно.'});
    }
    tmp=path.join(folder,item.name+'.'+randomUUID()+'.part');handle=await fs.open(tmp,'wx',0o600);
    const response=await request(item.url,{timeout:10*60*1000});
    if(!response.ok||!response.body||!trustedAssetResponse(response))throw Error('Не удалось скачать установщик из GitHub.');
    let size=0,last=0;const digest=createHash('sha256');
    for await(const bytes of response.body){
     const chunk=Buffer.from(bytes);size+=chunk.length;
     if(size>item.size||size>MAX)throw Error('Размер файла не соответствует релизу.');
     digest.update(chunk);await handle.writeFile(chunk);
     const progress=Math.min(99,Math.floor(size*100/item.size));
     if(progress!==last){last=progress;set({progress});}
    }
    await handle.close();handle=null;
    if(size!==item.size||digest.digest('hex')!==expected)throw Error('Проверка SHA-256 не пройдена. Установщик удалён.');
    await fs.writeFile(tmp+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\n');
    await fs.rename(tmp,dest);tmp=null;
    readyFile=dest;readyHash=expected;
    return set({status:'ready',progress:100,message:'Обновление проверено. Откройте установщик самостоятельно.'});
   }catch(e){readyFile=null;readyHash=null;return set({status:'error',message:e.message||'Скачивание не удалось.',progress:0});}
   finally{if(handle)await handle.close().catch(()=>{});if(tmp)await fs.rm(tmp,{force:true}).catch(()=>{});if(tmp)await fs.rm(tmp+':Zone.Identifier',{force:true}).catch(()=>{});downloading=null;}
  })();
  return downloading;
 }
 async function verifiedFile(){
  if(state.status!=='ready'||!readyFile||!readyHash)throw Error('Сначала скачайте обновление.');
  if(await hashFile(readyFile)!==readyHash){readyFile=null;readyHash=null;set({status:'error',message:'Установщик был изменён. Скачайте его снова.'});throw Error('Контрольная сумма не совпадает.');}
  return readyFile;
 }
 return {get,check,download,verifiedFile};
}
module.exports={compare,releaseAsset,parseChecksum,createUpdateService,RELEASE_PAGE,API};
