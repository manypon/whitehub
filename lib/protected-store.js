'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {normalize,initial} = require('../store');
const FORMAT = 'whitehub.os-encrypted.v1';
const MAX_BYTES = 30 * 1024 * 1024;
function makeProtectedStore(file, protection) {
  function requireProtection(){
    if(!protection.available())throw new Error('Системное шифрование недоступно. Запись отключена, чтобы не сохранять данные открытым текстом.');
  }
  async function save(data){
    requireProtection();
    const plain=JSON.stringify(normalize(data));
    if(Buffer.byteLength(plain)>MAX_BYTES)throw new Error('Размер локальных записей превышает допустимый предел.');
    const payload=JSON.stringify({format:FORMAT,ciphertext:protection.encrypt(plain).toString('base64')});
    const tmp=file+'.'+randomUUID()+'.tmp';
    await fs.mkdir(path.dirname(file),{recursive:true});
    try{
      await fs.writeFile(tmp,payload,{mode:0o600,flag:'wx'});
      await fs.rename(tmp,file);
    }finally{await fs.rm(tmp,{force:true}).catch(()=>{});}
  }
  async function load(){
    let raw;
    try{
      const meta=await fs.stat(file);
      if(meta.size>MAX_BYTES*2)throw new Error('Файл данных слишком большой.');
      raw=await fs.readFile(file,'utf8');
    }catch(err){if(err.code==='ENOENT')return {data:initial(),encrypted:protection.available(),migrated:false};throw err;}
    const doc=JSON.parse(raw);
    if(doc?.format===FORMAT){
      requireProtection();
      if(typeof doc.ciphertext!=='string'||!doc.ciphertext)throw new Error('Повреждён зашифрованный файл.');
      const decoded=JSON.parse(protection.decrypt(Buffer.from(doc.ciphertext,'base64')));
      return {data:normalize(decoded),encrypted:true,migrated:false};
    }
    if(doc?.version!==1||!Array.isArray(doc.accounts)||!Array.isArray(doc.snippets)||!Array.isArray(doc.tasks)||!Array.isArray(doc.mail))
      throw new Error('Неизвестный формат файла. Исходные данные не изменены.');
    requireProtection();
    const data=normalize(doc);
    await save(data);
    return {data,encrypted:true,migrated:true};
  }
  return {load,save,available:()=>protection.available()};
}
module.exports={makeProtectedStore,FORMAT};
