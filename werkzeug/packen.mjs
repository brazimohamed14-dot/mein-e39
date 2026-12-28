// Packt Einträge verschlüsselt nach d/. Aufruf: E39_CODE=… node werkzeug/packen.mjs neu.json [bilderordner]
//   neu.json: {"teile/t123":{…Felder…}}. Felder werden in vorhandene Einträge gemischt.
//   bilderordner: <id>.jpg für jede ID in "bilder". Ohne Argumente: aktuellen Stand anzeigen.
import {webcrypto as w} from 'node:crypto';import fs from 'node:fs';import path from 'node:path';
const D=path.join(import.meta.dirname,'../d/'),k=await w.subtle.importKey('raw',Buffer.from(process.env.E39_CODE,'base64url'),'AES-GCM',false,['encrypt','decrypt']);
const zu=async(n,b)=>{const iv=w.getRandomValues(new Uint8Array(12));fs.writeFileSync(D+n+'.bin',Buffer.concat([iv,Buffer.from(await w.subtle.encrypt({name:'AES-GCM',iv},k,b))]))};
const auf=async n=>{const b=fs.readFileSync(D+n+'.bin');return Buffer.from(await w.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12)))};
const j=fs.existsSync(D+'index.bin')?JSON.parse(await auf('index')):{docs:{}};const [,,neu,ordner]=process.argv;
if(!neu)console.log(JSON.stringify(j,null,1));else{for(const [p,d] of Object.entries(JSON.parse(fs.readFileSync(neu)))){if('fin' in d)throw Error('Fahrgestellnummer nicht hochladen');
 for(const i of d.bilder||[])if(!fs.existsSync(D+i+'.bin'))await zu(i,fs.readFileSync(path.join(ordner,i+'.jpg')));j.docs[p]={t:Date.now(),d:{...j.docs[p]?.d,...d}}}
 await zu('index',Buffer.from(JSON.stringify(j)));console.log(Object.keys(j.docs).length+' Einträge')}
