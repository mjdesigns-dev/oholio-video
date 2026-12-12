/* ================= Export ================= */
const EX_PRESETS=[
 {id:'yt',name:'YouTube',desc:'MP4 · 1080p · 30fps',o:{fmt:'mp4',res:1080,fps:30,q:'high'}},
 {id:'reels',name:'Reels / TikTok',desc:'MP4 · 1080p vertical',o:{fmt:'mp4',res:1080,fps:30,q:'high'},need:'9:16'},
 {id:'fb',name:'Facebook',desc:'MP4 · 720p · smaller',o:{fmt:'mp4',res:720,fps:30,q:'standard'}},
 {id:'screen',name:'Church screen',desc:'MP4 · 1080p · best quality',o:{fmt:'mp4',res:1080,fps:30,q:'max'}},
 {id:'small',name:'Text or email',desc:'MP4 · 480p · tiny file',o:{fmt:'mp4',res:480,fps:30,q:'small'}},
 {id:'gif',name:'GIF',desc:'Animated · 480p · 12fps',o:{fmt:'gif',res:480,fps:12}},
 {id:'mp3',name:'Audio only',desc:'MP3 · 192 kbps',o:{fmt:'mp3'}},
 {id:'still',name:'Still frame',desc:'PNG at the playhead',o:{fmt:'png',res:1080}}
];
const EX_FMT=[['mp4','MP4'],['webm','WebM'],['gif','GIF'],['mp3','MP3 audio'],['png','PNG frame'],['jpg','JPG frame'],['srt','Captions (SRT)'],['json','Project file']];
const QBR={small:2.5e6,standard:6e6,high:10e6,max:16e6};
function recMime(fmt){if(!window.MediaRecorder)return null;const c=fmt==='mp4'?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1.640033,mp4a.40.2','video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1,opus','video/mp4']:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];for(const m of c){try{if(MediaRecorder.isTypeSupported(m))return m}catch(e){}}return null}
function exDims(res){const P=S.P;const r=res||1080;let w,h;if(P.w<=P.h){w=r;h=Math.round(r*P.h/P.w/2)*2}else{h=r;w=Math.round(r*P.w/P.h/2)*2}return[w,h]}
function exRange(o){const d=pdur();if(o.range==='sel'){const f=S.sel&&findAny(S.sel);if(f){const st=f.o.start,du=f.k==='over'?f.o.dur:cdur(f.o);return[st,Math.min(d,st+du)]}}return[0,d]}
function safeName(s){return(String(s||'video').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,80))||'video'}
function openExport(){
 if(!S.P)return;pause();const P=S.P;const d=pdur();if(d<=0&&!P.over.length){toast('Add something to the timeline first');return}
 const o=S.ex=S.ex||{fmt:'mp4',res:1080,fps:P.fps||30,q:'high',range:'all'};o.name=safeName(P.name);
 if(!recMime('mp4')&&o.fmt==='mp4')o.fmt=recMime('webm')?'webm':'gif';
 const render=()=>{const m=$('#mdl');const isV=o.fmt==='mp4'||o.fmt==='webm';const sel=S.sel&&findAny(S.sel);
  m.innerHTML=`<div class="mh"><div><h2>Export</h2><p class="hint">${P.w} × ${P.h} · ${fmtD(d)}</p></div><button class="xbtn" data-x aria-label="Close">${ic('x')}</button></div>
  <p class="sub-h" style="margin:0 0 8px">Quick presets</p><div class="opt-grid">${EX_PRESETS.map(p=>`<button class="opt" data-pre="${p.id}"><b>${p.name}</b><small>${p.desc}</small></button>`).join('')}</div>
  <div class="frow"><span>Format</span>${chipRow('fmt',EX_FMT.map(([v,l])=>[v,l+((v==='mp4'&&!recMime('mp4'))||(v==='webm'&&!recMime('webm'))?' (not in this browser)':'')]),o.fmt)}</div>
  ${isV||o.fmt==='gif'||o.fmt==='png'||o.fmt==='jpg'?`<div class="frow"><span>Resolution</span>${chipRow('res',(o.fmt==='gif'?[[320,'320p'],[480,'480p'],[720,'720p']]:[[480,'480p'],[720,'720p'],[1080,'1080p'],[1440,'1440p'],[2160,'4K']]),o.res)}</div>`:''}
  ${isV?`<div class="frow"><span>Frame rate</span>${chipRow('fps',[[24,'24'],[25,'25'],[30,'30'],[60,'60']],o.fps)}</div><div class="frow"><span>Quality</span>${chipRow('q',[['small','Small'],['standard','Standard'],['high','High'],['max','Max']],o.q)}</div>`:''}
  ${isV||o.fmt==='gif'||o.fmt==='mp3'?`<div class="frow"><span>Range</span>${chipRow('range',[['all','Whole video'],...(sel?[['sel','Selected clip']]:[])],o.range)}</div>`:''}
  <div class="frow"><span>File name</span><input class="inp" id="exName" value="${esc(o.name)}"></div>
  <p class="hint" id="exInfo"></p>
  <div id="exProg" class="hide" style="display:grid;gap:8px"><div class="prog"><i></i></div><span class="hint" id="exStat"></span></div>
  <div id="exDone"></div>
  <div class="mf" id="exBtns"><button class="btn" data-x>Cancel</button><button class="btn pri" id="exGo">${ic('upload',18)} Export</button></div>`;
  $$('[data-x]',m).forEach(b=>b.onclick=()=>{if(S.exporting){S.exCancel=true;return}closeModal()});
  wireChips(m,o,(k,v)=>{if(k==='res'||k==='fps')o[k]=+v;if(k==='fmt'){if(v==='gif'){o.res=480;o.fps=12}else if(v==='mp4'||v==='webm'){if(o.res<480||o.fps<24){o.res=1080;o.fps=P.fps||30}}render()}else info()});
  $$('[data-pre]',m).forEach(b=>b.onclick=()=>{const p=EX_PRESETS.find(x=>x.id===b.dataset.pre);Object.assign(o,p.o);if(p.o.fmt==='mp4'&&!recMime('mp4')&&recMime('webm'))o.fmt='webm';if(p.need==='9:16'&&P.w>P.h)toast('Tip: Reels look best vertical — use Auto reframe first');render()});
  $('#exName').oninput=e=>o.name=e.target.value;$('#exGo').onclick=()=>runExport(o);info()};
 const info=()=>{const e=$('#exInfo');if(!e)return;const[t0,t1]=exRange(o);const dd=t1-t0;let s='';
  if(o.fmt==='mp4'||o.fmt==='webm'){const[w,h]=exDims(o.res);const br=QBR[o.q]*Math.max(.35,w*h/(1920*1080))*(o.fps>30?1.5:1);s=`${w} × ${h} · about ${Math.max(1,Math.round((br+192e3)*dd/8/1048576))} MB · ${o.fmt==='mp4'?'H.264 MP4':'WebM'} · exporting plays the video through once (${fmtD(dd)}), so keep this window open`;if(!recMime(o.fmt))s=`This browser can't record ${o.fmt.toUpperCase()}. Try ${recMime('mp4')?'MP4':recMime('webm')?'WebM':'Chrome, Edge or Safari'}.`}
  else if(o.fmt==='gif'){s=`${exDims(o.res).join(' × ')} · ${o.fps} fps${dd>20?' · long GIFs get big — first 20 seconds only':''}`}
  else if(o.fmt==='mp3')s='Mixes the video sound and music into one MP3';
  else if(o.fmt==='png'||o.fmt==='jpg')s=`The frame at the playhead (${fmt(S.t)}) at ${exDims(o.res).join(' × ')}`;
  else if(o.fmt==='srt')s='Your captions as an SRT file (saved as .txt — rename to .srt if needed), or copy them';
  else s='Saves the edit (timeline, text, settings) as a JSON file. Media files are not included.';
  e.textContent=s};
 openModal('',()=>{S.ex=o});render()}
async function saveFile(blob,filename){
 if(!Cloud.downloads){
  if(DESK&&DESK.saveFile){try{const r=await DESK.saveFile(filename,await blob.arrayBuffer());if(r&&r.saved){toast('Saved to '+r.name);return true}return false}catch(e){toast('Couldn\u2019t save the file');return false}}
  if(CAP&&CAP.Plugins&&CAP.Plugins.Filesystem&&CAP.Plugins.Share){try{const{Filesystem,Share}=CAP.Plugins;const path='exports/'+filename;const CH=3*1024*1024;
    for(let i=0;i<Math.max(1,blob.size);i+=CH){const d=await blobB64(blob.slice(i,i+CH));if(i===0)await Filesystem.writeFile({path,data:d,directory:'CACHE',recursive:true});else await Filesystem.appendFile({path,data:d,directory:'CACHE'})}
    const{uri}=await Filesystem.getUri({path,directory:'CACHE'});await Share.share({title:filename,files:[uri]});return true}catch(e){const m=String(e&&e.message||e);if(/cancel/i.test(m))return false;toast('Couldn\u2019t save: '+m);return false}}
  try{const file=new File([blob],filename,{type:blob.type||'application/octet-stream'});if(isMob()&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:filename});return true}}catch(e){if(e&&e.name==='AbortError')return false}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true}
 try{const r=await Cloud.downloads.save({filename,data:blob});return r&&(r.status==='saved'||r.status==='delivered')}catch(e){const c=e&&e.code;if(c==='declined')return false;if(c==='host_unavailable'){toast('This app can’t save files here — open it in a browser or on a computer',4500);return false}if(c==='rejected_extension'||c==='extension_not_enabled'){toast('That file type can’t be saved here');return false}if(c==='rate_limited'){toast('One moment — another save is open');return false}toast('Couldn’t save the file');return false}}
async function runExport(o){
 const fmtk=o.fmt,name=safeName(o.name||S.P.name);const go=$('#exGo');
 if(fmtk==='srt'){const srt=buildSRT();if(!srt.trim()){toast('There are no captions or text to export');return}const d=$('#exDone');d.innerHTML=`<div class="well"><textarea class="ta" rows="6" readonly>${esc(srt)}</textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="srtCopy">${ic('copy',18)} Copy SRT</button><button class="btn pri" id="srtSave">${ic('download',18)} Save as .txt</button></div></div>`;$('#srtCopy').onclick=()=>navigator.clipboard.writeText(srt).then(()=>toast('Copied'),()=>toast("Couldn't copy here"));$('#srtSave').onclick=()=>saveFile(new Blob([srt],{type:'text/plain'}),name+' captions.txt');return}
 if(fmtk==='json'){const body=JSON.stringify({app:'Oholio Video',version:1,project:S.P},null,1);saveFile(new Blob([body],{type:'application/json'}),name+'.json');return}
 S.exporting=true;S.exCancel=false;go.disabled=true;$('#exProg').classList.remove('hide');const st=(p,msg)=>{const pr=$('#exProg i');if(pr)pr.style.width=Math.round(clamp(p,0,1)*100)+'%';const s=$('#exStat');if(s&&msg)s.textContent=msg};
 let blob=null,ext=fmtk;
 try{
  if(fmtk==='png'||fmtk==='jpg'){st(.3,'Rendering frame…');const[w,h]=exDims(o.res);const c=document.createElement('canvas');c.width=w;c.height=h;await settle();drawFrame(c.getContext('2d'),w,h,S.t,'export');blob=await new Promise(r=>c.toBlob(r,fmtk==='png'?'image/png':'image/jpeg',.92));st(1,'Done')}
  else if(fmtk==='mp3'){blob=await exportMP3(o,st)}
  else if(fmtk==='gif'){blob=await exportGIF(o,st)}
  else{blob=await exportVideo(o,st);ext=blob.type.includes('mp4')?'mp4':'webm'}
 }catch(e){S.exporting=false;go.disabled=false;$('#exProg').classList.add('hide');if(e&&e.message==='cancelled'){toast('Export cancelled')}else toast('Export failed: '+((e&&e.message)||e));return}
 S.exporting=false;if(!blob)return;
 const url=URL.createObjectURL(blob);const d=$('#exDone');const mb=(blob.size/1048576).toFixed(1);
 d.innerHTML=`<div class="well">${ext==='mp4'||ext==='webm'?`<video class="exprev" src="${url}" controls playsinline></video>`:ext==='gif'||ext==='png'||ext==='jpg'?`<img class="exprev" style="object-fit:contain" src="${url}" alt="Export preview">`:`<audio src="${url}" controls style="width:100%"></audio>`}<span class="hint"><b>${esc(name)}.${ext}</b> · ${mb} MB${ext==='webm'?' · WebM plays in browsers; use MP4 for phones and YouTube where your browser supports it':''}</span><button class="btn pri w" id="exSave">${ic('download',18)} ${NATIVE==='ios'?'Save or share':'Save'} ${ext.toUpperCase()}</button></div>`;
 $('#exProg').classList.add('hide');$('#exBtns').innerHTML='<button class="btn" data-x>Done</button>';$$('[data-x]',$('#mdl')).forEach(b=>b.onclick=closeModal);
 $('#exSave').onclick=async()=>{const ok=await saveFile(blob,`${name}.${ext}`);if(ok&&!DESK)toast('Saved')};
 if(!(NATIVE==='web'&&isMob())&&NATIVE!=='ios')saveFile(blob,`${name}.${ext}`).then(ok=>{if(ok&&Cloud.downloads)toast('Saved '+name+'.'+ext)})}
async function exportVideo(o,st){
 const mime=recMime(o.fmt);if(!mime)throw new Error('this browser can’t record '+o.fmt.toUpperCase());
 const[w,h]=exDims(o.res);const[t0,t1]=exRange(o);const fps=o.fps||30;
 const EC=document.createElement('canvas');EC.width=w;EC.height=h;const eg=EC.getContext('2d');
 ensureAudio();const vs=EC.captureStream(fps);const tracks=[...vs.getVideoTracks()];if(A.dest)tracks.push(...A.dest.stream.getAudioTracks());
 const br=Math.round(QBR[o.q||'high']*Math.max(.35,w*h/(1920*1080))*(fps>30?1.5:1));
 const rec=new MediaRecorder(new MediaStream(tracks),{mimeType:mime,videoBitsPerSecond:br,audioBitsPerSecond:192000});
 const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};const stopped=new Promise(r=>rec.onstop=r);
 const spk=A.spk?A.spk.gain.value:1;if(A.spk)A.spk.gain.value=0;
 try{
 pause();S.t=t0;syncMedia(false);await settle();drawFrame(eg,w,h,t0,'export');
 rec.start(500);await sleep(120);
 await new Promise((res,rej)=>{E.exp={g:eg,W:w,H:h,end:t1,tick:t=>{st((t-t0)/(t1-t0),`Exporting… ${fmt(t-t0)} of ${fmt(t1-t0)}`);if(S.exCancel){E.exp=null;pause();rej(new Error('cancelled'))}},finish:()=>res()};S.playing=false;play();if(!S.playing){E.exp=null;rej(new Error('nothing to play'))}});
 E.exp=null;await sleep(300);
 }finally{E.exp=null;try{if(rec.state!=='inactive')rec.stop()}catch(e){}await Promise.race([stopped,sleep(3000)]);if(A.spk)A.spk.gain.value=S.muted?0:spk;vs.getTracks().forEach(t=>t.stop())}
 if(S.exCancel)throw new Error('cancelled');
 st(1,'Finishing…');return new Blob(chunks,{type:mime.split(';')[0]})}
async function exportGIF(o,st){
 const mod=await import('./gifenc.js');const{GIFEncoder,quantize,applyPalette}=mod;
 const[w,h]=exDims(o.res||480);const fps=clamp(o.fps||12,5,15);let[t0,t1]=exRange(o);t1=Math.min(t1,t0+20);const n=Math.max(1,Math.ceil((t1-t0)*fps));
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});const enc=GIFEncoder();pause();
 for(let i=0;i<n;i++){if(S.exCancel)throw new Error('cancelled');const t=t0+i/fps;S.t=t;syncMedia(false);await settle();drawFrame(g,w,h,t,'export');const{data}=g.getImageData(0,0,w,h);const pal=quantize(data,256);const idx=applyPalette(data,pal);enc.writeFrame(idx,w,h,{palette:pal,delay:Math.round(1000/fps)});st(i/n,`Making GIF… frame ${i+1} of ${n}`);if(i%4===0)await sleep(0)}
 enc.finish();return new Blob([enc.bytes()],{type:'image/gif'})}
async function mixAudio(t0,t1,sr){const P=S.P;layout();const len=Math.max(1,Math.ceil((t1-t0)*sr));const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oac=new AC(2,len,sr);const bufs=new Map();let placed=0;
 const getBuf=async m=>{if(bufs.has(m.id))return bufs.get(m.id);const blob=await mediaBlob(m);if(!blob)throw new Error('offline');const ab=await blob.arrayBuffer();const b=await new Promise((res,rej)=>{const p=oac.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)});bufs.set(m.id,b);return b};
 const place=async(c,start,vol)=>{if(!vol)return;const m=P.media[c.m];if(!m||m.kind==='image')return;let b;try{b=await getBuf(m)}catch(e){return}const d=cdur(c);const s=Math.max(start,t0),e=Math.min(start+d,t1);if(e-s<.02)return;const sp=c.speed||1;
  const src=oac.createBufferSource();src.buffer=b;src.playbackRate.value=sp;const g=oac.createGain();src.connect(g);g.connect(oac.destination);
  const N=Math.max(2,Math.ceil((e-s)*40));const curve=new Float32Array(N);for(let i=0;i<N;i++){const tt=s+(e-s)*i/(N-1);curve[i]=vol*fadeG(c,tt-start,d)*globalG(tt)}g.gain.setValueCurveAtTime(curve,s-t0,e-s);
  src.start(s-t0,c.in+(s-start)*sp,(e-s)*sp);placed++};
 for(const c of P.main)if(!(c.mute||P.trk.mainMute))await place(c,c.start,c.vol);
 const am=new Set((P.atracks||[]).filter(x=>x.mute).map(x=>x.id)),hid=new Set((P.layers||[]).filter(x=>x.hide).map(x=>x.id));
 for(const a of P.audio)if(!P.trk.audioMute&&!am.has(a.ly))await place(a,a.start,a.vol);
 for(const o of P.over)if(o.kind==='video'&&!o.mute&&!hid.has(o.ly))await place({...o,in:o.in||0,out:(o.in||0)+o.dur*(o.speed||1)},o.start,o.vol??1);
 if(!placed)throw new Error('there is no sound to export');
 return oac.startRendering()}
async function exportMP3(o,st){st(.05,'Mixing audio…');const[t0,t1]=exRange(o);const sr=44100;const ab=await mixAudio(t0,t1,sr);st(.4,'Encoding MP3…');
 if(!window.lamejs)await loadScript('lame.js');const enc=new window.lamejs.Mp3Encoder(2,sr,192);
 const f2i=a=>{const o2=new Int16Array(a.length);for(let i=0;i<a.length;i++){const v=Math.max(-1,Math.min(1,a[i]));o2[i]=v<0?v*32768:v*32767}return o2};
 const L=f2i(ab.getChannelData(0)),R=f2i(ab.numberOfChannels>1?ab.getChannelData(1):ab.getChannelData(0));const out=[];const B=1152;
 for(let i=0;i<L.length;i+=B){if(S.exCancel)throw new Error('cancelled');const mp=enc.encodeBuffer(L.subarray(i,i+B),R.subarray(i,i+B));if(mp.length)out.push(new Uint8Array(mp));if(i%(B*200)===0){st(.4+.6*i/L.length,'Encoding MP3… '+Math.round(i/L.length*100)+'%');await sleep(0)}}
 const fl=enc.flush();if(fl.length)out.push(new Uint8Array(fl));st(1,'Done');return new Blob(out,{type:'audio/mpeg'})}
