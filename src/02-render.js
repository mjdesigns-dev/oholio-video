/* ---------- model helpers ---------- */
const cdur=c=>Math.max(0.05,((c.out??0)-(c.in??0))/(c.speed||1));
function layout(P){P=P||S.P;let s=0;for(const c of P.main){c.start=s;s+=cdur(c)}return s}
function mainLen(P){P=P||S.P;let s=0;for(const c of P.main)s+=cdur(c);return s}
function pdur(P){P=P||S.P;if(!P)return 0;let d=layout(P);for(const o of P.over)d=Math.max(d,o.start+o.dur);for(const a of P.audio)d=Math.max(d,a.start+cdur(a));return d}
function mainAt(t){const P=S.P;if(!P||!P.main.length)return null;for(const c of P.main){if(t>=c.start&&t<c.start+cdur(c))return c}const L=P.main[P.main.length-1];if(t>=L.start+cdur(L)-1e-3&&t<=L.start+cdur(L)+1e-3)return L;return null}
function findAny(id){const P=S.P;if(!P||!id)return null;for(const k of['main','over','audio']){const o=P[k].find(x=>x.id===id);if(o)return{o,k}}return null}
function newProject(w,h,name){const now=Date.now();return{id:uid('p'),name:name||'Untitled video',w,h,fps:30,bg:'#000000',created:now,updated:now,thumb:'',media:{},main:[],over:[],audio:[],layers:[{id:uid('L')}],atracks:[{id:uid('A')}],fadeIn:0,fadeOut:0,trk:{mainMute:false,audioMute:false,overHide:false}}}
function newClip(m,a,b){return{id:uid('c'),m:m.id,in:a||0,out:b??(m.kind==='image'?4:m.dur),speed:1,vol:1,mute:false,tf:{...TF0},op:1,adj:{...ADJ0},filter:'none',tin:{type:'none',d:.5},tout:{type:'none',d:.5},fin:0,fout:0,rf:null,start:0}}
function newText(preset,start){const p=TEXT_PRESETS[preset]||TEXT_PRESETS.title;return{id:uid('t'),kind:'text',start:start||0,dur:p.dur||3,x:p.x??.5,y:p.y??.5,s:1,r:0,op:1,text:p.text,st:{...ST0,...p.st},anim:{...p.anim},trk:null,cap:!!p.cap}}
function newShape(k,start){const p=SHAPES[k];return{id:uid('s'),kind:'shape',shape:k,start:start||0,dur:4,x:.5,y:p.y??.5,s:1,r:0,op:p.op,w:p.w,h:p.h,color:p.color,radius:p.radius||0,anim:{in:'fade',out:'fade',d:.3},trk:null}}
function newImageItem(m,start){return{id:uid('i'),kind:'image',m:m.id,start:start||0,dur:4,x:.5,y:.3,s:1,r:0,op:1,w:.32,rad:0,crop:null,anim:{in:'fade',out:'fade',d:.3},trk:null}}
function newOverVideo(m,start){return{id:uid('v'),kind:'video',m:m.id,start:start||0,dur:Math.max(.1,m.dur||4),in:0,speed:1,vol:1,mute:false,fin:0,fout:0,x:.5,y:.5,s:1,r:0,op:1,w:.5,rad:0,crop:null,anim:{in:'none',out:'none',d:.3},trk:null}}
function newAudio(m,start){return{id:uid('a'),m:m.id,start:start||0,in:0,out:m.dur,speed:1,vol:1,fin:0,fout:0}}
function effAdj(c){const f=FILTERS[c.filter]||{},o={};for(const k in ADJ0)o[k]=clamp((c.adj?.[k]||0)+(f[k]||0),-100,100);return o}
const needsGL=a=>!!(a.bri||a.con||a.sat||a.hue||a.tmp||a.blur||a.vig||a.fade);

/* ---------- history & saving ---------- */
function snap(){const P=S.P;return JSON.stringify({name:P.name,w:P.w,h:P.h,fps:P.fps,bg:P.bg,media:P.media,main:P.main,over:P.over,audio:P.audio,layers:P.layers,atracks:P.atracks,capLy:P.capLy||null,fadeIn:P.fadeIn,fadeOut:P.fadeOut,trk:P.trk,caps:P.caps||null})}
function commit(opts){if(!S.P)return;normTracks();const s=snap();if(s===S.last){afterChange(opts);return}S.hist.push(S.last);if(S.hist.length>150)S.hist.shift();S.fut=[];S.last=s;afterChange(opts)}
function restore(s){Object.assign(S.P,JSON.parse(s));S.last=s;if(S.sel&&!findAny(S.sel))S.sel=null;for(const id in S.P.media){const m=S.P.media[id];if(!M.el.has(id)&&M.url.has(id))makeEl(m)}fitStage();afterChange()}
function undo(){if(S.busy){toast('One moment — finishing the current task');return}if(!S.hist.length)return;S.fut.push(S.last);restore(S.hist.pop());toast('Undone')}
function redo(){if(S.busy){toast('One moment — finishing the current task');return}if(!S.fut.length)return;S.hist.push(S.last);restore(S.fut.pop())}
function afterChange(opts){opts=opts||{};normTracks();layout();if(S.sel&&!findAny(S.sel))S.sel=null;S.t=clamp(S.t,0,Math.max(0,pdur()));scheduleSave();renderTL();if(!opts.keepInspector)renderInspector();if(S.panel&&!opts.keepPanel&&['media','captions','audio','reframe','track','effects'].includes(S.panel))renderPanel();renderTop();updateEmpty();if(!S.playing){syncMedia(false);requestDraw()}}
let saveT=0;
function scheduleSave(){setSave('saving');clearTimeout(saveT);saveT=setTimeout(saveNow,900)}
function setSave(st){S.saveState=st;const e=$('#eSync');if(!e)return;e.classList.toggle('ok',st==='saved'&&!!Cloud.col);e.querySelector('span').textContent=st==='saving'?'Saving…':Cloud.col?'Synced':(window.claude?'Saved on this device':'Saved')}
async function saveNow(){
 const P=S.P;if(!P)return;clearTimeout(saveT);P.updated=Date.now();
 if(!S.crop)try{const tc=document.createElement('canvas');const k=Math.min(1,360/Math.max(P.w,P.h));tc.width=Math.round(P.w*k);tc.height=Math.round(P.h*k);tc.getContext('2d').drawImage(cv,0,0,tc.width,tc.height);if(P.main.length||P.over.length)P.thumb=tc.toDataURL('image/jpeg',.72)}catch(e){}
 await storeProject(P);setSave('saved')}
async function storeProject(P){
 const copy=deep(P);await IDB.set('projects',P.id,copy);
 if(Cloud.col)cloudWrite(P.id,copy)}
const CW={busy:new Set(),next:new Map()};
async function cloudWrite(id,body){
 if(CW.busy.has(id)){CW.next.set(id,body);return}
 CW.busy.add(id);
 try{let b=body;let js=JSON.stringify(b);if(js.length>240000){b=deep(b);for(const k in b.media)delete b.media[k].transcript;js=JSON.stringify(b);if(js.length>240000)b.thumb=''}await Cloud.col.doc(id).set({p:b,u:b.updated})}catch(e){if(e&&e.code==='quota_exceeded')toast('Cloud storage is full — saved on this device only')}
 CW.busy.delete(id);
 if(CW.next.has(id)){const n=CW.next.get(id);CW.next.delete(id);cloudWrite(id,n)}}

/* ---------- WebGL colour pipeline ---------- */
const GL=(()=>{let c,gl,pr,tex,U={},ok=false;
 const VS='attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
 const FS=`precision mediump float;varying vec2 uv;uniform sampler2D t;uniform vec2 px;uniform float bri,con,sat,hue,tmp,blr,vig,fad;
 void main(){vec3 c;if(blr>0.){c=vec3(0.);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){c+=texture2D(t,uv+vec2(float(i),float(j))*px*blr).rgb;}c/=25.;}else c=texture2D(t,uv).rgb;
 c+=bri;c=(c-.5)*con+.5;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);
 if(hue!=0.){float C=cos(hue),S=sin(hue);mat3 m=mat3(.213+C*.787-S*.213,.715-C*.715-S*.715,.072-C*.072+S*.928,.213-C*.213+S*.143,.715+C*.285+S*.140,.072-C*.072-S*.283,.213-C*.213-S*.787,.715-C*.715+S*.715,.072+C*.928+S*.072);c=c*m;}
 c.r+=tmp*.11;c.b-=tmp*.11;c.g+=tmp*.015;c=c*(1.-fad*.28)+fad*.11;
 float d=distance(uv,vec2(.5));c*=1.-vig*smoothstep(.22,.85,d);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
 function init(){try{c=document.createElement('canvas');gl=c.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)return;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  ['t','px','bri','con','sat','hue','tmp','blr','vig','fad'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));ok=true}catch(e){ok=false}}
 function process(src,sw,sh,a,maxD){if(!ok)return null;const k=Math.min(1,(maxD||1280)/Math.max(sw,sh));const w=Math.max(2,Math.round(sw*k)),h=Math.max(2,Math.round(sh*k));if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  try{gl.viewport(0,0,w,h);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src)}catch(e){return null}
  gl.uniform2f(U.px,1/w,1/h);gl.uniform1f(U.bri,a.bri/100*.35);gl.uniform1f(U.con,1+a.con/100*.85);gl.uniform1f(U.sat,1+a.sat/100);gl.uniform1f(U.hue,a.hue/100*Math.PI);gl.uniform1f(U.tmp,a.tmp/100);gl.uniform1f(U.blr,Math.max(0,a.blur)/100*7*Math.max(1,w/640));gl.uniform1f(U.vig,Math.max(0,a.vig)/100);gl.uniform1f(U.fad,Math.max(0,a.fade)/100);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return c}
 return{init,process,get ok(){return ok}}})();

/* ---------- renderer ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');
const blurC=document.createElement('canvas'),blurX=blurC.getContext('2d');
function srcOf(c){const m=S.P.media[c.m];if(!m)return null;const el=M.el.get(c.m);if(!el)return null;if(m.kind==='image')return el.complete&&el.naturalWidth?{el,w:el.naturalWidth,h:el.naturalHeight}:null;if(el.readyState<2||!el.videoWidth)return null;return{el,w:el.videoWidth,h:el.videoHeight}}
function keyAt(keys,t){if(!keys||!keys.length)return null;if(t<=keys[0][0])return keys[0];const L=keys[keys.length-1];if(t>=L[0])return L;let lo=0,hi=keys.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(keys[mid][0]<=t)lo=mid;else hi=mid}const a=keys[lo],b=keys[hi],f=(t-a[0])/((b[0]-a[0])||1);return a.map((v,i)=>i===0?t:lerp(v,b[i],f))}
function cropRect(c,sw,sh){const k=c.crop;if(!k)return[0,0,sw,sh];return[k.x0*sw,k.y0*sh,Math.max(2,(k.x1-k.x0)*sw),Math.max(2,(k.y1-k.y0)*sh)]}
function cropFor(c,sw,sh,srcT,W,H,cr){cr=cr||cropRect(c,sw,sh);const A=W/H;let ch=cr[3],cw=ch*A;if(cw>cr[2]){cw=cr[2];ch=cw/A}const z=c.rf?.zoom||1;cw/=z;ch/=z;let cx=(cr[0]+cr[2]/2)/sw,cy=(cr[1]+cr[3]/2)/sh;const k=c.rf?keyAt(c.rf.keys,srcT):null;if(k){cx=k[1];cy=k[2]}return[clamp(cx*sw-cw/2,cr[0],cr[0]+cr[2]-cw),clamp(cy*sh-ch/2,cr[1],cr[1]+cr[3]-ch),cw,ch]}
function drawBlurBg(g,img,iw,ih,W,H){const bw=40,bh=Math.max(2,Math.round(40*H/W));blurC.width=bw;blurC.height=bh;const k=Math.max(bw/iw,bh/ih);blurX.drawImage(img,(bw-iw*k)/2,(bh-ih*k)/2,iw*k,ih*k);g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(blurC,-2,-2,W+4,H+4);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,0,W,H);g.restore()}
function transFx(type,p,isIn,fx){if(p>=1||!type||type==='none')return;const e=ease(p);if(type==='dip')fx.a*=e;else if(type==='white')fx.white=Math.max(fx.white,1-e);else if(type==='zoom'){fx.sc*=1+(1-e)*.2;fx.a*=Math.min(1,e*1.4)}else if(type==='blur'){fx.blur=Math.max(fx.blur,(1-e)*60);fx.a*=Math.min(1,e*1.6)}else if(type==='slide'){fx.slide+=(1-e)*(isIn?1:-1)}}
function drawVisual(g,c,local,W,H,mode){
 const s=srcOf(c);if(!s)return false;
 const srcT=c.in+local*(c.speed||1),d=cdur(c),fx={a:c.op??1,sc:1,blur:0,white:0,slide:0};
 transFx(c.tin?.type,clamp(local/(c.tin?.d||.5),0,1),true,fx);transFx(c.tout?.type,clamp((d-local)/(c.tout?.d||.5),0,1),false,fx);
 let adj=effAdj(c);if(fx.blur)adj={...adj,blur:Math.min(100,adj.blur+fx.blur)};
 let img=s.el,kx=1,ky=1;
 if(needsGL(adj)){const r=GL.process(s.el,s.w,s.h,adj,mode==='export'?2160:1280);if(r){img=r;kx=r.width/s.w;ky=r.height/s.h}}
 const tf=c.tf||TF0,fit=tf.fit||'fill';const cr=cropRect(c,s.w,s.h);let sx,sy,cw,ch,dw,dh;
 g.save();
 if(fit==='blur')drawBlurBg(g,img,img===s.el?s.w:img.width,img===s.el?s.h:img.height,W,H);
 if(fit==='fill'&&c.rf){[sx,sy,cw,ch]=cropFor(c,s.w,s.h,srcT,W,H,cr);dw=W;dh=H}else{[sx,sy,cw,ch]=cr;const k=fit==='fill'?Math.max(W/cw,H/ch):Math.min(W/cw,H/ch);dw=cw*k;dh=ch*k}
 g.globalAlpha=clamp(fx.a,0,1);const cx=W/2+tf.x*W+fx.slide*W,cy=H/2+tf.y*H;
 g.translate(cx,cy);if(tf.r)g.rotate(tf.r*Math.PI/180);g.scale((tf.fx?-1:1)*tf.s*fx.sc,(tf.fy?-1:1)*tf.s*fx.sc);
 try{g.drawImage(img,sx*kx,sy*ky,cw*kx,ch*ky,-dw/2,-dh/2,dw,dh)}catch(e){}
 g.restore();
 if(g===ctx){S.bounds[c.id]={x:cx,y:cy,w:dw*tf.s,h:dh*tf.s,r:tf.r||0};S.ghosts[c.id]={el:s.el,sx,sy,cw,ch,dw,dh,cx,cy,r:tf.r||0,s:tf.s,fx:tf.fx,fy:tf.fy}}
 if(fx.white>0){g.fillStyle=`rgba(255,255,255,${fx.white})`;g.fillRect(0,0,W,H)}
 return true}
function wrapLines(g,text,maxW){const out=[];for(const para of String(text).split('\n')){const words=para.split(/\s+/);let line='';for(const w of words){const tst=line?line+' '+w:w;if(g.measureText(tst).width>maxW&&line){out.push(line);line=w}else line=tst}out.push(line)}return out}
function rr(g,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function capWords(o){if(o.words&&o.words.length)return o.words;const ws=String(o.text).split(/\s+/).filter(Boolean);const d=o.dur/Math.max(1,ws.length);return ws.map((w,i)=>[i*d,(i+1)*d,w])}
function drawCapWords(g,o,U,W,lt){
 const st=o.st,size=st.size*U,mode=o.capMode;g.font=`${st.italic?'italic ':''}${st.weight} ${size}px "${st.font}", Figtree, sans-serif`;try{g.letterSpacing=((st.ls||0)*U)+'px'}catch(e){}
 const ws=capWords(o),tok=ws.map(w=>st.upper?String(w[2]).toUpperCase():String(w[2]));let cur=-1;for(let i=0;i<ws.length;i++)if(lt>=ws[i][0]-.02)cur=i;
 g.textBaseline='middle';const shadow=()=>{if(st.shadow>0){g.shadowColor=`rgba(0,0,0,${st.shadow})`;g.shadowBlur=size*.22;g.shadowOffsetY=size*.05}},noShadow=()=>{g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0};
 const word=(t,x,y,col)=>{if(st.strokeW>0){g.lineJoin='round';g.lineWidth=st.strokeW*size*.12;g.strokeStyle=st.stroke;g.strokeText(t,x,y)}g.fillStyle=col;g.fillText(t,x,y)};
 if(mode==='word'){const i=Math.max(0,cur),t=tok[i]||'';const age=cur>=0?lt-ws[cur][0]:0;const sc=Math.min(1,.7+age*3);g.save();g.scale(sc,sc);g.textAlign='center';shadow();word(t,0,0,st.hl||st.color);g.restore();const w=g.measureText(t).width;return[w,size*1.1]}
 const sp=g.measureText(' ').width,maxW=(st.width||.86)*W,lines=[];let ln={ws:[],w:0};
 tok.forEach((t,i)=>{const tw=g.measureText(t).width;if(ln.ws.length&&ln.w+sp+tw>maxW){lines.push(ln);ln={ws:[],w:0}}ln.w+=(ln.ws.length?sp:0)+tw;ln.ws.push({i,tw})});if(ln.ws.length)lines.push(ln);
 const lh=size*(st.lh||1.12),th=lh*Math.max(1,lines.length),bw=Math.max(size*.4,...lines.map(l=>l.w)),pad=(st.pad||0)*size;
 if(st.bgOp>0){g.save();g.globalAlpha*=st.bgOp;g.fillStyle=st.bg;rr(g,-bw/2-pad,-th/2-pad*.55,bw+pad*2,th+pad*1.1,(st.radius||0)*size);g.fill();g.restore()}
 g.textAlign='left';
 lines.forEach((l,li)=>{let x=st.align==='left'?-bw/2:st.align==='right'?bw/2-l.w:-l.w/2;const y=-th/2+lh*(li+.55);
  for(const{i,tw}of l.ws){const vis=mode!=='build'||i<=cur;const on=mode==='karaoke'&&i===cur;
   if(vis){if(on&&st.hlBox){noShadow();g.fillStyle=st.hl||'#ff6a1f';rr(g,x-size*.14,y-size*.58,tw+size*.28,size*1.12,size*.2);g.fill()}shadow();word(tok[i],x,y,on&&!st.hlBox&&st.hl?st.hl:st.color);noShadow()}
   x+=tw+sp}});
 return[bw+pad*2,th+pad*1.1]}
function drawText(g,o,U,W,chars,lt){
 if(o.cap&&o.capMode&&o.capMode!=='phrase')return drawCapWords(g,o,U,W,lt);
 const st=o.st,size=st.size*U;g.font=`${st.italic?'italic ':''}${st.weight} ${size}px "${st.font}", Figtree, sans-serif`;
 try{g.letterSpacing=((st.ls||0)*U)+'px'}catch(e){}
 const full=st.upper?String(o.text).toUpperCase():String(o.text);
 const lines=wrapLines(g,full,(st.width||.86)*W);const lh=size*(st.lh||1.12);
 const widths=lines.map(l=>g.measureText(l).width);const tw=Math.max(size*.4,...widths),th=lh*lines.length,pad=(st.pad||0)*size;
 if(st.bgOp>0){g.save();g.globalAlpha*=st.bgOp;g.fillStyle=st.bg;rr(g,-tw/2-pad,-th/2-pad*.55,tw+pad*2,th+pad*1.1,(st.radius||0)*size);g.fill();g.restore()}
 const al=st.align||'center';g.textAlign=al;g.textBaseline='middle';const xx=al==='left'?-tw/2:al==='right'?tw/2:0;
 if(st.shadow>0){g.shadowColor=`rgba(0,0,0,${st.shadow})`;g.shadowBlur=size*.22;g.shadowOffsetY=size*.05}
 let left=chars;
 lines.forEach((l,i)=>{if(left<=0)return;let s=l;if(left<l.length)s=l.slice(0,left);left-=l.length+1;const y=-th/2+lh*(i+.55);
  if(st.strokeW>0){g.lineJoin='round';g.lineWidth=st.strokeW*size*.12;g.strokeStyle=st.stroke;g.strokeText(s,xx,y)}g.fillStyle=st.color;g.fillText(s,xx,y)});
 return[tw+pad*2,th+pad*1.1]}
function drawShape(g,o,W,H){const w=o.w*W,h=Math.max(2,o.h*H);g.fillStyle=o.color;
 if(o.shape==='circle'){g.beginPath();g.ellipse(0,0,w/2,o.h*W/2,0,0,Math.PI*2);g.fill();return[w,o.h*W]}
 if(o.shape==='shade'){const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,o.color);g.fillStyle=gr;g.fillRect(-w/2,-h/2,w,h);return[w,h]}
 rr(g,-w/2,-h/2,w,h,(o.radius||0)*Math.min(w,h)/2);g.fill();return[w,h]}
function itemSrc(o){if(o.kind==='image'){const el=M.el.get(o.m);return el&&el.naturalWidth?{el,w:el.naturalWidth,h:el.naturalHeight}:null}const el=ovEl(o);return el&&el.readyState>=2&&el.videoWidth?{el,w:el.videoWidth,h:el.videoHeight}:null}
function drawImgItem(g,o,W){const s=itemSrc(o);if(!s){const m=S.P.media[o.m];const w=o.w*W;return[w,w*((m&&m.w)?m.h/m.w:9/16)]}
 const[sx,sy,cw,ch]=cropRect(o,s.w,s.h);const w=o.w*W,h=w*ch/cw;
 if(o.rad>0){g.save();rr(g,-w/2,-h/2,w,h,o.rad*Math.min(w,h)/2);g.clip()}
 try{g.drawImage(s.el,sx,sy,cw,ch,-w/2,-h/2,w,h)}catch(e){}
 if(o.rad>0)g.restore();
 if(g===ctx)S.ghosts[o.id]={el:s.el,sx,sy,cw,ch,dw:w,dh:h};
 return[w,h]}
function trkAt(o,t){const k=keyAt(o.trk,t);return k?[k[1],k[2]]:[0,0]}
function itemFx(o,lt){const ad=o.anim?.d||.35,fx={a:o.op??1,sc:o.s||1,dy:0,chars:1e9};
 const ap=(type,p,isIn)=>{if(p>=1||!type||type==='none')return;const e=ease(p);if(type==='fade')fx.a*=p;else if(type==='pop'){fx.sc*=Math.max(.01,backOut(p));fx.a*=Math.min(1,p*2.5)}else if(type==='slide'){fx.dy+=(1-e)*.05*(isIn?1:-1);fx.a*=e}else if(type==='zoom'){fx.sc*=.55+.45*e;fx.a*=e}else if(type==='type'&&isIn){}};
 ap(o.anim?.in,clamp(lt/ad,0,1),true);ap(o.anim?.out,clamp((o.dur-lt)/ad,0,1),false);
 if(o.kind==='text'&&o.anim?.in==='type'){const len=String(o.text).length,td=Math.min(o.dur*.7,len*.045+.2);fx.chars=Math.floor(len*clamp(lt/td,0,1))}
 return fx}
function drawItem(g,o,t,W,H){const lt=t-o.start;if(lt<0||lt>o.dur)return;const fx=(g===ctx&&!S.playing&&S.sel===o.id)?{a:o.op??1,sc:o.s||1,dy:0,chars:1e9}:itemFx(o,lt);const U=Math.min(W,H)/1080;
 let x=o.x,y=o.y;if(o.trk&&o.trk.length){const[dx,dy]=trkAt(o,t);x+=dx;y+=dy}
 g.save();g.globalAlpha=clamp(fx.a,0,1);g.translate(x*W,(y+fx.dy)*H);if(o.r)g.rotate(o.r*Math.PI/180);g.scale(fx.sc,fx.sc);
 let wh=[0,0];if(o.kind==='text')wh=drawText(g,o,U,W,fx.chars,(g===ctx&&!S.playing&&S.sel===o.id&&o.capMode&&o.capMode!=='phrase')?Math.max(lt,(capWords(o)[0]||[0,.1])[1]-.01):lt);else if(o.kind==='shape')wh=drawShape(g,o,W,H);else if(o.kind==='image'||o.kind==='video')wh=drawImgItem(g,o,W);
 g.restore();
 if(g===ctx){S.bounds[o.id]={x:x*W,y:(y+fx.dy)*H,w:wh[0]*fx.sc,h:wh[1]*fx.sc,r:o.r||0,sc:fx.sc};S.drawn.push(o.id)}}
function drawFrame(g,W,H,t,mode){
 const P=S.P;if(!P)return false;const c=mainAt(t);
 if(c&&!srcOf(c)&&mode!=='still'&&P.media[c.m]&&!M.offline.has(c.m))return false;
 if(g===ctx){S.bounds={};S.drawn=[];S.ghosts={}}
 g.fillStyle=P.bg||'#000';g.fillRect(0,0,W,H);
 if(c)drawVisual(g,c,t-c.start,W,H,mode);
 if(mode!=='track'&&!P.trk?.overHide){for(const o of overOrder(P,t))drawItem(g,o,t,W,H)}
 const D=pdur();let fa=0;if(P.fadeIn>0&&t<P.fadeIn)fa=1-t/P.fadeIn;if(P.fadeOut>0&&t>D-P.fadeOut)fa=Math.max(fa,1-(D-t)/P.fadeOut);
 if(fa>0){g.fillStyle=`rgba(0,0,0,${clamp(fa,0,1)})`;g.fillRect(0,0,W,H)}
 return true}

/* ---------- audio graph ---------- */
const A={ctx:null,mix:null,spk:null,dest:null,nodes:new Map(),last:new Map()};
function ensureAudio(){
 if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume().catch(()=>{});return}
 try{const AC=window.AudioContext||window.webkitAudioContext;A.ctx=new AC();A.mix=A.ctx.createGain();A.spk=A.ctx.createGain();A.spk.gain.value=S.muted?0:1;A.mix.connect(A.spk);A.spk.connect(A.ctx.destination);if(A.ctx.createMediaStreamDestination){A.dest=A.ctx.createMediaStreamDestination();A.mix.connect(A.dest)}for(const id of M.el.keys())attachAudio(id)}catch(e){A.ctx=null}}
function attachAudio(id){if(!A.ctx||A.nodes.has(id))return;const el=M.el.get(id);if(!(el instanceof HTMLMediaElement))return;try{const src=A.ctx.createMediaElementSource(el);const g=A.ctx.createGain();g.gain.value=0;src.connect(g);g.connect(A.mix);A.nodes.set(id,g)}catch(e){}}
function setGain(id,v){if(Math.abs((A.last.get(id)??-1)-v)<.002)return;A.last.set(id,v);const g=A.nodes.get(id);if(g){g.gain.setTargetAtTime(v,A.ctx.currentTime,.012)}else{const el=M.el.get(id);if(el&&'volume' in el){el.volume=clamp(v,0,1);el.muted=S.muted&&!S.exporting}}}
function fadeG(c,lt,d){let g=1;if(c.fin>0&&lt<c.fin)g*=lt/c.fin;if(c.fout>0&&lt>d-c.fout)g*=Math.max(0,(d-lt)/c.fout);return g}
function globalG(t){const P=S.P,D=pdur();let g=1;if(P.fadeIn>0&&t<P.fadeIn)g*=t/P.fadeIn;if(P.fadeOut>0&&t>D-P.fadeOut)g*=Math.max(0,(D-t)/P.fadeOut);return g}

/* ---------- playback engine ---------- */
const E={raf:0,p0:0,t0:0,exp:null,pend:false};
function requestDraw(){if(E.pend||S.playing)return;E.pend=true;requestAnimationFrame(()=>{E.pend=false;if(!S.playing)renderFrame()})}
function renderFrame(){if(!S.P||S.view!=='editor')return;if(S.crop){drawCropView(ctx,cv.width,cv.height);drawOverlayUI();updateTimeUI();return}drawFrame(ctx,cv.width,cv.height,S.t,'preview');drawOverlayUI();updateTimeUI()}
function wanted(t){const P=S.P,w=new Map();const c=mainAt(t);
 if(c){const m=P.media[c.m];if(m&&m.kind!=='image'){const lt=t-c.start;w.set(c.m,{target:c.in+lt*(c.speed||1),rate:c.speed||1,gain:(c.mute||P.trk.mainMute)?0:c.vol*fadeG(c,lt,cdur(c))*globalG(t)})}}
 const am=new Set((P.atracks||[]).filter(x=>x.mute).map(x=>x.id));
 for(const a of P.audio){const d=cdur(a);if(t>=a.start&&t<a.start+d&&!w.has(a.m)){const lt=t-a.start;w.set(a.m,{target:a.in+lt*(a.speed||1),rate:a.speed||1,gain:(P.trk.audioMute||am.has(a.ly))?0:a.vol*fadeG(a,lt,d)*globalG(t)})}}
 const hid=new Set((P.layers||[]).filter(x=>x.hide).map(x=>x.id));
 for(const o of P.over){if(o.kind!=='video'||t<o.start||t>=o.start+o.dur||hid.has(o.ly)||P.trk.overHide)continue;if(!ovEl(o))continue;const lt=t-o.start;w.set(ovKey(o),{target:(o.in||0)+lt*(o.speed||1),rate:o.speed||1,gain:o.mute?0:(o.vol??1)*fadeG(o,lt,o.dur)*globalG(t)})}
 return{w,c}}
function syncMedia(playing){
 const P=S.P;if(!P)return;const{w,c}=wanted(S.t);let next=null;if(c){next=P.main[P.main.indexOf(c)+1]||null}
 for(const[id,el]of M.el){if(!(el instanceof HTMLMediaElement))continue;const x=w.get(id);
  if(x){if(el.playbackRate!==x.rate)el.playbackRate=x.rate;setGain(id,x.gain);
   if(playing){if(el.paused){if(Math.abs(el.currentTime-x.target)>.06)el.currentTime=x.target;const p=el.play();if(p)p.catch(()=>{})}else if(Math.abs(el.currentTime-x.target)>.35&&!el.seeking)el.currentTime=x.target}
   else{if(!el.paused)el.pause();if(Math.abs(el.currentTime-x.target)>.015)el.currentTime=x.target}}
  else{if(!el.paused)el.pause();setGain(id,0);if(next&&next.m===id&&!el.seeking&&Math.abs(el.currentTime-next.in)>.06&&P.media[id]?.kind==='video')el.currentTime=next.in;
   else if(id.startsWith('o:')&&!el.seeking){const o=P.over.find(x=>'o:'+x.id===id);if(o&&S.t<o.start&&o.start-S.t<2.5&&Math.abs(el.currentTime-(o.in||0))>.06)el.currentTime=o.in||0}}}}
function primeMedia(){for(const el of M.el.values()){if(el instanceof HTMLMediaElement&&el.paused){const p=el.play();if(p)p.then(()=>{if(!S.playing)el.pause()}).catch(()=>{})}}}
function play(){if(!S.P||S.playing)return;if(S.crop)endCrop(true);const d=pdur();if(d<=0)return;if(S.t>=d-.03)S.t=0;ensureAudio();if(!E.primed){syncMedia(false);primeMedia();E.primed=true}S.playing=true;E.p0=performance.now();E.t0=S.t;syncMedia(true);cancelAnimationFrame(E.raf);E.raf=requestAnimationFrame(loop);setPlayIcon()}
function pause(){if(!S.playing)return;S.playing=false;cancelAnimationFrame(E.raf);for(const el of M.el.values())if(el instanceof HTMLMediaElement&&!el.paused)el.pause();setPlayIcon();syncMedia(false);requestDraw()}
function toggle(){S.playing?pause():play()}
function loop(now){
 if(!S.playing)return;const P=S.P,d=pdur();let t;
 const c=mainAt(S.t),m=c&&P.media[c.m],el=m&&m.kind==='video'?M.el.get(c.m):null;
 if(el&&!el.paused&&!el.seeking&&el.readyState>=3&&!E.exp?.fixedClock){const et=c.start+(el.currentTime-c.in)/(c.speed||1);const pt=E.t0+(now-E.p0)/1000;t=Math.abs(et-pt)<.5?et:pt;E.t0=t;E.p0=now}
 else t=E.t0+(now-E.p0)/1000;
 const end=E.exp?E.exp.end:d;
 if(t>=end){if(S.loop&&!E.exp){t=0;E.t0=0;E.p0=now;S.t=0;syncMedia(true)}else{S.t=end;S.playing=false;for(const x of M.el.values())if(x instanceof HTMLMediaElement&&!x.paused)x.pause();if(E.exp){drawFrame(E.exp.g,E.exp.W,E.exp.H,Math.max(0,end-.001),'export');E.exp.finish()}setPlayIcon();syncMedia(false);renderFrame();return}}
 S.t=t;syncMedia(true);
 if(S.view==='editor'){drawFrame(ctx,cv.width,cv.height,t,'preview');drawOverlayUI(true)}
 if(E.exp){drawFrame(E.exp.g,E.exp.W,E.exp.H,t,'export');E.exp.tick(t)}
 updateTimeUI();
 E.raf=requestAnimationFrame(loop)}
function seek(t){S.t=clamp(t,0,Math.max(0,pdur()));if(S.playing){E.t0=S.t;E.p0=performance.now();syncMedia(true)}else{syncMedia(false);requestDraw()}updateTimeUI()}
async function settle(){const{w}=wanted(S.t);const c=mainAt(S.t);const ids=new Set(w.keys());if(c&&S.P.media[c.m]?.kind==='video')ids.add(c.m);const ps=[];for(const id of ids){const el=M.el.get(id);if(!(el instanceof HTMLMediaElement))continue;if(el.seeking)ps.push(once(el,'seeked',2500));else if(el.readyState<2)ps.push(Promise.race([once(el,'canplay',2500),once(el,'loadeddata',2500),once(el,'seeked',2500)]))}await Promise.all(ps);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}
