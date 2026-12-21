const {contextBridge,ipcRenderer}=require('electron');
const call=(channel,...args)=>ipcRenderer.invoke(channel,...args);
contextBridge.exposeInMainWorld('whitehub',Object.freeze({
 version:()=>call('app:version'),get:()=>call('store:get'),protection:()=>call('store:protection'),save:d=>call('store:save',d),
 minimize:()=>call('window:min'),maximize:()=>call('window:max'),close:()=>call('window:close'),hide:()=>call('window:hide'),
 copy:t=>call('system:copy',t),external:k=>call('system:external',k),
 chooseFolder:()=>call('files:choose'),list:r=>call('files:list',r),open:r=>call('files:open',r),reveal:r=>call('files:reveal',r),
 exportBackup:()=>call('backup:export'),importBackup:()=>call('backup:import'),
 updateStatus:()=>call('updates:status'),checkUpdate:()=>call('updates:check'),downloadUpdate:()=>call('updates:download'),revealUpdate:()=>call('updates:reveal'),releasePage:()=>call('updates:page'),
 onUpdate:callback=>{if(typeof callback!=='function')return;ipcRenderer.on('updates:changed',(_event,state)=>callback(state));}
}));
