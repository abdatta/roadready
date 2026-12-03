/* Card listening and contextual notes. Uses device speech and browser-local storage. */
window.createStudyExtras = function(api) {
 'use strict';
 const esc=api.escape;
 const icons={
  speaker:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',play:'<path d="m8 5 11 7-11 7V5Z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',
  note:'<path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m17 3 4 4-9 9-5 1 1-5 9-9Z"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',edit:'<path d="m16 3 5 5-12 12H4v-5L16 3Z"/>'
 };
 const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const synth=window.speechSynthesis;
 const supported=Boolean(synth&&window.SpeechSynthesisUtterance);
 let auto=false,voiceURI='';
 try{const prefs=JSON.parse(localStorage.getItem('roadready-read-aloud-v1'));auto=prefs?.autoplay===true;voiceURI=prefs?.voiceURI||'';}catch{}
 let speakingId=null,paused=false,starting=false,utterance=null,chunkIndex=0,chunks=[],generation=0,lastContext='';
 let drawerContext=null,editingId=null,scope='module',closeTimer=null,wasOpen=false;
 const draftsKey='roadready-context-note-drafts-v1';
 let drafts={};try{drafts=JSON.parse(localStorage.getItem(draftsKey))||{};}catch{}
 const host=document.createElement('div');host.id='study-extras';
 host.innerHTML=`<button class="notes-bubble hidden" id="notes-bubble" aria-label="Open module notes" title="Module notes">${icon('note')}<span class="bubble-count hidden"></span></button>
 <aside id="listening-bar" class="listening-bar hidden" aria-label="Read-aloud controls"><button class="round-control" data-listen-action="pause" aria-label="Pause reading">${icon('pause')}</button><div class="listening-title"><span id="listening-state">Reading</span><strong id="listening-card-title"></strong></div><label class="listen-auto"><input type="checkbox" data-speech-auto>Autoplay</label><button class="round-control" data-listen-action="stop" aria-label="Stop reading">${icon('stop')}</button></aside>
 <dialog id="notes-drawer" class="notes-drawer" aria-labelledby="drawer-title"><div class="drawer-header"><div><span class="eyebrow" id="drawer-module"></span><h2 id="drawer-title">Your notes</h2></div><button class="round-control" id="close-notes" aria-label="Close notes">${icon('close')}</button></div>
 <div class="drawer-scroll"><p id="drawer-explanation" class="notice"></p><label for="drawer-topic" id="drawer-topic-label">Attach to</label><select id="drawer-topic"></select>
 <label for="drawer-note-text" class="drawer-write-label" id="drawer-write-label">New note</label><textarea id="drawer-note-text" placeholder="What would help you remember this rule?"></textarea><p class="draft-status" id="drawer-draft-status">Draft saves as you type.</p><div class="drawer-save-row"><button class="primary" id="drawer-save">Save note</button><button class="text-button hidden" id="drawer-cancel-edit">Cancel edit</button></div>
 <section id="drawer-existing"><div class="drawer-list-header"><h3>Saved notes</h3><div class="note-scope" role="group" aria-label="Which notes to show"><button data-note-scope="module" class="selected">Module</button><button data-note-scope="card">This card</button></div></div><div id="drawer-note-list"></div></section></div></dialog>`;
 document.body.append(host);
 const $=s=>host.querySelector(s),dialog=$('#notes-drawer');

 function cardControls(t){const count=api.getNotes().notes.filter(n=>n.topicId===t.id).length;return `<div class="card-utility-buttons"><button class="round-control card-speaker" data-speak-topic="${t.id}" aria-label="Read aloud: ${esc(t.title)}" title="Read aloud">${icon('speaker')}</button><button class="round-control card-note-button" data-card-notes="${t.id}" aria-label="Notes for: ${esc(t.title)}" title="Notes for this card">${icon('note')}<span class="card-note-dot ${count?'':'hidden'}" aria-hidden="true">${count||''}</span></button></div>`;}
 function lessonControls(){return `<div class="listen-settings"><span>${icon('speaker')} Listen with the speaker on any card</span><label class="listen-auto"><input type="checkbox" data-speech-auto ${auto?'checked':''}>Autoplay next card</label><details class="voice-settings"><summary>Voice</summary><label>Reading voice<select data-speech-voice aria-label="Reading voice"></select></label><small>Prefers a female voice when available. Voices depend on your device.</small></details></div>`;}
 function saveVoicePreferences(){try{localStorage.setItem('roadready-read-aloud-v1',JSON.stringify({autoplay:auto,voiceURI}));}catch{}}
 function setAuto(value){auto=value;saveVoicePreferences();syncSpeechControls();}
 function availableVoices(){return supported?synth.getVoices().filter(v=>/^en(?:-|$)/i.test(v.lang)):[];}
 function preferredVoice(voices){
  const chosen=voices.find(v=>v.voiceURI===voiceURI);if(chosen)return chosen;
  // The speech API has no gender field. Prefer familiar female English voice names,
  // then the device's English default. User selection always takes precedence.
  const female=/\b(samantha|karen|moira|tessa|susan|zira|aria|jenny|sonia|serena|salli|joanna|amy|emma|ava|allison|victoria|fiona|female)\b/i;
  return voices.find(v=>female.test(v.name)&&/^en-US$/i.test(v.lang)&&v.localService)||voices.find(v=>female.test(v.name)&&/^en-US$/i.test(v.lang))||voices.find(v=>female.test(v.name))||voices.find(v=>v.default)||voices.find(v=>v.lang==='en-US'&&v.localService)||voices[0];
 }
 function syncVoices(){const voices=availableVoices(),preferred=preferredVoice(voices);document.querySelectorAll('[data-speech-voice]').forEach(select=>{select.innerHTML='<option value="">Soft voice · automatic'+(preferred?' ('+esc(preferred.name)+')':'')+'</option>'+voices.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name)} · ${esc(v.lang)}${v.localService?' · on device':''}</option>`).join('');select.value=voices.some(v=>v.voiceURI===voiceURI)?voiceURI:'';});}

 function syncSpeechControls(){
  document.querySelectorAll('[data-speech-auto]').forEach(el=>el.checked=auto);
  document.querySelectorAll('[data-speak-topic]').forEach(button=>{
   const active=button.dataset.speakTopic===speakingId,t=api.getTopic(button.dataset.speakTopic);
   button.classList.toggle('is-speaking',active&&!paused);button.setAttribute('aria-pressed',String(active&&!paused));
   button.innerHTML=icon(active?(paused?'play':'pause'):'speaker');
   button.setAttribute('aria-label',`${active?(paused?'Resume reading':'Pause reading'):'Read aloud'}: ${t?.title||'card'}`);
   button.title=active?(paused?'Resume reading':'Pause reading'):'Read aloud';
  });
  document.querySelectorAll('.rule-topic').forEach(el=>el.classList.toggle('is-listening',el.id===speakingId));
  $('#listening-bar').classList.toggle('hidden',!speakingId);
  if(speakingId){$('#listening-card-title').textContent=api.getTopic(speakingId)?.title||'';$('#listening-state').textContent=paused?'Paused':starting?'Starting voice…':'Reading';const b=$('[data-listen-action="pause"]');b.innerHTML=icon(paused?'play':'pause');b.setAttribute('aria-label',paused?'Resume reading':'Pause reading');}
 }
 function stopSpeech(){generation++;if(supported)synth.cancel();speakingId=null;paused=false;starting=false;utterance=null;chunks=[];chunkIndex=0;syncSpeechControls();}
 function pauseSpeech(){if(!speakingId||paused)return;paused=true;if(supported)synth.pause();syncSpeechControls();}
 function resumeSpeech(){if(!speakingId)return;paused=false;if(utterance)synth.resume();else speakChunk(generation);syncSpeechControls();}
 function splitSpeech(text){
  const words=String(text).replace(/½/g,' and a half').replace(/\bDMV\b/g,'D M V').replace(/\bABS\b/g,'A B S').replace(/\bBAC\b/g,'B A C').split(/\s+/);const result=[];let part='';
  for(const word of words){if(part.length+word.length+(part?1:0)>190){result.push(part);part='';}part+=(part?' ':'')+word;}if(part)result.push(part);return result;
 }
 function spokenText(t){let parts=[t.title];if(t.context)parts.push('Context. '+t.context);for(let i=0;i<t.items.length;i++){parts.push(t.items[i].text);for(const f of t.figures.filter(f=>f.afterItem===i))parts.push('Diagram. '+f.title);}return parts.join(' ');}
 function speakChunk(token){
  if(token!==generation||paused||!speakingId)return;
  if(chunkIndex>=chunks.length){
   const done=speakingId,ids=api.getVisibleTopicIds(),index=ids.indexOf(done),next=index>=0?ids[index+1]:null;
   speakingId=null;utterance=null;syncSpeechControls();
   if(auto&&next&&api.getContext().screen==='lesson')startSpeech(next,true);
   else if(auto&&!next)api.notify('You reached the end of these cards.');return;
  }
  const u=new SpeechSynthesisUtterance(chunks[chunkIndex]);utterance=u;u.lang='en-US';u.rate=0.94;u.volume=0.9;
  const voice=preferredVoice(availableVoices());if(voice){u.voice=voice;u.lang=voice.lang;}
  u.onstart=()=>{if(token!==generation)return;starting=false;syncSpeechControls();};
  u.onend=()=>{if(token!==generation)return;utterance=null;chunkIndex++;if(!paused)speakChunk(token);};
  u.onerror=e=>{if(token!==generation)return;stopSpeech();if(!['canceled','interrupted'].includes(e.error))api.notify(e.error==='not-allowed'?'Tap a card’s speaker to start your device voice.':'Your device voice could not read this card. Try again or check your browser’s speech support.');};
  try{synth.speak(u);}catch{stopSpeech();api.notify('Read aloud is unavailable in this browser.');}
 }
 function startSpeech(id,scroll=false){
  if(api.getContext().screen!=='lesson'||api.getContext().testing)return;
  if(!supported){api.notify('This browser does not support read aloud. Try a current Safari, Chrome, or Edge browser.');return;}
  const t=api.getTopic(id);if(!t)return;
  if(speakingId===id){paused?resumeSpeech():pauseSpeech();return;}
  stopSpeech();speakingId=id;starting=true;chunks=splitSpeech(spokenText(t));chunkIndex=0;api.expandTopic(id);
  if(scroll)document.getElementById(id)?.scrollIntoView({behavior:reduced()?'instant':'smooth',block:'start'});
  syncSpeechControls();speakChunk(generation);
 }

 function moduleForNote(n){if(n.moduleId)return api.getModule(n.moduleId);if(n.topicId)return api.getModule(api.getTopic(n.topicId)?.module);return n.page?api.getModules().find(m=>n.page>=m.range[0]&&n.page<=m.range[1]):null;}
 function draftKey(){return drawerContext?.assessmentKey?`quiz:${drawerContext.assessmentKey}:${drawerContext.question?.id||0}`:`${drawerContext?.module?.id||'general'}:${$('#drawer-topic').value||'module'}`;}
 function saveDraft(){if(!drawerContext)return;drafts[editingId?'edit:'+editingId:draftKey()]=$('#drawer-note-text').value;try{localStorage.setItem(draftsKey,JSON.stringify(drafts));$('#drawer-draft-status').textContent='Draft saved on this device.';}catch{$('#drawer-draft-status').textContent='Draft could not be saved. Save or copy your note before closing.';}}
 function loadDraft(){editingId=null;$('#drawer-write-label').textContent='New note';$('#drawer-save').textContent='Save note';$('#drawer-cancel-edit').classList.add('hidden');$('#drawer-note-text').value=drafts[draftKey()]||'';$('#drawer-draft-status').textContent='Draft saves as you type.';}
 function listNotes(){
  const ctx=api.getContext();$('#drawer-existing').classList.toggle('hidden',ctx.testing);
  if(ctx.testing){$('#drawer-note-list').innerHTML='';return;}
  const selected=$('#drawer-topic').value,m=drawerContext?.module;
  let notes=api.getNotes().notes.filter(n=>!m||moduleForNote(n)?.id===m.id);
  if(scope==='card'&&selected)notes=notes.filter(n=>n.topicId===selected);
  $('#drawer-note-list').innerHTML=notes.map(n=>{const t=api.getTopic(n.topicId);return `<article class="drawer-saved-note"><div class="saved-note-meta"><span>${t?esc(t.title):m?'Module note':'General note'}</span><button class="round-control" data-panel-edit="${esc(n.id)}" aria-label="Edit note" title="Edit note">${icon('edit')}</button></div><p>${esc(n.text)}</p><small>${new Date(n.date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</small></article>`;}).join('')||`<p class="drawer-empty">${scope==='card'?'No notes on this card yet.':'No saved notes here yet. Add your first thought above.'}</p>`;
  $('[data-note-scope="card"]').disabled=!selected;document.querySelectorAll('[data-note-scope]').forEach(b=>b.classList.toggle('selected',b.dataset.noteScope===scope));
 }
 function openNotes(topicId=null,noteId=null){
  const ctx=api.getContext(),note=noteId?api.getNotes().notes.find(n=>n.id===noteId):null;
  if(noteId&&ctx.testing)return;
  const t=topicId?api.getTopic(topicId):note?.topicId?api.getTopic(note.topicId):null;
  const m=t?api.getModule(t.module):note?moduleForNote(note):ctx.module;
  saveDraft();clearTimeout(closeTimer);pauseSpeech();drawerContext={module:m,topicId:t?.id||null,question:ctx.testing?ctx.question:null,assessmentKey:ctx.testing?ctx.assessmentKey:null};
  scope=t?'card':'module';$('#drawer-module').textContent=m?`MODULE ${m.id} · ${m.title}`:ctx.testing?'PRACTICE NOTES':'YOUR NOTEBOOK';
  $('#drawer-title').textContent=t?'Notes on this card':m?'Module notes':'Your notes';
  $('#drawer-explanation').textContent=ctx.testing?'You can write a new note. Saved notes stay hidden until you finish the check.':'Capture a rule in your own words. Notes are saved on this device.';
  const available=m?api.getTopics(m.id):[];
  $('#drawer-topic').innerHTML=`<option value="">${ctx.testing?'Current question':m?'Whole module':'General note'}</option>`+available.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('');
  $('#drawer-topic').value=t?.id||'';$('#drawer-topic').disabled=ctx.testing;$('#drawer-topic-label').classList.toggle('hidden',ctx.testing);$('#drawer-topic').classList.toggle('hidden',ctx.testing);
  loadDraft();if(note)editNote(note.id);listNotes();
  wasOpen=dialog.open;if(!wasOpen)dialog.showModal();requestAnimationFrame(()=>{dialog.classList.add('is-open');$('#notes-bubble').classList.add('is-open');});
  setTimeout(()=>{if(dialog.open)$('#drawer-note-text').focus({preventScroll:true});},reduced()?0:200);
 }
 function closeNotes(immediate=false){
  if(!dialog.open)return;saveDraft();dialog.classList.remove('is-open');$('#notes-bubble').classList.remove('is-open');clearTimeout(closeTimer);
  const finish=()=>{if(dialog.open)dialog.close();drawerContext=null;editingId=null;};if(immediate||reduced())finish();else closeTimer=setTimeout(finish,210);
 }
 function editNote(id){if(api.getContext().testing)return;const note=api.getNotes().notes.find(n=>n.id===id);if(!note)return;editingId=id;$('#drawer-note-text').value=drafts['edit:'+id]??note.text;$('#drawer-topic').value=api.getTopic(note.topicId)?.id||'';$('#drawer-write-label').textContent='Edit note';$('#drawer-save').textContent='Save changes';$('#drawer-cancel-edit').classList.remove('hidden');$('#drawer-draft-status').textContent='Editing a saved note.';}
 function submitNote(){
  const text=$('#drawer-note-text').value.trim();if(!text){$('#drawer-note-text').focus();return;}
  const ctx=api.getContext(),data=api.getNotes(),topic=api.getTopic($('#drawer-topic').value),question=ctx.testing?ctx.question:null;
  if(editingId&&ctx.testing)return;
  const m=drawerContext.module;
  if(editingId){const n=data.notes.find(n=>n.id===editingId);if(!n)return;n.text=text;n.updated=Date.now();if(topic){n.topicId=topic.id;n.moduleId=topic.module;n.page=topic.page;}else{n.topicId=null;n.moduleId=m?.id||n.moduleId||null;}}
  else data.notes.unshift({id:crypto.randomUUID(),text,date:Date.now(),moduleId:topic?.module||m?.id||null,topicId:topic?.id||null,questionId:question?.id||null,page:topic?.page||question?.page||null});
  if(!api.setNotes(data))return;
  delete drafts[editingId?'edit:'+editingId:draftKey()];try{localStorage.setItem(draftsKey,JSON.stringify(drafts));}catch{}
  loadDraft();listNotes();syncCounts();api.notesChanged?.();api.notify(ctx.testing?'Note saved. It stays hidden until you finish.':'Note saved.');
 }
 function syncCounts(){const ctx=api.getContext(),notes=api.getNotes().notes;
  document.querySelectorAll('[data-card-notes]').forEach(b=>{const count=notes.filter(n=>n.topicId===b.dataset.cardNotes).length,badge=b.querySelector('.card-note-dot');if(badge){badge.textContent=count||'';badge.classList.toggle('hidden',!count);}b.title=count?`${count} notes on this card`:'Notes for this card';});
  const count=ctx.testing?0:notes.filter(n=>!ctx.module||moduleForNote(n)?.id===ctx.module.id).length;$('.bubble-count').textContent=count||'';$('.bubble-count').classList.toggle('hidden',!count);
 }
 function sync(){
  const ctx=api.getContext(),key=`${ctx.screen}:${ctx.module?.id||0}:${ctx.testing}`;
  if(lastContext&&lastContext!==key){stopSpeech();closeNotes(true);}lastContext=key;
  const show=['lesson','assessment','results','notebook'].includes(ctx.screen);
  $('#notes-bubble').classList.toggle('hidden',!show);$('#notes-bubble').setAttribute('aria-label',ctx.testing?'Write a new quiz note':ctx.module?`Open notes for module ${ctx.module.id}`:'Open notes');
  if(ctx.screen!=='lesson')stopSpeech();else if(speakingId&&!document.getElementById(speakingId))stopSpeech();syncSpeechControls();syncCounts();syncVoices();
 }
 function beforeNavigate(){stopSpeech();closeNotes(true);}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.speakTopic){startSpeech(b.dataset.speakTopic);return;}
  if(b.hasAttribute('data-card-notes')){openNotes(b.dataset.cardNotes);return;}
  if(b.hasAttribute('data-edit-note')){openNotes(null,b.dataset.editNote);return;}
  if(b.dataset.listenAction==='stop'){stopSpeech();return;}if(b.dataset.listenAction==='pause'){paused?resumeSpeech():pauseSpeech();return;}
  if(b.dataset.panelEdit){editNote(b.dataset.panelEdit);$('#drawer-note-text').focus();return;}
  if(b.dataset.noteScope){scope=b.dataset.noteScope;listNotes();return;}
 });
 document.addEventListener('change',e=>{if(e.target.hasAttribute('data-speech-auto'))setAuto(e.target.checked);if(e.target.hasAttribute('data-speech-voice')){const restart=speakingId;voiceURI=e.target.value;saveVoicePreferences();stopSpeech();if(restart)startSpeech(restart);}});
 $('#notes-bubble').addEventListener('click',()=>dialog.open?closeNotes():openNotes());
 $('#close-notes').addEventListener('click',()=>closeNotes());dialog.addEventListener('cancel',e=>{e.preventDefault();closeNotes();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeNotes();}});
 $('#drawer-note-text').addEventListener('input',saveDraft);$('#drawer-topic').addEventListener('change',()=>{loadDraft();scope=$('#drawer-topic').value?'card':'module';listNotes();});
 $('#drawer-save').addEventListener('click',submitNote);$('#drawer-cancel-edit').addEventListener('click',()=>{if(editingId)delete drafts['edit:'+editingId];try{localStorage.setItem(draftsKey,JSON.stringify(drafts));}catch{}loadDraft();listNotes();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSpeech();});window.addEventListener('pagehide',()=>{saveDraft();stopSpeech();});
 if(supported)synth.addEventListener('voiceschanged',syncVoices);
 return {cardControls,lessonControls,sync,beforeNavigate,stopSpeech,pauseSpeech,openNotes,closeNotes,splitSpeech};
};

