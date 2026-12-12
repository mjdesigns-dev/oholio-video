/* ================= Editor ================= */
const TOOLS=[{id:'media',ic:'film',tip:'Media'},{id:'ai',ic:'sparkles',tip:'Edit with Claude',cls:'ai'},{id:'text',ic:'type',tip:'Text'},{id:'captions',ic:'captions',tip:'Captions'},{id:'audio',ic:'music',tip:'Audio'},{id:'effects',ic:'wand',tip:'Effects & transitions'},{id:'reframe',ic:'crop',tip:'Auto reframe'},{id:'track',ic:'target',tip:'Motion tracking'},{id:'elements',ic:'shapes',tip:'Elements'}];
const PANEL_TITLES={media:'Media',ai:'Edit with Claude',text:'Text',captions:'Captions',audio:'Audio',effects:'Effects',reframe:'Auto reframe',track:'Motion tracking',elements:'Elements',edit:'Edit'};
let edBuilt=false;
function setupCanvas(){const P=S.P;const k=Math.min(1,1280/Math.max(P.w,P.h));cv.width=Math.round(P.w*k/2)*2;cv.height=Math.round(P.h*k/2)*2}
function buildEditor(){
 if(edBuilt){renderRail();return}edBuilt=true;
 renderRail();
 $('#flyX').innerHTML=ic('x');$('#flyX').onclick=closePanel;
 $('#eBack').innerHTML=ic('left');$('#eBack').onclick=()=>closeProject();
 $('#eUndo').innerHTML=ic('undo');$('#eRedo').innerHTML=ic('redo');$('#eUndo').onclick=undo;$('#eRedo').onclick=redo;
 $('#eExIc').innerHTML=ic('upload',18);$('#eExport').onclick=openExport;
 $('#eCrIc').innerHTML=ic('down',16);$('#eCrumb').onclick=e=>openMenu($('#eCrumb'),[{label:'Rename',icon:'type',fn:renameProject},{label:'Video settings',icon:'sliders',fn:()=>{select(null);if(isMob())openPanel('edit')}},{label:'Duplicate video',icon:'copy',fn:async()=>{await saveNow();const c=deep(S.P);c.id=uid('p');c.name=S.P.name+' copy';c.updated=c.created=Date.now();S.projects.unshift(c);await storeProject(c);toast('Duplicated — find it on your dashboard')}},{label:'Back to projects',icon:'home',fn:()=>closeProject()}]);
 $('#emptyIc').innerHTML=ic('upload',34);$('#emptyDz').onclick=()=>pickFiles(f=>importFiles(f));
 $('#pPlay').onclick=toggle;$('#pMute').onclick=()=>{S.muted=!S.muted;ensureAudio();if(A.spk)A.spk.gain.value=S.muted?0:1;else for(const el of M.el.values())if(el instanceof HTMLMediaElement)el.muted=S.muted;setPlayIcon()};
 $('#pLoop').innerHTML=ic('loop',18);$('#pLoop').onclick=()=>{S.loop=!S.loop;$('#pLoop').classList.toggle('on',S.loop)};
 $('#pBack').innerHTML=ic('back',18);$('#pBack').onclick=()=>seek(S.t-5);$('#pFwd').innerHTML=ic('fwd',18);$('#pFwd').onclick=()=>seek(S.t+5);
 $('#pFull').innerHTML=ic('full',18);$('#pFull').onclick=()=>{const p=$('#preview');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(p.requestFullscreen)p.requestFullscreen().catch(()=>toast('Full screen is not available here'));else toast('Full screen is not available here')};
 setPlayIcon();
 $('#tlbar').innerHTML=`<button id="tbU" aria-label="Undo" title="Undo">${ic('undo',18)}</button><button id="tbR" aria-label="Redo" title="Redo">${ic('redo',18)}</button><span class="sep"></span><button id="tbS" aria-label="Split" title="Split at playhead (S)">${ic('scissors',18)}</button><button id="tbD" aria-label="Delete" title="Delete (Del)">${ic('trash',18)}</button><button id="tbC" aria-label="Duplicate" title="Duplicate">${ic('copy',18)}</button><span class="sep"></span><button id="tbZo" aria-label="Zoom out">${ic('zout',18)}</button><button id="tbZi" aria-label="Zoom in">${ic('zin',18)}</button>`;
 $('#tbU').onclick=undo;$('#tbR').onclick=redo;$('#tbS').onclick=splitAt;$('#tbD').onclick=delSel;$('#tbC').onclick=dupSel;$('#tbZo').onclick=()=>zoom(1/1.5);$('#tbZi').onclick=()=>zoom(1.5);
 wireTimeline();wirePreview();wireDnD();wireInspector($('#inspB'));wireInspector($('#flyB'));
 new ResizeObserver(()=>{if(S.view==='editor'&&S.P){fitStage();drawRuler()}}).observe($('#preview'));
 new ResizeObserver(()=>{if(S.view==='editor'&&S.P){renderTL()}}).observe($('#tls'));
 matchMedia('(max-width:760px)').addEventListener('change',()=>{if(S.P){closePanel();renderRail();S.pps=fitPPS();renderTL();renderInspector();fitStage()}});
}
function renderRail(){
 const r=$('#erail');
 r.innerHTML=`<img class="appicon" src="icon.png" alt="Oholio Video" id="rHome" title="Back to dashboard"><button class="rb plus" id="rAdd" data-tip="Import media" aria-label="Import media">${ic('plus')}</button>`+TOOLS.map(t=>`<button class="rb ${t.cls||''}${S.panel===t.id?' on':''}" data-tool="${t.id}" data-tip="${t.tip}" aria-label="${t.tip}">${ic(t.ic)}</button>`).join('')+`<div class="sp"></div><button class="rb" id="rTheme" aria-label="Theme"></button>`;
 $('#rHome').onclick=()=>closeProject();$('#rAdd').onclick=()=>pickFiles(f=>importFiles(f));$('#rTheme').onclick=toggleTheme;
 $$('[data-tool]',r).forEach(b=>b.onclick=()=>openPanel(b.dataset.tool));
 const mt=$('#mtools');const selOn=!!S.sel;
 mt.innerHTML=`<button id="mtBack"><i>${ic('home')}</i>Home</button><button id="mtAdd"><i>${ic('plus')}</i>Import</button>`+(selOn?`<button data-tool="edit" class="${S.panel==='edit'?'on':''}"><i>${ic('sliders')}</i>Edit</button>`:'')+TOOLS.map(t=>`<button data-tool="${t.id}" class="${t.cls||''}${S.panel===t.id?' on':''}"><i>${ic(t.ic)}</i>${t.id==='ai'?'Claude':t.tip.split(' ')[0]}</button>`).join('')+`<button id="mtTheme"></button>`;
 $('#mtBack').onclick=()=>closeProject();$('#mtAdd').onclick=()=>pickFiles(f=>importFiles(f));$('#mtTheme').onclick=toggleTheme;
 $$('[data-tool]',mt).forEach(b=>b.onclick=()=>openPanel(b.dataset.tool));
 $('#eBack').style.display=isMob()?'grid':'none';
 themeIcons();renderCtx()}
function renderCtx(){const c=$('#mctx');if(!S.sel){c.classList.add('hide');c.innerHTML='';return}const f=findAny(S.sel);if(!f){c.classList.add('hide');return}c.classList.remove('hide');
 const items=[['edit','sliders','Edit'],['split','scissors','Split'],['dup','copy','Duplicate'],['del','trash','Delete']];if(f.k==='over')items.splice(1,0,['track','target','Track']);if(f.k==='main')items.splice(1,0,['reframe','target','Reframe']);if(f.k==='main'||f.o.kind==='image'||f.o.kind==='video')items.splice(1,0,['crop','crop','Crop']);
 c.innerHTML=items.map(([a,i,l])=>`<button data-ctx="${a}">${ic(i)}${l}</button>`).join('')+`<button data-ctx="zo">${ic('zout')}</button><button data-ctx="zi">${ic('zin')}</button>`;
 $$('[data-ctx]',c).forEach(b=>b.onclick=()=>{const a=b.dataset.ctx;if(a==='edit')openPanel('edit');else if(a==='split')splitAt();else if(a==='dup')dupSel();else if(a==='del')delSel();else if(a==='track')openPanel('track');else if(a==='reframe')openPanel('reframe');else if(a==='crop')startCrop(S.sel);else if(a==='zo')zoom(1/1.5);else if(a==='zi')zoom(1.5)})}
function openPanel(id){
 if(!id){closePanel();return}
 if(S.panel===id&&!(isMob()&&id==='edit'&&false)){closePanel();return}
 if(S.trackMode&&id!=='track')cancelTrackMode();
 S.panel=id;$('#fly').classList.add('open');$('#flyT').textContent=PANEL_TITLES[id]||'';renderPanel();
 $$('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===id));
 setTimeout(()=>{if(S.P){fitStage();renderTL()}},240)}
function closePanel(){if(!S.panel)return;if(S.trackMode)cancelTrackMode();S.panel=null;$('#fly').classList.remove('open');$$('[data-tool]').forEach(b=>b.classList.remove('on'));setTimeout(()=>{if(S.P){fitStage();renderTL()}},240)}
function renderPanel(){if(!S.panel||!S.P)return;const b=$('#flyB');const fn=PANELS[S.panel];if(S.panel==='edit'){renderInspector(b);return}b.innerHTML='';const c=document.createElement('div');c.className='fly-c';b.append(c);if(fn)fn(c)}
function renderTop(){if(!S.P)return;$('#eName').textContent=S.P.name;$('#eUndo').disabled=!S.hist.length;$('#eRedo').disabled=!S.fut.length;const u=$('#tbU'),r=$('#tbR');if(u){u.disabled=!S.hist.length;r.disabled=!S.fut.length}setSave(S.saveState)}
async function renameProject(){const v=await askText('Rename video',S.P.name);if(v){S.P.name=v.slice(0,80);commit()}}
function updateEmpty(){const e=!S.P.main.length&&!S.P.over.length&&!S.P.audio.length;$('#emptyStage').classList.toggle('hide',!e);$('#cwrap').style.visibility=e?'hidden':'visible';$('#pctl').style.display=e?'none':'flex'}
function setPlayIcon(){$('#pPlay').innerHTML=ic(S.playing?'pause':'play',18);$('#pPlay').setAttribute('aria-label',S.playing?'Pause':'Play');$('#pMute').innerHTML=ic(S.muted?'volx':'vol',18)}
function fitStage(){if(!S.P)return;const pr=$('#preview');const mob=isMob();const pw=pr.clientWidth-(mob?20:48),ph=pr.clientHeight-(mob?68:100);if(pw<=0||ph<=0)return;const Ar=S.crop?cv.width/cv.height:S.P.w/S.P.h;let w=pw,h=w/Ar;if(h>ph){h=ph;w=h*Ar}const cw=$('#cwrap');cw.style.width=Math.floor(w)+'px';cw.style.height=Math.floor(h)+'px';cw.style.marginBottom=(mob?52:70)+'px';drawOverlayUI()}
function updateTimeUI(){const d=pdur();$('#pTime').textContent=fmt(S.t)+' / '+fmt(d);$('#tlhd').textContent=fmt(S.t);placePlayhead()}

/* ---------- import ---------- */
async function importFiles(files,opts){
 opts=opts||{};if(!S.P)return;const P=S.P,added=[];let i=0;const wasEmpty=!P.main.length&&!P.audio.length;
 for(const f of files){const kind=kindOf(f);if(!kind){toast(`Can't use ${f.name}`);continue}
  i++;if(files.length>1)toast(`Importing ${i} of ${files.length}…`,8000);else toast(`Importing ${f.name}…`,8000);
  const id=uid('m');let fpath='';if(DESK&&DESK.pathFor){try{fpath=DESK.pathFor(f)||''}catch(e){}}
  const url=fpath?mediaURLFor(fpath):URL.createObjectURL(f);let info;
  try{info=await probe(kind,url)}catch(e){if(!fpath)URL.revokeObjectURL(url);toast(`Couldn't read ${f.name}`);continue}
  const k2=kind==='video'&&!info.w?'audio':kind;
  const m={id,name:f.name,kind:k2,type:f.type||'',size:f.size,dur:info.dur||0,w:info.w,h:info.h,asset:null};if(fpath)m.path=fpath;
  M.url.set(id,url);P.media[id]=m;if(!fpath)await IDB.set('media',id,f);makeEl(m);added.push(m);uploadAsset(m,f)}
 if(!added.length)return added;
 if(opts.timeline!==false)for(const m of added)addToTimeline(m,true);
 if(wasEmpty)S.pps=fitPPS();commit();for(const m of added)queueAnalysis(m);
 toast(added.length>1?`Added ${added.length} files`:`Added ${added[0].name}`);
 if(isMob()&&S.panel==='media')closePanel();
 requestDraw();return added}
function addToTimeline(m,quiet){const P=S.P;
 if(m.kind==='audio'){const a=newAudio(m,P.audio.length?S.t:0);P.audio.push(a);if(!quiet)select(a.id);return a}
 const c=newClip(m);const cur=mainAt(S.t);let idx=P.main.length;if(cur&&S.t<mainLen()-0.05)idx=P.main.indexOf(cur)+1;P.main.splice(idx,0,c);layout();if(!quiet)select(c.id);return c}
async function uploadAsset(m,f){if(!Cloud.assets)return;const ok=['video/mp4','video/webm','image/png','image/jpeg','image/gif','image/webp'];if(!ok.includes(f.type)||f.size>32*1024*1024)return;
 try{const r=await Cloud.assets.upload(f,{type:f.type});if(S.P&&S.P.media[m.id]){S.P.media[m.id].asset=r.id;S.last=snap();scheduleSave();if(S.panel==='media')renderPanel()}}catch(e){}}
async function relink(m){pickFiles(async files=>{const f=files[0];if(!f)return;let fpath='';if(DESK&&DESK.pathFor){try{fpath=DESK.pathFor(f)||''}catch(e){}}const url=fpath?mediaURLFor(fpath):URL.createObjectURL(f);try{const info=await probe(kindOf(f)||m.kind,url);m.dur=info.dur||m.dur;m.w=info.w||m.w;m.h=info.h||m.h}catch(e){if(!fpath)URL.revokeObjectURL(url);toast("Couldn't read that file");return}
 M.url.set(m.id,url);M.offline.delete(m.id);m.size=f.size;m.type=f.type||m.type;if(fpath){m.path=fpath;await IDB.del('media',m.id)}else{delete m.path;await IDB.set('media',m.id,f)}const old=M.el.get(m.id);if(old){M.el.delete(m.id)}dropOverEls(m.id);makeEl(m);queueAnalysis(m);uploadAsset(m,f);commit();toast('Relinked '+f.name)},m.kind==='audio'?'audio/*':m.kind==='image'?'image/*':'video/*,.mov,.mp4',false)}

/* ---------- selection & edit ops ---------- */
function select(id){if(S.crop&&S.crop.id!==id)endCrop(true);S.sel=id||null;$$('#tlc .clip').forEach(el=>el.classList.toggle('sel',el.dataset.id===S.sel));renderInspector();renderCtx();if(isMob())renderRail();if(S.panel&&['track','reframe','effects'].includes(S.panel))renderPanel();if(S.panel==='edit')renderPanel();drawOverlayUI()}
function splitAt(){const P=S.P,t=S.t;let f=S.sel&&findAny(S.sel);
 const inside=(o,k)=>{const st=o.start,d=k==='over'?o.dur:cdur(o);return t>st+.05&&t<st+d-.05};
 if(!f||!inside(f.o,f.k)){const c=mainAt(t);if(c&&inside(c,'main'))f={o:c,k:'main'};else{toast('Move the playhead over a clip to split it');return}}
 const o=f.o,k=f.k;
 if(k==='main'||k==='audio'){const at=o.in+(t-o.start)*(o.speed||1);const b=deep(o);b.id=uid(k==='main'?'c':'a');b.in=at;o.out=at;if(k==='main'){b.tin={type:'none',d:.5};o.tout={type:'none',d:.5};P.main.splice(P.main.indexOf(o)+1,0,b)}else{b.start=t;b.fin=0;o.fout=0;P.audio.push(b)}S.sel=b.id}
 else{const b=deep(o);b.id=uid(o.kind==='video'?'v':'t');const cut=t-o.start;b.start=t;b.dur=o.dur-cut;o.dur=cut;if(o.kind==='video'){b.in=(o.in||0)+cut*(o.speed||1);b.fin=0;o.fout=0}P.over.splice(P.over.indexOf(o)+1,0,b);S.sel=b.id}
 commit()}
function delSel(){const f=S.sel&&findAny(S.sel);if(!f){toast('Select a clip first');return}S.P[f.k]=S.P[f.k].filter(x=>x.id!==S.sel);S.sel=null;commit();renderCtx();if(isMob())renderRail()}
function dupSel(){const f=S.sel&&findAny(S.sel);if(!f){toast('Select a clip first');return}const b=deep(f.o);b.id=uid(f.k[0]);if(f.k==='main')S.P.main.splice(S.P.main.indexOf(f.o)+1,0,b);else{b.start=f.o.start+(f.k==='over'?f.o.dur:cdur(f.o));S.P[f.k].push(b)}S.sel=b.id;commit()}
function fitPPS(){const vw=($('#tls').clientWidth||800)-(isMob()?0:40);const d=Math.max(pdur(),8);return clamp(isMob()?vw/Math.min(d,20):vw/(d*1.08),4,400)}
function zoom(f){const sc=$('#tls');const old=S.pps;S.pps=clamp(S.pps*f,2,600);renderTL();if(!isMob()){const ph=S.padL+S.t*S.pps;sc.scrollLeft=Math.max(0,ph-sc.clientWidth/2)}else setScroll()}

/* ---------- timeline ---------- */
function renderTL(){
 const P=S.P;if(!P||S.view!=='editor')return;normTracks(P);layout();
 const sc=$('#tls'),tlc=$('#tlc'),mob=isMob(),vw=sc.clientWidth||600,d=pdur(),pps=S.pps;
 S.padL=mob?vw/2:8;const W=Math.max(vw,S.padL+Math.max(d,4)*pps+(mob?vw/2:240));
 const mH=mob?52:62,aH=mob?40:46,oH=mob?36:42,nH=mob?22:26;
 const rows=[];
 for(let i=P.layers.length-1;i>=0;i--){const L=P.layers[i];const[n,icn]=layerLabel(P,L,i);rows.push({t:'over',id:L.id,h:oH,ic:icn,n,tog:!!L.hide,ti:L.hide?'eyeoff':'eye',tip:L.hide?'Show track':'Hide track'})}
 rows.push({t:'main',id:'main',h:mH,ic:'video',n:'Video',tog:P.trk.mainMute,ti:P.trk.mainMute?'volx':'vol',tip:P.trk.mainMute?'Unmute video sound':'Mute video sound'});
 P.atracks.forEach((T,i)=>rows.push({t:'audio',id:T.id,h:aH,ic:'music',n:'Audio'+(P.atracks.length>1?' '+(i+1):''),tog:!!T.mute,ti:T.mute?'volx':'vol',tip:T.mute?'Unmute track':'Mute track'}));
 rows.push({t:'new',id:'new',h:nH});
 const byL=new Map();for(const o of P.over){if(!byL.has(o.ly))byL.set(o.ly,[]);byL.get(o.ly).push(o)}
 const byA=new Map();for(const a of P.audio){if(!byA.has(a.ly))byA.set(a.ly,[]);byA.get(a.ly).push(a)}
 let h='';
 for(const r of rows){
  if(r.t==='new'){h+=`<div class="trk newtrk" data-t="new" style="height:${r.h}px"><span>Drop here for a new track</span></div>`;continue}
  h+=`<div class="trk" data-t="${r.t}" data-ly="${r.id}" style="height:${r.h}px">`;
  if(r.t==='main')for(const c of P.main){const m=P.media[c.m]||{};h+=`<div class="clip vclip${S.sel===c.id?' sel':''}${c.rf?' rf':''}" data-id="${c.id}" data-t="main" style="left:${S.padL+c.start*pps}px;width:${Math.max(6,cdur(c)*pps)}px"><i class="h l"></i><div class="cth"><canvas data-th="${c.id}" height="${mH*2}" width="${Math.round(mH*2*16/9)}"></canvas></div><div class="cn">${esc(m.name||'Missing media')}<small>${fmtS(cdur(c))}${c.speed!==1?' · '+c.speed+'×':''}</small></div><i class="h r"></i></div>`}
  if(r.t==='audio')for(const a of byA.get(r.id)||[]){const m=P.media[a.m]||{};h+=`<div class="clip aclip${S.sel===a.id?' sel':''}" data-id="${a.id}" data-t="audio" style="left:${S.padL+a.start*pps}px;width:${Math.max(6,cdur(a)*pps)}px"><canvas data-wf="${a.id}"></canvas><i class="h l"></i><div class="cn">${esc(m.name||'Audio')}</div><i class="h r"></i></div>`}
  if(r.t==='over')for(const o of byL.get(r.id)||[]){const L=S.padL+o.start*pps,Wd=Math.max(8,o.dur*pps),sel=S.sel===o.id?' sel':'';
   if(o.kind==='video'||o.kind==='image'){const m=P.media[o.m]||{};h+=`<div class="clip oclip${sel}" data-id="${o.id}" data-t="over" style="left:${L}px;width:${Wd}px"><i class="h l"></i><div class="cth"><canvas data-oth="${o.id}" height="${oH*2}" width="${Math.round(oH*2*16/9)}"></canvas></div><div class="cn">${esc(m.name||'Media')}${o.kind==='video'?`<small>${fmtS(o.dur)}</small>`:''}</div><i class="h r"></i></div>`}
   else{const lab=o.kind==='text'?String(o.text).split('\n')[0]:SHAPES[o.shape]?.label;h+=`<div class="clip tclip${o.kind==='shape'?' shape':''}${sel}" data-id="${o.id}" data-t="over" style="left:${L}px;width:${Wd}px"><i class="h l">−</i><div class="cn">${esc(lab||' ')}</div><i class="h r">+</i></div>`}}
  h+='</div>'}
 h+='<div class="phead" id="phead"></div>';
 tlc.style.width=W+'px';tlc.innerHTML=h;
 $('#theads').innerHTML=rows.map(r=>r.t==='new'?`<div class="th addrow" style="height:${r.h}px"><button class="addtrk" id="addTrk" aria-label="Add track">${ic('plus',15)}<span>Add track</span></button></div>`:`<div class="th" style="height:${r.h}px" data-row="${r.t}" data-ly="${r.id}"><button class="ti" data-trm aria-label="${esc(r.n)} options">${ic(r.ic,18)}</button><span>${esc(r.n)}</span><button data-tog class="${r.tog?'off':''}" aria-label="${r.tip}" title="${r.tip}">${ic(r.ti,16)}</button></div>`).join('');
 $$('#theads [data-tog]').forEach(b=>b.onclick=()=>{const th=b.closest('.th');toggleTrack(th.dataset.row,th.dataset.ly)});
 $$('#theads [data-trm]').forEach(b=>b.onclick=()=>{const th=b.closest('.th');trackMenu(b,th.dataset.row,th.dataset.ly)});
 $('#addTrk').onclick=e=>addTrackMenu(e.currentTarget);
 $('#theads').scrollTop=sc.scrollTop;
 paintClipCanvases();drawRuler();placePlayhead();if(mob)setScroll()}
function paintClipCanvases(){
 const P=S.P;if(!P)return;
 $$('canvas[data-oth]').forEach(c=>{const o=P.over.find(x=>x.id===c.dataset.oth);if(!o)return;const th=thumbAt(o.m,(o.in||0)+.1);const g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);if(th){const k=Math.max(c.width/th.width,c.height/th.height);g.drawImage(th,(c.width-th.width*k)/2,(c.height-th.height*k)/2,th.width*k,th.height*k)}});
 $$('canvas[data-th]').forEach(c=>{const cl=P.main.find(x=>x.id===c.dataset.th);if(!cl)return;const m=P.media[cl.m];const th=m&&thumbAt(cl.m,cl.in+.1);const g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);if(th){const k=Math.max(c.width/th.width,c.height/th.height);g.drawImage(th,(c.width-th.width*k)/2,(c.height-th.height*k)/2,th.width*k,th.height*k)}else if(m&&M.offline.has(m.id)){g.fillStyle='#e5484d';g.font='bold 20px sans-serif';g.fillText('Offline',10,c.height/2+6)}});
 const ink=getComputedStyle(document.documentElement).getPropertyValue('--ink2').trim()||'#aaa';
 $$('canvas[data-wf]').forEach(c=>{const a=P.audio.find(x=>x.id===c.dataset.wf);if(!a)return;const r=c.getBoundingClientRect();const dpr=Math.min(2,devicePixelRatio||1);const w=Math.min(4000,Math.max(2,Math.round(r.width*dpr))),h=Math.max(2,Math.round(r.height*dpr));c.width=w;c.height=h;const g=c.getContext('2d');g.clearRect(0,0,w,h);const an=M.audio.get(a.m);g.fillStyle=ink;g.globalAlpha=.75;const step=4*dpr,n=Math.floor(w/step),span=(a.out-a.in);
  for(let i=0;i<n;i++){let v;if(an){const t0=a.in+span*i/n,t1=a.in+span*(i+1)/n;let mx=0;for(let k=Math.floor(t0*an.rate);k<=Math.ceil(t1*an.rate)&&k<an.rms.length;k++)mx=Math.max(mx,an.rms[k]||0);v=Math.min(1,Math.sqrt(mx/an.peak))}else v=.15+.1*Math.abs(Math.sin(i*.7));const bh=Math.max(2*dpr,v*h*.78);g.beginPath();rr(g,i*step+dpr*12,(h-bh)/2,Math.max(1,step*.5),bh,dpr);g.fill()}})}
function placePlayhead(){const p=$('#phead');if(!p)return;const x=S.padL+S.t*S.pps;p.style.left=x+'px';const sc=$('#tls');
 if(isMob()){if(S.playing)setScroll()}else if(S.playing){if(x>sc.scrollLeft+sc.clientWidth-40||x<sc.scrollLeft)sc.scrollLeft=x-60}
 const rp=$('#rphead');rp.style.left=(x-sc.scrollLeft)+'px';rp.style.display=(x-sc.scrollLeft<0||x-sc.scrollLeft>sc.clientWidth)?'none':'block'}
let progScroll=false;
function setScroll(){const sc=$('#tls');const want=Math.round(S.t*S.pps);if(Math.abs(sc.scrollLeft-want)>1){progScroll=true;sc.scrollLeft=want}}
function drawRuler(){
 const c=$('#ruler'),w=$('#rulerw');if(!c||!S.P)return;const dpr=Math.min(2,devicePixelRatio||1);const W=w.clientWidth,H=w.clientHeight;if(!W)return;c.width=W*dpr;c.height=H*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,W,H);
 const sl=$('#tls').scrollLeft,pps=S.pps,ink3=getComputedStyle(document.documentElement).getPropertyValue('--ink3').trim(),ink2=getComputedStyle(document.documentElement).getPropertyValue('--ink2').trim();
 const steps=[.1,.25,.5,1,2,5,10,15,30,60,120,300,600];let maj=steps.find(s=>s*pps>=64)||600;const minor=maj/5;
 const t0=Math.max(0,(sl-S.padL)/pps),t1=(sl+W-S.padL)/pps;g.font='12px "DM Mono",monospace';g.textBaseline='middle';
 for(let t=Math.floor(t0/minor)*minor;t<=t1+minor;t+=minor){const x=S.padL+t*pps-sl;if(x<-30)continue;const isMaj=Math.abs(t/maj-Math.round(t/maj))<1e-6;
  if(isMaj){g.fillStyle=ink2;const lab=maj>=60||t>=60?fmtD(t):(Math.round(t*100)/100)+'s';g.fillText(lab,x+(t===0?10:3),H/2)}else{g.fillStyle=ink3;g.beginPath();g.arc(x,H/2,1.3,0,Math.PI*2);g.fill()}}
 placePlayhead()}
function wireTimeline(){
 const sc=$('#tls'),tlc=$('#tlc'),rw=$('#rulerw');
 sc.addEventListener('scroll',()=>{$('#theads').scrollTop=sc.scrollTop;drawRuler();if(isMob()){if(progScroll){progScroll=false;return}if(!S.playing)seek(sc.scrollLeft/S.pps)}},{passive:true});
 sc.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15)}else if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&!e.shiftKey&&sc.scrollHeight<=sc.clientHeight+2){e.preventDefault();sc.scrollLeft+=e.deltaY}else if(e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();sc.scrollLeft+=e.deltaY}},{passive:false});
 $('#theads').addEventListener('wheel',e=>{if(sc.scrollHeight>sc.clientHeight+2){e.preventDefault();sc.scrollTop+=e.deltaY}},{passive:false});
 const scrub=e=>{const r=rw.getBoundingClientRect();const t=(e.clientX-r.left+sc.scrollLeft-S.padL)/S.pps;if(isMob()){S.t=clamp(t,0,pdur());setScroll();seek(S.t)}else seek(t)};
 rw.addEventListener('pointerdown',e=>{e.preventDefault();if(S.playing)pause();rw.setPointerCapture(e.pointerId);scrub(e);const mv=ev=>scrub(ev);const up=()=>{rw.removeEventListener('pointermove',mv);rw.removeEventListener('pointerup',up);rw.removeEventListener('pointercancel',up)};rw.addEventListener('pointermove',mv);rw.addEventListener('pointerup',up);rw.addEventListener('pointercancel',up)});
 tlc.addEventListener('pointerdown',e=>{
  const cl=e.target.closest('.clip');const hd=e.target.closest('.h');
  if(cl){const id=cl.dataset.id,was=S.sel===id;if(!was)select(id);if(hd){e.preventDefault();dragClip(e,cl,id,cl.dataset.t,hd.classList.contains('l')?'l':'r')}else if(!isMob()||was){dragClip(e,cl,id,cl.dataset.t,'m')}return}
  if(!isMob()){if(S.playing)pause();const r=tlc.getBoundingClientRect();seek((e.clientX-r.left-S.padL)/S.pps);if(S.sel)select(null)}
  else{const x0=e.clientX,y0=e.clientY;const up=ev=>{tlc.removeEventListener('pointerup',up);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<6&&S.sel)select(null)};tlc.addEventListener('pointerup',up)}})}
function snapPoints(exId){const P=S.P,pts=[0,S.t];for(const c of P.main){pts.push(c.start,c.start+cdur(c))}for(const o of P.over)if(o.id!==exId)pts.push(o.start,o.start+o.dur);for(const a of P.audio)if(a.id!==exId)pts.push(a.start,a.start+cdur(a));return pts}
function snapT(t,pts){const tol=8/S.pps;let best=null;for(const p of pts){if(Math.abs(p-t)<tol&&(best==null||Math.abs(p-t)<Math.abs(best-t)))best=p}return best}
function laneBounds(o,tr){const P=S.P;let lo=0,hi=1e9;if(tr!=='over'&&tr!=='audio')return[lo,hi];const list=tr==='over'?P.over:P.audio,dur=x=>tr==='over'?x.dur:cdur(x);for(const x of list){if(x===o||x.ly!==o.ly)continue;const e=x.start+dur(x);if(x.start<o.start+.001&&e>lo&&e<=o.start+dur(o)+.001)lo=Math.max(lo,Math.min(e,o.start));if(x.start>=o.start-.001&&x.start<hi)hi=x.start}return[lo,hi]}
function dragClip(e,el,id,tr,mode){
 const P=S.P,f=findAny(id);if(!f)return;const o=f.o;const x0=e.clientX,y0=e.clientY;let moved=false;const orig=deep(o);const pps=S.pps;const tlc=$('#tlc');
 try{el.setPointerCapture(e.pointerId)}catch(_){}
 const pts=snapPoints(id);let mark=null,snapEl=null,insIdx=-1,row=null;const own=el.closest('.trk');const[lo,hi]=laneBounds(o,tr);
 const vis=tr==='over'&&(o.kind==='video'||o.kind==='image'),mainMedia=tr==='main'&&P.media[o.m];
 const okRow=r=>{if(!r)return false;const t=r.dataset.t;if(r===own)return true;if(tr==='audio')return t==='audio'||t==='new';if(tr==='over')return t==='over'||t==='new'||(t==='main'&&vis);if(tr==='main')return!!mainMedia&&(t==='over'||t==='new');return false};
 const setRow=r=>{if(row===r)return;if(row)row.classList.remove('drop');row=r;if(row&&row!==own)row.classList.add('drop')};
 const showSnap=t=>{if(t==null){if(snapEl){snapEl.remove();snapEl=null}return}if(!snapEl){snapEl=document.createElement('div');snapEl.className='snapline';tlc.append(snapEl)}snapEl.style.left=(S.padL+t*pps)+'px'};
 $('#tl').classList.add('vdrag');
 const mv=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!moved&&Math.abs(dx)<4&&Math.abs(dy)<4)return;if(!moved){moved=true;if(S.playing)pause();el.classList.add('drag')}const dt=dx/pps;
  let tgt=own;if(mode==='m'){edgeScroll(ev.clientX,ev.clientY);const r=rowAtY(ev.clientY);if(okRow(r))tgt=r}setRow(tgt);
  const vy=tgt&&own&&tgt!==own?tgt.getBoundingClientRect().top-own.getBoundingClientRect().top:0;
  if(tr==='main'){
   if(mode==='m'){
    if(tgt!==own){if(mark){mark.remove();mark=null}insIdx=-1;el.style.transform=`translate(${dx}px,${vy}px)`;return}
    el.style.transform=`translateX(${dx}px)`;const others=P.main.filter(c=>c!==o);const mid=o.start+cdur(o)/2+dt;let s=0,idx=0;for(const c of others){if(s+cdur(c)/2<mid)idx++;s+=cdur(c)}insIdx=idx;let x=0;for(let i=0;i<idx;i++)x+=cdur(others[i]);if(!mark){mark=document.createElement('div');mark.className='insmark';$('.trk[data-t=main]').append(mark)}mark.style.left=(S.padL+x*pps-1)+'px';return}
   const m=P.media[o.m];const maxOut=m?.kind==='image'?3600:(m?.dur||orig.out);
   if(mode==='l'){o.in=clamp(orig.in+dt*orig.speed,0,orig.out-.1*orig.speed);S.t=o.start+.001}
   else{o.out=clamp(orig.out+dt*orig.speed,orig.in+.1*orig.speed,maxOut);S.t=o.start+cdur(o)-.02}
   layout();liveClips();syncMedia(false);requestDraw();return}
  const D=x=>tr==='over'?x.dur:cdur(x),sp=orig.speed||1,isV=tr==='audio'||o.kind==='video',m=P.media[o.m];
  if(mode==='m'){let ns=Math.max(0,orig.start+dt);const d=D(o);const s1=snapT(ns,pts),s2=snapT(ns+d,pts);if(s1!=null){ns=s1;showSnap(s1)}else if(s2!=null){ns=s2-d;showSnap(s2)}else showSnap(null);o.start=Math.max(0,ns);el.style.transform=vy?`translateY(${vy}px)`:''}
  else if(mode==='l'){const end=orig.start+D(orig);let ns=clamp(orig.start+dt,lo,end-.1);const sn=snapT(ns,pts);if(sn!=null&&sn<end-.1&&sn>=lo){ns=sn;showSnap(sn)}else showSnap(null);
   if(isV&&(orig.in||0)+(ns-orig.start)*sp<0)ns=orig.start-(orig.in||0)/sp;
   if(tr==='over'){o.start=ns;o.dur=end-ns;if(o.kind==='video')o.in=(orig.in||0)+(ns-orig.start)*sp}else{o.start=ns;o.in=orig.in+(ns-orig.start)*sp}}
  else{let ne=orig.start+D(orig)+dt;const sn=snapT(ne,pts);if(sn!=null&&sn<=hi){ne=sn;showSnap(sn)}else showSnap(null);ne=Math.min(ne,hi);
   if(tr==='over'){let dd=Math.max(.1,ne-o.start);if(o.kind==='video'&&m?.dur)dd=Math.min(dd,(m.dur-(o.in||0))/sp);o.dur=dd}else{o.out=clamp(orig.in+(ne-orig.start)*sp,orig.in+.1,m?.dur||orig.out)}}
  liveClips();requestDraw()};
 const up=ev=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);if(mark)mark.remove();showSnap(null);el.classList.remove('drag');el.style.transform='';$('#tl').classList.remove('vdrag');
  const t=row;setRow(null);if(!moved)return;const tt=t&&t!==own?t.dataset.t:null;
  if(tr==='main'&&mode==='m'){
   if(tt==='over'||tt==='new'){const start=Math.max(0,orig.start+(ev.clientX-x0)/pps);const ov=mainToOver(o,start);if(ov){P.main=P.main.filter(c=>c!==o);P.over.push(ov);if(tt==='new')ov.ly=newLayer(P).id;else putInLayer(P,ov,t.dataset.ly);S.sel=ov.id;toast('Moved to an overlay track — it now sits on top of the video')}}
   else if(insIdx>=0){const arr=P.main.filter(c=>c!==o);arr.splice(insIdx,0,o);P.main=arr}}
  else if(mode==='m'&&tr==='over'){
   if(tt==='main'){const c=overToMain(o);if(c){P.over=P.over.filter(x=>x!==o);P.main.splice(mainIdxAt(o.start),0,c);S.sel=c.id;toast('Moved to the main video track')}}
   else if(tt==='new')o.ly=newLayer(P).id;
   else putInLayer(P,o,tt==='over'?t.dataset.ly:o.ly)}
  else if(mode==='m'&&tr==='audio'){if(tt==='new')o.ly=newATrack(P).id;else putInATrack(P,o,tt==='audio'?t.dataset.ly:o.ly)}
  commit()};
 el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
function liveClips(){const P=S.P,pps=S.pps;layout();for(const el of $$('#tlc .clip')){const f=findAny(el.dataset.id);if(!f)continue;const o=f.o,d=f.k==='over'?o.dur:cdur(o);el.style.left=(S.padL+o.start*pps)+'px';el.style.width=Math.max(6,d*pps)+'px'}const d=pdur();const need=S.padL+Math.max(d,4)*pps+(isMob()?$('#tls').clientWidth/2:240);if(parseFloat($('#tlc').style.width)<need)$('#tlc').style.width=need+'px';placePlayhead();updateTimeUI()}

/* preview overlay and gestures live in 04-tracks.js */
function trackBoxDrag(e,r){const wrap=$('#cwrap'),ov=$('#ovl');const x0=e.clientX-r.left,y0=e.clientY-r.top;let bx=document.createElement('div');bx.className='trackbox';ov.append(bx);wrap.setPointerCapture(e.pointerId);
 const mv=ev=>{const x=ev.clientX-r.left,y=ev.clientY-r.top;bx.style.left=Math.min(x,x0)+'px';bx.style.top=Math.min(y,y0)+'px';bx.style.width=Math.abs(x-x0)+'px';bx.style.height=Math.abs(y-y0)+'px'};
 const up=ev=>{wrap.removeEventListener('pointermove',mv);wrap.removeEventListener('pointerup',up);const x=ev.clientX-r.left,y=ev.clientY-r.top;const W=r.width,H=r.height;let box={x:Math.min(x,x0)/W,y:Math.min(y,y0)/H,w:Math.abs(x-x0)/W,h:Math.abs(y-y0)/H};if(box.w<.03||box.h<.03){box={x:clamp(x0/W-.06,0,.88),y:clamp(y0/H-.06*W/H,0,.88),w:.12,h:.12*W/H}}const tm=S.trackMode;bx.remove();if(tm)tm.onBox(box)};
 wrap.addEventListener('pointermove',mv);wrap.addEventListener('pointerup',up)}

/* ---------- inspector ---------- */
function F(key,label,min,max,step,get,set,def,unit){S.fields[key]={get,set,def,min,max};const v=get();const p=((v-min)/(max-min)*100).toFixed(1);return`<div class="srow"><span>${label}</span><input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${p}%" aria-label="${label}"><input class="num" data-k="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${+(+v).toFixed(2)}" aria-label="${label} value"></div>`}
function segBtns(key,opts,cur){return`<div class="chips" data-seg="${key}">${opts.map(([v,l])=>`<button class="chip${cur===v?' on':''}" data-v="${v}">${l}</button>`).join('')}</div>`}
function selBox(key,opts,cur){return`<select class="sel" data-sel="${key}">${Object.entries(opts).map(([v,l])=>`<option value="${v}"${v===cur?' selected':''}>${esc(l)}</option>`).join('')}</select>`}
function swatches(key,cur){const cs=['#ffffff','#111111','#ff6a1f','#ffd23f','#3ddc97','#4aa8ff','#c084fc','#ef4444'];return`<div class="sw" data-sw="${key}">${cs.map(c=>`<button style="background:${c}" data-v="${c}" class="${cur===c?'on':''}" aria-label="${c}"></button>`).join('')}<input type="color" data-col="${key}" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:'#ffffff'}" style="width:32px;height:28px;border:0;background:none;padding:0" aria-label="Custom colour"></div>`}
function renderInspector(target){
 const box=target||(isMob()&&S.panel==='edit'?$('#flyB'):$('#inspB'));if(!box||!S.P)return;if(!target&&isMob()&&S.panel!=='edit')return;
 S.fields={};S.actions={};const f=S.sel&&findAny(S.sel);let h='';
 if(!f){const P=S.P;
  h+=`<p class="insp-h">VIDEO SETTINGS</p><div class="well"><label class="lbl">Name</label><input class="inp" data-name value="${esc(P.name)}"><label class="lbl" style="margin-top:4px">Canvas</label>${segBtns('aspect',[['1080x1920','9:16'],['1920x1080','16:9'],['1080x1080','1:1'],['1080x1350','4:5']],P.w+'x'+P.h)}<span class="hint">${P.w} × ${P.h} · ${fmtD(pdur())}</span>
  <label class="lbl">Background</label>${swatches('bg',P.bg)}
  ${F('fadeIn','Fade in',0,3,.1,()=>P.fadeIn,v=>P.fadeIn=v,0)}${F('fadeOut','Fade out',0,3,.1,()=>P.fadeOut,v=>P.fadeOut=v,0)}
  <label class="lbl">Frame rate</label>${selBox('fps',{24:'24 fps',25:'25 fps',30:'30 fps',60:'60 fps'},String(P.fps))}</div>
  <p class="hint" style="margin-top:16px">Tip: click a clip on the timeline to edit it, or open <b>Edit with Claude</b> and describe what you want.</p>`;
  S.actions.aspect=v=>{const[w,hh]=v.split('x').map(Number);P.w=w;P.h=hh;setupCanvas();fitStage();commit()};S.actions.bg=v=>{P.bg=v;commit()};S.actions.fps=v=>{P.fps=+v;commit()};
 }else if(f.k==='main'){const c=f.o,tab=S.insTab[c.id]||'transform';const m=S.P.media[c.m]||{};
  h+=`<div class="seg">${[['transform','Transform'],['adjust','Adjust'],['time','Time']].map(([v,l])=>`<button class="${tab===v?'on':''}" data-tab="${v}">${l}</button>`).join('')}</div><div class="well">`;
  if(tab==='transform'){h+=segBtns('fit',[['fill','Fill'],['fit','Fit'],['blur','Fit + blur']],c.tf.fit)+F('tx','Position X',-100,100,1,()=>Math.round(c.tf.x*100),v=>c.tf.x=v/100,0)+F('ty','Position Y',-100,100,1,()=>Math.round(c.tf.y*100),v=>c.tf.y=v/100,0)+F('ts','Scale',10,400,1,()=>Math.round(c.tf.s*100),v=>c.tf.s=v/100,100)+F('tr','Rotation',-180,180,1,()=>c.tf.r,v=>c.tf.r=v,0)+`<div class="chips"><button class="chip${c.tf.fx?' on':''}" data-act="fx">${ic('flip',16)} Flip horizontal</button><button class="chip${c.tf.fy?' on':''}" data-act="fy">Flip vertical</button></div><label class="lbl">Crop</label><div class="chips"><button class="chip${c.crop?' on':''}" data-act="crop">${ic('crop',16)} ${c.crop?'Edit crop':'Crop video'}</button>${c.crop?'<button class="chip" data-act="uncrop">Remove crop</button>':''}</div><span class="hint">Drag the video on the preview to move it in the frame. Drag a corner, pinch, or scroll to zoom it.</span>`;
   h+=`</div><p class="insp-h" style="margin-top:16px">AUTO REFRAME</p><div class="well">${c.rf?`<span class="hint"><b>On</b> — following ${c.rf.mode==='pick'?'the subject you picked':c.rf.mode==='motion'?'motion':'faces'} · zoom ${(c.rf.zoom||1).toFixed(2)}×</span>${F('rz','Zoom',100,250,1,()=>Math.round((c.rf.zoom||1)*100),v=>c.rf.zoom=v/100,100)}<button class="btn" data-act="rfoff">Turn off reframe</button>`:`<span class="hint">Keeps the speaker in frame when the canvas shape differs from the video.</span><button class="btn" data-act="rfopen">${ic('crop',18)} Auto reframe</button>`}`;
   S.actions.fit=v=>{c.tf.fit=v;commit()};}
  else if(tab==='adjust'){const a=c.adj;h+=F('op','Opacity',0,100,1,()=>Math.round((c.op??1)*100),v=>c.op=v/100,100)+[['bri','Brightness'],['con','Contrast'],['sat','Saturation'],['hue','Hue'],['blur','Blur',0],['tmp','Temperature'],['vig','Vignette',0],['fade','Fade',0]].map(([k,l,mn])=>F('a.'+k,l,mn??-100,100,1,()=>a[k]||0,v=>a[k]=v,0)).join('')+`<span class="hint">Look: <b>${FILTER_NAMES[c.filter]||'Original'}</b> · change it in Effects</span>`;}
  else{h+=F('sp','Speed',.25,4,.05,()=>c.speed,v=>{c.speed=v},1)+F('vol','Volume',0,200,1,()=>Math.round(c.vol*100),v=>c.vol=v/100,100)+`<label class="tog">Mute clip audio<input type="checkbox" data-chk="mute" ${c.mute?'checked':''}></label>`+F('fin','Audio fade in',0,5,.1,()=>c.fin||0,v=>c.fin=v,0)+F('fout','Audio fade out',0,5,.1,()=>c.fout||0,v=>c.fout=v,0)+`<label class="lbl">Transition in</label>${selBox('tin',TRANS,c.tin.type)}<label class="lbl">Transition out</label>${selBox('tout',TRANS,c.tout.type)}`+F('td','Transition length',.1,2,.05,()=>c.tin.d||.5,v=>{c.tin.d=v;c.tout.d=v},.5)+`<span class="hint">Source ${fmtS(c.in)} – ${fmtS(c.out)} of ${esc(m.name||'')} · on timeline ${fmtS(cdur(c))}</span>`;
   S.actions.tin=v=>{c.tin.type=v;commit()};S.actions.tout=v=>{c.tout.type=v;commit()};S.actions.mute=v=>{c.mute=v;commit()}}
  h+=`</div><button class="reset" data-act="reset">Reset</button>`;
  S.actions.crop=()=>startCrop(c.id);S.actions.uncrop=()=>{c.crop=null;commit()};S.actions.fx=()=>{c.tf.fx=!c.tf.fx;commit()};S.actions.fy=()=>{c.tf.fy=!c.tf.fy;commit()};S.actions.rfoff=()=>{c.rf=null;commit()};S.actions.rfopen=()=>openPanel('reframe');
  S.actions.reset=()=>{if(tab==='transform'){c.tf={...TF0}}else if(tab==='adjust'){c.adj={...ADJ0};c.op=1;c.filter='none'}else{c.speed=1;c.vol=1;c.mute=false;c.fin=0;c.fout=0;c.tin={type:'none',d:.5};c.tout={type:'none',d:.5}}commit()};
 }else if(f.k==='over'){const o=f.o,isT=o.kind==='text',isMed=o.kind==='image'||o.kind==='video';const tabs=isT?[['text','Text'],['style','Style'],['motion','Motion']]:o.kind==='video'?[['style','Size'],['motion','Motion'],['audio','Audio']]:[['style',o.kind==='image'?'Size':'Style'],['motion','Motion']];const tab=S.insTab[o.id]||tabs[0][0];
  h+=`<div class="seg">${tabs.map(([v,l])=>`<button class="${tab===v?'on':''}" data-tab="${v}">${l}</button>`).join('')}</div><div class="well">`;
  if(tab==='text'){const st=o.st;h+=`<textarea class="ta" data-text rows="3" aria-label="Text">${esc(o.text)}</textarea><label class="lbl">Font</label>${selBox('font',Object.fromEntries(FONTS.map(x=>[x,x])),st.font)}`+F('size','Size',12,320,1,()=>Math.round(st.size),v=>st.size=v,64)+`<label class="lbl">Weight</label>${selBox('weight',{400:'Regular',600:'Semibold',700:'Bold',800:'Extra bold',900:'Black'},String(st.weight))}<label class="lbl">Align</label>${segBtns('align',[['left','Left'],['center','Center'],['right','Right']],st.align)}<label class="lbl">Colour</label>${swatches('color',st.color)}<label class="tog">All caps<input type="checkbox" data-chk="upper" ${st.upper?'checked':''}></label>`;
   S.actions.font=v=>{st.font=v;loadFont(v).then(requestDraw);commit()};S.actions.weight=v=>{st.weight=+v;commit()};S.actions.align=v=>{st.align=v;commit()};S.actions.color=v=>{st.color=v;commit()};S.actions.upper=v=>{st.upper=v;commit()}}
  else if(tab==='style'&&isT){const st=o.st;h+=`<label class="tog">Background box<input type="checkbox" data-chk="bgon" ${st.bgOp>0?'checked':''}></label>${st.bgOp>0?swatches('bgc',st.bg)+F('bgOp','Box opacity',0,100,1,()=>Math.round(st.bgOp*100),v=>st.bgOp=Math.max(.01,v/100),80)+F('rad','Corner radius',0,100,1,()=>Math.round(st.radius*100),v=>st.radius=v/100,25)+F('padd','Padding',0,120,1,()=>Math.round(st.pad*100),v=>st.pad=v/100,30):''}`+F('sw','Outline',0,10,.5,()=>st.strokeW||0,v=>st.strokeW=v,0)+(st.strokeW>0?swatches('stc',st.stroke):'')+F('sh','Shadow',0,100,1,()=>Math.round((st.shadow||0)*100),v=>st.shadow=v/100,35)+F('ls','Letter spacing',-10,30,.5,()=>st.ls||0,v=>st.ls=v,0)+F('lh','Line height',80,200,1,()=>Math.round((st.lh||1.12)*100),v=>st.lh=v/100,112)+F('tw','Text width',20,100,1,()=>Math.round((st.width||.86)*100),v=>st.width=v/100,86);
   S.actions.bgon=v=>{st.bgOp=v?.8:0;commit()};S.actions.bgc=v=>{st.bg=v;commit()};S.actions.stc=v=>{st.stroke=v;commit()}}
  else if(tab==='style'){if(o.kind==='shape'){h+=`<label class="lbl">Colour</label>${swatches('shc',o.color)}`+F('sop','Opacity',0,100,1,()=>Math.round(o.op*100),v=>o.op=v/100,100)+F('sw2','Width',1,100,1,()=>Math.round(o.w*100),v=>o.w=v/100,50)+F('sh2','Height',0,100,.5,()=>Math.round(o.h*1000)/10,v=>o.h=v/100,10)+(o.shape==='rect'?F('srad','Corner radius',0,100,1,()=>Math.round(o.radius*100),v=>o.radius=v/100,30):'');S.actions.shc=v=>{o.color=v;commit()}}
   else{h+=F('iw','Width',2,400,1,()=>Math.round(o.w*100),v=>o.w=v/100,o.kind==='video'?50:32)+F('iop','Opacity',0,100,1,()=>Math.round(o.op*100),v=>o.op=v/100,100)+F('irad','Rounded corners',0,100,1,()=>Math.round((o.rad||0)*100),v=>o.rad=v/100,0)+`<div class="chips"><button class="chip${o.crop?' on':''}" data-act="crop">${ic('crop',16)} ${o.crop?'Edit crop':'Crop'}</button>${o.crop?'<button class="chip" data-act="uncrop">Remove crop</button>':''}<button class="chip" data-act="full">Fill the frame</button><button class="chip" data-act="pip">Corner (picture in picture)</button></div><span class="hint">Drag it on the preview to place it. Drag a corner, pinch, or scroll to resize.</span>`;
    S.actions.crop=()=>startCrop(o.id);S.actions.uncrop=()=>{o.crop=null;commit()};S.actions.full=()=>{o.x=.5;o.y=.5;o.r=0;o.s=1;o.w=coverW(o);commit()};S.actions.pip=()=>{o.w=.38;o.r=0;o.s=1;const ar=itemAspect(o);o.x=1-.04-o.w/2;o.y=1-.04*S.P.w/S.P.h-(o.w*S.P.w/ar)/S.P.h/2;commit()}}}
  else if(tab==='audio'){h+=F('ovol','Volume',0,200,1,()=>Math.round((o.vol??1)*100),v=>o.vol=v/100,100)+`<label class="tog">Mute this clip<input type="checkbox" data-chk="omute" ${o.mute?'checked':''}></label>`+F('ofin','Fade in',0,5,.1,()=>o.fin||0,v=>o.fin=v,0)+F('ofout','Fade out',0,5,.1,()=>o.fout||0,v=>o.fout=v,0);S.actions.omute=v=>{o.mute=v;commit()}}
  else{h+=`<label class="lbl">Animate in</label>${selBox('ain',ANIMS,o.anim.in)}<label class="lbl">Animate out</label>${selBox('aout',Object.fromEntries(Object.entries(ANIMS).filter(([k])=>k!=='type')),o.anim.out)}`+F('ad','Animation length',.1,2,.05,()=>o.anim.d||.35,v=>o.anim.d=v,.35)+F('ox','Position X',-20,120,.5,()=>Math.round(o.x*1000)/10,v=>o.x=v/100,50)+F('oy','Position Y',-20,120,.5,()=>Math.round(o.y*1000)/10,v=>o.y=v/100,50)+F('os','Scale',10,400,1,()=>Math.round((o.s||1)*100),v=>o.s=v/100,100)+F('or','Rotation',-180,180,1,()=>o.r||0,v=>o.r=v,0)+(o.kind==='text'?F('oop','Opacity',0,100,1,()=>Math.round((o.op??1)*100),v=>o.op=v/100,100):'')+F('odur','Duration',.2,o.kind==='video'?Math.max(.2,Math.round(((S.P.media[o.m]?.dur||o.dur)-(o.in||0))/(o.speed||1)*10)/10):60,.1,()=>Math.round(o.dur*10)/10,v=>o.dur=v,3)+`<label class="lbl">Motion tracking</label>${o.trk?`<span class="hint"><b>On</b> — follows a tracked object (${o.trk.length} points)</span><button class="btn" data-act="trkoff">Remove tracking</button>`:`<button class="btn" data-act="trkopen">${ic('target',18)} Track an object</button>`}`;
   S.actions.ain=v=>{o.anim.in=v;commit()};S.actions.aout=v=>{o.anim.out=v;commit()};S.actions.trkoff=()=>{o.trk=null;commit()};S.actions.trkopen=()=>openPanel('track')}
  h+=`</div><button class="reset" data-act="reset">Reset</button>`;
  S.actions.reset=()=>{if(isT&&tab==='text'){const p=TEXT_PRESETS.title;o.st={...ST0,...p.st,font:o.st.font}}else if(tab==='style'&&isT){Object.assign(o.st,{bgOp:0,strokeW:0,shadow:.35,ls:0,lh:1.12,width:.86,pad:.3,radius:.25})}else if(tab==='style'){o.op=1;o.rad=0;if(o.kind==='image')o.w=.32;if(o.kind==='video')o.w=.5}else if(tab==='audio'){o.vol=1;o.mute=false;o.fin=0;o.fout=0}else{o.x=.5;o.y=.5;o.s=1;o.r=0;o.op=1;o.anim={in:'fade',out:'fade',d:.35}}commit()};
 }else{const a=f.o;const m=S.P.media[a.m]||{};
  h+=`<p class="insp-h">AUDIO · ${esc(m.name||'')}</p><div class="well">`+F('avol','Volume',0,200,1,()=>Math.round(a.vol*100),v=>a.vol=v/100,100)+F('asp','Speed',.5,2,.05,()=>a.speed||1,v=>a.speed=v,1)+F('afi','Fade in',0,10,.1,()=>a.fin||0,v=>a.fin=v,0)+F('afo','Fade out',0,10,.1,()=>a.fout||0,v=>a.fout=v,0)+`<span class="hint">Starts at ${fmtS(a.start)} · plays ${fmtS(a.in)} – ${fmtS(a.out)} of the file</span></div><button class="reset" data-act="reset">Reset</button>`;
  S.actions.reset=()=>{a.vol=1;a.speed=1;a.fin=0;a.fout=0;commit()}}
 if(isMob()&&box.id==='flyB'&&f)h=`<div class="chips" style="margin-bottom:-4px"><button class="chip" data-act="m-split">${ic('scissors',16)} Split</button><button class="chip" data-act="m-dup">${ic('copy',16)} Duplicate</button><button class="chip" data-act="m-del">${ic('trash',16)} Delete</button></div>`+h;
 S.actions['m-split']=splitAt;S.actions['m-dup']=dupSel;S.actions['m-del']=()=>{delSel();closePanel()};
 box.innerHTML=h;}
function wireInspector(box){
 box.addEventListener('input',e=>{const k=e.target.dataset.k;if(k&&S.fields[k]){let v=parseFloat(e.target.value);if(isNaN(v))return;const fd=S.fields[k];v=clamp(v,fd.min,fd.max);fd.set(v);$$(`[data-k="${CSS.escape(k)}"]`,box).forEach(x=>{if(x!==e.target)x.value=+(+v).toFixed(2);if(x.type==='range')x.style.setProperty('--p',((v-fd.min)/(fd.max-fd.min)*100)+'%')});if(['sp','asp','odur'].includes(k))liveClips();requestDraw();return}
  if(e.target.matches('[data-text]')){const f=findAny(S.sel);if(f){f.o.text=e.target.value;requestDraw();const el=$(`#tlc .clip[data-id="${S.sel}"] .cn`);if(el)el.textContent=String(f.o.text).split('\n')[0]}return}
  if(e.target.matches('[data-col]')){const a=S.actions[e.target.dataset.col];if(a){const f=findAny(S.sel);const key=e.target.dataset.col;if(!f){S.P.bg=e.target.value}else if(key==='color')f.o.st.color=e.target.value;else if(key==='bgc')f.o.st.bg=e.target.value;else if(key==='stc')f.o.st.stroke=e.target.value;else if(key==='shc')f.o.color=e.target.value;requestDraw()}}});
 box.addEventListener('change',e=>{const k=e.target.dataset.k;if(k&&S.fields[k]){commit({keepInspector:true});return}
  if(e.target.matches('[data-text]')){commit({keepInspector:true});return}
  if(e.target.matches('[data-name]')){const v=e.target.value.trim();if(v){S.P.name=v.slice(0,80);commit({keepInspector:true})}return}
  if(e.target.matches('[data-sel]')){const a=S.actions[e.target.dataset.sel];if(a)a(e.target.value);return}
  if(e.target.matches('[data-chk]')){const a=S.actions[e.target.dataset.chk];if(a)a(e.target.checked);return}
  if(e.target.matches('[data-col]')){const a=S.actions[e.target.dataset.col];if(a)a(e.target.value)}});
 box.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-act],[data-seg] [data-v],[data-sw] [data-v]');if(!t)return;
  if(t.dataset.tab){const f=findAny(S.sel);if(f){S.insTab[f.o.id]=t.dataset.tab;renderInspector(box===$('#flyB')?box:undefined)}return}
  if(t.dataset.act){const a=S.actions[t.dataset.act];if(a)a();return}
  const g=t.closest('[data-seg],[data-sw]');const key=g.dataset.seg||g.dataset.sw;const a=S.actions[key];if(a)a(t.dataset.v)});
 box.addEventListener('dblclick',e=>{const r=e.target.closest('.srow');if(!r)return;const k=r.querySelector('[data-k]').dataset.k;const fd=S.fields[k];if(fd&&fd.def!=null){fd.set(fd.def);commit()}})}
const fontsLoaded=new Set();
function loadFont(f){if(fontsLoaded.has(f))return Promise.resolve();fontsLoaded.add(f);try{return Promise.all([document.fonts.load(`400 40px "${f}"`),document.fonts.load(`800 40px "${f}"`),document.fonts.load(`italic 600 40px "${f}"`)]).catch(()=>{})}catch(e){return Promise.resolve()}}

/* ---------- keyboard ---------- */
document.addEventListener('keydown',e=>{
 if(S.view!=='editor'||!S.P||$('#modal').classList.contains('on'))return;
 if(e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(S.crop){if(e.key==='Escape'){e.preventDefault();endCrop(false)}else if(e.key==='Enter'){e.preventDefault();endCrop(true)}return}
 const mod=e.metaKey||e.ctrlKey,fps=S.P.fps||30;
 if(e.key===' '){e.preventDefault();toggle()}
 else if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
 else if(mod&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
 else if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();dupSel()}
 else if(mod&&e.key.toLowerCase()==='e'){e.preventDefault();openExport()}
 else if((e.key==='s'&&!mod)||(mod&&e.key.toLowerCase()==='b')){e.preventDefault();splitAt()}
 else if(e.key==='Delete'||e.key==='Backspace'){if(S.sel){e.preventDefault();delSel()}}
 else if(e.key==='ArrowLeft'){e.preventDefault();seek(S.t-(e.shiftKey?1:1/fps))}
 else if(e.key==='ArrowRight'){e.preventDefault();seek(S.t+(e.shiftKey?1:1/fps))}
 else if(e.key==='Home'){seek(0)}else if(e.key==='End'){seek(pdur())}
 else if(e.key==='='||e.key==='+'){zoom(1.4)}else if(e.key==='-'){zoom(1/1.4)}
 else if(e.key==='Escape'){if(S.trackMode)cancelTrackMode();else if(S.panel)closePanel();else select(null)}
 else if(e.key==='/'){e.preventDefault();openPanel('ai');setTimeout(()=>{const t=$('#aiIn');if(t)t.focus()},260)}});
