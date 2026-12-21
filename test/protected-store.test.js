const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {initial}=require('../store');
const {makeProtectedStore,FORMAT}=require('../lib/protected-store');
// Test adapter uses a random test key; production uses Electron's OS protected storage.
const key=crypto.randomBytes(32);
const protection={available:()=>true,encrypt(s){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);const encrypted=Buffer.concat([c.update(s,'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),encrypted]);},decrypt(buf){const d=crypto.createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));d.setAuthTag(buf.subarray(12,28));return Buffer.concat([d.update(buf.subarray(28)),d.final()]).toString('utf8');}};
async function fixture(t){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'whitehub-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));return path.join(dir,'whitehub.json')}
test('encrypted round trip does not leave record content on disk',async t=>{const file=await fixture(t);const store=makeProtectedStore(file,protection);const d=initial();d.tasks.push({id:'1',title:'private-example-record'});await store.save(d);const raw=await fs.readFile(file,'utf8');assert.equal(JSON.parse(raw).format,FORMAT);assert.ok(!raw.includes('private-example-record'));assert.equal((await store.load()).data.tasks[0].title,'private-example-record')});
test('legacy store migrates without losing records',async t=>{const file=await fixture(t);const d=initial();d.snippets.push({id:'2',title:'fixture',code:'const n=1'});await fs.writeFile(file,JSON.stringify(d));const store=makeProtectedStore(file,protection);const result=await store.load();assert.equal(result.migrated,true);assert.equal(result.data.snippets[0].code,'const n=1');assert.equal(JSON.parse(await fs.readFile(file,'utf8')).format,FORMAT)});
test('unavailable OS encryption preserves legacy file and refuses writes',async t=>{const file=await fixture(t);const raw=JSON.stringify(initial());await fs.writeFile(file,raw);const store=makeProtectedStore(file,{available:()=>false});await assert.rejects(store.load());await assert.rejects(store.save(initial()));assert.equal(await fs.readFile(file,'utf8'),raw)});
test('corrupt encrypted file is not overwritten or reset',async t=>{const file=await fixture(t);const raw=JSON.stringify({format:FORMAT,ciphertext:'bad'});await fs.writeFile(file,raw);await assert.rejects(makeProtectedStore(file,protection).load());assert.equal(await fs.readFile(file,'utf8'),raw)});
