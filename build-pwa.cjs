'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const src = path.join(__dirname,'MainEi','Web');
const out = path.join(__dirname,'dist-pwa');
const files = ['index.html','app.js','cloud.js','style.css','logo.webp','manifest.webmanifest','pwa.js','pwa-icon-180.png','pwa-icon-192.png','pwa-icon-512.png'];
const data = files.map(f => [f,fs.readFileSync(path.join(src,f))]);
const cloud = data.find(([f])=>f==='cloud.js')[1].toString('utf8');
if (!/key\s*:\s*['"]sb_publishable_[A-Za-z0-9_-]+['"]/.test(cloud) || cloud.includes('HIER_PUBLISHABLE_KEY_EINFUEGEN') || /sb_secret_[A-Za-z0-9_-]+/.test(cloud)) {
  throw Error('cloud.js: Nur die bereits konfigurierte MainEi-3.1-Datei mit Publishable Key verwenden. Kein Secret Key.');
}
const template = fs.readFileSync(path.join(__dirname,'pwa-sw.template.js'),'utf8');
const hash = crypto.createHash('sha256');
for (const [f,b] of data) hash.update(f).update(b);
hash.update(template);
const version = hash.digest('hex').slice(0,20);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for (const [f,b] of data) fs.writeFileSync(path.join(out,f),b);
fs.writeFileSync(path.join(out,'sw.js'),template.replace('__VERSION__',version).replace('__FILES__',JSON.stringify(files)));
fs.writeFileSync(path.join(out,'_headers'),`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, nofollow
  X-Frame-Options: DENY
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/
  Cache-Control: no-cache
`);
console.log('MainEi PWA bereit:',version, '–',files.length,'statische Dateien.');
