/* ================= Dashboard ================= */
const TEMPLATES=[
 {id:'sermon',name:'Sermon clip',desc:'Vertical · title + simple centered captions',w:1080,h:1920,bg:'linear-gradient(160deg,#2b2b33,#0f0f12)',label:'Grace is enough',build:P=>{const t=newText('title',0);t.text='Sermon title';t.y=.16;t.st.size=72;t.dur=4;const c=newText('caption',.5);c.text='Simple centered captions go here';c.dur=3;P.over.push(t,c)}},
 {id:'announce',name:'Announcement',desc:'16:9 church screen · title + lower third',w:1920,h:1080,bg:'linear-gradient(135deg,#ff7a2f,#b8360c)',label:'Sunday 11 AM',build:P=>{const t=newText('title',0);t.text='Sunday Service';t.dur=5;const s=newText('subtitle',0);s.text='11:00 AM & 6:00 PM';s.y=.6;s.dur=5;P.over.push(t,s)}},
 {id:'event',name:'Event promo',desc:'Square · big bold title',w:1080,h:1080,bg:'linear-gradient(135deg,#1e3a5f,#0b1524)',label:'YOUTH NIGHT',build:P=>{const t=newText('bold',0);t.text='Youth night';t.dur=3;const s=newText('subtitle',.4);s.text='Friday · 7 PM';s.y=.62;s.dur=2.6;P.over.push(t,s)}},
 {id:'recap',name:'Recap reel',desc:'Vertical · quick cuts with a bold intro',w:1080,h:1920,bg:'linear-gradient(160deg,#5b2a86,#1b0c2b)',label:'THAT WAS FUN',build:P=>{const t=newText('bold',0);t.text='That was fun';t.dur=2.5;P.over.push(t)}},
 {id:'verse',name:'Scripture reel',desc:'Vertical · KJV verse card',w:1080,h:1920,bg:'linear-gradient(160deg,#3d3a32,#14130f)',label:'John 3:16',build:P=>{const t=newText('scripture',0);t.dur=6;P.over.push(t);const sh=newShape('shade',0);sh.dur=6;P.over.unshift(sh)}},
 {id:'welcome',name:'Welcome loop',desc:'16:9 · pre-service screen',w:1920,h:1080,bg:'linear-gradient(135deg,#0f4c46,#06201d)',label:'Welcome',build:P=>{const t=newText('title',0);t.text='Welcome';t.dur=8;t.anim.in='fade';const s=newText('subtitle',.6);s.text="We're glad you're here";s.y=.58;s.dur=7.4;P.over.push(t,s)}}
];
function homeIcons(){
 $('#hCreate').innerHTML=ic('plus');$('#tCreate').innerHTML=ic('plus');
 $('#nHome').innerHTML=ic('home')+'Home';$('#nProj').innerHTML=ic('folder')+'Projects';$('#nTpl').innerHTML=ic('grid')+'Templates';
 $('#nSet').innerHTML=ic('gear')+'Settings';
 $('#tHome').innerHTML=ic('home')+'Home';$('#tProj').innerHTML=ic('folder')+'Projects';$('#tTpl').innerHTML=ic('grid')+'Templates';$('#tSet').innerHTML=ic('gear')+'Settings';
 $('#hSearchIc').innerHTML=ic('search',22);themeIcons()}
function themeIcons(){const d=document.documentElement.getAttribute('data-ov')==='dark';const lab=d?'Light':'Dark',i=ic(d?'sun':'moon');$('#hTheme').innerHTML=i+lab;$('#mTheme').innerHTML=i;const rt=$('#rTheme');if(rt){rt.innerHTML=i;rt.dataset.tip=lab+' mode'}const mt=$('#mtTheme');if(mt)mt.innerHTML=`<i>${i}</i>${lab}`}
function toggleTheme(){const d=document.documentElement.getAttribute('data-ov')==='dark';const n=d?'light':'dark';document.documentElement.setAttribute('data-ov',n);LS.set('ov-theme',n);try{localStorage.setItem('ov-theme',n)}catch(e){}themeIcons();if(S.view==='editor'){renderTL()}}
function fmtTile(f){const A=f.w&&f.h?f.w/f.h:1,M=f.w?104:96,w=Math.round(M*Math.min(1,A)),h=Math.round(M*Math.min(1,1/A));return`<button class="fmt" data-fmt="${f.id}"><span class="tile"><span class="box" style="width:${w}px;height:${h}px">${ic(f.ic,26)}</span></span><b>${esc(f.name)}</b><small>${f.w?f.w+' × '+f.h:'any size'}</small></button>`}
function projCard(P){const d=pdurOf(P);return`<div class="pcard" data-open="${esc(P.id)}" tabindex="0"><div class="pthumb">${P.thumb?`<img src="${esc(P.thumb)}" alt="">`:`<span class="ph">${ic('film',40)}</span>`}</div><div class="pmeta"><div><b>${esc(P.name)}</b><small>Edited ${ago(P.updated)} · ${P.w} × ${P.h}${d?' · '+fmtD(d):''}</small></div><button class="more" data-pmore="${esc(P.id)}" aria-label="More">${ic('more')}</button></div></div>`}
function pdurOf(P){try{let s=0;for(const c of P.main)s+=cdur(c);let d=s;for(const o of P.over)d=Math.max(d,o.start+o.dur);for(const a of P.audio)d=Math.max(d,a.start+cdur(a));return d}catch(e){return 0}}
function tplCard(t){const A=t.w/t.h,M=120,w=Math.round(M*Math.min(1,A)*1.15),h=Math.round(M*Math.min(1,1/A));return`<button class="tcard" data-tpl="${t.id}"><div class="tv" style="background:var(--panel2)"><i style="width:${w}px;height:${h}px;background:${t.bg};font-size:${Math.max(11,Math.min(w,h)/7)}px">${esc(t.label)}</i></div><div class="tt"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></div></button>`}
function renderHome(){
 const q=S.query.trim().toLowerCase(),tab=S.homeTab;
 $$('[data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===tab&&!b.classList.contains('appicon')));
 $('#hWelcome').textContent=tab==='settings'?'Settings':S.userName?`Welcome, ${S.userName}`:'Welcome';
 $('#hSub').textContent=tab==='projects'?'All your videos in one place.':tab==='templates'?'Start from something ready-made.':tab==='settings'?'Your preferences and keys.':'What are we making today?';
 $('.search').style.display=tab==='settings'?'none':'';
 if(tab==='settings'){$('#homeBody').innerHTML='<div class="setwrap" id="setPage"></div>';renderSettings($('#setPage'));return}
 const ps=[...S.projects].sort((a,b)=>b.updated-a.updated).filter(p=>!q||p.name.toLowerCase().includes(q));
 const fm=FORMATS.filter(f=>!q||(f.name+' '+f.w+' '+f.h).toLowerCase().includes(q));
 const tp=TEMPLATES.filter(t=>!q||(t.name+' '+t.desc).toLowerCase().includes(q));
 let h='';
 const empty=`<div class="pempty" id="hImport">${ic('upload',34)}<b>Import a video to start</b><span>Drop a clip here or tap to pick one. The canvas matches your video's shape.</span></div>`;
 if(tab==='home'){
  if(fm.length)h+=`<div class="fmt-row"><div class="fmts" id="fmts">${fm.map(fmtTile).join('')}</div><button class="fmt-next" id="fmtNext" aria-label="More sizes">${ic('right')}</button></div>`;
  h+=`<h2 class="sec-h">Your videos. <span>Pick up where you left off.</span></h2><div class="pgrid">${ps.slice(0,12).map(projCard).join('')||empty}</div>`;
  if(tp.length&&!q)h+=`<h2 class="sec-h" style="margin-top:56px">Templates. <span>Ready when you are.</span></h2><div class="tgrid">${tp.slice(0,4).map(tplCard).join('')}</div>`;
 }else if(tab==='projects'){
  h+=`<h2 class="sec-h">All videos <span>${ps.length}</span></h2><div class="pgrid">${ps.map(projCard).join('')||(q?'<p class="hint">No videos match that search.</p>':empty)}</div>`;
 }else{
  h+=`<div class="tgrid">${tp.map(tplCard).join('')||'<p class="hint">No templates match that search.</p>'}</div>`;
  if(fm.length)h+=`<h2 class="sec-h" style="margin-top:48px">Blank sizes</h2><div class="fmts" style="flex-wrap:wrap">${fm.map(fmtTile).join('')}</div>`;
 }
 $('#homeBody').innerHTML=h;
 const nx=$('#fmtNext');if(nx)nx.onclick=()=>$('#fmts').scrollBy({left:360,behavior:'smooth'});
 const hi=$('#hImport');if(hi)hi.onclick=()=>pickFiles(files=>createFromFiles(files));
}
function go(tab){S.homeTab=tab;renderHome();$('#homeMain').scrollTop=0}
function showView(v){S.view=v;$('#home').classList.toggle('on',v==='home');$('#editor').classList.toggle('on',v==='editor')}
async function createFormat(id){
 const f=FORMATS.find(x=>x.id===id);if(!f)return;let w=f.w,h=f.h;
 if(id==='custom'){const v=await askText('Custom size (width × height)','1080 × 1920','Create');if(!v)return;const mm=v.match(/(\d+)\D+(\d+)/);if(!mm){toast('Type a size like 1080 × 1920');return}w=clamp(+mm[1]&~1,64,4096);h=clamp(+mm[2]&~1,64,4096)}
 const d=new Date();const P=newProject(w,h,`${f.id==='custom'?'Custom':f.name} · ${d.toLocaleDateString(undefined,{month:'short',day:'numeric'})}`);
 S.projects.unshift(P);await storeProject(P);openProject(P,{openMedia:true})}
async function createTemplate(id){const t=TEMPLATES.find(x=>x.id===id);if(!t)return;const P=newProject(t.w,t.h,t.name);t.build(P);S.projects.unshift(P);await storeProject(P);openProject(P,{openMedia:true})}
async function createFromFiles(files){
 const f=[...files].find(x=>kindOf(x)==='video'||kindOf(x)==='image');let w=1080,h=1920;
 if(f){try{const u=URL.createObjectURL(f);const i=await probe(kindOf(f),u);URL.revokeObjectURL(u);if(i.w&&i.h){const A=i.w/i.h;if(A>1.15){w=1920;h=1080}else if(A>.88){w=1080;h=1080}else if(A>.7){w=1080;h=1350}}}catch(e){}}
 const base=(f||files[0])?.name?.replace(/\.[^.]+$/,'')||'New video';
 const P=newProject(w,h,base.slice(0,60));S.projects.unshift(P);await storeProject(P);await openProject(P);await importFiles(files)}
function newMenu(){
 openModal(`<div class="mh"><div><h2>New video</h2><p class="hint">Pick a size. You can change it later.</p></div><button class="xbtn" data-x>${ic('x')}</button></div><div class="fmts" style="flex-wrap:wrap;gap:12px;justify-content:flex-start">${FORMATS.map(fmtTile).join('')}</div><div class="mf"><button class="btn" id="nmImport">${ic('upload',18)} Start from a video file</button></div>`);
 $$('[data-x]',$('#mdl')).forEach(b=>b.onclick=closeModal);
 $$('#mdl [data-fmt]').forEach(b=>b.onclick=()=>{closeModal();createFormat(b.dataset.fmt)});
 $('#nmImport').onclick=()=>{closeModal();pickFiles(files=>createFromFiles(files))}}
function pickFiles(cb,accept,multi){const fi=$('#fileIn');fi.accept=accept||'video/*,audio/*,image/*,.mov,.mp4,.m4v,.webm,.mp3,.m4a,.wav,.aac';fi.multiple=multi!==false;fi.value='';fi.onchange=()=>{if(fi.files.length)cb([...fi.files])};fi.click()}
async function projectMenu(id,btn){const P=S.projects.find(p=>p.id===id);if(!P)return;
 openMenu(btn,[{label:'Open',icon:'pencil',fn:()=>openProject(P)},{label:'Rename',icon:'type',fn:async()=>{const v=await askText('Rename video',P.name);if(v){P.name=v.slice(0,80);P.updated=Date.now();await storeProject(P);renderHome()}}},{label:'Duplicate',icon:'copy',fn:async()=>{const c=deep(P);c.id=uid('p');c.name=P.name+' copy';c.updated=c.created=Date.now();S.projects.unshift(c);await storeProject(c);renderHome()}},{label:'Delete',icon:'trash',danger:true,fn:async()=>{if(!await confirmBox('Delete this video?',`"${P.name}" will be removed from all your devices. The original files on your device are not touched.`,'Delete'))return;S.projects=S.projects.filter(p=>p.id!==id);await IDB.del('projects',id);markDeleted(id);if(Cloud.col)Cloud.col.doc(id).delete().catch(()=>{});renderHome()}}])}
async function loadLocal(){const all=await IDB.all('projects');const gone=deletedIds();for(const p of all){if(p&&p.id&&!gone.has(p.id)&&!S.projects.find(x=>x.id===p.id))S.projects.push(p)}}
const TOMB='_deleted';
function deletedIds(){return new Set(LS.get('ov-deleted',[]))}
async function markDeleted(id){const ids=[...deletedIds(),id].slice(-500);LS.set('ov-deleted',ids);if(Cloud.col){try{const ref=Cloud.col.doc(TOMB);const snap=await ref.get();const cur=snap.exists?(snap.data().ids||[]):[];await ref.set({ids:[...new Set([...cur,id])].slice(-1000)})}catch(e){}}}
function mergeCloud(docs){let ch=false;const tomb=docs.find(d=>d.id===TOMB);if(tomb&&tomb.exists){const ids=new Set((tomb.data()||{}).ids||[]);const loc=deletedIds();for(const id of ids)loc.add(id);LS.set('ov-deleted',[...loc].slice(-1000));const before=S.projects.length;S.projects=S.projects.filter(p=>!ids.has(p.id)||(S.P&&S.P.id===p.id));for(const id of ids)IDB.del('projects',id);if(S.projects.length!==before)ch=true}
 const gone=deletedIds();for(const d of docs){if(d.id===TOMB||gone.has(d.id))continue;const b=d.data&&d.data();if(!b||!b.p||!b.p.id)continue;const p=b.p;const i=S.projects.findIndex(x=>x.id===p.id);if(i<0){S.projects.push(deep(p));IDB.set('projects',p.id,deep(p));ch=true}else if((p.updated||0)>(S.projects[i].updated||0)+500&&(!S.P||S.P.id!==p.id)){S.projects[i]=deep(p);IDB.set('projects',p.id,deep(p));ch=true}}if(ch&&S.view==='home')renderHome()}

/* ---------- open / close ---------- */
async function openProject(P,opts){
 opts=opts||{};if(S.P)await closeProject(true);
 for(const k of['main','over','audio'])P[k]=P[k]||[];P.media=P.media||{};P.trk=P.trk||{mainMute:false,audioMute:false,overHide:false};
 S.P=P;normTracks(P);S.sel=null;S.t=0;S.hist=[];S.fut=[];S.last=snap();S.ai.log=[];S.insTab={};
 showView('editor');try{history.replaceState(null,'','#p-'+P.id)}catch(e){try{location.hash='p-'+P.id}catch(_){}}
 setupCanvas();buildEditor();
 const ms=Object.values(P.media);
 await Promise.all(ms.map(m=>loadMediaFor(m)));
 for(const m of ms)queueAnalysis(m);
 fitStage();renderTL();renderInspector();renderTop();updateEmpty();syncMedia(false);requestDraw();
 S.pps=fitPPS();renderTL();
 if(opts.openMedia&&!P.main.length&&innerWidth>1180)openPanel('media');
 if(ms.some(m=>M.offline.has(m.id)))toast('Some media is on another device — open Media to relink it',4200)}
async function loadMediaFor(m){
 if(M.url.has(m.id)){makeEl(m);return}
 if(m.path&&DESK){let ok=false;try{ok=await DESK.mediaExists(m.path)}catch(e){}if(ok){M.url.set(m.id,mediaURLFor(m.path));M.offline.delete(m.id);makeEl(m);return}}
 let blob=await IDB.get('media',m.id);
 if(!blob&&m.asset){try{const r=await fetch('/_blob/'+m.asset);if(r.ok){blob=await r.blob();IDB.set('media',m.id,blob)}}catch(e){}}
 if(!blob){M.offline.add(m.id);return}
 M.url.set(m.id,URL.createObjectURL(blob));M.offline.delete(m.id);makeEl(m);if(!m.asset&&blob.type)uploadAsset(m,blob)}
async function closeProject(silent){
 if(!S.P)return;pause();if(S.exporting)return;
 await saveNow();const P=S.P;S.P=null;S.sel=null;closePanel();await releaseMedia();
 try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 const i=S.projects.findIndex(p=>p.id===P.id);if(i>=0)S.projects[i]=P;
 if(!silent){showView('home');renderHome()}}
