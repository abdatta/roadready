process.chdir(require('path').resolve(__dirname,'..'));
const vm=require('vm'),fs=require('fs'),assert=require('assert');
const listeners={},elements=new Map(),storage=new Map(),spoken=[];
function el(){return {classList:{toggle(){},add(){},remove(){}},dataset:{},value:'',innerHTML:'',textContent:'',setAttribute(){},addEventListener(){},querySelector(){return null}};}
const host=el();host.querySelector=s=>{if(!elements.has(s))elements.set(s,el());return elements.get(s)};
const doc={body:{append(){}},createElement:()=>host,querySelectorAll:()=>[],addEventListener:(n,f)=>listeners[n]=f,getElementById:()=>({scrollIntoView(){}})};
let voiceChosen;const synth={cancel(){},pause(){},resume(){},addEventListener(){},getVoices:()=>[{name:'Microsoft David',lang:'en-US',voiceURI:'d',localService:true},{name:'Microsoft Zira',lang:'en-US',voiceURI:'z',localService:true}],speak(u){spoken.push(u);voiceChosen=u.voice;}};
const topics=[{id:'a',title:'First',items:[{text:'first rule'}],figures:[]},{id:'b',title:'Second',items:[{text:'next rule'}],figures:[]}];
const ctx=vm.createContext({window:{speechSynthesis:synth,SpeechSynthesisUtterance:function(t){this.text=t},matchMedia:()=>({matches:true}),addEventListener(){}},document:doc,SpeechSynthesisUtterance:function(t){this.text=t},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout,clearTimeout,requestAnimationFrame:f=>f()});
vm.runInContext(fs.readFileSync('study-extras.js','utf8'),ctx);
const api={escape:x=>x,getNotes:()=>({notes:[]}),getTopic:id=>topics.find(t=>t.id===id),getContext:()=>({screen:'lesson',testing:false}),getVisibleTopicIds:()=>['a','b'],expandTopic(){},notify(){}};
const app=ctx.window.createStudyExtras(api);
const click=dataset=>listeners.click({target:{closest:()=>({dataset,hasAttribute:()=>false})}});
const change=target=>listeners.change({target});
change({hasAttribute:n=>n==='data-speech-auto',checked:true});click({speakTopic:'a'});
assert.equal(voiceChosen.name,'Microsoft Zira');assert.equal(spoken[0].rate,.94);assert.equal(spoken[0].volume,.9);
spoken[0].onend();assert.equal(spoken.length,2);assert.match(spoken[1].text,/Second/,'autoplay next card');
const stale=spoken[1];app.stopSpeech();stale.onend();assert.equal(spoken.length,2,'cancel prevents stale restart');
change({hasAttribute:n=>n==='data-speech-voice',value:'d'});click({speakTopic:'a'});assert.equal(voiceChosen.name,'Microsoft David','explicit choice overrides preference');
const chunks=app.splitSpeech('DMV '+('a rule to remember. '.repeat(70)));assert(chunks.every(t=>t.length<=190));assert(chunks[0].startsWith('D M V'));
const deckctx=vm.createContext({});vm.runInContext(fs.readFileSync('handbook-deck.js','utf8')+';this.deck=HANDBOOK_DECK',deckctx);const deck=deckctx.deck;const audit=JSON.parse(fs.readFileSync('diagram-placement-audit.json'));
for(let i=1;i<=322;i++)assert(deck.topics.some(t=>t.id==='topic-'+i));
let count=0;for(const t of deck.topics)for(const f of t.figures){count++;assert(f.afterItem>=0&&f.afterItem<t.items.length);assert(audit.placements.some(p=>p.topicId===t.id&&p.src===f.src&&p.afterItem===f.afterItem));}
assert.equal(count,55);assert.equal(deck.topics.find(t=>t.id==='topic-89').figures.length,0);
console.log('Passed: female voice preference, user override, speech chunks, autoplay, cancellation; all 55 diagram placements and 322 stable IDs.');
