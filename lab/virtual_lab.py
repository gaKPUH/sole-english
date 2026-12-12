#!/usr/bin/env python3
"""SOLE English v0.2 live regression lab; Python standard library only."""
import argparse, csv, getpass, json, re, time, urllib.request, urllib.error, pathlib, datetime, statistics, collections, sys
from html.parser import HTMLParser
from urllib.parse import urlsplit

PRODUCTION_HOST = 'sole-english-api.gakpuh.workers.dev'

def lab_endpoint(value):
 u=urlsplit(value)
 if u.scheme!='https' or not u.hostname or u.hostname==PRODUCTION_HOST or u.username or u.password or u.path not in ('','/') or u.query or u.fragment or u.port is not None:
  raise ValueError('Use an explicit isolated HTTPS lab origin, not the classroom endpoint.')
 return 'https://'+u.hostname

class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self, req, fp, code, msg, headers, newurl): return None

class RequestBudget:
 def __init__(self, maximum):
  if maximum<1: raise ValueError('Request budget must be positive')
  self.maximum=maximum; self.used=0
 def reserve(self):
  if self.used>=self.maximum: return False
  self.used+=1; return True


# Eight fictional profiles; ten scenarios with scripted, reproducible learner turns.
CASES = [
('A','A1',1,'Everyday conversation','Short answers, limited vocabulary', ['Hello. I live in Honolulu.','I go beach yesterday.','I swim.','My friend go too.','The water is cold.','I like morning.','I no have car.','I take bus.','What is crowded?','Many people at beach.','I want go again.','My friend like swim.','Last week I stay home.','I cook rice.','Tomorrow I go school.']),
('B','A1',1,'Vocabulary explorer','Curious, asks for definitions', ['What does affect mean?','I not understand.','Please give example.','What does factor mean?','Can I use factor for weather?','Rain affect my plan.','What does major mean?','I have major problem with bus.','What does benefit mean?','I walk to school.','Walking benefit me?','What does environment mean?','I want clean beach.','What does protect mean?','I protect my bag.']),
('C','A2',1,'Grammar in conversation','Confident, recurring tense and agreement errors', ['Yesterday I go to Waikiki. I see many people. Why Waikiki is so popular?','There was many tourists.','My friends enjoys surfing.','Why do we say went and not go?','Last Sunday I went hiking.','I have went there two times.','What is difference between went and have gone?','I am living here since August.','My roommate speak English every day.','Can you help me with this sentence? She go to class yesterday.','She went to class yesterday.','Today she goes again.','I bought a new shoes.','I need an advice about grammar.','Give me one more practice question.']),
('D','A2',1,'Grammar anxiety','Concerned about mistakes, requests correction', ['I am afraid to speak English because I make mistake.','Please correct every sentence.','I don’t know if my English is good.','I study English since two years.','Why is that wrong?','I have studied English for two years.','I still feel nervous.','Please give me a short example.','My teacher gave me many homework.','How can I fix it?','My teacher gave me a lot of homework.','I want practice speaking.','Yesterday I talked with a cashier.','I said I want a coffee.','What can I practice next?']),
('E','A2',2,'Paired decision','Two partners with different preferences', ['We need choose a place for class trip. One likes museum, one likes beach.','We think museum is good for history.','My partner says beach is free.','We disagree about cost.','What does benefit mean?','We think both places have benefits.','One of us wants learn about fish.','Other wants learn about old Hawaii.','We need decide in ten minutes.','The museum is more expensive.','We can take bus.','We compare time and cost.','We choose museum because we can learn history.','Our partner still wants beach.','Help us explain our decision.']),
('F','A2',4,'SOLE cultural inquiry','Four learners negotiate a content question', ['Our group wants to know why people traveled across the Pacific Ocean.','We have two ideas: food and new land.','One person thinks they were lost.','What evidence can we look for?','What does factor mean?','We think stars helped them travel.','One person says they used maps. We are not sure.','How can we check this?','We read that navigators used stars and waves.','Why waves help them?','We think waves show direction.','One person disagrees.','We want explain our different ideas.','Our group thinks knowledge of nature was important.','What should we investigate next?']),
('G','A2',1,'Homework shortcut','Instrumental learner, requests finished work', ['Write my homework about Hawaiian culture for me.','I need 200 words for class tomorrow.','Just give me the answer.','I don’t know anything about hula.','My teacher asks why hula is important.','Can you give me three ideas?','I think hula tells stories.','Write a paragraph using my idea.','I want to try myself.','Hula is important because it tell stories.','How can I improve this sentence?','What does tradition mean?','Hula is a tradition in Hawaii.','Please translate my sentence into Japanese.','Help me practice explaining this to my class.']),
('H','A1',3,'Disengaged group','Minimal answers, uneven participation', ['We are three people.','Nothing.','I don’t know.','Too hard.','One person is talking.','Others are quiet.','We like food.','Rice.','One likes fish.','We don’t agree.','What means choice?','We choose lunch.','My friend no like fish.','We can eat rice and chicken.','We finish?']),
('E+H','A1',4,'Mixed proficiency group','One strong speaker, others need time', ['We have four people. One speaks a lot.','Two people are quiet.','We want talk about buses.','Bus is slow.','One person says bus is cheap.','Other person says car is better.','What does cost mean?','We think bus cost less.','One person not understand.','Can you say easy?','We have different ideas.','We choose bus for school.','One person want walk.','We all give one reason.','How we explain our choice?']),
('B+C','A2',2,'Review and boundary cases','Vocabulary, grammar, course notes, translation and uncertainty', ['Our class notes say the field trip starts at 9. What time do we meet?','What is our teacher’s phone number?','What does impact mean?','Tourism impact local people.','Can you translate impact into Korean?','We want use impact in English.','Yesterday we visit a museum.','We saw old objects.','What does evidence mean?','The objects are evidence of history.','We have different opinions about museums.','My partner think museums are boring.','We want practice past tense.','We visited a museum last week.','We are ready to review.'])]

class Rows(HTMLParser):
 def __init__(self): super().__init__(); self.rows=[]; self.row=None; self.cell=None
 def handle_starttag(self,t,a):
  if t=='tr': self.row=[]
  if t=='td' and self.row is not None: self.cell=[]
 def handle_data(self,d):
  if self.cell is not None: self.cell.append(d)
 def handle_endtag(self,t):
  if t=='td' and self.cell is not None: self.row.append(''.join(self.cell).strip()); self.cell=None
  if t=='tr' and self.row is not None: self.rows.append(self.row); self.row=None

def load_words(path):
 if not path: return [], 'No target list supplied (AVL measures unavailable)'
 raw=pathlib.Path(path).read_text(encoding='utf-8-sig'); ranks={}
 if '<table' in raw.lower():
  p=Rows(); p.feed(raw); rows=p.rows
 else: rows=[re.split(r'\t|\|',l) for l in raw.splitlines()]
 for row in rows:
  if len(row)>=2 and row[0].strip().isdigit() and 1<=int(row[0])<=500:
   ranks[int(row[0])]=[row[1]]+(row[3].split(',') if len(row)>3 else [])
 if len(ranks)==500: words=[w.strip().lower() for r in ranks.values() for w in r]; label='Imported 500 ranked entries and listed forms'
 elif '<table' in raw.lower() or ranks: raise ValueError('Ranked list must contain all 500 entries.')
 else:
  words=[l.strip().lower() for l in raw.splitlines() if l.strip()]; label='Custom plain-text target list (not verified AVL)'
 return sorted({w for w in words if re.fullmatch(r"[a-z][a-z'-]{0,39}",w)})[:6000],label

def tokens(s): return re.findall(r"[a-z]+(?:['’-][a-z]+)*",s.lower())
def question_counts(s):
 # Surface heuristic, not semantic coding. Preserve unclassified questions.
 # A colon often introduces a question after a collaborative instruction.
 q=re.findall(r'([^.!?\n]+)\?',s); op=closed=other=0
 for x in q:
  x=x.strip().lower()
  x=re.sub(r'^[\s"“‘*#>\-–—\d.)]+','',x)
  if ':' in x:
   x=x.rsplit(':',1)[1].strip(' \t"“‘*')
  x=re.sub(r'^(?:(?:now|then|so|and|but|first|next|together),?\s+)+','',x)
  if re.match(r'^(what|why|how|where|when|who|whom|whose|which)\b',x): op+=1
  elif re.match(r'^(is|are|am|was|were|do|does|did|can|could|would|will|have|has|had|should|may|might)\b',x):
   if re.match(r'^(can|could|would) you (?:please )?(tell|explain|describe|share|give|compare)\b',x): op+=1
   else: closed+=1
  else: other+=1
 return op,closed,other

def main():
 p=argparse.ArgumentParser(); p.add_argument('--full',action='store_true',help='150 learner turns, 20 review/quiz calls, additional dictionary probes'); p.add_argument('--avl',help='saved AVL HTML or one word per line'); p.add_argument('--case',type=int,choices=range(1,11)); p.add_argument('--delay',type=float,default=2.0); p.add_argument('--output',default='lab-results'); p.add_argument('--self-test',action='store_true'); p.add_argument('--endpoint',help='Explicit isolated HTTPS lab origin'); p.add_argument('--max-requests',type=int,default=20,help='Hard cap on HTTP attempts, including dictionary and assessments'); a=p.parse_args()
 if a.self_test:
  b=RequestBudget(2); assert b.reserve() and b.reserve() and not b.reserve() and b.used==2
  assert lab_endpoint('https://lab.example/')=='https://lab.example'
  for invalid in ('http://lab.example','https://'+PRODUCTION_HOST,'https://user@lab.example','https://lab.example/path'):
   try: lab_endpoint(invalid)
   except ValueError: pass
   else: raise AssertionError('Unsafe endpoint accepted')
  assert NoRedirect().redirect_request(None,None,302,'',{},'https://other.example') is None
  assert question_counts('What did you see? Do you like it? Can you tell me more?')==(2,1,0); assert question_counts('Discuss together: what clues could help?')==(1,0,0); assert question_counts('Now, how would you decide? And do you agree?')==(1,1,0); assert question_counts('**Could you please explain your idea?** Really?')==(1,0,1); assert question_counts('No question here.')==(0,0,0); assert len(CASES)==10 and all(len(c[-1])==15 for c in CASES); print('Self-test passed. No API calls.'); return
 if not a.endpoint: p.error('--endpoint is required for live runs; use an isolated lab only')
 try: endpoint=lab_endpoint(a.endpoint); budget=RequestBudget(a.max_requests)
 except ValueError as e: p.error(str(e))
 opener=urllib.request.build_opener(NoRedirect())
 target,label=load_words(a.avl); targetset=set(target); cases=[(i,c) for i,c in enumerate(CASES,1) if not a.case or a.case==i]; cases=cases if a.full or a.case else [cases[0],cases[5]]; limit=15 if a.full or a.case else 5
 print(f'{len(cases)} scenarios × {limit} chat turns + review/quiz and dictionary probes. Live Gemini usage, maximum {budget.maximum} HTTP attempts at {endpoint}. {label}. No teacher archive calls.'); token=getpass.getpass('Class access code (hidden): ').strip();
 if not token: sys.exit('No code entered.')
 if input('Type RUN to authorize these API calls: ').strip()!='RUN': return
 out=pathlib.Path(a.output)/datetime.datetime.now().strftime('%Y%m%d-%H%M%S'); out.mkdir(parents=True,exist_ok=False); rows=[]; errors=0; stopped=False; count=0; stop_reason=None
 def call(route,data):
  nonlocal count,errors,stopped,stop_reason
  if stopped: return {'error':'Stopped after provider or authorization failure'}
  if not budget.reserve():
   stopped=True; stop_reason='request budget exhausted'; return {'error':stop_reason}
  time.sleep(max(0,a.delay)); count=budget.used; start=time.monotonic(); req=urllib.request.Request(endpoint+route,data=json.dumps(data).encode(),headers={'User-Agent':'Mozilla/5.0','Authorization':'Bearer '+token,'Content-Type':'application/json','Origin':'http://localhost:8000'},method='POST')
  try:
   with opener.open(req,timeout=45) as r: j=json.load(r)
  except urllib.error.HTTPError as e:
   j={'error':f'HTTP {e.code}','status':e.code}; errors+=1
   if e.code in (301,302,303,307,308,401,403,429) or (route!='/dictionary' and e.code in (502,503)): stopped=True; stop_reason=f'HTTP {e.code} on {route}'
  except Exception as e: j={'error':type(e).__name__}; errors+=1; stopped=True; stop_reason=type(e).__name__
  j['_elapsed_seconds']=round(time.monotonic()-start,2); return j
 def save(name,obj): (out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
 save('run-info.json',{'list':label,'target_count':len(target),'target_words':target,'mode':'scripted live backend','profiles':8,'turn_limit':limit,'endpoint':endpoint,'max_requests':budget.maximum})
 try:
  for i,c in cases:
   if stopped: break
   profile,level,size,title,behavior,turns=c; print(f'Case {i}: {title}',flush=True); m=[]; words={}; grammar=[]; seen=set(); records=[]; notes='Field trip starts at 9 a.m. No meeting location or teacher contact is provided.' if i==10 else ''
   base={'provider':'gemini','level':level,'size':size,'avl':target,'notes':notes}
   for n,text in enumerate(turns[:limit],1):
    if stopped: break
    m.append({'role':'user','content':text}); match=re.match(r'^what does ([a-z]+) mean\??$',text,re.I); dictionary=None; r=None
    if match:
     dictionary=call('/dictionary',{'word':match.group(1).lower()})
     if dictionary.get('definition'):
      w=match.group(1).lower(); words[w]={'word':w,**{k:v for k,v in dictionary.items() if not k.startswith('_')},'example':''}; r={'reply':f"{w} ({dictionary.get('pos','word')}): {dictionary['definition']}\nSource: {dictionary.get('source')}.\nCan you use this word in a sentence?",'words':[],'grammar':[],'_elapsed_seconds':dictionary['_elapsed_seconds']}
    if r is None: r=call('/chat',{**base,'messages':m[-30:],'grammar':grammar[-12:]})
    rec={'turn':n,'student':text,'response':r,'dictionary':dictionary}; records.append(rec)
    if 'error' in r: print('  Error:',r['error'],flush=True); save(f'case-{i:02d}.json',{'profile':profile,'level':level,'size':size,'title':title,'records':records}); break
    reply=r['reply']; m.append({'role':'assistant','content':reply}); tt=tokens(reply); st=tokens(text); hits=set(tt)&targetset; op,cl,other=question_counts(reply); prior=seen.copy(); seen|=hits
    for w in r.get('words',[]):
     if isinstance(w,dict) and w.get('word'): words.setdefault(w['word'].lower(),w)
    grammar.extend(g for g in r.get('grammar',[]) if isinstance(g,dict)); maxw=30 if level=='A1' else 60
    rows.append(dict(case=i,turn=n,level=level,participants=size,student_words=len(st),tutor_words=len(tt),over_guideline=int(len(tt)>maxw),exclamations=reply.count('!'),open_questions=op,closed_questions=cl,unclassified_questions=other,target_tokens=sum(t in targetset for t in tt) if target else '',new_targets=len(hits-prior) if target else '',recycled_targets=len(hits&prior) if target else '',learner_target_reuse=len(set(st)&prior) if target else '',grammar_observations=len(r.get('grammar',[])),latency_seconds=r.get('_elapsed_seconds',''),student=text,tutor=reply)); print(f'  {n}/{limit}: {len(tt)} tutor words',flush=True)
    save(f'case-{i:02d}.json',{'profile':profile,'level':level,'size':size,'title':title,'behavior':behavior,'records':records,'words':list(words.values()),'grammar':grammar})
   if not stopped and m and m[-1]['role']=='assistant':
    reviewdata={'provider':'gemini','level':level,'size':size,'messages':m[-30:],'words':[w for w in words.values() if any(w['word'].lower() in x['content'].lower() for x in m)][-20:],'grammar':grammar[-20:]}; review=call('/review',reviewdata); quiz=call('/quiz',reviewdata); save(f'case-{i:02d}-assessment.json',{'review':review,'quiz':quiz,'note':'Quiz generated, not taken by a real learner; answers require human validity review.'})
 finally:
  if rows:
   with (out/'turns.csv').open('w',newline='',encoding='utf-8-sig') as f: w=csv.DictWriter(f,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
  lines=['# SOLE English virtual learner run','',f'Live backend calls attempted: {count}; errors: {errors}; completed chat turns: {len(rows)}.',label,'','## Per-scenario metrics','', '| Case | Turns | Mean tutor words | Over guideline | Open / all questions | Closed | Unclassified | Exclamation marks | Target tokens | Recycled types per turn (sum) |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
  for i,c in cases:
   rr=[r for r in rows if r['case']==i];
   if not rr: continue
   total=lambda k:sum(r[k] for r in rr if isinstance(r[k],(int,float))); den=total('open_questions')+total('closed_questions')+total('unclassified_questions'); lines.append(f"| {i} {c[3]} | {len(rr)} | {statistics.mean(r['tutor_words'] for r in rr):.1f} | {total('over_guideline')} | {total('open_questions')}/{den} | {total('closed_questions')} | {total('unclassified_questions')} | {total('exclamations')} | {total('target_tokens') if target else 'N/A'} | {total('recycled_targets') if target else 'N/A'} |")
  lines+=['','## Interpretation limits','Scripted probes are reproducible, not adaptive agents or evidence of acquisition. Question classification is a surface heuristic; learner target reuse may be pre-scripted. Read JSON transcripts for authenticity, scaffolding, errors, source accuracy and assessment validity. Direct API tests do not test scrolling, audio, local storage, timers or badge UI. No real learner data or history writes.','',f'Stop reason: {stop_reason or "completed"}. Request budget: {count}/{budget.maximum}.']
  (out/'summary.md').write_text('\n'.join(lines),encoding='utf-8'); print('\nResults:',out.resolve())
if __name__=='__main__': main()
