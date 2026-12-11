/* ================= Panels & smart tools ================= */
function pslider(label,key,min,max,step,val){return`<div class="srow"><span>${label}</span><input type="range" data-pk="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--p:${((val-min)/(max-min)*100).toFixed(1)}%" aria-label="${label}"><input class="num" data-pk="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label} value"></div>`}
function wirePS(b,obj,onChange){b.addEventListener('input',e=>{const k=e.target.dataset.pk;if(!k)return;const v=parseFloat(e.target.value);if(isNaN(v))return;obj[k]=v;$$(`[data-pk="${k}"]`,b).forEach(x=>{if(x!==e.target)x.value=v;if(x.type==='range')x.style.setProperty('--p',((v-x.min)/(x.max-x.min)*100)+'%')});if(onChange)onChange(k,v)})}
function chipRow(key,opts,cur){return`<div class="chips" data-pc="${key}">${opts.map(([v,l])=>`<button class="chip${String(cur)===String(v)?' on':''}" data-v="${v}">${l}</button>`).join('')}</div>`}
function wireChips(b,obj,after){$$('[data-pc]',b).forEach(g=>g.addEventListener('click',e=>{const t=e.target.closest('[data-v]');if(!t)return;obj[g.dataset.pc]=t.dataset.v;$$('.chip',g).forEach(c=>c.classList.toggle('on',c===t));if(after)after(g.dataset.pc,t.dataset.v)}))}
function progUI(id){return`<div id="${id}" class="hide" style="display:grid;gap:8px"><div class="prog"><i></i></div><span class="hint"></span></div>`}
function setProg(id,p,msg){const e=document.getElementById(id);if(!e)return;e.classList.remove('hide');e.querySelector('i').style.width=Math.round(clamp(p,0,1)*100)+'%';if(msg!=null)e.querySelector('.hint').textContent=msg}
function hideProg(id){const e=document.getElementById(id);if(e)e.classList.add('hide')}
const selMain=()=>{const f=S.sel&&findAny(S.sel);return f&&f.k==='main'?f.o:null};

const PANELS={
media(b){const P=S.P,ms=Object.values(P.media);const vis=ms.filter(m=>m.kind!=='audio'),aud=ms.filter(m=>m.kind==='audio');
 b.innerHTML=`<div class="dzone" id="mdz">${ic('upload',26)}<b>Import media</b><span>Videos, photos and music — drop here or tap to browse</span></div>`+
 (vis.length?`<p class="sub-h">Video & photos</p><div class="mgrid">${vis.map(m=>`<div class="mtile${M.offline.has(m.id)?' off':''}" data-mid="${m.id}" title="${esc(m.name)}"><canvas data-mth="${m.id}" width="160" height="100"></canvas><span class="mn">${esc(m.name)}</span><span class="md">${m.kind==='image'?'Photo':fmtD(m.dur)}</span>${M.offline.has(m.id)?'<span class="badge">Relink</span>':Cloud.col?`<span class="badge">${m.asset?'Synced':'This device'}</span>`:''}<span class="madd">${ic(M.offline.has(m.id)?'link':'plus',28)}</span><button class="mx" data-mmore="${m.id}" aria-label="More">${ic('more',16)}</button></div>`).join('')}</div>`:'')+
 (aud.length?`<p class="sub-h">Music & audio</p>${aud.map(m=>`<div class="mtile audio${M.offline.has(m.id)?' off':''}" data-mid="${m.id}">${ic('music',18)}<span class="mn">${esc(m.name)}</span><span class="md">${fmtD(m.dur)}</span><button class="mx" style="position:static;opacity:1;background:none;color:var(--ink2)" data-mmore="${m.id}" aria-label="More">${ic('more',16)}</button></div>`).join('')}`:'')+
 `<p class="hint">${NATIVE==='desktop'?'Tap a clip to add it at the playhead. Your files stay where they are on your computer; if you move or rename one, tap it here to relink it.':NATIVE==='ios'?'Tap a clip to add it at the playhead. Imported videos are copied into Oholio Video on this phone.':Cloud.col?'Tap a clip to add it at the playhead. Synced files open on your other devices too; files over 32 MB, .mov files and audio stay on the device you imported them on.':'Tap a clip to add it at the playhead.'}</p>`;
 $('#mdz',b).onclick=()=>pickFiles(f=>importFiles(f));
 $$('canvas[data-mth]',b).forEach(c=>{const th=thumbAt(c.dataset.mth,1);const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,160,100);if(th){const k=Math.max(160/th.width,100/th.height);g.drawImage(th,(160-th.width*k)/2,(100-th.height*k)/2,th.width*k,th.height*k)}});
 b.onclick=e=>{const mm=e.target.closest('[data-mmore]');const m=mm?P.media[mm.dataset.mmore]:null;
  if(mm){e.stopPropagation();openMenu(mm,[!M.offline.has(m.id)&&{label:'Add to timeline',icon:'plus',fn:()=>{const c=addToTimeline(m);commit();select(c.id)}},m.kind==='image'&&!M.offline.has(m.id)&&{label:'Add as overlay (logo, sticker)',icon:'layers',fn:()=>{const o=newImageItem(m,S.t);P.over.push(o);commit();select(o.id)}},{label:M.offline.has(m.id)?'Relink file…':'Replace file…',icon:'link',fn:()=>relink(m)},{label:'Remove from video',icon:'trash',danger:true,fn:()=>{P.main=P.main.filter(c=>c.m!==m.id);P.audio=P.audio.filter(a=>a.m!==m.id);P.over=P.over.filter(o=>o.m!==m.id);delete P.media[m.id];commit()}}]);return}
  const t=e.target.closest('[data-mid]');if(!t)return;const md=P.media[t.dataset.mid];if(!md)return;if(M.offline.has(md.id)){relink(md);return}const c=addToTimeline(md);commit();select(c.id);toast('Added '+md.name)}},

ai(b){
 const ok=aiReady();
 b.innerHTML=`<p class="hint">Describe the edit in plain words. Claude looks at frames and audio levels from your video, then trims, cuts, adds text, reframes and grades it for you. Every change can be undone.</p>
 <div class="ai-log" id="aiLog"></div>
 <div class="aibox"><textarea id="aiIn" rows="3" placeholder="e.g. Cut this to the strongest 45 seconds, make it vertical and follow the speaker"></textarea>
 <div class="row"><div style="display:flex;gap:8px;align-items:center">${Cloud.dictation?`<button class="mic" id="aiMic" aria-label="Speak your prompt">${ic('mic',18)}</button>`:''}<span class="hint" id="aiStat"></span></div><button class="aisend" id="aiGo" aria-label="Send">${ic('send',18)}</button></div></div>
 ${ok?'':`<div class="well"><span class="hint"><b>Add your Claude API key to turn this on.</b> It takes about a minute, and you only do it once on this ${DEVICE}.</span><button class="btn pri" id="aiSetKey">${ic('gear',18)} Open Settings</button></div>`}
 <p class="sub-h">Try</p><div class="chips" id="aiQuick">${AI_QUICK.map((q,i)=>`<button class="chip" data-q="${i}">${esc(q[0])}</button>`).join('')}</div>
 <p class="sub-h">One-tap tools</p><div class="tpre">
  <button data-tool1="silence"><b>Remove silences</b><br><span class="hint">Cuts pauses and dead air from the video track</span></button>
  <button data-tool1="scenes"><b>Split at scene changes</b><br><span class="hint">Cuts clips wherever the camera angle changes</span></button>
  <button data-tool1="enhance"><b>Auto enhance</b><br><span class="hint">Balances brightness, contrast and colour</span></button></div>
 ${progUI('toolProg')}
 <p class="hint">Claude can see your video but can't hear the words. To cut by what's said or get exact captions, import a transcript (.srt) under Captions.</p>`;
 renderAILog();
 const inp=$('#aiIn',b),go=$('#aiGo',b);
 go.onclick=()=>{if(S.ai.busy){S.ai.ctl&&S.ai.ctl.abort();return}const v=inp.value;inp.value='';aiSend(v)};
 inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go.click()}};
 $$('[data-q]',b).forEach(c=>c.onclick=()=>{inp.value=AI_QUICK[+c.dataset.q][1];inp.focus()});
 $$('[data-tool1]',b).forEach(x=>x.onclick=()=>runTool(x.dataset.tool1));
 const mic=$('#aiMic',b);if(mic)wireMic(mic,inp);const sk=$('#aiSetKey',b);if(sk)sk.onclick=()=>openPanel('settings');
 setAIBusyUI()},

text(b){b.innerHTML=`<p class="hint">Tap a style to add it at the playhead, then type your words in the inspector.</p><div class="tpre">${Object.entries(TEXT_PRESETS).map(([k,p])=>`<button data-tp="${k}" style="font-family:'${p.st.font||'Figtree'}';font-weight:${p.st.weight||700};${p.st.italic?'font-style:italic;':''}${p.st.upper?'text-transform:uppercase;':''}font-size:${clamp((p.st.size||64)/4.2,15,30)}px;${p.st.bgOp?`background:${p.st.bg};color:${p.st.color||'#fff'};`:''}">${esc(p.label)}</button>`).join('')}</div>`;
 $$('[data-tp]',b).forEach(x=>x.onclick=()=>addText(x.dataset.tp))},

captions(b){const P=S.P;const caps=P.over.filter(o=>o.kind==='text'&&o.cap).sort((a,c)=>a.start-c.start);
 b.innerHTML=`<p class="hint">Captions are text clips that show one phrase at a time. Import an .srt or .vtt from YouTube, Descript or another tool, or type them at the playhead.</p>
 <label class="lbl">Style</label>${chipRow('cs',[['caption','Simple centered'],['boxed','Boxed'],['outline','Bold outline'],['lowcap','Small lower']],S.capStyle||'caption')}
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="capAdd">${ic('plus',18)} Add at playhead</button><button class="btn" id="capImp">${ic('upload',18)} Import .srt</button></div>
 <button class="btn" id="capPaste">Paste captions or a transcript</button>
 ${caps.length?`<p class="sub-h">${caps.length} caption${caps.length>1?'s':''}</p><div style="display:grid;gap:8px">${caps.slice(0,300).map(o=>`<div class="caprow"><small data-seekc="${o.id}">${fmt(o.start)}</small><input class="inp" data-capid="${o.id}" value="${esc(o.text)}" aria-label="Caption text"><button class="xbtn" data-capdel="${o.id}" aria-label="Delete caption">${ic('x',16)}</button></div>`).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="capCopy">${ic('copy',18)} Copy SRT</button><button class="btn" id="capClear">${ic('trash',18)} Clear all</button></div>`:''}
 <p class="hint">Automatic captions from speech aren't built in yet — paste or import a transcript and Claude can also use it to cut by what's said.</p>`;
 wireChips(b,S,(k,v)=>{S.capStyle=v;if(caps.length){caps.forEach(o=>applyCapStyle(o,v));commit()}});
 $('#capAdd',b).onclick=()=>{const o=newText('caption',S.t);applyCapStyle(o,S.capStyle||'caption');o.text='Caption';S.P.over.push(o);commit();select(o.id);setTimeout(()=>{const i=$(`[data-capid="${o.id}"]`);if(i){i.focus();i.select()}},60)};
 $('#capImp',b).onclick=()=>{const fi=$('#fileOne');fi.accept='.srt,.vtt,.txt,text/plain,text/vtt';fi.value='';fi.onchange=async()=>{const f=fi.files[0];if(f)importCaptions(await f.text())};fi.click()};
 $('#capPaste',b).onclick=()=>{openModal(`<div class="mh"><div><h2>Paste captions</h2><p class="hint">Paste SRT or VTT text, or a transcript with times like “0:12 Hello everyone”.</p></div><button class="xbtn" data-x>${ic('x')}</button></div><textarea class="ta" id="capTa" rows="10"></textarea><div class="mf"><button class="btn" data-x>Cancel</button><button class="btn pri" id="capGo">Add captions</button></div>`);$$('[data-x]',$('#mdl')).forEach(x=>x.onclick=closeModal);$('#capGo').onclick=()=>{const v=$('#capTa').value;closeModal();importCaptions(v)}};
 b.onchange=e=>{const id=e.target.dataset.capid;if(id){const f=findAny(id);if(f){f.o.text=e.target.value;commit({keepPanel:true})}}};
 b.addEventListener('click',e=>{const d=e.target.closest('[data-capdel]');if(d){S.P.over=S.P.over.filter(o=>o.id!==d.dataset.capdel);commit();return}const s=e.target.closest('[data-seekc]');if(s){const f=findAny(s.dataset.seekc);if(f){seek(f.o.start+.01);select(f.o.id)}}});
 const cc=$('#capCopy',b);if(cc)cc.onclick=()=>{navigator.clipboard.writeText(buildSRT()).then(()=>toast('SRT copied — paste it into a .srt file or YouTube'),()=>toast("Couldn't copy here"))};
 const cl=$('#capClear',b);if(cl)cl.onclick=async()=>{if(await confirmBox('Clear all captions?','This removes every caption clip. You can undo it.','Clear')){S.P.over=S.P.over.filter(o=>!o.cap);commit()}}},

audio(b){const P=S.P,aud=Object.values(P.media).filter(m=>m.kind==='audio');const vol=P.audio.length?Math.round(P.audio[0].vol*100):100;const ao={mv:vol};
 b.innerHTML=`<button class="btn pri w" id="auAdd">${ic('music',18)} Add music or a voiceover</button>
 ${aud.length?`<p class="sub-h">In this video</p>${aud.map(m=>`<div class="mtile audio" data-amid="${m.id}">${ic('music',18)}<span class="mn">${esc(m.name)}</span><span class="md">${fmtD(m.dur)}</span></div>`).join('')}`:''}
 <div class="well"><label class="tog">Mute the video's own sound<input type="checkbox" id="auMute" ${P.trk.mainMute?'checked':''}></label>${P.audio.length?pslider('Music volume','mv',0,200,1,vol):''}</div>
 ${P.audio.length?`<div class="tpre"><button id="auFit"><b>Fit music to the video</b><br><span class="hint">Trims music to end with the video and fades it out</span></button><button id="auDuck"><b>Keep music under the voice</b><br><span class="hint">Sets music to 25% so speech stays clear</span></button></div>`:'<p class="hint">Tip: for sermon clips, pick something simple that builds, and keep it around 20–30% so the message stays clear.</p>'}
 <div class="tpre"><button id="auSil"><b>Remove silences</b><br><span class="hint">Cuts pauses from the video track</span></button></div>${progUI('toolProg')}`;
 $('#auAdd',b).onclick=()=>pickFiles(f=>importFiles(f),'audio/*,.mp3,.m4a,.wav,.aac');
 $('#auMute',b).onchange=e=>{P.trk.mainMute=e.target.checked;commit({keepPanel:true})};
 $$('[data-amid]',b).forEach(x=>x.onclick=()=>{const m=P.media[x.dataset.amid];if(M.offline.has(m.id)){relink(m);return}const a=addToTimeline(m);commit();select(a.id)});
 wirePS(b,ao,(k,v)=>{P.audio.forEach(a=>a.vol=v/100)});b.addEventListener('change',e=>{if(e.target.dataset.pk)commit({keepPanel:true})});
 const fit=$('#auFit',b);if(fit)fit.onclick=()=>{const L=mainLen();if(!L){toast('Add video first');return}for(const a of P.audio){if(a.start>=L){a.out=a.in+.1}else if(a.start+cdur(a)>L){a.out=a.in+(L-a.start)*(a.speed||1)}a.fout=Math.min(2.5,cdur(a)/3)}P.audio=P.audio.filter(a=>cdur(a)>.2);commit();toast('Music now ends with the video')};
 const du=$('#auDuck',b);if(du)du.onclick=()=>{P.audio.forEach(a=>a.vol=.25);commit();toast('Music set to 25%')};
 $('#auSil',b).onclick=()=>runTool('silence')},

effects(b){const P=S.P,sel=selMain();const eo={scope:sel?'sel':'all',td:.5};S.effScope=S.effScope||eo.scope;
 const cur=sel?sel.filter:(P.main[0]?.filter||'none');
 b.innerHTML=`<label class="lbl">Apply to</label>${chipRow('scope',[['sel','Selected clip'],['all','All clips']],sel?S.effScope:'all')}
 <p class="sub-h">Looks</p><div class="fgrid">${Object.keys(FILTERS).map(k=>`<button class="fbtn${cur===k?' on':''}" data-fl="${k}"><canvas width="120" height="120" data-flc="${k}"></canvas>${FILTER_NAMES[k]}</button>`).join('')}</div>
 <p class="sub-h">Transitions between clips</p><div class="chips">${Object.entries(TRANS).map(([k,l])=>`<button class="chip" data-tr="${k}">${l}</button>`).join('')}</div>${pslider('Length (s)','td',.1,2,.05,.5)}
 <p class="sub-h">Whole video</p><div class="chips"><button class="chip" data-wf="in">Fade in from black</button><button class="chip" data-wf="out">Fade out to black</button></div>`;
 wireChips(b,S,(k,v)=>{S.effScope=v});wirePS(b,eo);
 const targets=()=>S.effScope==='sel'&&selMain()?[selMain()]:P.main;
 $$('[data-fl]',b).forEach(x=>x.onclick=()=>{if(!P.main.length){toast('Add a clip first');return}targets().forEach(c=>c.filter=x.dataset.fl);commit({keepPanel:true});$$('.fbtn',b).forEach(y=>y.classList.toggle('on',y===x))});
 $$('[data-tr]',b).forEach(x=>x.onclick=()=>{applyTransition(x.dataset.tr,eo.td,S.effScope==='sel'?selMain():null);toast(x.dataset.tr==='none'?'Transitions removed':TRANS[x.dataset.tr]+' added')});
 $$('[data-wf]',b).forEach(x=>x.onclick=()=>{if(x.dataset.wf==='in')P.fadeIn=P.fadeIn?0:.8;else P.fadeOut=P.fadeOut?0:1.2;commit({keepPanel:true});toast(x.dataset.wf==='in'?(P.fadeIn?'Fades in from black':'Fade in removed'):(P.fadeOut?'Fades out to black':'Fade out removed'))});
 paintFilterThumbs(b)},

reframe(b){const P=S.P;const o=S.rfo=S.rfo||{mode:'face',smooth:60,zoom:100,scope:'all'};o.ratio=P.w+'x'+P.h;const sel=selMain();
 const on=P.main.filter(c=>c.rf).length;
 b.innerHTML=`<p class="hint">Changes the shape of your video and moves the crop so the speaker or subject stays in frame — like a camera operator following them.</p>
 <label class="lbl">Shape</label>${chipRow('ratio',[['1080x1920','9:16 vertical'],['1080x1080','1:1'],['1080x1350','4:5'],['1920x1080','16:9']],o.ratio)}
 <label class="lbl">Follow</label>${chipRow('mode',[['face','Faces'],['motion','Motion'],['center','Center'],['pick','A subject I pick']],o.mode)}
 <div class="well">${pslider('Smoothness','smooth',0,100,1,o.smooth)}${pslider('Zoom','zoom',100,200,1,o.zoom)}</div>
 <label class="lbl">Apply to</label>${chipRow('scope',[['all','All clips'],['sel','Selected clip']],sel?o.scope:'all')}
 <button class="btn pri w" id="rfGo">${ic('crop',18)} Auto reframe</button>${progUI('rfProg')}
 ${on?`<button class="btn w" id="rfOff">Turn off reframe (${on} clip${on>1?'s':''})</button>`:''}
 <p class="hint">Faces works best for preaching and talking shots. Motion follows whatever moves most. Pick lets you draw a box around a person or object to follow.</p>`;
 wireChips(b,o,(k,v)=>{if(k==='ratio'){const[w,h]=v.split('x').map(Number);P.w=w;P.h=h;setupCanvas();fitStage();commit({keepPanel:true})}});wirePS(b,o,(k,v)=>{if(k==='zoom'){P.main.forEach(c=>{if(c.rf)c.rf.zoom=v/100});requestDraw()}});
 b.addEventListener('change',e=>{if(e.target.dataset.pk==='zoom')commit({keepPanel:true})});
 $('#rfGo',b).onclick=async()=>{if(!P.main.length){toast('Add a video first');return}
  if(o.mode==='pick'){const c=selMain()||mainAt(S.t);if(!c){toast('Move the playhead over a clip');return}startPickFollow(c,o);return}
  if(S.busy){toast('One moment — finishing the current task');return}const btn=$('#rfGo',b);btn.disabled=true;S.busy++;try{const n=await autoReframe({...o,scope:o.scope==='sel'&&sel?'sel':'all'},(p,m)=>setProg('rfProg',p,m));toast(n?`Reframed ${n} clip${n>1?'s':''}`:'Nothing to reframe');}catch(e){toast("Reframe couldn't finish: "+(e.message||e))}S.busy--;btn.disabled=false;hideProg('rfProg')};
 const off=$('#rfOff',b);if(off)off.onclick=()=>{P.main.forEach(c=>c.rf=null);commit()}},

track(b){const f=S.sel&&findAny(S.sel);const it=f&&f.k==='over'?f.o:null;
 b.innerHTML=(it?`<p class="hint">Pin <b>${esc(it.kind==='text'?String(it.text).split('\n')[0]:it.kind)}</b> to something that moves, like a person or a car.</p>
 <div class="well"><span class="hint">1. Move the playhead to a frame where the object is clearly visible.<br>2. Tap the button, then drag a box around the object on the preview.</span><button class="btn pri" id="trGo">${ic('target',18)} Draw box and track</button>${it.trk?`<button class="btn" id="trOff">Remove tracking</button>`:''}</div>`
 :`<p class="hint">Select a text, shape or image on the timeline first, then come back here — or add one to follow something:</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="trAddT">${ic('type',18)} Add text</button><button class="btn" id="trAddC">${ic('shapes',18)} Add circle</button></div>`)+
 `${progUI('trProg')}<p class="sub-h">Follow a subject with the camera</p><p class="hint">Draw a box around a person and the crop follows them through the clip. Great for vertical clips from wide shots.</p><button class="btn w" id="trCam">${ic('crop',18)} Pick a subject to follow</button>`;
 const g=$('#trGo',b);if(g)g.onclick=()=>{if(S.t<it.start||S.t>it.start+it.dur)seek(it.start+.02);if(!mainAt(S.t)){toast('There is no video under this item to track');return}beginTrackMode('Drag a box around the object to track',async box=>{S.busy++;try{await trackItem(it,box,(p,m)=>setProg('trProg',p,m));commit({keepPanel:true});toast('Tracking applied — play to see it follow')}catch(e){toast("Tracking couldn't finish")}S.busy--;hideProg('trProg');renderPanel()})};
 const off=$('#trOff',b);if(off)off.onclick=()=>{it.trk=null;commit()};
 const at=$('#trAddT',b);if(at)at.onclick=()=>addText('subtitle');
 const ac=$('#trAddC',b);if(ac)ac.onclick=()=>{const o=newShape('circle',S.t);o.op=0;o.color='#ff6a1f';o.w=.18;o.h=.18;o.op=.9;S.P.over.push(o);commit();select(o.id);renderPanel()};
 $('#trCam',b).onclick=()=>{const c=selMain()||mainAt(S.t);if(!c){toast('Move the playhead over a video clip');return}startPickFollow(c,S.rfo||{smooth:50,zoom:100})}},

elements(b){b.innerHTML=`<p class="hint">Shapes sit on the text track. Drag them on the preview to place them.</p><div class="tpre">${Object.entries(SHAPES).map(([k,s])=>`<button data-sh="${k}"><span style="display:inline-block;width:${k==='line'?60:k==='circle'?26:50}px;height:${k==='line'?3:26}px;border-radius:${k==='circle'?'50%':'6px'};background:${k==='shade'?'linear-gradient(transparent,#000)':s.color};vertical-align:middle;margin-right:10px;border:1px solid var(--line2)"></span><b>${s.label}</b></button>`).join('')}</div>
 <button class="btn w" id="elImg">${ic('image',18)} Add an image or logo</button><p class="hint">Images added here float over your video — good for a church logo or a watermark.</p>`;
 $$('[data-sh]',b).forEach(x=>x.onclick=()=>{const o=newShape(x.dataset.sh,S.t);if(x.dataset.sh==='shade'||x.dataset.sh==='tint')S.P.over.unshift(o);else S.P.over.push(o);commit();select(o.id)});
 $('#elImg',b).onclick=()=>pickFiles(async files=>{const before=new Set(Object.keys(S.P.media));await importFiles(files,{timeline:false});const added=Object.values(S.P.media).filter(m=>!before.has(m.id)&&m.kind==='image');added.forEach(m=>{const o=newImageItem(m,S.t);S.P.over.push(o);S.sel=o.id});commit()},'image/*',false)},

settings(b){const dark=document.documentElement.getAttribute('data-ov')==='dark';const inClaude=!!Cloud.sample;
 b.innerHTML=`<div class="well"><label class="tog">Dark mode<input type="checkbox" id="stDark" ${dark?'checked':''}></label><label class="lbl" for="stName" style="margin:0">Your name (for the welcome)</label><input class="inp" id="stName" value="${esc(LS.get('ov-name',''))}" placeholder="Micah"></div>
 <p class="sub-h">Edit with Claude</p><div class="well">${inClaude?'<span class="hint">Using your Claude account, since Oholio Video is open inside Claude.</span>':`
  <label class="lbl" for="stKey" style="margin:0">Claude API key</label><input class="inp" id="stKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…">
  <span class="hint" id="stKeyMsg">${S.hasKey?'A key is saved on this '+DEVICE+'. Paste a new one to replace it.':'No key yet.'}</span>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="stKeySave">Save key</button>${S.hasKey?'<button class="btn" id="stKeyDel">Remove key</button>':''}</div>
  <label class="lbl" style="margin:4px 0 0">Model</label>${selBox('model',AI_MODELS,aiModel())}
  <span class="hint">Get a key at <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com/settings/keys</a>. It's stored only on this ${DEVICE}, and Claude bills edits to that account (usually a few cents each).</span>`}</div>
 <p class="sub-h">Saving</p><div class="well"><span class="hint">${Cloud.col?'<b>Synced.</b> Your videos save to your Claude account.':NATIVE==='desktop'?'Your videos save automatically on this computer. Video files stay where they are; if you move or rename one, open Media and tap it to relink.':NATIVE==='ios'?'Your videos save automatically on this phone, and imported clips are copied into the app.':'Your videos save automatically in this browser.'}</span></div>
 ${DESK?`<p class="sub-h">Updates</p><div class="well"><span class="hint">Oholio Video ${esc(DESK.version)}</span><button class="btn" id="stUpd">${ic('download',18)} Check for updates</button></div>`:`<span class="hint">Oholio Video ${APP_VERSION}</span>`}
 <div id="stInst"></div>
 ${NATIVE==='ios'?'':`<p class="sub-h">Keyboard shortcuts</p><div class="well hint" style="gap:6px">${[['Space','Play / pause'],['S or ⌘B','Split at playhead'],['Delete','Delete selected'],['⌘Z / ⇧⌘Z','Undo / redo'],['⌘D','Duplicate'],['← →','Step one frame (⇧ = 1 s)'],['+ / −','Zoom timeline'],['/','Ask Claude'],['⌘E','Export']].map(([k,v])=>`<div style="display:flex;justify-content:space-between;gap:10px"><b>${k}</b><span>${v}</span></div>`).join('')}</div>`}
 <p class="hint">Oholio Video · part of the Oholio app family by MJ Designs.</p>`;
 $('#stDark',b).onchange=toggleTheme;$('#stName',b).onchange=e=>{S.userName='';setName(e.target.value);toast('Saved')};
 const sv=$('#stKeySave',b);if(sv)sv.onclick=async()=>{const v=$('#stKey',b).value.trim();const msg=$('#stKeyMsg',b);if(!v){msg.textContent='Paste your key first — it starts with sk-ant-.';return}if(!/^sk-ant-/.test(v)){msg.textContent='That doesn’t look like a Claude API key. It should start with sk-ant-.';return}sv.disabled=true;msg.textContent='Checking the key with Claude…';try{await testKey(v);await Secret.set(v);msg.textContent='Saved. Edit with Claude is ready.';toast('Claude API key saved');setTimeout(renderPanel,900)}catch(e){msg.textContent=e&&e.code==='bad_key'?'Claude didn’t accept that key. Copy it again from platform.claude.com/settings/keys.':e&&e.code==='network'?'Couldn’t reach Claude to check the key. Check your internet connection.':'Couldn’t check the key: '+((e&&e.message)||e&&e.code||'error')}sv.disabled=false};
 const dl=$('#stKeyDel',b);if(dl)dl.onclick=async()=>{await Secret.set('');toast('Key removed');renderPanel()};
 const ms=$('[data-sel="model"]',b);if(ms)ms.onchange=e=>{LS.set('ov-claude-model',e.target.value);toast('Using '+AI_MODELS[e.target.value].split(' —')[0])};
 const up=$('#stUpd',b);if(up)up.onclick=()=>{DESK.checkForUpdates(true);toast('Checking for updates…')};
 if(Cloud.assets)Cloud.assets.list().then(r=>{const u=r.usage;const e=$('#stInst');if(e&&u)e.insertAdjacentHTML('beforeend',`<span class="hint">Synced media: ${(u.bytes/1048576).toFixed(0)} MB of ${(u.maxBytes/1048576).toFixed(0)} MB</span>`)}).catch(()=>{});
 if(Cloud.desktop&&Cloud.desktop.install)Promise.resolve(Cloud.desktop.install.state()).then(st=>{const e=$('#stInst');if(!e)return;if(st==='available'){e.innerHTML=`<button class="btn w">${ic('laptop',18)} Install as a desktop app</button>`;e.firstChild.onclick=()=>Cloud.desktop.install.request()}}).catch(()=>{})}
};

/* ---------- small helpers used by panels ---------- */
function addText(preset){const P=S.P;let st=S.t;if(st>=pdur()-.1&&P.main.length)st=Math.max(0,pdur()-3);const o=newText(preset,st);P.over.push(o);loadFont(o.st.font).then(requestDraw);commit();select(o.id);if(isMob())openPanel('edit')}
function applyCapStyle(o,v){const base={...ST0,...TEXT_PRESETS.caption.st};if(v==='boxed')Object.assign(base,TEXT_PRESETS.boxed.st);if(v==='outline')Object.assign(base,{size:66,weight:900,strokeW:3,stroke:'#000000',shadow:.2,upper:true});if(v==='lowcap')Object.assign(base,{size:44,weight:700});o.st={...base};o.y=v==='lowcap'?.86:.74;o.anim={in:v==='boxed'?'pop':'none',out:'none',d:.2};o.cap=true}
function applyTransition(type,d,only){const P=S.P;const cs=P.main;cs.forEach((c,i)=>{if(only&&c!==only)return;const tin=type==='slide'?'slide':type,tout=type==='slide'?'none':type;if(i>0||only)c.tin={type:i>0||type==='dip'?tin:'none',d};if(i<cs.length-1||only)c.tout={type:i<cs.length-1||type==='dip'?tout:'none',d}});if(type==='none')cs.forEach(c=>{if(!only||c===only){c.tin={type:'none',d};c.tout={type:'none',d}}});commit({keepPanel:true})}
function paintFilterThumbs(b){const c=mainAt(S.t)||S.P.main[0];if(!c)return;const s=srcOf(c);const base=document.createElement('canvas');base.width=120;base.height=120;const bg=base.getContext('2d');
 if(s){const k=Math.max(120/s.w,120/s.h);bg.drawImage(s.el,(120-s.w*k)/2,(120-s.h*k)/2,s.w*k,s.h*k)}else{const th=thumbAt(c.m,c.in);if(th){const k=Math.max(120/th.width,120/th.height);bg.drawImage(th,(120-th.width*k)/2,(120-th.height*k)/2,th.width*k,th.height*k)}else return}
 $$('canvas[data-flc]',b).forEach(cv2=>{const a={...ADJ0,...FILTERS[cv2.dataset.flc]};const g=cv2.getContext('2d');const r=needsGL(a)?GL.process(base,120,120,a,120):null;g.drawImage(r||base,0,0,120,120)})}
function buildSRT(){const caps=S.P.over.filter(o=>o.kind==='text'&&o.cap).sort((a,b)=>a.start-b.start);const list=caps.length?caps:S.P.over.filter(o=>o.kind==='text').sort((a,b)=>a.start-b.start);const ts=t=>{const ms=Math.round(t*1000);const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);return`${pad2(h)}:${pad2(m)}:${pad2(s)},${String(ms%1000).padStart(3,'0')}`};return list.map((o,i)=>`${i+1}\n${ts(o.start)} --> ${ts(o.start+o.dur)}\n${o.text}\n`).join('\n')}
function parseCaptions(txt){const out=[];txt=String(txt).replace(/\r/g,'');const tm=s=>{const m=s.trim().match(/(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?/);if(!m)return null;return(+(m[1]||0))*3600+(+m[2])*60+(+m[3])+(m[4]?+('0.'+m[4]):0)};
 const blocks=txt.split(/\n\s*\n/);for(const bl of blocks){const ls=bl.split('\n').filter(l=>l.trim()&&!/^WEBVTT/.test(l));const ti=ls.findIndex(l=>l.includes('-->'));if(ti>=0){const[a,b2]=ls[ti].split('-->');const s=tm(a),e=tm(b2);const text=ls.slice(ti+1).join('\n').replace(/<[^>]+>/g,'').trim();if(s!=null&&e!=null&&text)out.push({s,e,text})}}
 if(!out.length){const lines=txt.split('\n').map(l=>l.trim()).filter(Boolean);for(const l of lines){const m=l.match(/^\[?((?:\d+:)?\d+:\d+(?:[.,]\d+)?)\]?\s*[-–:]?\s*(.+)$/);if(m)out.push({s:tm(m[1]),e:null,text:m[2].trim()})}for(let i=0;i<out.length;i++)if(out[i].e==null)out[i].e=out[i+1]?out[i+1].s:out[i].s+3}
 return out.filter(x=>x.e>x.s)}
function importCaptions(txt){const items=parseCaptions(txt);if(!items.length){toast("Couldn't find any timed captions in that text");return}const P=S.P;const style=S.capStyle||'caption';
 const first=P.main[0];
 for(const it of items.slice(0,1500)){const o=newText('caption',it.s);o.dur=Math.max(.2,it.e-it.s);o.text=it.text;applyCapStyle(o,style);P.over.push(o)}
 if(first&&P.media[first.m]&&first.in<.5){P.media[first.m].transcript=items.slice(0,4000).map(x=>[+x.s.toFixed(2),+x.e.toFixed(2),x.text])}
 commit();toast(`Added ${items.length} captions${first?' — Claude can use them as a transcript too':''}`)}
function beginTrackMode(msg,onBox){pause();S.trackMode={msg,onBox:box=>{S.trackMode=null;$('#ovl').innerHTML='';onBox(box)}};$('#ovl').innerHTML='';drawOverlayUI();if(isMob())closePanel()}
function cancelTrackMode(){S.trackMode=null;$('#ovl').innerHTML='';drawOverlayUI()}

/* ---------- one-tap tools ---------- */
async function runTool(k){if(!S.P.main.length){toast('Add a video first');return}if(S.busy){toast('One moment — finishing the current task');return}S.busy++;
 try{if(k==='silence'){setProg('toolProg',.1,'Listening for pauses…');const r=await removeSilences({},p=>setProg('toolProg',p,'Listening for pauses…'));if(r.removed>0.05){commit();toast(`Removed ${r.removed.toFixed(1)}s of silence`)}else toast(r.note||'No long pauses found')}
  else if(k==='scenes'){const n=await splitScenes((p,m)=>setProg('toolProg',p,m));commit();toast(n?`Split at ${n} scene change${n>1?'s':''}`:'No scene changes found')}
  else if(k==='enhance'){await autoEnhance((p,m)=>setProg('toolProg',p,m));commit();toast('Colour balanced — tweak it under Adjust')}}
 catch(e){toast("That tool couldn't finish: "+(e.message||'error'))}S.busy--;hideProg('toolProg')}
function silenceKeeps(c,an,o){const db=o.db??-30,minS=o.min??.45,padS=o.pad??.12;const thr=an.peak*Math.pow(10,db/20),r=an.rate;const keeps=[];let seg=c.in,run=null;const i0=Math.floor(c.in*r),i1=Math.min(an.rms.length,Math.ceil(c.out*r));let removed=0;
 for(let i=i0;i<=i1;i++){const sil=i<i1&&an.rms[i]<thr;const t=Math.min(c.out,i/r);if(sil&&run==null)run=Math.max(c.in,t);if((!sil||i===i1)&&run!=null){const end=sil?c.out:t;if(end-run>=minS){const a=run<=c.in+.01?c.in:run+padS,b=end>=c.out-.01?c.out:end-padS;if(b>a){if(a>seg)keeps.push([seg,a]);seg=b;removed+=b-a}}run=null}}
 if(seg<c.out-.05)keeps.push([seg,c.out]);return{keeps:keeps.filter(k=>k[1]-k[0]>.08),removed}}
async function removeSilences(o,onP){const P=S.P,out=[];let removed=0,noAudio=0;const n=P.main.length;
 for(let i=0;i<n;i++){const c=P.main[i],m=P.media[c.m];if(!m||m.kind!=='video'){out.push(c);continue}let an;try{an=await analyzeAudio(m)}catch(e){noAudio++;out.push(c);continue}if(onP)onP((i+1)/n);
  const{keeps,removed:r}=silenceKeeps(c,an,o||{});if(!keeps.length||r<.05){out.push(c);continue}removed+=r;
  keeps.forEach((k,j)=>{const x=deep(c);x.id=j?uid('c'):c.id;x.in=k[0];x.out=k[1];if(j>0)x.tin={type:'none',d:.5};if(j<keeps.length-1)x.tout={type:'none',d:.5};out.push(x)})}
 P.main=out;layout();return{removed,note:noAudio?'Some clips have no readable audio':''}}
function hist(d){const h=new Float32Array(24);const n=d.length/4;for(let i=0;i<d.length;i+=4){h[d[i]>>5]++;h[8+(d[i+1]>>5)]++;h[16+(d[i+2]>>5)]++}for(let i=0;i<24;i++)h[i]/=n;return h}
const hdiff=(a,b)=>{let s=0;for(let i=0;i<24;i++)s+=Math.abs(a[i]-b[i]);return s/6};
async function frameHist(m,t,c){await grab(m,t,48,c);return hist(c.getContext('2d').getImageData(0,0,c.width,c.height).data)}
async function sceneCutsIn(m,a,b,onP){const c=document.createElement('canvas');const step=clamp((b-a)/240,.4,3);const cuts=[];let prev=null,pt=a;
 for(let t=a;t<=b+1e-6;t+=step){const h=await frameHist(m,t,c);if(prev&&hdiff(prev,h)>.2){let lo=pt,hi=t,hl=prev,hh=h;for(let k=0;k<5;k++){const mid=(lo+hi)/2;const hm=await frameHist(m,mid,c);if(hdiff(hl,hm)<hdiff(hm,hh)){lo=mid;hl=hm}else{hi=mid;hh=hm}}if(hi-a>.5&&b-hi>.5)cuts.push(hi)}prev=h;pt=t;if(onP)onP((t-a)/(b-a))}return cuts}
async function splitScenes(onP){const P=S.P,out=[];let n=0;const cl=[...P.main];
 for(let i=0;i<cl.length;i++){const c=cl[i],m=P.media[c.m];if(!m||m.kind!=='video'||M.offline.has(m.id)){out.push(c);continue}
  const cuts=await sceneCutsIn(m,c.in,c.out,p=>onP&&onP((i+p)/cl.length,`Looking for camera changes… ${Math.round((i+p)/cl.length*100)}%`));
  if(!cuts.length){out.push(c);continue}const pts=[c.in,...cuts,c.out];for(let j=0;j<pts.length-1;j++){const x=deep(c);x.id=j?uid('c'):c.id;x.in=pts[j];x.out=pts[j+1];if(j>0)x.tin={type:'none',d:.5};if(j<pts.length-2)x.tout={type:'none',d:.5};out.push(x)}n+=cuts.length}
 P.main=out;layout();return n}
async function autoEnhance(onP){const P=S.P;const c2=document.createElement('canvas');let i=0;
 for(const c of P.main){const m=P.media[c.m];i++;if(!m||M.offline.has(m.id))continue;let L=0,Sd=0,Sat=0,k=0;
  for(const f of[.2,.5,.8]){const t=c.in+(c.out-c.in)*f;let d;if(m.kind==='image'){const el=M.el.get(m.id);c2.width=64;c2.height=36;c2.getContext('2d').drawImage(el,0,0,64,36);d=c2.getContext('2d').getImageData(0,0,64,36).data}else{await grab(m,t,64,c2);d=c2.getContext('2d').getImageData(0,0,c2.width,c2.height).data}
   let s=0,s2=0,sa=0,n=0;for(let j=0;j<d.length;j+=4){const r=d[j]/255,g=d[j+1]/255,b=d[j+2]/255;const l=.299*r+.587*g+.114*b;s+=l;s2+=l*l;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);sa+=mx?(mx-mn)/mx:0;n++}const mu=s/n;L+=mu;Sd+=Math.sqrt(Math.max(0,s2/n-mu*mu));Sat+=sa/n;k++}
  if(!k)continue;L/=k;Sd/=k;Sat/=k;c.adj={...c.adj,bri:Math.round(clamp((.47-L)*110,-25,25)),con:Math.round(clamp((.22-Sd)*160,-12,30)),sat:Math.round(clamp((.3-Sat)*90,-10,28))};if(onP)onP(i/P.main.length,'Balancing colour…')}}

/* ---------- face finder (loaded on demand) ---------- */
let faceP=null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load '+src));document.head.append(s)})}
function loadFace(){if(faceP)return faceP;faceP=(async()=>{if(!window.OV_FACE)await loadScript('faceweights.js');const fa=await import('./faceapi.js');try{await fa.tf.setBackend('webgl')}catch(e){}await fa.tf.ready();
 const bin=Uint8Array.from(atob(window.OV_FACE.bin),ch=>ch.charCodeAt(0));const wm=fa.tf.io.decodeWeights(bin.buffer,window.OV_FACE.manifest[0].weights);fa.nets.tinyFaceDetector.loadFromWeightMap(wm);return fa})().catch(e=>{faceP=null;throw e});return faceP}

/* ---------- auto reframe ---------- */
function grayBlocks(d,w,h,bs){const bw=Math.floor(w/bs),bh=Math.floor(h/bs),g=new Float32Array(bw*bh),sk=new Float32Array(bw*bh);
 for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let s=0,k=0,skin=0;for(let y=by*bs;y<by*bs+bs;y+=2)for(let x=bx*bs;x<bx*bs+bs;x+=2){const i=(y*w+x)*4,r=d[i],gg=d[i+1],b=d[i+2];s+=.299*r+.587*gg+.114*b;const cb=128-.169*r-.331*gg+.5*b,cr=128+.5*r-.419*gg-.081*b;if(cb>77&&cb<127&&cr>137&&cr<173)skin++;k++}g[by*bw+bx]=s/k;sk[by*bw+bx]=skin/k}return{g,sk,bw,bh}}
function salientPoint(cur,prev){const{g,sk,bw,bh}=cur;let sx=0,sy=0,sw=0;
 for(let y=1;y<bh;y++)for(let x=1;x<bw;x++){const i=y*bw+x;const mo=prev?Math.abs(g[i]-prev.g[i]):0;const ed=Math.abs(g[i]-g[i-1])+Math.abs(g[i]-g[i-bw]);const dx=(x/bw-.5),dy=(y/bh-.45);const cb=1-Math.min(.7,Math.sqrt(dx*dx+dy*dy));const w=(Math.max(0,mo-5)*2+ed*.08+sk[i]*30)*cb;const w2=w*w;sx+=x*w2;sy+=y*w2;sw+=w2}
 if(sw<1e-3)return null;return[(sx/sw+.5)/bw,(sy/sw+.5)/bh]}
function smoothPath(pts,sm,step,cuts){let last=null;for(const p of pts){if(p.x==null){if(last){p.x=last.x;p.y=last.y}}else last=p}const first=pts.find(p=>p.x!=null);for(const p of pts){if(p.x!=null)break;p.x=first?first.x:.5;p.y=first?first.y:.5}
 const segs=[];let s=0;for(let i=1;i<pts.length;i++)if(cuts.has(i)){segs.push([s,i]);s=i}segs.push([s,pts.length]);const out=[];
 const med=(a,i,k)=>{const x=a.slice(Math.max(0,i-k),i+k+1).sort((p,q)=>p-q);return x[x.length>>1]};
 for(const[a,b]of segs){let xs=pts.slice(a,b).map(p=>p.x),ys=pts.slice(a,b).map(p=>p.y);xs=xs.map((_,i)=>med(xs,i,2));ys=ys.map((_,i)=>med(ys,i,2));
  const dz=.025+sm*.08,gain=.65-sm*.45;const cam=(X,Y)=>{let cx=X.slice(0,4).reduce((p,q)=>p+q,0)/Math.min(4,X.length),cy=Y.slice(0,4).reduce((p,q)=>p+q,0)/Math.min(4,Y.length);const ox=[],oy=[];for(let i=0;i<X.length;i++){const ex=X[i]-cx,ey=Y[i]-cy;if(Math.abs(ex)>dz)cx+=(ex-Math.sign(ex)*dz)*gain;if(Math.abs(ey)>dz*1.4)cy+=(ey-Math.sign(ey)*dz*1.4)*gain;ox.push(cx);oy.push(cy)}return[ox,oy]};
  const[f1,f2]=cam(xs,ys),[b1,b2]=cam([...xs].reverse(),[...ys].reverse());b1.reverse();b2.reverse();const cxs=f1.map((v,i)=>(v+b1[i])/2),cys=f2.map((v,i)=>(v+b2[i])/2);
  const win=Math.max(1,Math.round((.2+sm*1.4)/step));
  if(out.length){const L=out[out.length-1];out.push([+(pts[a].t-.001).toFixed(3),L[1],L[2]])}
  for(let i=0;i<cxs.length;i++){let ax=0,ay=0,n=0;for(let j=Math.max(0,i-win);j<=Math.min(cxs.length-1,i+win);j++){ax+=cxs[j];ay+=cys[j];n++}out.push([+pts[a+i].t.toFixed(3),+(ax/n).toFixed(4),+(ay/n).toFixed(4)])}}
 return out}
async function autoReframe(o,onP){const P=S.P;if(o.ratio){const[w,h]=o.ratio.split('x').map(Number);if(P.w!==w||P.h!==h){P.w=w;P.h=h;setupCanvas();fitStage()}}
 const clips=o.scope==='sel'&&selMain()?[selMain()]:P.main;let fa=null;
 if(o.mode==='face'){onP&&onP(0,'Loading the face finder…');try{fa=await loadFace()}catch(e){toast('Face finder unavailable here — following motion instead')}}
 const c2=document.createElement('canvas');let done=0;
 for(let ci=0;ci<clips.length;ci++){const c=clips[ci],m=P.media[c.m];if(!m||m.kind!=='video'||M.offline.has(m.id))continue;
  if(o.mode==='center'){c.rf={keys:[[c.in,.5,.5]],zoom:o.zoom/100,mode:'center'};done++;continue}
  const span=c.out-c.in,step=clamp(span/260,fa?.2:.15,1.2),pts=[],cuts=new Set();let prev=null,prevP=null,hits=0;const opts=fa?new fa.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.35}):null;
  for(let t=c.in,i=0;t<=c.out+1e-6;t+=step,i++){await grab(m,t,320,c2);const w=c2.width,h=c2.height;const d=c2.getContext('2d').getImageData(0,0,w,h).data;const cur=grayBlocks(d,w,h,8);
   if(prev){let df=0;for(let k=0;k<cur.g.length;k++)df+=Math.abs(cur.g[k]-prev.g[k]);if(df/cur.g.length>38)cuts.add(i)}
   const sp=salientPoint(cur,prev&&!cuts.has(i)?prev:null);let p=null;if(fa){try{const ds=await fa.detectAllFaces(c2,opts);if(ds.length){let best=null,bs=-1;for(const dd of ds){const bx=dd.box;const fx=(bx.x+bx.width/2)/w,fy=(bx.y+bx.height*.5)/h;const area=bx.width*bx.height/(w*h);const dist=prevP&&!cuts.has(i)?Math.hypot(fx-prevP[0],fy-prevP[1]):0;const sc=area*(1/(1+dist*6))*dd.score;if(sc>bs){bs=sc;best=[fx,clamp(fy+.12,0,1)]}}p=best}}catch(e){}}
   if(p)hits++;if(!p&&(o.mode!=='face'||!fa))p=sp;
   pts.push({t,x:p?p[0]:null,y:p?p[1]:null,sx:sp?sp[0]:null,sy:sp?sp[1]:null});if(p)prevP=p;prev=cur;
   if(onP&&i%3===0)onP((ci+(t-c.in)/span)/clips.length,`Following the ${fa?'speaker':'action'}… clip ${ci+1} of ${clips.length}`)}
  let mode=fa?'face':'motion';if(fa&&hits<pts.length*.15){for(const q of pts){q.x=q.sx;q.y=q.sy}mode='motion'}
  c.rf={keys:smoothPath(pts,o.smooth/100,step,cuts),zoom:o.zoom/100,mode};done++}
 commit({keepPanel:true});return done}

/* ---------- motion tracking (template matching) ---------- */
function toGray(id){const d=id.data,n=d.length>>2,g=new Float32Array(n);for(let i=0;i<n;i++){const j=i<<2;g[i]=d[j]*.299+d[j+1]*.587+d[j+2]*.114}return g}
function tplStats(t){let s=0,s2=0;for(const v of t){s+=v;s2+=v*v}const m=s/t.length;return[m,Math.sqrt(Math.max(1e-6,s2/t.length-m*m))]}
function nccAt(img,W,x0,y0,tpl,tw,th,tm,ts){let s=0,s2=0,sp=0;const n=tw*th;for(let j=0;j<th;j++){const row=(y0+j)*W+x0,tr=j*tw;for(let i=0;i<tw;i++){const v=img[row+i];s+=v;s2+=v*v;sp+=v*tpl[tr+i]}}const m=s/n,sd=Math.sqrt(Math.max(1e-6,s2/n-m*m));return(sp/n-m*tm)/(sd*ts)}
function nccSearch(img,W,H,tpl,tw,th,px,py,R){const[tm,ts]=tplStats(tpl);let best=-2,bx=px,by=py;const tryAt=(x,y)=>{if(x<0||y<0||x+tw>W||y+th>H)return;const s=nccAt(img,W,x,y,tpl,tw,th,tm,ts);if(s>best){best=s;bx=x;by=y}};
 for(let y=py-R;y<=py+R;y+=2)for(let x=px-R;x<=px+R;x+=2)tryAt(x,y);const cx=bx,cy=by;for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)tryAt(x,y);return{x:bx,y:by,score:best}}
function cropGray(g,W,x,y,w,h){const t=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)t[j*w+i]=g[(y+j)*W+x+i];return t}
async function trackSeq(getGray,times,box,WW,HH,onP){const out=[];let g0=await getGray(times[0]);let tw=clamp(Math.round(box.w*WW),6,WW-2),th=clamp(Math.round(box.h*HH),6,HH-2);let x=clamp(Math.round(box.x*WW),0,WW-tw),y=clamp(Math.round(box.y*HH),0,HH-th);let tpl=cropGray(g0,WW,x,y,tw,th);for(let k=0;k<4&&tplStats(tpl)[1]<7;k++){const cx=x+tw/2,cy=y+th/2;tw=Math.min(WW-2,Math.round(tw*1.35));th=Math.min(HH-2,Math.round(th*1.35));x=clamp(Math.round(cx-tw/2),0,WW-tw);y=clamp(Math.round(cy-th/2),0,HH-th);tpl=cropGray(g0,WW,x,y,tw,th)}const orig=tpl.slice();let vx=0,vy=0;
 out.push([times[0],(x+tw/2)/WW,(y+th/2)/HH]);
 for(let k=1;k<times.length;k++){const g=await getGray(times[k]);const R=Math.round(Math.max(tw,th)*.6)+4;let r=nccSearch(g,WW,HH,tpl,tw,th,Math.round(x+vx),Math.round(y+vy),R);if(r.score<.4){const r2=nccSearch(g,WW,HH,orig,tw,th,x,y,R*2);if(r2.score>r.score)r=r2}
  if(r.score>.4){vx=(r.x-x)*.6+vx*.4;vy=(r.y-y)*.6+vy*.4;x=r.x;y=r.y;if(r.score>.6){const nt=cropGray(g,WW,x,y,tw,th);for(let i=0;i<tpl.length;i++)tpl[i]=tpl[i]*.85+nt[i]*.15}}else{vx*=.5;vy*=.5}
  out.push([times[k],(x+tw/2)/WW,(y+th/2)/HH]);if(onP)onP(k/times.length,x/WW,y/HH,tw/WW,th/HH)}
 return out}
function showTrackBox(x,y,w,h){const ov=$('#ovl');let b=ov.querySelector('.trackbox');if(!b){b=document.createElement('div');b.className='trackbox';ov.append(b)}const W=$('#cwrap').clientWidth,H=$('#cwrap').clientHeight;b.style.left=x*W+'px';b.style.top=y*H+'px';b.style.width=w*W+'px';b.style.height=h*H+'px'}
async function trackItem(o,box,onP){const P=S.P;const t0=clamp(S.t,o.start,o.start+o.dur);const asp=P.h/P.w;const WW=clamp(Math.floor(44/Math.max(box.w,box.h*asp)),110,360),HH=Math.max(2,Math.round(WW*asp));
 const c=document.createElement('canvas');c.width=WW;c.height=HH;const g=c.getContext('2d',{willReadFrequently:true});
 const getGray=async t=>{S.t=t;syncMedia(false);await settle();drawFrame(g,WW,HH,t,'track');drawFrame(ctx,cv.width,cv.height,t,'preview');updateTimeUI();return toGray(g.getImageData(0,0,WW,HH))};
 const step=1/10;const fwd=[];for(let t=t0;t<=o.start+o.dur+1e-6;t+=step)fwd.push(t);const back=[];for(let t=t0;t>=o.start-1e-6;t-=step)back.push(t);
 const total=fwd.length+back.length;let doneN=0;const prog=(p,x,y,w,h)=>{doneN++;showTrackBox(x,y,w,h);onP&&onP(doneN/total,'Tracking… '+Math.round(doneN/total*100)+'%')};
 const f=await trackSeq(getGray,fwd,box,WW,HH,prog);const b=back.length>1?(await trackSeq(getGray,back,box,WW,HH,prog)).reverse():[];
 const path=[...b.slice(0,-1),...f];const x0=f[0][1],y0=f[0][2];
 o.trk=path.map(([t,x,y])=>[+t.toFixed(3),+(x-x0).toFixed(4),+(y-y0).toFixed(4)]);
 $('#ovl').innerHTML='';S.t=t0;syncMedia(false);requestDraw()}
function startPickFollow(c,o){const P=S.P,m=P.media[c.m];if(!m||m.kind!=='video'){toast('Pick a video clip');return}if(S.t<c.start||S.t>=c.start+cdur(c))seek(c.start+.02);
 beginTrackMode('Drag a box around the person or object to follow',async box=>{S.busy++;try{
  const srcT=c.in+(S.t-c.start)*(c.speed||1);let sx=0,sy=0,cw=m.w,ch=m.h;if((c.tf?.fit||'fill')==='fill')[sx,sy,cw,ch]=cropFor(c,m.w,m.h,srcT,cv.width,cv.height);else{const k=Math.min(cv.width/m.w,cv.height/m.h);const dw=m.w*k,dh=m.h*k;const ox=(cv.width-dw)/2/cv.width,oy=(cv.height-dh)/2/cv.height;box={x:(box.x-ox)/(dw/cv.width),y:(box.y-oy)/(dh/cv.height),w:box.w/(dw/cv.width),h:box.h/(dh/cv.height)}}
  const sb={x:(sx+box.x*cw)/m.w,y:(sy+box.y*ch)/m.h,w:box.w*cw/m.w,h:box.h*ch/m.h};
  const WW=clamp(Math.floor(44/Math.max(sb.w,sb.h*m.h/m.w)),110,360),HH=Math.max(2,Math.round(WW*m.h/m.w));const c2=document.createElement('canvas');
  const getGray=async t=>{await grab(m,t,WW,c2);return toGray(c2.getContext('2d').getImageData(0,0,c2.width,c2.height))};
  const step=clamp((c.out-c.in)/300,1/12,.5);const fwd=[],back=[];for(let t=srcT;t<=c.out+1e-6;t+=step)fwd.push(t);for(let t=srcT;t>=c.in-1e-6;t-=step)back.push(t);const total=fwd.length+back.length;let n=0;
  const pr=()=>{n++;setProg('trProg',n/total,'Following… '+Math.round(n/total*100)+'%');setProg('rfProg',n/total,'Following… '+Math.round(n/total*100)+'%')};
  const f=await trackSeq(getGray,fwd,sb,WW,HH,pr);const b=back.length>1?(await trackSeq(getGray,back,sb,WW,HH,pr)).reverse():[];
  const path=[...b.slice(0,-1),...f].map(([t,x,y])=>({t,x,y}));
  c.rf={keys:smoothPath(path,(o.smooth??50)/100,step,new Set()),zoom:(o.zoom??100)/100,mode:'pick'};c.tf.fit='fill';commit({keepPanel:true});toast('The crop now follows your subject')}
  catch(e){toast("Couldn't follow that subject")}S.busy--;hideProg('trProg');hideProg('rfProg');renderPanel()})}
