/* ================= Boot ================= */
function initCaps(){
 use('user').then(async u=>{if(!u)return;Cloud.user=u;let me=null;try{me=await u.me()}catch(e){}if(!me)return;Cloud.me=me;
  const nm=String(me.name||'').trim().split(/\s+/)[0];if(nm){S.userName=nm;$('#hName').textContent=nm;$('#hAvatar').textContent=nm[0].toUpperCase();if(S.view==='home')$('#hWelcome').textContent='Welcome, '+nm}
  if(me.avatarUrl&&nm){const im=new Image();im.alt='';im.onload=()=>{$('#hAvatar').innerHTML='';$('#hAvatar').append(im)};im.src=me.avatarUrl}
  if(!me.id)return;const db=await use('db');if(!db)return;Cloud.db=db;
  try{Cloud.col=db.collection('data/users/'+me.id)}catch(e){Cloud.col=null;return}
  let first=true;
  Cloud.unsub=Cloud.col.onSnapshot(snap=>{mergeCloud(snap.docs);if(first&&!snap.metadata.fromCache){first=false;const ids=new Set(snap.docs.map(d=>d.id));const tb=snap.docs.find(d=>d.id===TOMB);const dead=new Set(tb&&tb.exists?((tb.data()||{}).ids||[]):[]);for(const p of S.projects)if(!ids.has(p.id)&&!dead.has(p.id))cloudWrite(p.id,deep(p));const ld=LS.get('ov-deleted',[]).filter(x=>!dead.has(x));if(ld.length){Cloud.col.doc(TOMB).set({ids:[...dead,...ld].slice(-1000)}).catch(()=>{})}setSave(S.saveState);tryHash()}},()=>{Cloud.col=null;setSave(S.saveState)});setSave(S.saveState)});
 use('assets').then(a=>{Cloud.assets=a});
 use('sample').then(s=>{Cloud.sample=s;if(S.panel==='ai')renderPanel()});
 use('downloads').then(d=>{Cloud.downloads=d});
 use('dictation').then(d=>{Cloud.dictation=d;if(S.panel==='ai')renderPanel()});
 use('desktop').then(d=>{Cloud.desktop=d})}
let hashTried=false;
function tryHash(){const h=(location.hash||'').replace(/^#/,'');if(!h.startsWith('p-')||S.P)return;const P=S.projects.find(p=>p.id===h.slice(2));if(P){hashTried=true;openProject(P)}}
function wireHome(){
 homeIcons();
 $('#hCreate').onclick=newMenu;$('#tCreate').onclick=newMenu;
 $$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
 $('#hTheme').onclick=toggleTheme;$('#mTheme').onclick=toggleTheme;
 $('#hSearch').addEventListener('input',e=>{S.query=e.target.value;renderHome()});
 const hb=$('#homeBody');
 hb.addEventListener('click',e=>{const mo=e.target.closest('[data-pmore]');if(mo){e.stopPropagation();projectMenu(mo.dataset.pmore,mo);return}const op=e.target.closest('[data-open]');if(op){const P=S.projects.find(p=>p.id===op.dataset.open);if(P)openProject(P);return}const f=e.target.closest('[data-fmt]');if(f){createFormat(f.dataset.fmt);return}const t=e.target.closest('[data-tpl]');if(t)createTemplate(t.dataset.tpl)});
 hb.addEventListener('keydown',e=>{if(e.key==='Enter'){const op=e.target.closest('[data-open]');if(op){const P=S.projects.find(p=>p.id===op.dataset.open);if(P)openProject(P)}}});
 let dc=0;const veil=$('#dropveil');
 document.addEventListener('dragenter',e=>{if([...(e.dataTransfer?.types||[])].includes('Files')){dc++;veil.classList.add('on')}});
 document.addEventListener('dragleave',()=>{dc=Math.max(0,dc-1);if(!dc)veil.classList.remove('on')});
 document.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files'))e.preventDefault()});
 document.addEventListener('drop',e=>{const fs=[...(e.dataTransfer?.files||[])];dc=0;veil.classList.remove('on');if(!fs.length)return;e.preventDefault();if(S.view==='editor'&&S.P){const tgt=dropTargetAt(e.clientX,e.clientY);if(!tgt||tgt.kind!=='row'){importFiles(fs);return}(async()=>{const added=await importFiles(fs,{timeline:false})||[];let t=tgt.time,last=null;for(const m of added){const p={type:'media',id:m.id};const pl=planDrop(p,{...tgt,time:t});if(pl){last=execDrop(pl,p,true)||last;t+=m.kind==='image'?4:(m.dur||0)}}commit();if(last)select(last)})()}else createFromFiles(fs)});
 window.addEventListener('hashchange',()=>{const h=(location.hash||'').replace(/^#/,'');if(h.startsWith('p-')){if(!S.P||S.P.id!==h.slice(2))tryHash()}else if(S.P&&!h)closeProject()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.P){if(S.playing&&!S.exporting)pause();saveNow()}});
 window.addEventListener('pagehide',()=>{if(S.P)saveNow()});
 document.addEventListener('pointerdown',()=>{if(S.view==='editor')ensureAudio()},{capture:true})}
function setName(n){n=String(n||'').trim().slice(0,40);if(n)LS.set('ov-name',n);const first=n.split(/\s+/)[0]||'';if(first&&!S.userName)S.userName=first;const av=$('#hAvatar');if(!av.querySelector('img'))av.innerHTML=first?esc(first[0].toUpperCase()):ic('user',20);$('#hName').textContent=first||'You';if(S.view==='home'&&S.homeTab!=='settings')$('#hWelcome').textContent=first?'Welcome, '+first:'Welcome'}
function showUpdate(u){const b=$('#upd');if(!u)return;
 if(u.state==='available'){b.innerHTML=`<div><b>Oholio Video ${esc(u.version)} is ready</b><small>${u.canInstall?'It installs in a few seconds, then reopens.':u.why==='not-installed'?'Move Oholio Video to your Applications folder first, or download it again.':'Download the new version from the download page.'}</small></div><button class="btn pri" id="updGo">${u.canInstall?'Update now':'Download'}</button><button class="xbtn" id="updX" aria-label="Later">${ic('x',18)}</button>`;b.classList.add('on');$('#updGo').onclick=()=>{if(u.canInstall)DESK.installUpdate();else DESK.openExternal(u.url)};$('#updX').onclick=()=>b.classList.remove('on')}
 else if(u.state==='progress'){const pct=u.total?Math.round(u.got/u.total*100):0;b.innerHTML=`<div><b>${u.phase==='download'?'Downloading update… '+pct+'%':u.phase==='install'?'Installing update…':'Restarting Oholio Video…'}</b><div class="prog" style="margin-top:8px"><i style="width:${u.phase==='download'?pct:100}%"></i></div></div>`;b.classList.add('on')}
 else if(u.state==='none'){if(u.manual)toast('You have the newest version')}
 else if(u.state==='error'){if(u.manual||u.failed){b.classList.remove('on');toast(u.error||'Couldn’t update',5000)}}}
async function boot(){
 if(NATIVE==='ios'){const v=document.querySelector('meta[name=viewport]');if(v)v.content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'}
 GL.init();wireHome();showView('home');renderHome();
 setName(LS.get('ov-name',''));$('#hAvatar').onclick=async()=>{const v=await askText('Your name',LS.get('ov-name',''),'Save');if(v){S.userName='';setName(v)}};
 Secret.get().then(k=>{S.hasKey=!!k;if(S.panel==='ai')renderPanel()}).catch(()=>{});
 OpenAIKey.get().then(k=>{S.hasOpenAI=!!k;if(S.panel==='captions')renderPanel()}).catch(()=>{});
 if(DESK&&DESK.onUpdate)DESK.onUpdate(showUpdate);
 if(NATIVE!=='web'||!window.claude){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}
 FONTS.forEach(f=>loadFont(f));document.fonts&&document.fonts.ready.then(()=>{if(S.view==='editor')requestDraw()});
 await loadLocal();renderHome();initCaps();tryHash();
 setTimeout(()=>{if(!S.P&&!hashTried)tryHash()},4000)}
if(/[?&]ovdebug/.test(location.search))window.__ov={S,M,A,Cloud,autoReframe,loadFace,pdur,seek,play,pause,settle,syncMedia,drawFrame,grab,normTracks,planDrop,execDrop,dropTargetAt,startCrop,endCrop,findAny,commit,select,mainToOver,openPanel,closePanel,exportMP3:typeof exportMP3==='function'?exportMP3:null,mixAudio};
boot();
