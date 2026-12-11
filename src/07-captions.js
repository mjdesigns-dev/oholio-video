/* ================= Captions: styles and automatic captions ================= */
const capsOf=P=>{P=P||S.P;if(!P.caps)P.caps={...CAPS0,...LS.get('ov-caps',{})};return P.caps};
function applyCapStyle(o){const c=capsOf(),sd=CAP_STYLES[c.style]||CAP_STYLES.simple;const st={...ST0,...sd.st};
 st.size=Math.round(st.size*(c.size||100)/100);if(c.upper!=null)st.upper=!!c.upper;if(c.hl&&(sd.mode==='karaoke'||sd.mode==='word'))st.hl=c.hl;
 o.st=st;o.capMode=sd.mode;o.capStyle=c.style;o.cap=true;o.x=.5;o.y=c.pos==='top'?.16:c.pos==='middle'?.5:(sd.y||.74);
 o.anim={in:sd.anim||'none',out:'none',d:.2};o.r=0;o.s=1}
function restyleCaptions(){const P=S.P;let n=0;for(const o of P.over)if(o.kind==='text'&&o.cap){applyCapStyle(o);n++}LS.set('ov-caps',{style:P.caps.style,pos:P.caps.pos,size:P.caps.size,hl:P.caps.hl,upper:P.caps.upper});return n}
function capTile(k,s,on){const st=s.st;const font=`font-family:'${st.font}',Figtree,sans-serif;font-weight:${st.weight};${st.upper?'text-transform:uppercase;':''}`;const stroke=st.strokeW?`-webkit-text-stroke:${Math.min(2,st.strokeW*.5)}px ${st.stroke};paint-order:stroke fill;`:'';
 const w=['Grace','is','enough'];let inner;
 if(s.mode==='karaoke')inner=w.map((x,i)=>i===1?(st.hlBox?`<span style="background:${st.hl};border-radius:5px;padding:0 3px">${x}</span>`:`<span style="color:${st.hl}">${x}</span>`):x).join(' ');
 else if(s.mode==='word')inner=`<span style="font-size:1.5em">${w[0]}</span>`;
 else if(s.mode==='build')inner=`${w[0]} ${w[1]} <span style="opacity:.25">${w[2]}</span>`;
 else inner=w.join(' ');
 const box=st.bgOp?`background:${st.bg};color:${st.color};padding:3px 8px;border-radius:6px;`:`color:${st.color};text-shadow:0 1px 4px rgba(0,0,0,.6);`;
 return`<button class="captile${on?' on':''}" data-cs="${k}"><span class="cpv"><span style="${font}${stroke}${box}">${inner}</span></span><b>${esc(s.label)}</b></button>`}

PANELS.captions=function(b){const P=S.P,c=capsOf();const caps=P.over.filter(o=>o.kind==='text'&&o.cap).sort((a,x)=>a.start-x.start);const sd=CAP_STYLES[c.style]||CAP_STYLES.simple;
 const hasKey=!!S.hasOpenAI;
 b.innerHTML=`<div class="well"><b style="font-size:15px">Auto captions</b><span class="hint">Listens to your video and writes captions timed to every word.</span>
  ${hasKey?`<label class="lbl" style="margin:0">Language</label>${selBox('lang',{en:'English',es:'Spanish',auto:'Detect automatically'},LS.get('ov-cap-lang','en'))}
  <label class="lbl" style="margin:0">Names and words to spell right <span style="font-weight:400;color:var(--ink3)">(optional)</span></label><input class="inp" id="capHint" placeholder="Batavia Baptist Temple, Pastor …" value="${esc(LS.get('ov-cap-hint',''))}">
  <button class="btn pri" id="capAuto">${ic('captions',18)} ${caps.length?'Redo auto captions':'Generate captions'}</button>${progUI('capProg')}`:
  `<span class="hint">Auto captions use your OpenAI API key (the same kind Oholio Design uses). Add it once in Settings.</span><button class="btn pri" id="capKey">${ic('gear',18)} Add OpenAI key</button>`}</div>
 <p class="sub-h">Caption style</p><div class="capgrid">${Object.entries(CAP_STYLES).map(([k,s])=>capTile(k,s,c.style===k)).join('')}</div>
 <div class="well">
  <label class="lbl" style="margin:0">Position</label>${chipRow('pos',[['top','Top'],['middle','Middle'],['bottom','Bottom']],c.pos)}
  ${pslider('Size','size',50,200,1,c.size||100)}
  ${pslider('Words at once','words',1,10,1,c.words||sd.words)}
  ${sd.mode==='karaoke'||sd.mode==='word'?`<label class="lbl" style="margin:0">Highlight colour</label><div class="sw" id="capHl">${['#ffd23f','#ff6a1f','#3ddc97','#4aa8ff','#c084fc','#ffffff','#ef4444'].map(x=>`<button style="background:${x}" data-v="${x}" class="${(c.hl||sd.st.hl)===x?'on':''}" aria-label="${x}"></button>`).join('')}</div>`:''}
  <label class="tog">All caps<input type="checkbox" id="capUp" ${(c.upper!=null?c.upper:sd.st.upper)?'checked':''}></label>
 </div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="capAdd">${ic('plus',18)} Add at playhead</button><button class="btn" id="capImp">${ic('upload',18)} Import .srt</button></div>
 <button class="btn" id="capPaste">Paste captions or a transcript</button>
 ${caps.length?`<p class="sub-h">${caps.length} caption${caps.length>1?'s':''}</p><div style="display:grid;gap:8px">${caps.slice(0,300).map(o=>`<div class="caprow"><small data-seekc="${o.id}">${fmt(o.start)}</small><input class="inp" data-capid="${o.id}" value="${esc(o.text)}" aria-label="Caption text"><button class="xbtn" data-capdel="${o.id}" aria-label="Delete caption">${ic('x',16)}</button></div>`).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="capCopy">${ic('copy',18)} Copy SRT</button><button class="btn" id="capClear">${ic('trash',18)} Clear all</button></div>`:''}`;
 const opts={size:c.size||100,words:c.words||sd.words};
 wirePS(b,opts,(k,v)=>{if(k==='size'){c.size=v;restyleCaptions();requestDraw()}if(k==='words')c.words=v});
 b.addEventListener('change',e=>{const k=e.target.dataset.pk;if(k==='size')commit({keepPanel:true});if(k==='words'){const n=regroupCaptions(v=>v);if(n)commit({keepPanel:true})}});
 wireChips(b,c,(k,v)=>{if(k==='pos'){restyleCaptions();commit({keepPanel:true})}});
 $$('[data-cs]',b).forEach(x=>x.onclick=()=>{c.style=x.dataset.cs;c.hl='';c.upper=null;c.words=0;const n=restyleCaptions();if(n)commit();else{renderPanel();requestDraw()}});
 const hl=$('#capHl',b);if(hl)hl.onclick=e=>{const t=e.target.closest('[data-v]');if(!t)return;c.hl=t.dataset.v;restyleCaptions();commit()};
 $('#capUp',b).onchange=e=>{c.upper=e.target.checked;restyleCaptions();commit({keepPanel:true})};
 const ak=$('#capKey',b);if(ak)ak.onclick=()=>openSettings();
 const au=$('#capAuto',b);if(au)au.onclick=()=>autoCaptions();
 const lg=$('[data-sel="lang"]',b);if(lg)lg.onchange=e=>LS.set('ov-cap-lang',e.target.value);
 const hi=$('#capHint',b);if(hi)hi.onchange=e=>LS.set('ov-cap-hint',e.target.value.trim());
 $('#capAdd',b).onclick=()=>{const o=newText('caption',S.t);o.text='Caption';applyCapStyle(o);S.P.over.push(o);commit();select(o.id);setTimeout(()=>{const i=$(`[data-capid="${o.id}"]`);if(i){i.focus();i.select()}},60)};
 $('#capImp',b).onclick=()=>{const fi=$('#fileOne');fi.accept='.srt,.vtt,.txt,text/plain,text/vtt';fi.value='';fi.onchange=async()=>{const f=fi.files[0];if(f)importCaptions(await f.text())};fi.click()};
 $('#capPaste',b).onclick=()=>{openModal(`<div class="mh"><div><h2>Paste captions</h2><p class="hint">Paste SRT or VTT text, or a transcript with times like “0:12 Hello everyone”.</p></div><button class="xbtn" data-x>${ic('x')}</button></div><textarea class="ta" id="capTa" rows="10"></textarea><div class="mf"><button class="btn" data-x>Cancel</button><button class="btn pri" id="capGo">Add captions</button></div>`);$$('[data-x]',$('#mdl')).forEach(x=>x.onclick=closeModal);$('#capGo').onclick=()=>{const v=$('#capTa').value;closeModal();importCaptions(v)}};
 b.addEventListener('change',e=>{const id=e.target.dataset.capid;if(!id)return;const f=findAny(id);if(!f)return;const o=f.o,nt=e.target.value.trim();const nw=nt.split(/\s+/).filter(Boolean);if(o.words&&o.words.length===nw.length)o.words=o.words.map((w,i)=>[w[0],w[1],nw[i]]);else delete o.words;o.text=nt;commit({keepPanel:true})});
 b.addEventListener('click',e=>{const d=e.target.closest('[data-capdel]');if(d){S.P.over=S.P.over.filter(o=>o.id!==d.dataset.capdel);commit();return}const s2=e.target.closest('[data-seekc]');if(s2){const f=findAny(s2.dataset.seekc);if(f){seek(f.o.start+.01);select(f.o.id)}}});
 const cc=$('#capCopy',b);if(cc)cc.onclick=()=>{navigator.clipboard.writeText(buildSRT()).then(()=>toast('SRT copied — paste it into a .srt file or YouTube'),()=>toast("Couldn't copy here"))};
 const cl=$('#capClear',b);if(cl)cl.onclick=async()=>{if(await confirmBox('Clear all captions?','This removes every caption clip. You can undo it.','Clear')){S.P.over=S.P.over.filter(o=>!o.cap);commit()}}};

/* ---------- grouping timed words into captions ---------- */
function groupWords(words,maxN){const out=[];let cur=[];
 const flush=()=>{if(cur.length){out.push(cur);cur=[]}};
 for(let i=0;i<words.length;i++){const w=words[i],prev=cur[cur.length-1];
  if(prev&&(w.s-prev.e>.7||cur.length>=maxN||w.e-cur[0].s>3.6||/[.?!]$/.test(prev.w)&&cur.length>=2))flush();
  cur.push(w);if(/[.?!]$/.test(w.w)&&cur.length>=Math.max(2,Math.ceil(maxN/2)))flush()}
 flush();return out}
function wordsToCaptions(words){const c=capsOf(),sd=CAP_STYLES[c.style]||CAP_STYLES.simple;const groups=groupWords(words,c.words||sd.words);const items=[];
 groups.forEach((g,i)=>{const st=g[0].s,next=groups[i+1];let en=g[g.length-1].e;if(next&&next[0].s-en<.3)en=next[0].s;en=Math.max(en,st+.35);
  const o=newText('caption',st);o.dur=+(en-st).toFixed(3);o.text=g.map(w=>w.w).join(' ');o.words=g.map(w=>[+(w.s-st).toFixed(3),+(w.e-st).toFixed(3),w.w]);o.auto=true;applyCapStyle(o);items.push(o)});
 return items}
function regroupCaptions(){const P=S.P;const auto=P.over.filter(o=>o.cap&&o.words&&o.words.length).sort((a,b)=>a.start-b.start);if(!auto.length)return 0;
 const words=[];for(const o of auto)for(const w of o.words)words.push({s:o.start+w[0],e:o.start+w[1],w:w[2]});
 P.over=P.over.filter(o=>!(o.cap&&o.words&&o.words.length));const items=wordsToCaptions(words);P.over.push(...items);return items.length}

/* ---------- OpenAI key + transcription ---------- */
const OpenAIKey={async get(){try{if(DESK&&DESK.getSecret)return(await DESK.getSecret('openai-key'))||''}catch(e){}return LS.get('ov-openai-key','')},async set(v){v=String(v||'').trim();S.hasOpenAI=!!v;if(DESK&&DESK.setSecret){try{await DESK.setSecret('openai-key',v);return}catch(e){}}LS.set('ov-openai-key',v)}};
async function openaiCheck(key){let status=0;try{if(DESK&&DESK.openaiCheck)status=(await DESK.openaiCheck(key)).status;else{const r=await fetch('https://api.openai.com/v1/models',{headers:{Authorization:'Bearer '+key}});status=r.status}}catch(e){throw{code:'network'}}if(status===401||status===403)throw{code:'bad_key'};if(status<200||status>=300)throw{code:'api',message:'OpenAI answered '+status};return true}
async function transcribeMP3(bytes,key,lang,hint){
 let status=0,data=null;
 try{if(DESK&&DESK.openaiTranscribe){const r=await DESK.openaiTranscribe(bytes,key,lang,hint);status=r.status;try{data=JSON.parse(r.text)}catch(e){}}
  else{const fd=new FormData();fd.append('file',new Blob([bytes],{type:'audio/mpeg'}),'audio.mp3');fd.append('model','whisper-1');fd.append('response_format','verbose_json');fd.append('timestamp_granularities[]','word');fd.append('timestamp_granularities[]','segment');if(lang&&lang!=='auto')fd.append('language',lang);if(hint)fd.append('prompt',hint);
   const r=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+key},body:fd});status=r.status;data=await r.json().catch(()=>null)}}
 catch(e){throw{code:'network',message:String(e&&e.message||e)}}
 if(status===401||status===403)throw{code:'bad_key'};if(status===429)throw{code:'rate_limited',message:data&&data.error&&data.error.message};if(status<200||status>=300)throw{code:'api',message:(data&&data.error&&data.error.message)||('OpenAI answered '+status)};
 return data||{}}
async function decodeMono(m,rate){const blob=await mediaBlob(m);if(!blob)throw new Error('The video file isn’t on this device');const buf=await blob.arrayBuffer();const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oac=new AC(1,1,rate);
 const ab=await new Promise((res,rej)=>{const p=oac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)});const n=ab.length,out=new Float32Array(n),chs=ab.numberOfChannels;for(let c=0;c<chs;c++){const d=ab.getChannelData(c);for(let i=0;i<n;i++)out[i]+=d[i]/chs}return out}
async function mp3Encode(samples,rate,onP){if(!window.lamejs)await loadScript('lame.js');const enc=new window.lamejs.Mp3Encoder(1,rate,40);const B=1152,out=[];const i16=new Int16Array(B);
 for(let i=0;i<samples.length;i+=B){const n=Math.min(B,samples.length-i);for(let k=0;k<n;k++){const v=Math.max(-1,Math.min(1,samples[i+k]));i16[k]=v<0?v*32768:v*32767}const mp=enc.encodeBuffer(n===B?i16:i16.subarray(0,n));if(mp.length)out.push(new Uint8Array(mp));if(i%(B*400)===0){if(onP)onP(i/samples.length);await sleep(0)}}
 const fl=enc.flush();if(fl.length)out.push(new Uint8Array(fl));const tot=out.reduce((a,b)=>a+b.length,0),u=new Uint8Array(tot);let o=0;for(const p of out){u.set(p,o);o+=p.length}return u}
// Whisper's word list has no punctuation; copy it back from the sentence-level text so captions read naturally.
function punctuate(words,segs){const norm=t=>String(t).toLowerCase().replace(/[^\p{L}\p{N}']/gu,'');const used=new Set();
 for(const g of segs){const txt=String(g.text||'').trim();if(!txt)continue;const inSeg=[];words.forEach((w,i)=>{if(!used.has(i)&&Number(w.start)>=Number(g.start)-.08&&Number(w.start)<Number(g.end)-.01){inSeg.push(w);used.add(i)}});
  const toks=txt.split(/\s+/).filter(Boolean);let k=0,lastM=null;
  for(const w of inSeg){const n=norm(w.word);for(let j=k;j<Math.min(toks.length,k+4);j++){if(norm(toks[j])===n){w.word=toks[j];k=j+1;lastM=w;break}}}
  const L=lastM||inSeg[inSeg.length-1],end=txt.slice(-1);if(L&&/[.?!]/.test(end)&&!/[.?!,;:]$/.test(String(L.word).trim()))L.word=String(L.word).trim()+end}}
function usedSpans(P,mid,dur){const rs=P.main.filter(c=>c.m===mid).map(c=>[Math.max(0,c.in-.4),Math.min(dur,c.out+.4)]).sort((a,b)=>a[0]-b[0]);const out=[];for(const r of rs){const L=out[out.length-1];if(L&&r[0]-L[1]<4)L[1]=Math.max(L[1],r[1]);else out.push([...r])}return out}
function splitSpan(a,b,max){const out=[];let s=a;while(b-s>max){out.push([s,s+max]);s+=max}out.push([s,b]);return out}
async function autoCaptions(){
 const P=S.P;if(!P.main.length){toast('Add a video first');return}if(S.busy){toast('One moment — finishing the current task');return}
 const key=await OpenAIKey.get();if(!key){openSettings();return}
 const existing=P.over.filter(o=>o.cap).length;if(existing&&!await confirmBox('Replace your captions?',`This replaces the ${existing} caption${existing>1?'s':''} on the timeline with new ones. You can undo it.`,'Replace'))return;
 const lang=LS.get('ov-cap-lang','en'),hint=LS.get('ov-cap-hint','');const btn=$('#capAuto');if(btn)btn.disabled=true;S.busy++;pause();
 const st=(p,m)=>setProg('capProg',p,m);
 try{layout();const mids=[...new Set(P.main.map(c=>c.m))].filter(id=>P.media[id]&&P.media[id].kind==='video');if(!mids.length)throw new Error('There’s no video with sound on the timeline');
  const words=[];const RATE=16000;let step=0;
  for(const mid of mids){const m=P.media[mid];if(M.offline.has(mid))continue;st(.02,`Reading the sound in ${m.name}…`);
   let pcm;try{pcm=await decodeMono(m,RATE)}catch(e){throw new Error(`Couldn’t read the sound in ${m.name}`)}
   const spans=usedSpans(P,mid,pcm.length/RATE).flatMap(([a,b])=>splitSpan(a,b,600));const segs=[];
   for(let si=0;si<spans.length;si++){const[a,b]=spans[si];const part=pcm.subarray(Math.floor(a*RATE),Math.floor(b*RATE));if(part.length<RATE*.3)continue;
    const base=(si/spans.length);st(base*.9+.03,`Preparing audio… part ${si+1} of ${spans.length}`);
    const mp3=await mp3Encode(part,RATE,p=>st((base+p/spans.length*.3)*.9+.03,`Preparing audio… part ${si+1} of ${spans.length}`));
    st((base+.35/spans.length)*.9+.03,spans.length>1?`Listening… part ${si+1} of ${spans.length}`:'Listening to what’s said…');
    const r=await transcribeMP3(mp3,key,lang,hint);punctuate(r.words||[],r.segments||[]);
    for(const w of(r.words||[])){const s=a+Number(w.start||0),e=a+Number(w.end||w.start||0);const tl=srcToTL(mid,s);if(tl==null)continue;let te=srcToTL(mid,Math.min(e,s+2));if(te==null||te<tl)te=tl+.25;const t=String(w.word||'').trim();if(t)words.push({s:tl,e:te,w:t})}
    for(const g of(r.segments||[]))segs.push([+(a+g.start).toFixed(2),+(a+g.end).toFixed(2),String(g.text||'').trim()])}
   if(segs.length)m.transcript=segs.slice(0,6000);pcm=null}
  if(!words.length){toast('No speech found in this video');return}
  words.sort((a,b)=>a.s-b.s);
  P.over=P.over.filter(o=>!o.cap);const items=wordsToCaptions(words);P.over.push(...items);items.forEach(o=>loadFont(o.st.font));
  commit({keepPanel:true});renderPanel();toast(`Added ${items.length} captions — pick a style below`);st(1,'Done')}
 catch(e){const map={bad_key:'OpenAI didn’t accept the API key. Check it in Settings.',network:'Couldn’t reach OpenAI. Check your internet connection.',rate_limited:'OpenAI says you’ve hit a limit'+(e&&e.message?': '+e.message:'. Add credit to your OpenAI account and try again.')};toast(map[e&&e.code]||('Captions didn’t finish: '+((e&&e.message)||e)),6000)}
 finally{S.busy--;hideProg('capProg');const b2=$('#capAuto');if(b2)b2.disabled=false}}
