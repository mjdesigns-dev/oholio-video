/* ================= Edit with Claude ================= */
const AI_QUICK=[
 ['Sermon clip','Make a vertical sermon clip under 60 seconds from the strongest moment. Follow the preacher, add a short title at the top, and keep the look clean and warm.'],
 ['Remove pauses','Remove the pauses and dead air so it moves along, but keep it natural.'],
 ['Tighten to 30s','Tighten this to about 30 seconds, keeping the best parts in order.'],
 ['Vertical for Reels','Make it vertical for Reels and keep the speaker in frame.'],
 ['Cinematic look','Give it a warm, cinematic colour grade with gentle dip transitions between clips.'],
 ['Add a title','Add a clean title at the start that fits this video.']
];
/* ---------- Claude: inside Claude it uses the viewer's account; in the apps it uses your API key ---------- */
const AI_MODELS={'claude-sonnet-5-5':'Sonnet 5.5 — balanced (recommended)','claude-opus-5-5':'Opus 5.5 — smartest, slower','claude-haiku-5-5':'Haiku 5.5 — fastest'};
const aiModel=()=>{const m=LS.get('ov-claude-model','claude-sonnet-5-5');return AI_MODELS[m]?m:'claude-sonnet-5-5'};
const Secret={async get(){try{if(DESK&&DESK.getSecret)return(await DESK.getSecret('claude-key'))||''}catch(e){}return LS.get('ov-claude-key','')},async set(v){v=String(v||'').trim();S.hasKey=!!v;if(DESK&&DESK.setSecret){try{await DESK.setSecret('claude-key',v);return}catch(e){}}LS.set('ov-claude-key',v)}};
const aiReady=()=>!!Cloud.sample||!!S.hasKey;
function parseReply(text){text=String(text||'').trim();try{return JSON.parse(text)}catch(e){}const f=text.match(/```(?:json)?\s*([\s\S]*?)```/);if(f){try{return JSON.parse(f[1])}catch(e){}}const a=text.indexOf('{'),b=text.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(text.slice(a,b+1))}catch(e){}}throw{code:'invalid_json'}}
async function claudeAPI(body,key,signal){
 const url='https://api.anthropic.com/v1/messages',headers={'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'};
 let status=0,data=null;
 try{
  if(DESK&&DESK.claudeRequest){const r=await DESK.claudeRequest(JSON.stringify(body),key);status=r.status;try{data=JSON.parse(r.text)}catch(e){data=null}}
  else if(CAP&&CAP.Plugins&&CAP.Plugins.CapacitorHttp){const r=await CAP.Plugins.CapacitorHttp.request({url,method:'POST',headers,data:body,readTimeout:300000,connectTimeout:30000});status=r.status;data=typeof r.data==='string'?(()=>{try{return JSON.parse(r.data)}catch(e){return null}})():r.data}
  else{const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal});status=r.status;data=await r.json().catch(()=>null)}
 }catch(e){if(signal&&signal.aborted)throw{code:'cancelled'};throw{code:'network',message:String(e&&e.message||e)}}
 if(signal&&signal.aborted)throw{code:'cancelled'};
 if(status===401||status===403)throw{code:'bad_key'};if(status===429)throw{code:'rate_limited'};if(status===529||status===503)throw{code:'overloaded'};
 if(status<200||status>=300)throw{code:'api',message:(data&&data.error&&data.error.message)||('Claude answered '+status)};
 return(data&&Array.isArray(data.content)?data.content:[]).filter(x=>x.type==='text').map(x=>x.text).join('')}
async function aiAsk(prompt,images,signal,onText){
 if(Cloud.sample){const o={signal,onText};if(images.length)o.images=images;return Cloud.sample.json(prompt,o)}
 const key=await Secret.get();if(!key)throw{code:'no_key'};
 const content=[];for(const b of images)content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await blobB64(b)}});content.push({type:'text',text:prompt});
 const text=await claudeAPI({model:aiModel(),max_tokens:8000,messages:[{role:'user',content}]},key,signal);
 return parseReply(text)}
async function testKey(key){const t=await claudeAPI({model:'claude-haiku-5-5',max_tokens:20,messages:[{role:'user',content:'Reply with just: ok'}]},key);return!!t}

function addLog(e){S.ai.log.push(e);if(S.ai.log.length>40)S.ai.log.shift();renderAILog()}
function renderAILog(){const L=$('#aiLog');if(!L)return;L.innerHTML='';
 for(const e of S.ai.log){const d=document.createElement('div');d.className='bub '+(e.role==='me'?'me':e.err?'ai err':'ai');d.textContent=e.text;
  if(e.changes&&e.changes.length){const ul=document.createElement('ul');for(const c of e.changes.slice(0,12)){const li=document.createElement('li');li.textContent=c;ul.append(li)}d.append(ul)}
  if(e.undo){const a=document.createElement('div');a.className='acts';const b=document.createElement('button');b.className='chip';b.textContent=e.undone?'Undone':'Undo this edit';b.disabled=!!e.undone;b.onclick=()=>{S.hist.push(S.last);S.fut=[];restore(e.undo);e.undone=true;renderAILog();toast('Claude’s edit was undone')};a.append(b);d.append(a)}
  L.append(d)}
 if(S.ai.busy){const d=document.createElement('div');d.className='bub ai';d.innerHTML='<span class="spin"></span> <span id="aiLive"></span>';d.querySelector('#aiLive').textContent=S.ai.status||'Working…';L.append(d)}
 const last=L.lastElementChild;if(last&&S.panel==='ai')last.scrollIntoView({block:'nearest'})}
function setAIStatus(s){S.ai.status=s;const l=$('#aiLive');if(l)l.textContent=s;else renderAILog()}
function setAIBusyUI(){const g=$('#aiGo');if(!g)return;g.innerHTML=ic(S.ai.busy?'stop':'send',18);g.setAttribute('aria-label',S.ai.busy?'Stop':'Send');g.disabled=!aiReady()&&!S.ai.busy}
function wireMic(btn,inp){const d=Cloud.dictation;if(!d){btn.remove();return}let base='',on=false;
 try{d.onPartial(({text})=>{if(on)inp.value=(base?base+' ':'')+text});d.onFinal(({text})=>{base=(base?base+' ':'')+text;inp.value=base});d.onState(({state})=>{on=state==='listening';btn.classList.toggle('on',on)})}catch(e){}
 btn.onclick=()=>{if(on){d.stop().catch(()=>{});return}base=inp.value.trim();d.start().catch(e=>{if(e&&e.code==='not_granted'){btn.remove()}})}}

async function analyzeVideo(m,onP){if(M.vana.has(m.id))return M.vana.get(m.id);const key='v:'+m.id+':'+m.size;const cached=await IDB.get('cache',key);if(cached&&cached.luma){M.vana.set(m.id,cached);return cached}
 const step=clamp(m.dur/200,.5,8),c=document.createElement('canvas');const times=[],luma=[],motion=[],cuts=[];let prevG=null,prevH=null;
 for(let t=0;t<m.dur-.05;t+=step){await grab(m,t,48,c);const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const h=hist(d);let s=0;const g=new Float32Array(d.length/4);for(let i=0,j=0;i<d.length;i+=4,j++){g[j]=.299*d[i]+.587*d[i+1]+.114*d[i+2];s+=g[j]}
  let mo=0;if(prevG){for(let j=0;j<g.length;j++)mo+=Math.abs(g[j]-prevG[j]);mo/=g.length}
  if(prevH&&hdiff(prevH,h)>.2)cuts.push(+t.toFixed(1));times.push(+t.toFixed(2));luma.push(+(s/g.length/255).toFixed(3));motion.push(+mo.toFixed(1));prevG=g;prevH=h;if(onP)onP(t/m.dur)}
 const r={step,times,luma,motion,cuts};M.vana.set(m.id,r);IDB.set('cache',key,r);return r}
function digits(arr,maxLen){if(!arr.length)return'';const mx=Math.max(...arr)||1;const grp=Math.max(1,Math.ceil(arr.length/maxLen));let s='';for(let i=0;i<arr.length;i+=grp){let v=0;for(let j=i;j<Math.min(arr.length,i+grp);j++)v=Math.max(v,arr[j]);s+=Math.min(9,Math.round(9*v/mx))}return{s,grp}}
async function buildAIContext(status,signal){
 const P=S.P;layout();const chk=()=>{if(signal.aborted)throw{code:'cancelled'}};
 const used=[...new Set([...P.main.map(c=>c.m),...P.audio.map(a=>a.m)])].filter(id=>P.media[id]&&!M.offline.has(id));
 const lines=[],imgs=[];const vmap={},amap={},tmap={};
 const mids={};let mi=0;for(const id of Object.keys(P.media))mids[id]='m'+(++mi);
 lines.push(`PROJECT\ncanvas: ${P.w}x${P.h} (${aspectName(P.w,P.h)}), fps ${P.fps}, current length ${pdur().toFixed(1)}s, name "${P.name}"`);
 lines.push('MEDIA');for(const id in P.media){const m=P.media[id];lines.push(`${mids[id]}: ${m.kind} "${m.name}"${m.kind!=='image'?`, ${m.dur.toFixed(1)}s`:''}${m.w?`, ${m.w}x${m.h}`:''}${M.offline.has(id)?' (not on this device)':''}`)}
 lines.push('TIMELINE');
 lines.push('video track: '+(P.main.map((c,i)=>{vmap['v'+(i+1)]=c.id;return`v${i+1} = ${mids[c.m]} ${c.in.toFixed(2)}–${c.out.toFixed(2)} at ${c.start.toFixed(2)}${c.speed!==1?` speed ${c.speed}`:''}${c.filter!=='none'?` look ${c.filter}`:''}${c.rf?' reframed':''}`}).join('; ')||'(empty)'));
 if(P.over.length)lines.push('text & elements: '+P.over.slice(0,60).map((o,i)=>{tmap['t'+(i+1)]=o.id;return`t${i+1} ${o.kind==='text'?JSON.stringify(String(o.text).slice(0,60)):o.kind} ${o.start.toFixed(1)}–${(o.start+o.dur).toFixed(1)}${o.cap?' caption':''}`}).join('; '));
 if(P.audio.length)lines.push('music track: '+P.audio.map((a,i)=>{amap['a'+(i+1)]=a.id;return`a${i+1} = ${mids[a.m]} at ${a.start.toFixed(1)} for ${cdur(a).toFixed(1)}s vol ${a.vol}`}).join('; '));
 for(const id of used){const m=P.media[id];if(m.kind==='image')continue;chk();status(`Listening to the audio levels in ${m.name}…`);
  try{const an=await job(()=>analyzeAudio(m));const per=Math.max(1,Math.ceil(m.dur/900));const arr=[];for(let t=0;t<m.dur;t+=per){let mx=0;for(let k=Math.floor(t*an.rate);k<Math.min(an.rms.length,(t+per)*an.rate);k++)mx=Math.max(mx,an.rms[k]);arr.push(Math.sqrt(mx/an.peak))}
   lines.push(`LOUDNESS ${mids[id]} (one digit per ${per}s from 0s, 0 silent – 9 loudest): ${arr.map(v=>Math.min(9,Math.round(v*9))).join('')}`);
   const thr=an.peak*Math.pow(10,-32/20),q=[];let run=null;for(let k=0;k<=an.rms.length;k++){const sil=k<an.rms.length&&an.rms[k]<thr;if(sil&&run==null)run=k;if(!sil&&run!=null){if((k-run)/an.rate>=.8)q.push(`${(run/an.rate).toFixed(1)}-${(k/an.rate).toFixed(1)}`);run=null}}
   if(q.length)lines.push(`QUIET STRETCHES ${mids[id]} (≥0.8s): ${q.slice(0,120).join(', ')}${q.length>120?' …':''}`)}catch(e){if(e&&e.code==='cancelled')throw e;lines.push(`AUDIO ${mids[id]}: not readable here`)}}
 const vids=[...new Set(P.main.map(c=>c.m))].filter(id=>P.media[id]&&P.media[id].kind==='video'&&!M.offline.has(id));
 for(const id of vids){const m=P.media[id];chk();status(`Scanning scenes in ${m.name}…`);try{const va=await job(()=>analyzeVideo(m,p=>status(`Scanning scenes in ${m.name}… ${Math.round(p*100)}%`)));const dg=digits(va.motion,600);lines.push(`MOTION ${mids[id]} (one digit per ${(va.step*dg.grp).toFixed(1)}s, 0 still – 9 lots): ${dg.s}`);if(va.cuts.length)lines.push(`CAMERA CUTS ${mids[id]}: ${va.cuts.slice(0,80).join(', ')}`)}catch(e){if(e&&e.code==='cancelled')throw e}}
 for(const id in P.media){const tr=P.media[id].transcript;if(tr&&tr.length){let s='',n=0;for(const[a,b,t]of tr){const l=`[${a}–${b}] ${t}\n`;if(s.length+l.length>90000)break;s+=l;n++}lines.push(`TRANSCRIPT ${mids[id]} (source times):\n${s}`)}}
 const pool=[];for(const id of vids){const m=P.media[id];pool.push({m,share:m.dur})}const tot=pool.reduce((s,x)=>s+x.share,0)||1;const N=12;
 for(const x of pool){const n=Math.max(2,Math.round(N*x.share/tot));for(let i=0;i<n;i++){const t=x.m.dur*(i+.5)/n;imgs.push({m:x.m,t})}}
 for(const id of Object.keys(P.media)){const m=P.media[id];if(m.kind==='image'&&!M.offline.has(id)&&imgs.length<16)imgs.push({m,t:0})}
 const out=[];const c=document.createElement('canvas');let k=0;
 for(const it of imgs.slice(0,16)){chk();status(`Looking at frames… ${++k} of ${Math.min(16,imgs.length)}`);try{if(it.m.kind==='image'){const el=M.el.get(it.m.id);const w=512,h=Math.round(512*it.m.h/it.m.w);c.width=w;c.height=h;c.getContext('2d').drawImage(el,0,0,w,h)}else await job(()=>grab(it.m,it.t,512,c));const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.72));if(blob)out.push({blob,label:`${mids[it.m.id]} at ${it.t.toFixed(1)}s`})}catch(e){}}
 const rev={};for(const id in mids)rev[mids[id]]=id;
 return{text:lines.join('\n'),images:out,vmap,amap,tmap,mids,rev}}
function aspectName(w,h){const r=w/h;if(Math.abs(r-9/16)<.02)return'9:16 vertical';if(Math.abs(r-16/9)<.02)return'16:9';if(Math.abs(r-1)<.02)return'1:1';if(Math.abs(r-.8)<.02)return'4:5';return w+'x'+h}
const AI_RULES=`You are the editing engine inside Oholio Video, a video editor. Read the project and the user's request, then reply with ONLY one JSON object:
{"reply":"1-2 friendly sentences saying what you changed, or a short question if the request is unclear","ops":[ ... ]}

You see sampled frames (attached images, listed under IMAGES) and loudness, motion and scene data, but you cannot hear the audio. Unless a TRANSCRIPT is given, never invent spoken words, quotes or captions of speech. If the request depends on what is said and there is no transcript, make the best edit you can from loudness, motion and visuals (louder, more animated delivery often marks key moments) and mention in your reply that importing a transcript under Captions lets you cut by what's said.

OPERATIONS (applied in order; times in seconds):
{"op":"sequence","clips":[{"media":"m1","in":12.0,"out":31.5,"speed":1}]}  replaces the video track with these source ranges in order. Use it to trim, pick highlights or reorder. Keep ranges >= 1s and start/end them in quiet moments (low loudness) where possible so words are not cut.
{"op":"remove_silence","min":0.5,"pad":0.12}  cuts pauses from the video track using exact audio levels.
{"op":"delete_range","start":0,"end":4.5}  ripple-deletes that part of the current timeline.
{"op":"speed","target":"all","value":1.2}  target "all" or a clip id like "v2"; value 0.25-4.
{"op":"text","text":"...","start":0,"duration":3,"style":"title","position":"top"}  style: title|subtitle|caption|boxed|lower|quote|scripture|bold|handwritten; position: top|middle|bottom. Instead of "start" you may anchor to the source with "media":"m1","src":34.2 and it is placed where that moment ends up.
{"op":"captions","items":[{"media":"m1","src":12.3,"end":14.1,"text":"..."}]}  only from a TRANSCRIPT; keep each caption short (a few words).
{"op":"clear_text","captions_only":true}
{"op":"aspect","ratio":"9:16"}  9:16|16:9|1:1|4:5
{"op":"reframe","follow":"faces","smooth":0.6,"zoom":1}  follow: faces|motion|center. Use after aspect changes so the subject stays in frame.
{"op":"adjust","target":"all","brightness":0,"contrast":0,"saturation":0,"hue":0,"temperature":0,"vignette":0,"blur":0}  values -100..100 (vignette and blur 0..100). Be gentle: most grades use values under 30.
{"op":"filter","target":"all","name":"warm"}  none|warm|cool|bw|vintage|vivid|cinematic|fade|moody|golden|noir
{"op":"enhance"}  automatic exposure, contrast and colour balance.
{"op":"volume","target":"music","value":0.3}  target: video|music|all or a clip id; value 0-2.
{"op":"mute_video_audio","value":true}
{"op":"transition","type":"dip","duration":0.4}  between all video clips: none|dip|white|zoom|blur|slide
{"op":"fade","in":0.5,"out":1}  fades the whole video from and to black.
{"op":"music_fade","in":1,"out":2}
{"op":"split_scenes"}  splits video clips at camera cuts.
{"op":"rename","name":"..."}
Use "ops":[] when you only answer or ask. Prefer a few decisive operations. When the user asks for a length (for example "under 60 seconds"), make the video track's total length fit it. Church content: keep it tasteful and respectful.`;
function buildPrompt(pack,req,nImgs){const conv=S.ai.log.filter(e=>!e.err).slice(-7,-1).map(e=>(e.role==='me'?'User: ':'You: ')+e.text).join('\n');
 return`${AI_RULES}\n\n${pack.text}\n${nImgs?`IMAGES (in attachment order): ${pack.images.slice(0,nImgs).map((x,i)=>`image ${i+1} = ${x.label}`).join('; ')}`:'IMAGES: none attached'}\n${conv?`\nCONVERSATION SO FAR:\n${conv}\n`:''}\nUSER REQUEST: ${req}`}
async function aiSend(text){
 text=String(text||'').trim();if(!text||S.ai.busy)return;
 if(!aiReady()){addLog({role:'me',text});addLog({role:'ai',err:true,text:'Add your Claude API key in Settings (the gear) to use Edit with Claude. It takes about a minute.'});return}
 if(!S.P.main.length&&!S.P.over.length){addLog({role:'me',text});addLog({role:'ai',err:true,text:'Add a video first (tap + or Media), then tell me how to edit it.'});return}
 addLog({role:'me',text});S.ai.busy=true;S.busy++;S.ai.status='Looking at your video…';const ctl=new AbortController();S.ai.ctl=ctl;renderAILog();setAIBusyUI();pause();
 const before=S.last;
 try{
  const pack=await buildAIContext(setAIStatus,ctl.signal);
  setAIStatus('Claude is planning the edit…');
  let nI=Math.min(12,pack.images.length);if(Cloud.sample){const lim=await Cloud.sample.limits().catch(()=>null);nI=lim&&lim.images?Math.min(lim.images.maxCount||8,nI):0}
  const onText=({text})=>{const mm=text.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)/);if(mm){let s=mm[1];try{s=JSON.parse('"'+s+'"')}catch(e){}setAIStatus(s||'Writing the edit…')}else setAIStatus('Writing the edit…')};
  const res=await aiAsk(buildPrompt(pack,text,nI),pack.images.slice(0,nI).map(x=>x.blob),ctl.signal,onText);
  if(!res||typeof res!=='object')throw{code:'invalid_json'};
  const ops=Array.isArray(res.ops)?res.ops:[];
  const{changes,later}=applyOps(ops,pack);
  if(changes.length)commit({keepPanel:true});
  for(const l of later){setAIStatus(l.label);try{const c=await l.run();if(c)changes.push(c)}catch(e){changes.push(l.fail||'One step could not finish')}}
  if(later.length)commit({keepPanel:true});
  const changed=S.last!==before;if(changed){S.pps=fitPPS();renderTL()}
  addLog({role:'ai',text:String(res.reply||(changed?'Done.':'I didn’t change anything.')).slice(0,1200),changes,undo:changed?before:null});
 }catch(e){const code=e&&e.code;const map={cancelled:'Stopped.',not_granted:'Claude wasn’t allowed for this app. You can still edit by hand and use the one-tap tools.',rate_limited:'Claude is busy or you’ve hit a usage limit — try again in a little while.',session_expired:'Please sign in to Claude again, then retry.',invalid_json:'Claude’s answer didn’t come through cleanly — try again, maybe with a simpler request.',refused:'Claude couldn’t help with that request.',prompt_too_large:'This project is too big to send in one go — try with a shorter video.',images_unavailable:'Images couldn’t be sent here — try again.',no_key:'Add your Claude API key in Settings (the gear) first.',bad_key:'Claude didn’t accept the API key. Check it in Settings — it starts with sk-ant-.',overloaded:'Claude is very busy right now — try again in a minute.',network:'Couldn’t reach Claude. Check your internet connection and try again.',api:'Claude couldn’t do that'+(e&&e.message?': '+e.message:'.')};
  if(S.last!==before){addLog({role:'ai',text:'Part of the edit was applied before it stopped.',undo:before})}
  addLog({role:'ai',err:code!=='cancelled',text:map[code]||('Something went wrong talking to Claude'+(e&&e.message?': '+e.message:'.'))});
  if(code==='not_granted'||code==='sampling_disabled'){Cloud.sample=null}}
 finally{S.busy--;S.ai.busy=false;S.ai.ctl=null;renderAILog();setAIBusyUI()}}
function srcToTL(mid,s){for(const c of S.P.main){if(c.m===mid&&s>=c.in-1e-3&&s<=c.out+1e-3)return c.start+(s-c.in)/(c.speed||1)}return null}
function rippleDelete(a,b){const P=S.P,out=[];layout();for(const c of P.main){const s=c.start,e=s+cdur(c);if(e<=a||s>=b){out.push(c);continue}const sp=c.speed||1;if(s<a){const x=deep(c);x.out=c.in+(a-s)*sp;x.tout={type:'none',d:.5};out.push(x)}if(e>b){const x=deep(c);x.id=uid('c');x.in=c.in+(b-s)*sp;x.tin={type:'none',d:.5};out.push(x)}}P.main=out;layout()}
function applyOps(ops,pack){const P=S.P,changes=[],later=[];const num=(v,d)=>{const n=Number(v);return isFinite(n)?n:d};
 const mediaOf=k=>{const id=pack.rev[k]||k;return P.media[id]?id:null};
 const targetsMain=t=>{if(!t||t==='all')return P.main;const id=pack.vmap[t]||t;return P.main.filter(c=>c.id===id)};
 for(const op of ops.slice(0,80)){if(!op||typeof op!=='object')continue;try{switch(op.op){
  case'sequence':{const list=[];for(const x of(op.clips||[]).slice(0,200)){const id=mediaOf(x.media);if(!id)continue;const m=P.media[id];if(m.kind==='audio')continue;let a=clamp(num(x.in,0),0,m.kind==='image'?0:m.dur),b=m.kind==='image'?Math.max(.5,num(x.out,4)-Math.max(0,num(x.in,0))):clamp(num(x.out,m.dur),0,m.dur);if(m.kind==='image')a=0;if(b-a<.1)continue;const tpl=P.main.find(c=>c.m===id);const c=tpl?deep(tpl):newClip(m);c.id=uid('c');c.in=a;c.out=b;c.speed=clamp(num(x.speed,tpl?tpl.speed:1),.25,4);c.tin={type:'none',d:.5};c.tout={type:'none',d:.5};list.push(c)}if(list.length){P.main=list;layout();changes.push(`Cut the video to ${list.length} part${list.length>1?'s':''} · ${fmtD(mainLen())} long`)}break}
  case'remove_silence':{let rem=0;const out=[];for(const c of P.main){const an=M.audio.get(c.m);if(!an||P.media[c.m]?.kind!=='video'){out.push(c);continue}const{keeps,removed}=silenceKeeps(c,an,{min:num(op.min,.5),pad:num(op.pad,.12)});if(!keeps.length||removed<.05){out.push(c);continue}rem+=removed;keeps.forEach((k,j)=>{const x=deep(c);x.id=j?uid('c'):c.id;x.in=k[0];x.out=k[1];if(j>0)x.tin={type:'none',d:.5};if(j<keeps.length-1)x.tout={type:'none',d:.5};out.push(x)})}P.main=out;layout();if(rem>.05)changes.push(`Removed ${rem.toFixed(1)}s of pauses`);break}
  case'delete_range':{const a=num(op.start,0),b=num(op.end,0);if(b>a){rippleDelete(a,b);changes.push(`Deleted ${fmtS(b-a)} at ${fmt(a)}`)}break}
  case'speed':{const v=clamp(num(op.value,1),.25,4);const ts=targetsMain(op.target);ts.forEach(c=>c.speed=v);layout();if(ts.length)changes.push(`Speed set to ${v}×`);break}
  case'text':case'title':{const st=TEXT_PRESETS[op.style]?op.style:'title';const o=newText(st,0);o.text=String(op.text||'').slice(0,300)||o.text;let start=num(op.start,NaN);const mid=op.media&&mediaOf(op.media);if(mid&&op.src!=null){const tl=srcToTL(mid,num(op.src,0));if(tl!=null)start=tl}if(!isFinite(start))start=0;o.start=clamp(start,0,Math.max(0,pdur()-.2));o.dur=clamp(num(op.duration,o.dur),.3,60);if(op.position==='top')o.y=.16;else if(op.position==='bottom')o.y=st==='lower'?.84:.76;else if(op.position==='middle')o.y=.5;P.over.push(o);loadFont(o.st.font).then(requestDraw);changes.push(`Added text “${o.text.split('\n')[0].slice(0,40)}”`);break}
  case'captions':{let n=0;const style=S.capStyle||'caption';for(const it of(op.items||[]).slice(0,800)){const mid=it.media&&mediaOf(it.media);let s=num(it.start,NaN),e=num(it.end,NaN);if(mid&&it.src!=null){const a=srcToTL(mid,num(it.src,0));const b=srcToTL(mid,num(it.end,num(it.src,0)+2));if(a==null)continue;s=a;e=b!=null&&b>a?b:a+2}if(!isFinite(s))continue;if(!isFinite(e)||e<=s)e=s+2;const o=newText('caption',s);o.dur=clamp(e-s,.3,12);o.text=String(it.text||'').slice(0,200);applyCapStyle(o,style);if(o.text){P.over.push(o);n++}}if(n)changes.push(`Added ${n} captions`);break}
  case'clear_text':{const b=P.over.length;P.over=P.over.filter(o=>op.captions_only?!o.cap:o.kind!=='text');if(P.over.length<b)changes.push('Cleared '+(op.captions_only?'captions':'text'));break}
  case'aspect':{const R={'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1080,1080],'4:5':[1080,1350]}[op.ratio];if(R&&(P.w!==R[0]||P.h!==R[1])){P.w=R[0];P.h=R[1];setupCanvas();fitStage();changes.push(`Canvas set to ${op.ratio}`)}break}
  case'reframe':{const mode=op.follow==='motion'?'motion':op.follow==='center'?'center':'face';later.push({label:'Following the speaker to reframe…',run:async()=>{const n=await autoReframe({mode,smooth:clamp(num(op.smooth,.6),0,1)*100,zoom:clamp(num(op.zoom,1),1,2.5)*100,scope:'all'},(p,m)=>setAIStatus(m||'Reframing…'));return n?`Reframed ${n} clip${n>1?'s':''} to follow ${mode==='face'?'the speaker':mode}`:null},fail:'Reframe could not finish'});break}
  case'adjust':{const map={brightness:'bri',contrast:'con',saturation:'sat',hue:'hue',temperature:'tmp',vignette:'vig',blur:'blur',fade:'fade'};const ts=targetsMain(op.target);for(const c of ts)for(const k in map)if(op[k]!=null)c.adj[map[k]]=clamp(Math.round(num(op[k],0)),-100,100);if(ts.length)changes.push('Adjusted colour');break}
  case'filter':{const n=FILTERS[op.name]?op.name:'none';const ts=targetsMain(op.target);ts.forEach(c=>c.filter=n);if(ts.length)changes.push(`Applied the ${FILTER_NAMES[n]} look`);break}
  case'enhance':later.push({label:'Balancing colour…',run:async()=>{await autoEnhance();return'Balanced brightness and colour'}});break;
  case'volume':{const v=clamp(num(op.value,1),0,2);const t=op.target||'all';if(t==='video'||t==='all')P.main.forEach(c=>c.vol=v);if(t==='music'||t==='all')P.audio.forEach(a=>a.vol=v);if(pack.vmap[t])P.main.filter(c=>c.id===pack.vmap[t]).forEach(c=>c.vol=v);if(pack.amap[t])P.audio.filter(a=>a.id===pack.amap[t]).forEach(a=>a.vol=v);changes.push(`${t==='music'?'Music':t==='video'?'Video sound':'Volume'} set to ${Math.round(v*100)}%`);break}
  case'mute_video_audio':P.trk.mainMute=op.value!==false;changes.push(P.trk.mainMute?'Muted the video’s own sound':'Unmuted the video’s sound');break;
  case'transition':{const ty=TRANS[op.type]?op.type:'none';const d=clamp(num(op.duration,.4),.1,2);P.main.forEach((c,i)=>{c.tin={type:i>0?(ty==='slide'?'slide':ty):'none',d};c.tout={type:i<P.main.length-1&&ty!=='slide'?ty:'none',d}});changes.push(ty==='none'?'Removed transitions':`Added ${TRANS[ty].toLowerCase()} transitions`);break}
  case'fade':P.fadeIn=clamp(num(op.in,P.fadeIn),0,5);P.fadeOut=clamp(num(op.out,P.fadeOut),0,5);changes.push('Set fade in/out');break;
  case'music_fade':if(P.audio.length){const s=[...P.audio].sort((a,b)=>a.start-b.start);s[0].fin=clamp(num(op.in,0),0,10);s[s.length-1].fout=clamp(num(op.out,2),0,10);changes.push('Faded the music')}break;
  case'split_scenes':later.push({label:'Finding camera changes…',run:async()=>{const n=await splitScenes((p,m)=>setAIStatus(m));return n?`Split at ${n} camera changes`:null}});break;
  case'rename':if(op.name){P.name=String(op.name).slice(0,80);changes.push(`Renamed to “${P.name}”`)}break;
 }}catch(e){}}
 return{changes,later}}
