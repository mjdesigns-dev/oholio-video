/* ================= Tracks & layers ================= */
/* P.layers = overlay tracks, bottom (just above the video) to top. P.atracks = audio tracks.
   Every overlay item has o.ly (its layer) and every audio clip has a.ly (its audio track). */
const ovKey=o=>'o:'+o.id;
function ovEl(o){const k=ovKey(o);let el=M.el.get(k);if(el)return el;const P=S.P;const m=P&&P.media[o.m];const url=M.url.get(o.m);if(!m||m.kind!=='video'||!url||M.offline.has(o.m))return null;
 el=document.createElement('video');el.preload='auto';el.playsInline=true;el.setAttribute('playsinline','');el.src=url;el.addEventListener('seeked',requestDraw);el.addEventListener('loadeddata',requestDraw);$('#hiddenMedia').append(el);
 M.el.set(k,el);attachAudio(k);return el}
function killEl(k){const el=M.el.get(k);if(!el)return;try{el.pause();el.removeAttribute('src');el.load()}catch(e){}el.remove();M.el.delete(k);const g=A.nodes.get(k);if(g){try{g.disconnect()}catch(e){}A.nodes.delete(k)}A.last.delete(k)}
function gcOverEls(P){const live=new Set(P.over.filter(o=>o.kind==='video').map(ovKey));for(const k of[...M.el.keys()])if(k.startsWith('o:')&&!live.has(k))killEl(k)}
function dropOverEls(mid){const P=S.P;if(!P)return;for(const o of P.over)if(o.m===mid)killEl(ovKey(o))}
function overOrder(P,t){const idx=new Map(),hid=new Set();(P.layers||[]).forEach((L,i)=>{idx.set(L.id,i);if(L.hide)hid.add(L.id)});const n=idx.size,out=[];
 for(const o of P.over){if(t<o.start||t>o.start+o.dur||hid.has(o.ly))continue;out.push(o)}
 return out.sort((a,b)=>(idx.has(a.ly)?idx.get(a.ly):n)-(idx.has(b.ly)?idx.get(b.ly):n))}
const ovl=(a,da,b,db)=>a.start<b.start+db-.01&&b.start<a.start+da-.01;
function oFree(P,lid,o){for(const x of P.over){if(x!==o&&x.ly===lid&&ovl(x,x.dur,o,o.dur))return false}return true}
function aFree(P,tid,a){const d=cdur(a);for(const x of P.audio){if(x!==a&&x.ly===tid&&ovl(x,cdur(x),a,d))return false}return true}
function newLayer(P,at){const L={id:uid('L')};if(at==null||at>=P.layers.length)P.layers.push(L);else P.layers.splice(Math.max(0,at),0,L);return L}
function newATrack(P,at){const T={id:uid('A')};if(at==null||at>=P.atracks.length)P.atracks.push(T);else P.atracks.splice(Math.max(0,at),0,T);return T}
function topOverlap(P,items){const set=new Set(items);let h=-1;P.layers.forEach((L,i)=>{if(i<=h)return;for(const x of P.over){if(x.ly!==L.id||set.has(x))continue;if(items.some(o=>ovl(x,x.dur,o,o.dur))){h=i;break}}});return h}
/* new items go on top of whatever is showing at that time, on the lowest track that keeps them there */
function placeOver(P,o){
 if(o.kind==='shape'&&(o.shape==='shade'||o.shape==='tint')){o.ly=oFree(P,P.layers[0].id,o)?P.layers[0].id:newLayer(P,0).id;return}
 const h=topOverlap(P,[o]);o.ly=h+1<P.layers.length?P.layers[h+1].id:newLayer(P).id}
function placeGroup(P,items,pref){if(pref&&P.layers.some(L=>L.id===pref)&&items.every(o=>oFree(P,pref,o))){items.forEach(o=>o.ly=pref);return pref}
 const h=topOverlap(P,items);const L=h+1<P.layers.length?P.layers[h+1]:newLayer(P);items.forEach(o=>o.ly=L.id);return L.id}
/* put an item on a chosen track; if something is already there at that time, give it a new track just above */
function putInLayer(P,o,lid){const i=P.layers.findIndex(L=>L.id===lid);if(i<0){placeOver(P,o);return}o.ly=oFree(P,lid,o)?lid:newLayer(P,i+1).id}
function putInATrack(P,a,tid){const i=P.atracks.findIndex(T=>T.id===tid);if(i>=0&&aFree(P,tid,a)){a.ly=tid;return}if(i<0){const T=P.atracks.find(T=>aFree(P,T.id,a))||newATrack(P);a.ly=T.id;return}a.ly=newATrack(P,i+1).id}
function normTracks(P){P=P||S.P;if(!P)return;P.over=P.over||[];P.audio=P.audio||[];P.trk=P.trk||{mainMute:false,audioMute:false,overHide:false};
 if(!Array.isArray(P.layers)){P.layers=[];for(const o of P.over)o.ly=null}
 if(!Array.isArray(P.atracks)){P.atracks=[];for(const a of P.audio)a.ly=null}
 if(!P.layers.length)P.layers.push({id:uid('L')});if(!P.atracks.length)P.atracks.push({id:uid('A')});
 const lids=new Set(P.layers.map(L=>L.id)),un=[],byL=new Map();
 for(const o of P.over){if(!lids.has(o.ly)){o.ly=null;un.push(o);continue}if(!byL.has(o.ly))byL.set(o.ly,[]);byL.get(o.ly).push(o)}
 for(const arr of byL.values()){arr.sort((a,b)=>a.start-b.start);let end=-1e9;for(const o of arr){if(o.start<end-.01){o.ly=null;un.push(o)}else end=Math.max(end,o.start+o.dur)}}
 if(un.length){const caps=un.filter(o=>o.kind==='text'&&o.cap);for(const o of un)if(!(o.kind==='text'&&o.cap))placeOver(P,o);if(caps.length)P.capLy=placeGroup(P,caps,P.capLy)}
 if(P.capLy&&!P.layers.some(L=>L.id===P.capLy))P.capLy=null;
 const tids=new Set(P.atracks.map(T=>T.id)),ua=[],byT=new Map();
 for(const a of P.audio){if(!tids.has(a.ly)){a.ly=null;ua.push(a);continue}if(!byT.has(a.ly))byT.set(a.ly,[]);byT.get(a.ly).push(a)}
 for(const arr of byT.values()){arr.sort((a,b)=>a.start-b.start);let end=-1e9;for(const a of arr){if(a.start<end-.01){a.ly=null;ua.push(a)}else end=Math.max(end,a.start+cdur(a))}}
 for(const a of ua){const T=P.atracks.find(T=>aFree(P,T.id,a))||newATrack(P);a.ly=T.id}
 if(P.trk.overHide){P.layers.forEach(L=>L.hide=true);P.trk.overHide=false}
 if(P.trk.audioMute){P.atracks.forEach(T=>T.mute=true);P.trk.audioMute=false}
 gcOverEls(P)}
function layerKind(P,L){const its=P.over.filter(o=>o.ly===L.id);if(its.length&&its.every(o=>o.kind==='text'&&o.cap))return'cap';if(its.length&&its.every(o=>o.kind==='text'))return'text';return'over'}
function layerLabel(P,L,i){const k=layerKind(P,L);if(k==='cap')return['Captions','captions'];if(k==='text')return['Text','type'];const ovs=P.layers.filter(x=>layerKind(P,x)==='over');const n=ovs.indexOf(L)+1;return['Overlay'+(ovs.length>1?' '+n:''),'layers']}
function toggleTrack(kind,id){const P=S.P;if(kind==='main')P.trk.mainMute=!P.trk.mainMute;else if(kind==='over'){const L=P.layers.find(x=>x.id===id);if(L)L.hide=!L.hide}else if(kind==='audio'){const T=P.atracks.find(x=>x.id===id);if(T)T.mute=!T.mute}commit()}
function addTrack(kind){const P=S.P;if(kind==='audio')newATrack(P);else newLayer(P);commit();toast(kind==='audio'?'Added an audio track':'Added an overlay track — drag clips, text or photos onto it')}
function addTrackMenu(at){openMenu(at,[{label:'Overlay track (video, photos, text on top)',icon:'layers',fn:()=>addTrack('over')},{label:'Audio track (music, voiceover)',icon:'music',fn:()=>addTrack('audio')}])}
async function deleteTrack(kind,id){const P=S.P;const list=kind==='over'?P.over:P.audio;const n=list.filter(x=>x.ly===id).length;
 if(n&&!await confirmBox('Delete this track?',`This also removes the ${n} clip${n>1?'s':''} on it. You can undo it.`,'Delete'))return;
 if(kind==='over'){P.over=P.over.filter(o=>o.ly!==id);P.layers=P.layers.filter(L=>L.id!==id)}else{P.audio=P.audio.filter(a=>a.ly!==id);P.atracks=P.atracks.filter(T=>T.id!==id)}
 if(S.sel&&!findAny(S.sel))S.sel=null;commit();renderCtx()}
function trackMenu(at,kind,id){const P=S.P;
 if(kind==='main'){openMenu(at,[{label:P.trk.mainMute?'Unmute the video’s sound':'Mute the video’s sound',icon:P.trk.mainMute?'vol':'volx',fn:()=>toggleTrack('main')},{label:'Add overlay track',icon:'layers',fn:()=>addTrack('over')},{label:'Add audio track',icon:'music',fn:()=>addTrack('audio')}]);return}
 if(kind==='over'){const i=P.layers.findIndex(L=>L.id===id);const L=P.layers[i];if(!L)return;
  openMenu(at,[{label:L.hide?'Show track':'Hide track',icon:L.hide?'eye':'eyeoff',fn:()=>toggleTrack('over',id)},i<P.layers.length-1&&{label:'Move track up (in front)',icon:'up',fn:()=>{P.layers.splice(i,1);P.layers.splice(i+1,0,L);commit()}},i>0&&{label:'Move track down (behind)',icon:'down',fn:()=>{P.layers.splice(i,1);P.layers.splice(i-1,0,L);commit()}},{label:'Add a track above',icon:'plus',fn:()=>{newLayer(P,i+1);commit()}},{label:'Delete track',icon:'trash',danger:true,fn:()=>deleteTrack('over',id)}]);return}
 const T=P.atracks.find(x=>x.id===id);if(!T)return;
 openMenu(at,[{label:T.mute?'Unmute track':'Mute track',icon:T.mute?'vol':'volx',fn:()=>toggleTrack('audio',id)},{label:'Add audio track',icon:'plus',fn:()=>addTrack('audio')},{label:'Delete track',icon:'trash',danger:true,fn:()=>deleteTrack('audio',id)}])}
function rowAtY(y){let best=null,bd=1e9;for(const r of $$('#tlc .trk')){const b=r.getBoundingClientRect();const d=y<b.top?b.top-y:y>b.bottom?y-b.bottom:0;if(d<bd){bd=d;best=r}}return bd<=8?best:null}
function mainIdxAt(t){let i=0;for(const c of S.P.main)if(c.start+cdur(c)/2<t)i++;return i}
function itemAspect(o){const m=S.P.media[o.m];if(!m||!m.w||!m.h)return 16/9;const k=o.crop||{x0:0,y0:0,x1:1,y1:1};return((k.x1-k.x0)*m.w)/((k.y1-k.y0)*m.h)}
function coverW(o){const P=S.P;return Math.max(1,(P.h/P.w)*itemAspect(o))}
function overFromMedia(m,start){return m.kind==='image'?newImageItem(m,start):newOverVideo(m,start)}
function mainToOver(c,start){const m=S.P.media[c.m];if(!m||m.kind==='audio')return null;const o=overFromMedia(m,start);o.dur=cdur(c);
 if(o.kind==='video'){o.in=c.in;o.speed=c.speed||1;o.vol=c.vol??1;o.mute=!!c.mute;o.fin=c.fin||0;o.fout=c.fout||0}
 o.crop=c.crop?{...c.crop}:null;o.x=.5;o.y=.5;o.w=coverW(o);o.anim={in:'none',out:'none',d:.3};return o}
function overToMain(o){const m=S.P.media[o.m];if(!m)return null;const sp=o.speed||1;const c=o.kind==='video'?newClip(m,o.in||0,(o.in||0)+o.dur*sp):newClip(m,0,o.dur);c.speed=o.kind==='video'?sp:1;if(o.kind==='video'){c.vol=o.vol??1;c.mute=!!o.mute}c.crop=o.crop?{...o.crop}:null;return c}

/* ================= Drag & drop from the left panels ================= */
const DND={p:null,on:false,ghost:null,timer:0,sx:0,sy:0,id:-1,touch:false,suppress:false,hl:[],lx:0,ly:0,auto:0};
function edgeScroll(x,y){const sc=$('#tls'),r=sc.getBoundingClientRect();if(!r.width||x<r.left||x>r.right)return false;let did=false;
 if(y>r.bottom-26&&y<r.bottom+60&&sc.scrollTop<sc.scrollHeight-sc.clientHeight){sc.scrollTop+=10;did=true}else if(y<r.top+20&&y>r.top-40&&sc.scrollTop>0){sc.scrollTop-=10;did=true}
 if(y>=r.top&&y<=r.bottom){if(x>r.right-36){sc.scrollLeft+=14;did=true}else if(x<r.left+28&&sc.scrollLeft>0){sc.scrollLeft-=14;did=true}}return did}
function dndLabel(p){const P=S.P;if(p.type==='media')return P.media[p.id]?.name||'Media';if(p.type==='text')return TEXT_PRESETS[p.id]?.label||'Text';if(p.type==='shape')return SHAPES[p.id]?.label||'Shape';if(p.type==='filter')return(FILTER_NAMES[p.id]||'Look')+' look';if(p.type==='trans')return TRANS[p.id]||'Transition';return''}
function wireDnD(){
 const fly=$('#flyB');
 fly.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-drag]');if(!el||e.button>0||!S.P)return;if(e.target.closest('[data-mmore],input,textarea,select'))return;
  const[type,...r]=el.dataset.drag.split(':');DND.p={type,id:r.join(':'),el};DND.sx=e.clientX;DND.sy=e.clientY;DND.id=e.pointerId;DND.touch=e.pointerType==='touch';
  clearTimeout(DND.timer);if(DND.touch)DND.timer=setTimeout(()=>{if(DND.p&&!DND.on)beginDnD(DND.sx,DND.sy)},320)});
 window.addEventListener('pointermove',e=>{if(!DND.p||e.pointerId!==DND.id)return;
  if(!DND.on){const d=Math.hypot(e.clientX-DND.sx,e.clientY-DND.sy);if(DND.touch){if(d>10){clearTimeout(DND.timer);DND.p=null}return}if(d<6)return;beginDnD(e.clientX,e.clientY)}
  moveDnD(e.clientX,e.clientY)});
 window.addEventListener('pointerup',e=>{if(e.pointerId!==DND.id)return;clearTimeout(DND.timer);if(DND.on)endDnD(e.clientX,e.clientY,true);DND.p=null});
 window.addEventListener('pointercancel',e=>{if(e.pointerId!==DND.id)return;clearTimeout(DND.timer);if(DND.on)endDnD(0,0,false);DND.p=null});
 document.addEventListener('touchmove',e=>{if(DND.on)e.preventDefault()},{passive:false});
 document.addEventListener('click',e=>{if(DND.suppress){DND.suppress=false;e.stopPropagation();e.preventDefault()}},true);
 document.addEventListener('contextmenu',e=>{if(DND.p&&DND.touch)e.preventDefault()})}
function beginDnD(x,y){if(!DND.p)return;DND.on=true;if(S.playing)pause();
 const g=document.createElement('div');g.className='dndghost';const src=DND.p.el.querySelector('canvas');
 if(src){const c2=document.createElement('canvas');c2.width=src.width;c2.height=src.height;try{c2.getContext('2d').drawImage(src,0,0)}catch(e){}g.append(c2)}else{const i=document.createElement('i');i.innerHTML=ic({media:'film',text:'type',shape:'shapes',filter:'wand',trans:'sparkles'}[DND.p.type]||'plus',18);g.append(i)}
 const s=document.createElement('span');s.textContent=dndLabel(DND.p);g.append(s);document.body.append(g);DND.ghost=g;document.body.classList.add('dnd');
 if(DND.touch&&navigator.vibrate)try{navigator.vibrate(10)}catch(e){}
 clearInterval(DND.auto);DND.auto=setInterval(()=>{if(DND.on&&edgeScroll(DND.lx,DND.ly))moveDnD(DND.lx,DND.ly,true)},60);
 moveDnD(x,y)}
function clearDropHL(){for(const el of DND.hl){el.classList.remove('drop','dropon','droptgt')}DND.hl=[];const l=$('#dropline');if(l)l.remove()}
function moveDnD(x,y,auto){DND.lx=x;DND.ly=y;if(DND.ghost)DND.ghost.style.transform=`translate(${x+14}px,${y+14}px)`;
 clearDropHL();const pl=planDrop(DND.p,dropTargetAt(x,y));if(!pl)return;const t=pl.tgt;
 const hl=el=>{if(el){el.classList.add(t.kind==='preview'?'dropon':el.classList.contains('clip')?'droptgt':'drop');DND.hl.push(el)}};
 if(t.kind==='preview'){hl($('#cwrap'));return}
 if(pl.act==='filter'||pl.act==='trans'){hl($(`#tlc .clip[data-id="${pl.c.id}"]`));return}
 hl(t.row);let lt=pl.time;if(pl.act==='main')lt=pl.idx<S.P.main.length?S.P.main[pl.idx].start:mainLen();
 if(lt!=null){const ln=document.createElement('div');ln.id='dropline';ln.className='dropline';ln.style.left=(S.padL+lt*S.pps-1)+'px';t.row.append(ln)}}
function endDnD(x,y,ok){const p=DND.p;clearInterval(DND.auto);clearDropHL();if(DND.ghost)DND.ghost.remove();DND.ghost=null;DND.on=false;document.body.classList.remove('dnd');
 DND.suppress=true;setTimeout(()=>DND.suppress=false,400);if(!ok||!p)return;
 const pl=planDrop(p,dropTargetAt(x,y));if(!pl){toast(p.type==='filter'||p.type==='trans'?'Drop it on a video clip':'Drop it on the video or on a track');return}
 execDrop(pl,p);if(isMob())closePanel()}
function dropTargetAt(x,y){if(!S.P||S.view!=='editor')return null;const inR=b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;
 const sr=$('#tls').getBoundingClientRect();if(sr.width&&inR(sr)){const row=rowAtY(y);if(!row)return null;const tr=$('#tlc').getBoundingClientRect();return{kind:'row',t:row.dataset.t,ly:row.dataset.ly||'',row,time:Math.max(0,(x-tr.left-S.padL)/S.pps)}}
 const cw=$('#cwrap').getBoundingClientRect(),pr=$('#preview').getBoundingClientRect();
 if(cw.width&&(inR(cw)||inR(pr)))return{kind:'preview',px:clamp((x-cw.left)/cw.width,0,1),py:clamp((y-cw.top)/cw.height,0,1)};return null}
function planDrop(p,t){if(!p||!t)return null;const P=S.P;
 if(p.type==='filter'||p.type==='trans'){const c=t.kind==='row'?(t.t==='main'?mainAt(t.time):null):(selMain()||mainAt(S.t));return c?{act:p.type,c,tgt:t}:null}
 const m=p.type==='media'?P.media[p.id]:null;if(p.type==='media'&&(!m||M.offline.has(m.id)))return null;const aud=m&&m.kind==='audio';
 if(t.kind==='preview'){if(aud)return{act:'audio',time:S.t,tid:'',tgt:t};if(m&&!P.main.length)return{act:'main',idx:0,tgt:t};return{act:'over',time:S.t,px:t.px,py:t.py,lid:'',tgt:t}}
 if(aud)return{act:'audio',time:t.time,tid:t.t==='audio'?t.ly:t.t==='new'?'new':'',tgt:t};
 if(t.t==='main')return m?{act:'main',idx:mainIdxAt(t.time),tgt:t}:{act:'over',time:t.time,lid:'',tgt:t};
 if(t.t==='over')return{act:'over',time:t.time,lid:t.ly,tgt:t};
 if(t.t==='new')return{act:'over',time:t.time,lid:'new',tgt:t};
 if(t.t==='audio')return m&&m.kind==='video'?{act:'audio',time:t.time,tid:t.ly,tgt:t}:{act:'over',time:t.time,lid:'',tgt:t};
 return null}
function execDrop(pl,p,noCommit){const P=S.P;const m=p.type==='media'?P.media[p.id]:null;const wasEmpty=!P.main.length&&!P.over.length&&!P.audio.length;let sel=null,msg='';
 if(pl.act==='filter'){pl.c.filter=p.id;msg=(FILTER_NAMES[p.id]||'Look')+' look applied'}
 else if(pl.act==='trans'){const c=pl.c,d=.5,prev=P.main[P.main.indexOf(c)-1];c.tin={type:p.id,d};if(prev)prev.tout={type:p.id==='slide'?'none':p.id,d};msg=p.id==='none'?'Transition removed':(TRANS[p.id]+' added')}
 else if(pl.act==='main'){const c=newClip(m);P.main.splice(clamp(pl.idx,0,P.main.length),0,c);sel=c.id}
 else if(pl.act==='audio'){const a=newAudio(m,Math.max(0,pl.time));P.audio.push(a);if(pl.tid==='new')a.ly=newATrack(P).id;else if(pl.tid)putInATrack(P,a,pl.tid);else{const T=P.atracks.find(T=>aFree(P,T.id,a))||newATrack(P);a.ly=T.id}sel=a.id;if(m.kind==='video')msg='Added the sound from '+m.name}
 else if(pl.act==='over'){let st=Math.max(0,pl.time),o;
  if(pl.tgt.kind==='preview'&&p.type!=='media'&&st>=pdur()-.1&&P.main.length)st=Math.max(0,pdur()-3);
  if(p.type==='media')o=overFromMedia(m,st);else if(p.type==='text'){o=newText(p.id,st);loadFont(o.st.font).then(requestDraw)}else if(p.type==='shape')o=newShape(p.id,st);if(!o)return;
  if(pl.px!=null&&!(o.kind==='shape'&&o.w>=1)){o.x=clamp(pl.px,.02,.98);o.y=clamp(pl.py,.02,.98)}
  P.over.push(o);if(pl.lid==='new')o.ly=newLayer(P).id;else if(pl.lid)putInLayer(P,o,pl.lid);else placeOver(P,o);sel=o.id}
 layout();if(wasEmpty)S.pps=fitPPS();
 if(noCommit)return sel;
 commit();if(sel)select(sel);else renderInspector();if(msg)toast(msg);return sel}

/* ================= Crop ================= */
const CROP_AR=[['free','Free'],['orig','Original'],['frame','Fill frame'],['9:16','9:16'],['1:1','1:1'],['4:5','4:5'],['16:9','16:9']];
function cropItem(){return S.crop&&findAny(S.crop.id)}
function cropSrc(f){return f.k==='main'?srcOf(f.o):itemSrc(f.o)}
function startCrop(id){const f=id&&findAny(id);if(!f||f.k==='audio'||(f.k==='over'&&!['image','video'].includes(f.o.kind)))return;pause();
 const d=f.k==='main'?cdur(f.o):f.o.dur;if(S.t<f.o.start||S.t>=f.o.start+d)seek(f.o.start+Math.min(.05,d/2));
 if(S.sel!==id)select(id);S.crop={id,before:f.o.crop?{...f.o.crop}:null,ar:'free'};if(isMob()&&S.panel)closePanel();
 const m=S.P.media[f.o.m];if(m&&m.w&&m.h){const k=Math.min(1,1280/Math.max(m.w,m.h));cv.width=Math.round(m.w*k/2)*2;cv.height=Math.round(m.h*k/2)*2;fitStage()}
 $('#ovl').innerHTML='';$('#preview').classList.add('cropping');renderCropBar();requestDraw()}
function endCrop(keep){const c=S.crop;if(!c)return;S.crop=null;const f=findAny(c.id);if(f){if(!keep)f.o.crop=c.before;const k=f.o.crop;if(k&&k.x0<.003&&k.y0<.003&&k.x1>.997&&k.y1>.997)f.o.crop=null}
 $('#ovl').innerHTML='';$('#preview').classList.remove('cropping');const b=$('#cropbar');if(b)b.remove();setupCanvas();fitStage();commit({keepPanel:true});renderInspector();requestDraw()}
function renderCropBar(){let b=$('#cropbar');if(!b){b=document.createElement('div');b.id='cropbar';$('#preview').append(b);
  b.addEventListener('click',e=>{const t=e.target.closest('[data-car],[data-cact]');if(!t)return;if(t.dataset.cact==='done')endCrop(true);else if(t.dataset.cact==='cancel')endCrop(false);else if(t.dataset.cact==='reset'){const f=cropItem();if(f){f.o.crop=null;S.crop.ar='free';renderCropBar();requestDraw()}}else setCropAR(t.dataset.car)})}
 b.innerHTML=`<div class="cbs">${CROP_AR.map(([v,l])=>`<button data-car="${v}" class="${S.crop.ar===v?'on':''}">${l}</button>`).join('')}<button data-cact="reset">Reset</button></div><button data-cact="cancel" class="cx" aria-label="Cancel">${ic('x',16)}</button><button data-cact="done" class="done">Done</button>`}
function cropARNum(ar,g){if(!ar||ar==='free')return null;if(ar==='orig')return g.sw/g.sh;if(ar==='frame')return S.P.w/S.P.h;const[a,b]=ar.split(':').map(Number);return a/b}
function setCropAR(v){const f=cropItem(),g=S.cropGeo;if(!f||!g)return;S.crop.ar=v;const ar=cropARNum(v,g);
 if(ar){const c=f.o.crop||{x0:0,y0:0,x1:1,y1:1};const cx=(c.x0+c.x1)/2,cy=(c.y0+c.y1)/2;let wf=1,hf=g.sw/(ar*g.sh);if(hf>1){hf=1;wf=ar*g.sh/g.sw}
  const x0=clamp(cx-wf/2,0,1-wf),y0=clamp(cy-hf/2,0,1-hf);f.o.crop={x0,y0,x1:x0+wf,y1:y0+hf}}
 renderCropBar();requestDraw()}
function lockAR(c,ar,h,g){let w=c.x1-c.x0,hh=c.y1-c.y0;if(h==='n'||h==='s')w=hh*g.sh*ar/g.sw;else hh=w*g.sw/ar/g.sh;
 const dx=h.includes('e')?1:h.includes('w')?-1:0,dy=h.includes('s')?1:h.includes('n')?-1:0;
 const ax=dx>0?c.x0:dx<0?c.x1:(c.x0+c.x1)/2,ay=dy>0?c.y0:dy<0?c.y1:(c.y0+c.y1)/2;
 const wm=dx>0?1-ax:dx<0?ax:2*Math.min(ax,1-ax),hm=dy>0?1-ay:dy<0?ay:2*Math.min(ay,1-ay);const s=Math.min(1,wm/w,hm/hh);w*=s;hh*=s;
 const x0=dx>0?ax:dx<0?ax-w:ax-w/2,y0=dy>0?ay:dy<0?ay-hh:ay-hh/2;return{x0,y0,x1:x0+w,y1:y0+hh}}
function drawCropView(g,W,H){const f=cropItem();g.fillStyle='#0b0b0d';g.fillRect(0,0,W,H);S.cropGeo=null;if(!f)return;const s=cropSrc(f);if(!s)return;
 const k=Math.min(W*.92/s.w,H*.9/s.h),dw=s.w*k,dh=s.h*k,ox=(W-dw)/2,oy=(H-dh)/2;try{g.drawImage(s.el,ox,oy,dw,dh)}catch(e){}S.cropGeo={ox,oy,dw,dh,sw:s.w,sh:s.h}}
function drawCropUI(){const ov=$('#ovl'),g=S.cropGeo,f=cropItem();if(!g||!f){ov.innerHTML=g?'':'<div class="ovmsg">Loading the frame…</div>';return}
 const k=canvasScale(),c=f.o.crop||{x0:0,y0:0,x1:1,y1:1};let box=ov.querySelector('.cropbox');
 if(!box){ov.innerHTML='<div class="cropbox"><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i>'+['nw','n','ne','e','se','s','sw','w'].map(h=>`<b data-h="${h}" class="ch ${h}"></b>`).join('')+'</div>';box=ov.querySelector('.cropbox')}
 box.style.left=(g.ox+c.x0*g.dw)*k+'px';box.style.top=(g.oy+c.y0*g.dh)*k+'px';box.style.width=(c.x1-c.x0)*g.dw*k+'px';box.style.height=(c.y1-c.y0)*g.dh*k+'px'}
function cropGesture(e){const g=S.cropGeo,f=cropItem();if(!g||!f)return null;const hEl=e.target.closest('[data-h]');const h=hEl?hEl.dataset.h:e.target.closest('.cropbox')?'move':null;if(!h)return null;
 const k=canvasScale(),c0={...(f.o.crop||{x0:0,y0:0,x1:1,y1:1})},sx=e.clientX,sy=e.clientY,ar=cropARNum(S.crop.ar,g),mn=.04;
 return{move(ev){const dx=(ev.clientX-sx)/k/g.dw,dy=(ev.clientY-sy)/k/g.dh;let c={...c0};
  if(h==='move'){const w=c0.x1-c0.x0,hh=c0.y1-c0.y0;c.x0=clamp(c0.x0+dx,0,1-w);c.y0=clamp(c0.y0+dy,0,1-hh);c.x1=c.x0+w;c.y1=c.y0+hh}
  else{if(h.includes('w'))c.x0=clamp(c0.x0+dx,0,c0.x1-mn);if(h.includes('e'))c.x1=clamp(c0.x1+dx,c0.x0+mn,1);if(h.includes('n'))c.y0=clamp(c0.y0+dy,0,c0.y1-mn);if(h.includes('s'))c.y1=clamp(c0.y1+dy,c0.y0+mn,1);if(ar)c=lockAR(c,ar,h,g)}
  f.o.crop=c;requestDraw()},end(){}}}

/* ================= Preview: select, move, resize, pinch ================= */
function canvasScale(){return $('#cwrap').clientWidth/cv.width}
function inBox(id,px,py,pad){const b=S.bounds[id];if(!b)return false;pad=pad||0;const a=-(b.r||0)*Math.PI/180,dx=px-b.x,dy=py-b.y,rx=dx*Math.cos(a)-dy*Math.sin(a),ry=dx*Math.sin(a)+dy*Math.cos(a);return Math.abs(rx)<=Math.max(b.w/2,12)+pad&&Math.abs(ry)<=Math.max(b.h/2,12)+pad}
function hitItem(px,py){for(let i=S.drawn.length-1;i>=0;i--){const id=S.drawn[i];if(inBox(id,px,py)){const f=findAny(id);if(f)return f}}return null}
function scaleSnap(f){const o=f.o;if(f.k==='main')return{s:o.tf.s};if(o.kind==='text')return{size:o.st.size};if(o.kind==='shape')return{w:o.w,h:o.h};return{w:o.w}}
function scaleApply(f,v,r){const o=f.o;if(f.k==='main')o.tf.s=clamp(v.s*r,.1,8);else if(o.kind==='text')o.st.size=clamp(v.size*r,8,600);else if(o.kind==='shape'){o.w=clamp(v.w*r,.005,4);o.h=clamp(v.h*r,.002,4)}else o.w=clamp(v.w*r,.02,8)}
function snapPos(f,nx,ny,k){const b=S.bounds[f.o.id];const W=cv.width,H=cv.height,tol=8/k;const isMain=f.k==='main';let gx=null,gy=null;
 const cxOf=v=>isMain?W/2+v*W:v*W,cyOf=v=>isMain?H/2+v*H:v*H,fromX=x=>isMain?(x-W/2)/W:x/W,fromY=y=>isMain?(y-H/2)/H:y/H;
 const cx=cxOf(nx),cy=cyOf(ny),hw=b&&!b.r?b.w/2:0,hh=b&&!b.r?b.h/2:0;
 const xs=[[W/2,cx]];if(hw){xs.push([0,cx-hw],[W,cx+hw])}let best=tol;for(const[t,v]of xs){const d=Math.abs(t-v);if(d<best){best=d;nx=fromX(cx+(t-v));gx=t}}
 const ys=[[H/2,cy]];if(hh){ys.push([0,cy-hh],[H,cy+hh])}best=tol;for(const[t,v]of ys){const d=Math.abs(t-v);if(d<best){best=d;ny=fromY(cy+(t-v));gy=t}}
 S.guides=[gx,gy];return[nx,ny]}
const G={pts:new Map(),g:null,wt:0};
function wirePreview(){const prev=$('#preview');
 prev.addEventListener('pointerdown',e=>{
  if(!S.P||S.view!=='editor'||e.button>0)return;if(e.target.closest('.pctl,#cropbar,.empty-stage'))return;
  const wrap=$('#cwrap'),r=wrap.getBoundingClientRect(),k=canvasScale();
  if(S.trackMode){if(e.target.closest('#cwrap')){e.preventDefault();trackBoxDrag(e,r)}return}
  G.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{prev.setPointerCapture(e.pointerId)}catch(_){}
  if(G.pts.size===2&&G.g&&G.g.f){const[a,b]=[...G.pts.values()];G.g.pinch={d0:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),v:scaleSnap(G.g.f)};S.gesturing=true;return}
  if(G.pts.size>1)return;
  if(S.crop){const cg=cropGesture(e);if(cg){e.preventDefault();G.g=cg}return}
  const px=(e.clientX-r.left)/k,py=(e.clientY-r.top)/k,onCv=px>=0&&py>=0&&px<=cv.width&&py<=cv.height;
  const knob=e.target.closest('.selbox .k');let f=null;
  if(knob&&S.sel)f=findAny(S.sel);
  else{f=onCv?hitItem(px,py):null;
   if(!f){const sf=S.sel&&findAny(S.sel);if(sf&&sf.k!=='audio'&&(sf.k==='main'||sf.o.kind==='video'||sf.o.kind==='image')&&inBox(sf.o.id,px,py))f=sf}
   if(!f&&onCv){const c=mainAt(S.t);if(c&&inBox(c.id,px,py))f={o:c,k:'main'}}}
  if(!f){if(S.sel)select(null);return}
  e.preventDefault();if(S.playing)pause();const was=S.sel===f.o.id;if(!was)select(f.o.id);
  if(knob){const b=S.bounds[f.o.id];const cx=r.left+b.x*k,cy=r.top+b.y*k,d0=Math.max(6,Math.hypot(e.clientX-cx,e.clientY-cy)),v=scaleSnap(f);
   G.g={f,move(ev){scaleApply(f,v,Math.hypot(ev.clientX-cx,ev.clientY-cy)/d0);S.gesturing=true;requestDraw()},end(){S.gesturing=false;commit({keepPanel:true})}};return}
  const o=f.o,isMain=f.k==='main',ox=isMain?o.tf.x:o.x,oy=isMain?o.tf.y:o.y,sx=e.clientX,sy=e.clientY;let moved=false;
  G.g={f,move(ev){if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<4)return;moved=true;S.gesturing=true;
    let nx=ox+(ev.clientX-sx)/k/cv.width,ny=oy+(ev.clientY-sy)/k/cv.height;[nx,ny]=snapPos(f,nx,ny,k);
    if(isMain){o.tf.x=nx;o.tf.y=ny}else{o.x=clamp(nx,-1.5,2.5);o.y=clamp(ny,-1.5,2.5)}requestDraw()},
   end(){S.gesturing=false;S.guides=null;if(moved)commit({keepPanel:true});else if(was&&isMain)select(null);requestDraw()}}});
 prev.addEventListener('pointermove',e=>{if(!G.pts.has(e.pointerId))return;G.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!G.g)return;
  if(G.g.pinch){if(G.pts.size<2)return;const[a,b]=[...G.pts.values()];scaleApply(G.g.f,G.g.pinch.v,Math.hypot(a.x-b.x,a.y-b.y)/G.g.pinch.d0);requestDraw();return}
  G.g.move(e)});
 const up=e=>{if(!G.pts.has(e.pointerId))return;G.pts.delete(e.pointerId);if(G.pts.size)return;const g=G.g;G.g=null;if(g){if(g.pinch){S.gesturing=false;S.guides=null;commit({keepPanel:true});requestDraw()}else g.end(e)}};
 prev.addEventListener('pointerup',up);prev.addEventListener('pointercancel',up);
 prev.addEventListener('wheel',e=>{if(S.crop)return;const f=S.sel&&findAny(S.sel);if(!f||f.k==='audio')return;e.preventDefault();if(S.playing)pause();scaleApply(f,scaleSnap(f),Math.exp(-e.deltaY*.0015));S.gesturing=true;requestDraw();clearTimeout(G.wt);G.wt=setTimeout(()=>{S.gesturing=false;commit({keepPanel:true});requestDraw()},350)},{passive:false});
 prev.addEventListener('dblclick',e=>{if(S.crop)return;const f=S.sel&&findAny(S.sel);if(!f)return;
  if(f.o.kind==='text'){if(isMob())openPanel('edit');else{S.insTab[f.o.id]='text';renderInspector();setTimeout(()=>{const ta=$('#inspB textarea');if(ta){ta.focus();ta.select()}},30)}return}
  if(f.k==='main'||f.o.kind==='image'||f.o.kind==='video')startCrop(f.o.id)})}
function drawGhost(){const gc=$('#ghost');if(!gc)return;const f=S.gesturing&&S.sel&&findAny(S.sel);const gh=f&&S.ghosts[f.o.id],b=f&&S.bounds[f.o.id];
 if(!gh||!b){if(gc.dataset.on){gc.getContext('2d').clearRect(0,0,gc.width,gc.height);gc.dataset.on=''}return}
 const pr=$('#preview'),dpr=Math.min(2,devicePixelRatio||1),W=pr.clientWidth,H=pr.clientHeight;if(gc.width!==Math.round(W*dpr)||gc.height!==Math.round(H*dpr)){gc.width=Math.round(W*dpr);gc.height=Math.round(H*dpr)}
 const g=gc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const p0=pr.getBoundingClientRect(),c0=$('#cwrap').getBoundingClientRect(),k=canvasScale();
 g.save();g.globalAlpha=.38;g.translate(c0.left-p0.left,c0.top-p0.top);g.scale(k,k);g.translate(b.x,b.y);if(b.r)g.rotate(b.r*Math.PI/180);
 if(f.k==='main')g.scale((gh.fx?-1:1)*gh.s,(gh.fy?-1:1)*gh.s);else g.scale(b.sc||1,b.sc||1);
 try{g.drawImage(gh.el,gh.sx,gh.sy,gh.cw,gh.ch,-gh.dw/2,-gh.dh/2,gh.dw,gh.dh)}catch(e){}g.restore();gc.dataset.on='1'}
function drawOverlayUI(fast){const ov=$('#ovl');if(!ov||!S.P)return;
 if(S.trackMode){if(!fast&&!ov.querySelector('.ovmsg'))ov.innerHTML=`<div class="ovmsg">${esc(S.trackMode.msg)}</div>`;return}
 if(S.crop){drawCropUI();return}
 if(ov.querySelector('.ovmsg,.cropbox'))ov.innerHTML='';
 drawGhost();const k=canvasScale();
 const gd=S.guides||[null,null];[['v',gd[0]],['h',gd[1]]].forEach(([d,v])=>{let el=ov.querySelector('.guide.'+d);if(v==null||!S.gesturing){if(el)el.remove();return}if(!el){el=document.createElement('i');el.className='guide '+d;ov.append(el)}if(d==='v')el.style.left=(v*k)+'px';else el.style.top=(v*k)+'px'});
 const f=S.sel&&findAny(S.sel);const b=f&&f.k!=='audio'&&!(S.playing&&f.k==='main')?S.bounds[S.sel]:null;let box=ov.querySelector('.selbox');
 if(!b){if(box)box.remove();return}
 if(!box){box=document.createElement('div');box.className='selbox';box.innerHTML='<i class="k tl"></i><i class="k tr"></i><i class="k bl"></i><i class="k br"></i>';ov.prepend(box)}
 box.classList.toggle('main',f.k==='main');const w=Math.max(16,b.w*k),h=Math.max(16,b.h*k);box.style.left=(b.x*k-w/2)+'px';box.style.top=(b.y*k-h/2)+'px';box.style.width=w+'px';box.style.height=h+'px';box.style.transform=b.r?`rotate(${b.r}deg)`:''}
