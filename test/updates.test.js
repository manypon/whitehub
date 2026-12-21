const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {compare,releaseAsset,parseChecksum,createUpdateService,API}=require('../lib/updates');
const version='1.1.0.1',name='WhiteHub-'+version+'-Setup-x64.exe';
const base='https://github.com/manypon/whitehub/releases/download/v'+version+'/';
const bytes=Buffer.from('fixture only, never executed'),hash=createHash('sha256').update(bytes).digest('hex');
const release={tag_name:'v'+version,draft:false,prerelease:false,assets:[{name,browser_download_url:base+name,size:bytes.length,digest:'sha256:'+hash},{name:name+'.sha256',browser_download_url:base+name+'.sha256',size:64+2+name.length+1}]};
function reply(body,url){return {ok:true,status:200,url,text:async()=>Buffer.from(body).toString(),body:(async function*(){yield Buffer.from(body)})()};}
test('all four release version components are compared',()=>{assert.equal(compare('1.0.0.10','1.0.0.2'),1);assert.equal(compare('1.1.0.0','1.0.99.99'),1);assert.equal(compare('1.0.0.0','1.0.0.0'),0);assert.throws(()=>compare('1.0.0<script>','1.0.0.0'))});
test('only exact stable release and canonical assets are accepted',()=>{assert.equal(releaseAsset(release,'1.1.0.0').downloadable,true);assert.equal(releaseAsset({...release,prerelease:true},'1.1.0.0'),null);assert.equal(releaseAsset({...release,assets:[{...release.assets[0],browser_download_url:'https://example.com/installer.exe'},release.assets[1]]},'1.1.0.0').downloadable,false);assert.equal(releaseAsset(release,version),null);assert.throws(()=>parseChecksum(hash+'  bad.exe\n',name))});
test('verified download succeeds and modified file is refused',async t=>{const folder=await fs.mkdtemp(path.join(os.tmpdir(),'whitehub-update-'));t.after(()=>fs.rm(folder,{recursive:true,force:true}));const fetchImpl=async url=>url===API?reply(JSON.stringify(release),url):url.endsWith('.sha256')?reply(hash+'  '+name+'\n',url):reply(bytes,url);const u=createUpdateService({current:'1.1.0.0',folder,fetchImpl,platform:'win32'});assert.equal((await u.check()).status,'available');assert.equal((await u.download()).status,'ready');const file=await u.verifiedFile();assert.deepEqual(await fs.readFile(file),bytes);await fs.writeFile(file,'modified');await assert.rejects(u.verifiedFile())});
test('checksum mismatch leaves no executable in update folder',async t=>{const folder=await fs.mkdtemp(path.join(os.tmpdir(),'whitehub-update-'));t.after(()=>fs.rm(folder,{recursive:true,force:true}));const fetchImpl=async url=>url===API?reply(JSON.stringify(release),url):url.endsWith('.sha256')?reply(hash+'  '+name+'\n',url):reply(Buffer.alloc(bytes.length,0),url);const u=createUpdateService({current:'1.1.0.0',folder,fetchImpl,platform:'win32'});await u.check();assert.equal((await u.download()).status,'error');assert.equal((await fs.readdir(folder)).length,0)});
