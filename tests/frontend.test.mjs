import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const source=readFileSync(new URL('../docs/app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
function fixture(){
 const ids=new Map(),storage=new Map(),calls=[];
 class El{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.textContent='';this.hidden=false;this.open=false;this.disabled=false;this.dataset={};this.classList={toggle(){}}}
  append(...xs){this.children.push(...xs)}
  replaceChildren(){this.children=[];this.textContent=''}
  focus(){}
  setAttribute(){}
  addEventListener(){}
  querySelectorAll(){return []}
  showModal(){this.open=true}
  close(){this.open=false}
 }
 for(const m of html.matchAll(/\bid="([^"]+)"/g))ids.set(m[1],new El());
 const document={getElementById:id=>ids.get(id),createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),querySelectorAll:()=>[],addEventListener(){},body:new El()};
 const window={};
 const context=vm.createContext({document,window,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},crypto:webcrypto,setInterval(){},setTimeout(){},clearTimeout(){},confirm:()=>true,alert(){},URL,Blob,Audio:class{},location:{reload(){}},fetch:(...a)=>{calls.push(a);throw Error('Network prohibited in offline test')}});
 vm.runInContext(source,context);
 return {ids,storage,context,calls,run:cmd=>vm.runInContext(cmd,context)};
}
test('newest-first display preserves chronological conversation and export storage',()=>{
 let f=fixture();f.run("startSession(1);add('user','First learner message');add('assistant','First answer');add('user','Newest learner message');add('assistant','Newest answer')");
 let shown=f.ids.get('chat').children.map(e=>e.children[0].textContent);
 // textWithWords splits into tokens. Join all text nodes, ignoring voice controls.
 const txt=e=>e.children.filter(x=>x.tagName!=='div').map(x=>x.textContent).join('');
 assert.deepEqual(f.ids.get('chat').children.map(txt),['Newest answer','Newest learner message','First answer','First learner message']);
 let saved=JSON.parse(f.storage.get('sole-lab-v2'));assert.deepEqual(saved.messages.map(x=>x.content),['First learner message','First answer','Newest learner message','Newest answer']);
 assert.ok(html.indexOf('id="composer"')<html.indexOf('id="conversation"'));
 assert.equal(f.calls.length,0);
});
test('new session resets chat, words, grammar, review and consent but keeps course vocabulary',()=>{
 let f=fixture();f.run("startSession(1);add('user','Example');putWord({word:'example'});s.grammar=[{topic:'past'}];s.avl=['example'];s.custom=['study'];s.prefs.consent=true;s.prefs.alias='Previous';s.seconds=200;exercise=[1];reviewQuestions=['old'];startSession(4)");
 let saved=JSON.parse(f.storage.get('sole-lab-v2'));assert.equal(saved.prefs.size,4);assert.equal(saved.prefs.consent,false);assert.equal(saved.prefs.alias,'');assert.equal(saved.seconds,0);assert.deepEqual(saved.messages,[]);assert.deepEqual(saved.words,[]);assert.deepEqual(saved.grammar,[]);assert.deepEqual(saved.avl,['example']);assert.deepEqual(saved.custom,['study']);assert.equal(f.run('exercise.length'),0);assert.equal(f.run('reviewQuestions.length'),0);
});
test('Lab prohibits classroom backend before sending and disallows unverified server',async()=>{
 let f=fixture();f.run("s.prefs.endpoint='https://sole-english-api.gakpuh.workers.dev';token='test'");
 await assert.rejects(f.run("api('/chat',{})"),/classroom backend/);assert.equal(f.calls.length,0);
 f.run("s.prefs.endpoint='https://lab.example';token='test'");
 f.context.fetch=async(url)=>{f.calls.push(url);return{ok:true,json:async()=>({environment:'unverified'})}};
 await assert.rejects(f.run("api('/chat',{})"),/not a verified separate Lab/);assert.deepEqual(f.calls,['https://lab.example/health']);
});
test('scripted practice does not invoke AI or speech automatically',async()=>{
 let f=fixture();f.run("startSession(1);$('draft').value='Yesterday I go to the beach.'");await f.run('send()');let saved=JSON.parse(f.storage.get('sole-lab-v2'));assert.equal(saved.messages.length,2);assert.equal(f.calls.length,0);
 await f.run("speak('Aloha')");assert.equal(f.calls.length,0);assert.match(f.ids.get('status').textContent,/connected Lab/);
});

test('connection needs only a code, verifies rate limits, and is never stored',async()=>{let f=fixture();f.context.fetch=async(url)=>{f.calls.push(url);return {ok:true,json:async()=>({environment:'lab',rateLimitsReady:true})}};f.ids.get('connectLab').onclick();f.ids.get('code').value='fictional';await f.ids.get('joinLab').onclick();assert.equal(f.run('s.prefs.endpoint'),'https://sole-english-lab-api.gakpuh.workers.dev');assert.equal(f.run('labVerified'),true);assert.deepEqual(f.calls,['https://sole-english-lab-api.gakpuh.workers.dev/health']);assert.ok(!f.storage.get('sole-lab-v2').includes('fictional'));assert.equal(JSON.parse(f.storage.get('sole-lab-v2')).prefs.endpoint,'');assert.equal(f.ids.get('code').value,'');assert.equal(f.ids.get('connectLab').textContent,'Disconnect');f.ids.get('connectLab').onclick();assert.equal(f.run('s.prefs.endpoint'),'');assert.equal(f.run('labVerified'),false);assert.equal(f.ids.get('connectLab').textContent,'Connect')});
test('incorrect code leaves connection open and prevents live calls',async()=>{let f=fixture();f.context.fetch=async(url)=>{f.calls.push(url);return{ok:false,json:async()=>({error:'Invalid access code.'})}};f.ids.get('connectLab').onclick();f.ids.get('code').value='wrong';await f.ids.get('joinLab').onclick();assert.equal(f.run('token'),'');assert.equal(f.run('s.prefs.endpoint'),'');assert.equal(f.run('labVerified'),false);assert.equal(f.ids.get('connection').open,true);assert.match(f.ids.get('connectionStatus').textContent,/Invalid access code/);assert.equal(f.calls.length,1)});
test('ranked AVL import accepts 500 and more than 3000 entries with deduplication and inflections',()=>{let f=fixture();let rows=Array.from({length:3200},(_,i)=>{let n=i;let word='test';do{word+=String.fromCharCode(97+n%26);n=Math.floor(n/26)}while(n);return [i+1,word,'N',word+'s'].join('\t')});f.context.raw=rows.join('\n');let r=f.run('parseAVL(raw)');assert.equal(r.ranks,3200);assert.equal(r.heads.length,3200);assert.ok(r.spellings.length>3200);f.context.raw=rows.slice(0,500).join('\n');assert.equal(f.run('parseAVL(raw).ranks'),500);f.context.raw=rows.filter((_,i)=>i!==7).join('\n');assert.throws(()=>f.run('parseAVL(raw)'),/missing ranks/);f.context.raw=[rows[0],rows[0]].join('\n');assert.throws(()=>f.run('parseAVL(raw)'),/Duplicate rank/);f.context.raw=rows.join('\n');f.run('let imp=parseAVL(raw);s.avl=imp.spellings;s.avlHeads=imp.heads;s.avlRanks=imp.ranks');assert.equal(f.run('s.avlRanks'),3200);assert.ok(f.run('avlCandidates().length')<=200);assert.ok(f.run('avlCandidates().length')>=100);f.run('s.messages=[{role:"user",content:s.avlHeads.at(-1)}]');assert.ok(f.run('avlCandidates().includes(s.avlHeads.at(-1))'));assert.ok(f.run('targets().includes(s.avlHeads.at(-1))'))});
