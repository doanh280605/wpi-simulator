// Package the built Gordon model for the existing Netlify site. No browser QA.
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const buildDir=process.env.GORDON_BUILD_OUT??'labs/gordon-feedback-2026-12-14';
const out=process.env.GORDON_PACKAGE_OUT??'research/gordon-hosted-2026-12-14';
const staticDir=out+'/static';
await mkdir(staticDir+'/licenses',{recursive:true});
const inline=s=>s.replace(/<\/script/gi,'<\\/script'),hash=s=>createHash('sha256').update(s).digest('hex');
const identity=JSON.parse(await readFile(buildDir+'/identity.json','utf8')),built=identity.variants.find(v=>v.variant==='after');
let html=await readFile(buildDir+'/'+built.file,'utf8');
const review=inline(await readFile('tools/gordon-r07-review.js','utf8'));
if(hash(html)!==built.htmlSHA256||!html.includes('<script>'+review+'</script>')){
 throw new Error('Use the matching Gordon --release build for packaging.');
}
html=html.replace('<script>'+review+'</script>','');
html=html.replace("window.__GORDON_VARIANT__='after';window.__GORDON_ERRORS__=[];addEventListener('error',e=>__GORDON_ERRORS__.push(e.message));addEventListener('unhandledrejection',e=>__GORDON_ERRORS__.push(String(e.reason)));",'');
html=html.replace('window.__CAMPUS_DATA__=',"window.__CAMPUS_START__='gordon';window.__CAMPUS_DATA__=");
await writeFile(staticDir+'/index.html',html);await writeFile(staticDir+'/gordon.html',html);
const reviewPage=(start,time)=>html.replace("window.__CAMPUS_START__='gordon';",`window.__CAMPUS_START__='${start}';window.__CAMPUS_TEST_TIME__='${time}';`);
await writeFile(staticDir+'/gordon-daylight.html',reviewPage('gordon','2026-10-15T16:00:00Z'));
await writeFile(staticDir+'/gordon-night.html',reviewPage('gordon','2026-10-16T01:30:00Z'));
await writeFile(staticDir+'/unity-daylight.html',reviewPage('unity','2026-10-15T16:00:00Z'));
for(const name of ['THREE-LICENSE.txt','PEERJS-LICENSE.txt'])await cp('vendor/'+name,staticDir+'/licenses/'+name);
await cp('vendor/harvard/UPSTREAM.md',staticDir+'/licenses/HARVARD-UPSTREAM.md');
await writeFile(staticDir+'/_headers','/*\n  Cache-Control: no-cache\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
const release={release:process.env.GORDON_RELEASE_NAME??'Gordon Library feedback corrections',sourceCommit:process.env.CAMPUS_RELEASE_COMMIT??null,revision:identity.revision,bundleSHA256:built.bundleSHA256,dataPack:built.packId,buildingId:'87658319',fins:16,bays:15,visualReviewOwner:'user',automaticBrowserChecks:false,preservedUnityRelease:'eb8efc869f946e9d60acea6912ee8779cd8c7e69',gordonURL:'https://wpisimulator.netlify.app/gordon.html',nightURL:'https://wpisimulator.netlify.app/gordon-night.html',daylightURL:'https://wpisimulator.netlify.app/gordon-daylight.html',unityURL:'https://wpisimulator.netlify.app/unity-daylight.html'};
await writeFile(staticDir+'/release.json',JSON.stringify(release,null,2)+'\n');
const files={};for(const name of ['index.html','gordon.html','gordon-daylight.html','gordon-night.html','unity-daylight.html','release.json','_headers','licenses/THREE-LICENSE.txt','licenses/PEERJS-LICENSE.txt','licenses/HARVARD-UPSTREAM.md'])files[name]=hash(await readFile(staticDir+'/'+name));
await writeFile(out+'/prepared-release.json',JSON.stringify({...release,files,staticDirectory:staticDir,status:'prepared; GitHub and Netlify publication pending'},null,2)+'\n');
console.log(JSON.stringify({out,bundle:built.bundleSHA256,files:Object.keys(files).length,htmlBytes:Buffer.byteLength(html)}));
