(() => {
 let installEvent=null;
 const installButton=document.querySelector('#native-install');
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installButton.classList.remove('hidden');});
 window.addEventListener('appinstalled',()=>{installEvent=null;installButton.classList.add('hidden');});
 installButton.addEventListener('click',async()=>{if(!installEvent)return;await installEvent.prompt();await installEvent.userChoice;installEvent=null;installButton.classList.add('hidden');});
 let registration=null;
 const previouslyControlled=Boolean(navigator.serviceWorker?.controller);
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(previouslyControlled&&!document.querySelector('#app-update')){const bar=document.createElement('div');bar.id='app-update';bar.textContent='The updated learning path is ready. ';const button=document.createElement('button');button.textContent='Reload app';button.onclick=()=>location.reload();bar.append(button);document.body.append(bar);}});
 if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(async r=>{registration=r;await navigator.serviceWorker.ready;document.querySelector('#offline-status').textContent='All topic cards, illustrations, quizzes, and source-page text are ready for offline use. Source images are saved as you open them. Download the full handbook below to save all page images and the PDF too (about 24 MB).';}).catch(()=>{document.querySelector('#offline-status').textContent='Offline setup did not finish. Keep this page open with a connection and reload to try again.';});}else{document.querySelector('#offline-status').textContent='This browser does not support offline setup. Use a current Safari, Chrome, or Edge browser.';}
 document.querySelector('#offline-download').addEventListener('click',async function(){
  const status=document.querySelector('#offline-progress');this.disabled=true;
  try{if(!('caches' in window))throw Error('Offline storage is not supported.');if(!registration)throw Error('Offline setup is not ready. Wait a moment and try again.');const cache=await caches.open('roadready-learning-2026-12-02-v5'),files=['practice/handbook.pdf',...Array.from({length:92},(_,i)=>`practice/pages/${i+1}.jpg`)];let completed=0;status.textContent=`Saving handbook: 0 / ${files.length} files`;
   const worker=async()=>{while(files.length){const path=files.shift(),url=new URL(path,location.href).href;let cached=await cache.match(url);if(!cached){const response=await fetch(url);if(!response.ok)throw Error('A source file could not be downloaded.');await cache.put(url,response);}completed++;status.textContent=`Saving handbook: ${completed} / 93 files`;}};
   await Promise.all([worker(),worker(),worker()]);status.textContent='All 92 page images and the PDF are saved for offline use on this device.';this.textContent='Refresh offline handbook';
  }catch(e){status.textContent=`Download incomplete. ${e.message} You can retry; already saved files will be kept.`;}finally{this.disabled=false;}
 });
})();
