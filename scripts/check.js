'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const version = require('../release-version.json').version;
const pkg = require('../package.json');
if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  throw new Error('release-version.json requires four numeric components');
}
if (version.split('.').slice(0, 3).join('.') !== pkg.version) {
  throw new Error('First three release-version components must match package.json version');
}
const files = ['main.js', 'preload.js', 'store.js'];
for (const dir of ['renderer','scripts','test','lib']) {
  for (const file of fs.readdirSync(path.join(root,dir),{ recursive:true })) {
    if (typeof file === 'string' && /\.(?:js|cjs)$/.test(file)) files.push(path.join(dir,file));
  }
}
for (const file of files) {
  const result = spawnSync(process.execPath,['--check',path.join(root,file)],{stdio:'inherit'});
  if(result.status !== 0) process.exit(1);
}
console.log('Version and syntax checks passed:',version);
