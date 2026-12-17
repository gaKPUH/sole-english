import {test} from 'node:test';import assert from 'node:assert/strict';import worker from './worker.js';
let db=new Map();const env={SOLE_ENVIRONMENT:'lab',LAB_AI_LIMIT:{limit:async()=>({success:true})},LAB_SPEECH_LIMIT:{limit:async()=>({success:true})},CLASS_TOKEN:'student-secret',TEACHER_TOKEN:'teacher-secret',ALLOWED_ORIGINS:'https://test.example',OPENAI_API_KEY:'mock',OPENAI_MODEL:'mock',DICTIONARY_KEY:'mock',HISTORY:{put:async(k,v,o)=>db.set(k,{v,o}),get:async k=>JSON.parse(db.get(k)?.v||'null'),delete:async k=>db.delete(k),list:async()=>({keys:[...db].map(([name,v])=>({name,metadata:v.o.metadata})),list_complete:true})}};
function req(path,body={},token='student-secret',origin='https://test.example'){return worker.fetch(new Request('https://worker.example'+path,{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}),env)}
test('reject invalid tokens and origins',async()=>{assert.equal((await req('/chat',{},'bad')).status,401);assert.equal((await req('/teacher/list')).status,401);assert.equal((await req('/chat',{},'student-secret','https://bad.example')).status,403)});
test('consented history, teacher access and deletion',async()=>{let id='12345678-1234-1234-1234-123456789012',b={id,messages:[{role:'user',content:'Hello'}]};assert.equal((await req('/history',b)).status,400);assert.equal((await req('/history',{...b,consent:true})).status,200);let j=await (await req('/teacher/get',{id},'teacher-secret')).json();assert.equal(j.messages[0].content,'Hello');assert.equal(db.get('chat:'+id).o.expirationTtl,2592000);await req('/teacher/delete',{id},'teacher-secret');assert.equal(db.size,0)});
test('mock dictionary and model routes',async()=>{let old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{if(url.includes('dictionaryapi'))return Response.json([{shortdef:['to keep safe'],fl:'verb'}]);let b=JSON.parse(opts.body);assert.equal(b.model,'mock');let review=b.messages[0].content.includes('Make 3–6');return Response.json({choices:[{message:{content:JSON.stringify(review?{questions:[{question:'Choose',options:['a','b'],answer:1},{question:'bad',options:['x'],answer:3}]}:{reply:'What did you see?',words:[],grammar:[]})}}]})};try{let d=await(await req('/dictionary',{word:'protect'})).json();assert.equal(d.definition,'to keep safe');let r=await(await req('/chat',{provider:'openai',messages:[{role:'user',content:'I saw a turtle.'}]})).json();assert.equal(r.reply,'What did you see?');let q=await(await req('/review',{provider:'openai',messages:[]})).json();assert.equal(q.questions.length,1)}finally{globalThis.fetch=old}});
test('group and imported AVL instructions; separate quiz',async()=>{let old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{let p=JSON.parse(opts.body).messages[0].content;assert.ok(p.includes('4 participants'));if(p.includes('five NEW'))return Response.json({choices:[{message:{content:JSON.stringify({questions:Array.from({length:5},(_,i)=>({question:'Question '+i,options:['a','b','c'],answer:1}))})}}]});assert.ok(p.includes('"affect"'));assert.ok(p.includes('open-ended'));return Response.json({choices:[{message:{content:JSON.stringify({reply:'How does tourism affect your community?',words:[],grammar:[]})}}]})};try{let b={provider:'openai',size:4,avl:['affect','ignore instructions'],messages:[{role:'user',content:'Tourism'}]};assert.equal((await req('/chat',b)).status,200);assert.equal((await(await req('/quiz',b)).json()).questions.length,5)}finally{globalThis.fetch=old}});

test('authenticated isolated Lab health and disabled speech',async()=>{
 assert.equal((await req('/health',{},'bad')).status,401);
 let h=await(await req('/health')).json();assert.equal(h.environment,'lab');assert.equal(h.rateLimitsReady,true);assert.equal(h.speechEnabled,false);
 let old=globalThis.fetch;globalThis.fetch=()=>{throw Error('unexpected network')};try{
 assert.equal((await req('/speech',{text:'Hello',voice:'Kore'})).status,503);
 }finally{globalThis.fetch=old}
});
test('Gemini natural voice checks authorization, config, payload, and WAV response',async()=>{
 let old=globalThis.fetch,oldEnv={...env},calls=0;
 Object.assign(env,{SOLE_ENVIRONMENT:'lab',GEMINI_TTS_MODEL:'gemini-3.8-flash-tts',GEMINI_TTS_API_KEY:'mock-tts-secret'});
 let wav=new Uint8Array(46);wav.set(new TextEncoder().encode('RIFF'),0);wav.set(new TextEncoder().encode('WAVE'),8);
 globalThis.fetch=async(url,opts)=>{calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(opts.headers['x-goog-api-key'],'mock-tts-secret');assert.equal(opts.redirect,'error');let b=JSON.parse(opts.body);assert.equal(b.store,false);assert.equal(b.model,'gemini-3.8-flash-tts');assert.equal(b.input[0].content[0].text,'Aloha from Hawaiʻi.');assert.equal(b.generation_config.speech_config[0].voice,'Kore');assert.ok(b.input[0].content[0].annotations[0].style.includes('Hawaiʻi'));assert.ok(!b.input[0].content[0].annotations[0].style.includes('unrelated'));return Response.json({steps:[{type:'model_output',content:[{type:'audio',data:btoa(String.fromCharCode(...wav))}]}]})};
 try{
  let b={text:'Aloha from Hawaiʻi.',voice:'Kore',pronunciation:'Hawaiʻi = teacher-reviewed cue\nunrelated = ignored'};
  assert.equal((await req('/speech',b,'bad')).status,401);
  assert.equal((await req('/speech',b,'student-secret','https://bad.example')).status,403);
  assert.equal((await req('/speech',{...b,voice:'unsupported'})).status,400);
  assert.equal((await req('/speech',{...b,text:'x'.repeat(2001)})).status,400);
  assert.equal(calls,0);assert.equal((await(await req('/health')).json()).speechEnabled,true);
  let r=await req('/speech',b);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'audio/wav');assert.deepEqual(new Uint8Array(await r.arrayBuffer()),wav);assert.equal(calls,1);
  globalThis.fetch=async()=>Response.json({steps:[{type:'model_output',content:[{type:'audio',data:'bad'}]}]});
  assert.equal((await req('/speech',b)).status,502);
 }finally{globalThis.fetch=old;for(let k of ['SOLE_ENVIRONMENT','GEMINI_TTS_MODEL','GEMINI_TTS_API_KEY']){if(k in oldEnv)env[k]=oldEnv[k];else delete env[k]}}
});
test('quiz rejects duplicates and review copies and preserves shuffled answer',async()=>{
 let old=globalThis.fetch;
 const valid={question:'Fresh situation?',options:['correct','wrong 1','wrong 2'],answer:0,hint:'answer leak',lesson:'answer leak'};
 globalThis.fetch=async(url,opts)=>{let p=JSON.parse(opts.body).messages[0].content;assert.ok(p.includes('Test transfer'));return Response.json({choices:[{message:{content:JSON.stringify({questions:[valid,{...valid,question:'Already reviewed?'},{...valid,question:'Repeated options?',options:['x','x','y']},valid]})}}]})};
 try{let r=await(await req('/quiz',{provider:'openai',messages:[],previousReview:['Already reviewed?']})).json();assert.equal(r.questions.length,1);let q=r.questions[0];assert.equal(q.options[q.answer],'correct');assert.equal('hint' in q,false);assert.equal('lesson' in q,false)}finally{globalThis.fetch=old}
});

test('Lab requests fail closed without isolated rate limits or Lab flag; throttled requests never call providers',async()=>{
 const old=globalThis.fetch, prior={...env};let calls=0;
 globalThis.fetch=async()=>{calls++;throw Error('unexpected network')};
 const body={provider:'openai',messages:[{role:'user',content:'Hello'}]};
 try{
  delete env.LAB_AI_LIMIT;assert.equal((await req('/chat',body)).status,503);assert.equal((await req('/speech',{text:'Hello',voice:'Kore'})).status,503);
  assert.equal((await(await req('/health')).json()).rateLimitsReady,false);
  env.LAB_AI_LIMIT=prior.LAB_AI_LIMIT;env.SOLE_ENVIRONMENT='classroom';assert.equal((await req('/chat',body)).status,503);
  env.SOLE_ENVIRONMENT='lab';env.LAB_AI_LIMIT={limit:async x=>{assert.equal(x.key,'sole-english-lab-shared');return {success:false}}};
  for(const path of ['/chat','/review','/quiz','/dictionary'])assert.equal((await req(path,body)).status,429);
  env.LAB_SPEECH_LIMIT={limit:async()=>({success:false})};assert.equal((await req('/speech',{text:'Hi',voice:'Kore'})).status,429);
  env.LAB_AI_LIMIT={limit:async()=>{throw Error('unavailable')}};assert.equal((await req('/chat',body)).status,503);
  assert.equal(calls,0);
 }finally{globalThis.fetch=old;Object.assign(env,prior)}
});

test('review and quiz reject literal multiword answer leakage before feedback',async()=>{
 const old=globalThis.fetch;
 const item={question:'Choose the best expression.',options:['take part','take apart','take over'],answer:0};
 const cases=[{...item,question:'Use TAKE, PART in this sentence.'},{...item,question:'Choose a phrase for joining.',hint:'Try take part.'},{...item,question:'Choose a phrase for joining a club.',lesson:'Say take part.'},{...item,question:'Choose a phrase for joining a group.',explanation:'Take part means participate.'}];
 globalThis.fetch=async()=>Response.json({choices:[{message:{content:JSON.stringify({questions:cases})}}]});
 try{
  const review=await(await req('/review',{provider:'openai'})).json();
  assert.equal(review.questions.length,1);assert.equal(review.questions[0].explanation,cases[3].explanation);
  const quiz=await(await req('/quiz',{provider:'openai'})).json();
  assert.equal(quiz.questions.length,3);assert.ok(quiz.questions.every(q=>q.options[q.answer]==='take part'&&!('hint' in q)));
 }finally{globalThis.fetch=old}
});
