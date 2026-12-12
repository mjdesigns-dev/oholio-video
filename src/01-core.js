/* ================= Oholio Video ================= */
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
const uid=(p='')=>p+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad2=n=>String(n).padStart(2,'0');
const fmt=t=>{t=Math.max(0,t||0);return pad2(Math.floor(t/60))+':'+pad2(Math.floor(t%60))};
const fmtD=t=>{t=Math.max(0,Math.round(t||0));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return h?h+':'+pad2(m)+':'+pad2(s):m+':'+pad2(s)};
const fmtS=t=>(Math.round((t||0)*10)/10).toFixed(1)+'s';
const ago=ts=>{const d=(Date.now()-ts)/1000;if(d<60)return'just now';if(d<3600)return Math.floor(d/60)+' min ago';if(d<86400)return Math.floor(d/3600)+' h ago';return Math.floor(d/86400)+' d ago'};
const isMob=()=>matchMedia('(max-width:760px)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const deep=o=>JSON.parse(JSON.stringify(o));
const ease=p=>1-Math.pow(1-p,3);
const backOut=p=>{const c=1.70158;return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2)};
function once(el,ev,ms){return new Promise(res=>{let t;const f=()=>{el.removeEventListener(ev,f);clearTimeout(t);res(true)};el.addEventListener(ev,f);t=setTimeout(()=>{el.removeEventListener(ev,f);res(false)},ms||5000)})}

/* ---------- where the app is running ---------- */
const APP_VERSION='1.0.0';
const DESK=window.oholioDesktop||null;
const CAP=(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())?window.Capacitor:null;
const NATIVE=DESK?'desktop':CAP?'ios':'web';
if(DESK&&DESK.platform==='darwin')document.documentElement.classList.add('mac');
document.documentElement.classList.add('on-'+NATIVE);
const DEVICE=NATIVE==='ios'?'phone':NATIVE==='desktop'?'computer':'device';
function blobB64(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(b)})}
const mediaURLFor=p=>'app://oholio/__media/'+encodeURIComponent(p);

/* ---------- icons ---------- */
const IC={
plus:'<path d="M12 5v14M5 12h14"/>',
home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
folder:'<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
film:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
sparkles:'<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4M19 17v4M3 5h4M17 19h4"/>',
type:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
captions:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M7 15h4M15 15h2M7 11h2M13 11h4"/>',
wand:'<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3M5 6v4M19 14v4M10 2v2M7 8H3M21 16h-4M11 3H9"/>',
crop:'<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
shapes:'<path d="M8.3 10a.7.7 0 0 1-.63-1.06l3.7-6.1a.7.7 0 0 1 1.23 0l3.66 6.1A.7.7 0 0 1 15.64 10Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
play:'<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" stroke="none"/>',
pause:'<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
vol:'<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
volx:'<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/>',
loop:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
back:'<path d="M11 19 2 12l9-7v14ZM22 19l-9-7 9-7v14Z"/>',
fwd:'<path d="m13 19 9-7-9-7v14ZM2 19l9-7-9-7v14Z"/>',
full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
x:'<path d="M18 6 6 18M6 6l12 12"/>',
down:'<path d="m6 9 6 6 6-6"/>',
up:'<path d="m18 15-6-6-6 6"/>',
right:'<path d="m9 18 6-6-6-6"/>',
left:'<path d="m15 18-6-6 6-6"/>',
more:'<circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/>',
video:'<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
send:'<path d="M12 19V5M5 12l7-7 7 7"/>',
stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
eyeoff:'<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61M2 2l20 20"/>',
zin:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
zout:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/>',
phone:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
square:'<rect x="4" y="4" width="16" height="16" rx="2"/>',
check:'<path d="M20 6 9 17l-5-5"/>',
sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
laptop:'<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
flip:'<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M12 20v2M12 14v2M12 8v2M12 2v2"/>',
wave:'<path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/>',
book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
pencil:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
fit:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
layers:'<path d="m12 2 10 5-10 5L2 7l10-5Z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const ic=(n,s)=>`<svg class="i" viewBox="0 0 24 24"${s?` style="width:${s}px;height:${s}px"`:''} aria-hidden="true">${IC[n]||''}</svg>`;

/* ---------- toast / menu / modal ---------- */
let toastT;
function toast(msg,ms){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms||2800)}
function openMenu(at,items){
  const m=$('#menu');m.innerHTML='';
  items.forEach(it=>{if(!it)return;const b=document.createElement('button');if(it.danger)b.className='dang';b.innerHTML=(it.icon?ic(it.icon,18):'')+'<span></span>';b.querySelector('span').textContent=it.label;b.onclick=e=>{e.stopPropagation();closeMenu();it.fn()};m.append(b)});
  m.classList.add('on');
  const r=at.getBoundingClientRect?at.getBoundingClientRect():{left:at.x,top:at.y,bottom:at.y,right:at.x};
  const mw=m.offsetWidth,mh=m.offsetHeight;
  m.style.left=clamp(r.right-mw,8,innerWidth-mw-8)+'px';
  m.style.top=(r.bottom+6+mh>innerHeight?Math.max(8,r.top-mh-6):r.bottom+6)+'px';
}
function closeMenu(){$('#menu').classList.remove('on')}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu'))closeMenu()});
let modalClose=null;
function openModal(html,onClose){const md=$('#modal');$('#mdl').innerHTML=html;md.classList.add('on');modalClose=onClose||null;return $('#mdl')}
function closeModal(){$('#modal').classList.remove('on');$('#mdl').innerHTML='';if(modalClose){const f=modalClose;modalClose=null;f()}}
$('#modal').addEventListener('pointerdown',e=>{if(e.target.id==='modal'&&!S.exporting)closeModal()});
function askText(title,value,okLabel){return new Promise(res=>{const d=openModal(`<div class="mh"><h2>${esc(title)}</h2><button class="xbtn" data-x>${ic('x')}</button></div><input class="inp" id="askIn"><div class="mf"><button class="btn" data-x>Cancel</button><button class="btn pri" id="askOk">${esc(okLabel||'Save')}</button></div>`,()=>res(null));const i=$('#askIn');i.value=value||'';setTimeout(()=>{i.focus();i.select()},30);const ok=()=>{const v=i.value.trim();modalClose=null;closeModal();res(v||null)};$('#askOk').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()};$$('[data-x]',d).forEach(b=>b.onclick=closeModal)})}
function confirmBox(title,body,okLabel){return new Promise(res=>{const d=openModal(`<div class="mh"><h2>${esc(title)}</h2></div><p class="hint" style="font-size:15px">${esc(body)}</p><div class="mf"><button class="btn" data-x>Cancel</button><button class="btn pri" id="cfOk">${esc(okLabel||'OK')}</button></div>`,()=>res(false));$('#cfOk').onclick=()=>{modalClose=null;closeModal();res(true)};$$('[data-x]',d).forEach(b=>b.onclick=closeModal)})}

/* ---------- state ---------- */
const S={busy:0,view:'home',homeTab:'home',query:'',projects:[],P:null,sel:null,t:0,playing:false,loop:false,muted:false,pps:60,padL:0,panel:null,insTab:{},hist:[],fut:[],last:'',bounds:{},drawn:[],ghosts:{},crop:null,fields:{},ai:{log:[],busy:false,ctl:null},trackMode:null,exporting:false,userName:'',saveState:'saved'};
const ADJ0={bri:0,con:0,sat:0,hue:0,tmp:0,blur:0,vig:0,fade:0};
const TF0={x:0,y:0,s:1,r:0,fit:'fill',fx:false,fy:false};
const FILTERS={none:{},warm:{tmp:35,sat:10,con:5},cool:{tmp:-35,sat:5},bw:{sat:-100,con:15},vintage:{sat:-30,tmp:22,con:-12,fade:35,vig:30},vivid:{sat:40,con:18,bri:3},cinematic:{con:22,sat:-12,tmp:-8,vig:28,bri:-4},fade:{fade:55,con:-18,sat:-10},moody:{bri:-10,con:20,sat:-35,vig:40,tmp:-10},golden:{tmp:45,sat:18,bri:4,vig:15},noir:{sat:-100,con:40,vig:45,bri:-6}};
const FILTER_NAMES={none:'Original',warm:'Warm',cool:'Cool',bw:'B&W',vintage:'Vintage',vivid:'Vivid',cinematic:'Cinematic',fade:'Faded',moody:'Moody',golden:'Golden',noir:'Noir'};
const TRANS={none:'None',dip:'Dip to black',white:'Flash white',zoom:'Zoom',blur:'Blur',slide:'Slide'};
const ANIMS={none:'None',fade:'Fade',pop:'Pop',slide:'Slide up',zoom:'Zoom',type:'Typewriter'};
const FONTS=['Figtree','Montserrat','Anton','Bebas Neue','Playfair Display','DM Serif Display','Caveat'];
const ST0={font:'Figtree',size:64,weight:700,italic:false,color:'#ffffff',bg:'#000000',bgOp:0,stroke:'#000000',strokeW:0,shadow:.35,align:'center',upper:false,ls:0,lh:1.12,width:.86,pad:.3,radius:.25};
const TEXT_PRESETS={
 title:{label:'Title',text:'Your title here',y:.42,st:{size:118,weight:900,ls:-2,lh:1.02},anim:{in:'pop',out:'fade',d:.4},dur:3},
 subtitle:{label:'Subtitle',text:'A short subtitle',y:.55,st:{size:60,weight:600},anim:{in:'fade',out:'fade',d:.35},dur:3},
 caption:{label:'Simple caption',text:'Simple centered caption',y:.74,st:{size:62,weight:800,shadow:.6},anim:{in:'none',out:'none',d:.2},dur:2.5,cap:true},
 boxed:{label:'Boxed caption',text:'Boxed caption words',y:.74,st:{size:56,weight:800,color:'#111111',bg:'#ffffff',bgOp:1,shadow:0,pad:.4,radius:.35},anim:{in:'pop',out:'none',d:.25},dur:2.5,cap:true},
 lower:{label:'Lower third',text:'Pastor name\nSermon series',x:.36,y:.84,st:{size:46,weight:700,align:'left',bg:'#111114',bgOp:.82,width:.62,pad:.5,radius:.2,lh:1.25,shadow:0},anim:{in:'slide',out:'fade',d:.45},dur:4},
 quote:{label:'Quote',text:'“Be still, and know that I am God.”',y:.45,st:{font:'Playfair Display',italic:true,size:76,weight:600,lh:1.2},anim:{in:'fade',out:'fade',d:.5},dur:4},
 scripture:{label:'Scripture (KJV)',text:'For God so loved the world, that he gave his only begotten Son\nJohn 3:16',y:.5,st:{font:'DM Serif Display',size:66,weight:400,lh:1.25,width:.8},anim:{in:'fade',out:'fade',d:.6},dur:5},
 bold:{label:'Big bold',text:'Big bold',y:.45,st:{font:'Anton',size:170,weight:400,upper:true,lh:1,ls:1},anim:{in:'zoom',out:'fade',d:.35},dur:2.5},
 handwritten:{label:'Handwritten',text:'Thank you!',y:.5,st:{font:'Caveat',size:130,weight:700},anim:{in:'type',out:'fade',d:.4},dur:3}
};
/* caption looks: mode phrase = whole caption at once, karaoke = spoken word lights up, word = one word at a time, build = words appear as they're said */
const CAP_STYLES={
 simple:{label:'Simple',mode:'phrase',words:6,st:{font:'Figtree',size:62,weight:800,color:'#ffffff',shadow:.6}},
 boxed:{label:'Boxed',mode:'phrase',words:5,anim:'pop',st:{font:'Figtree',size:56,weight:800,color:'#111111',bg:'#ffffff',bgOp:1,shadow:0,pad:.4,radius:.35}},
 outline:{label:'Bold outline',mode:'phrase',words:4,st:{font:'Montserrat',size:66,weight:900,upper:true,color:'#ffffff',strokeW:3,stroke:'#000000',shadow:.25}},
 highlight:{label:'Highlight word',mode:'karaoke',words:4,st:{font:'Montserrat',size:64,weight:900,upper:true,color:'#ffffff',strokeW:2.6,stroke:'#000000',shadow:.3,hl:'#ffd23f'}},
 pill:{label:'Word box',mode:'karaoke',words:4,st:{font:'Figtree',size:60,weight:800,color:'#ffffff',shadow:.45,hl:'#ff6a1f',hlBox:true}},
 single:{label:'One word',mode:'word',words:3,st:{font:'Anton',size:124,weight:400,upper:true,color:'#ffffff',strokeW:3,stroke:'#000000',shadow:.3,hl:'#ffffff'}},
 build:{label:'Word by word',mode:'build',words:6,st:{font:'Figtree',size:62,weight:800,color:'#ffffff',shadow:.6}},
 subtitle:{label:'Subtitle bar',mode:'phrase',words:9,y:.88,st:{font:'Figtree',size:44,weight:600,color:'#ffffff',bg:'#000000',bgOp:.66,shadow:0,pad:.35,radius:.15,width:.9}},
 elegant:{label:'Elegant',mode:'phrase',words:6,st:{font:'DM Serif Display',size:66,weight:400,color:'#ffffff',shadow:.55}}
};
const CAPS0={style:'simple',pos:'bottom',size:100,hl:'',upper:null,words:0};
const SHAPES={rect:{label:'Rounded box',w:.7,h:.16,color:'#111114',op:.85,radius:.3},circle:{label:'Circle',w:.3,h:.3,color:'#ff6a1f',op:1},line:{label:'Line',w:.5,h:.006,color:'#ffffff',op:1},shade:{label:'Bottom shade',w:1,h:.45,color:'#000000',op:.85,y:.78},tint:{label:'Color tint',w:1,h:1,color:'#ff6a1f',op:.18,y:.5}};
const FORMATS=[{id:'sermon',name:'Sermon clip',w:1080,h:1920,ic:'phone'},{id:'reel',name:'Reel / Short',w:1080,h:1920,ic:'film'},{id:'yt',name:'YouTube',w:1920,h:1080,ic:'play'},{id:'ann',name:'Announcement',w:1920,h:1080,ic:'monitor'},{id:'sq',name:'Square post',w:1080,h:1080,ic:'square'},{id:'pt',name:'Portrait post',w:1080,h:1350,ic:'image'},{id:'4k',name:'4K video',w:3840,h:2160,ic:'monitor'},{id:'custom',name:'Custom size',w:0,h:0,ic:'sliders'}];

/* ---------- local storage (IndexedDB with memory fallback) ---------- */
const IDB=(()=>{let dbp=null;const mem={projects:new Map(),media:new Map(),cache:new Map()};let fail=false;
 function open(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{try{const r=indexedDB.open('oholio-video',1);r.onupgradeneeded=()=>{const d=r.result;['projects','media','cache'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n)})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))}catch(e){rej(e)}}).catch(e=>{fail=true;return null});return dbp}
 async function run(store,mode,fn){const d=await open();if(!d||fail)return fn(null,mem[store]);return new Promise((res,rej)=>{let req;try{const t=d.transaction(store,mode);req=fn(t.objectStore(store));t.oncomplete=()=>res(req&&req.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}catch(e){rej(e)}})}
 return{
  get:(s,k)=>run(s,'readonly',(st,m)=>m?m.get(k):st.get(k)).catch(()=>mem[s].get(k)),
  set:(s,k,v)=>run(s,'readwrite',(st,m)=>m?m.set(k,v):st.put(v,k)).catch(()=>{mem[s].set(k,v)}),
  del:(s,k)=>run(s,'readwrite',(st,m)=>m?m.delete(k):st.delete(k)).catch(()=>{mem[s].delete(k)}),
  all:s=>run(s,'readonly',(st,m)=>m?[...m.values()]:st.getAll()).catch(()=>[...mem[s].values()])
 }})();
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- Claude capabilities (light up when they resolve) ---------- */
const Cloud={user:null,me:null,db:null,col:null,assets:null,sample:null,downloads:null,dictation:null,desktop:null,unsub:null};
function use(n){try{return window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}}

/* ---------- media runtime ---------- */
const M={url:new Map(),el:new Map(),thumbs:new Map(),audio:new Map(),vana:new Map(),ana:new Map(),offline:new Set(),busy:new Set()};
function kindOf(f){const t=(f.type||'').toLowerCase(),n=(f.name||'').toLowerCase();if(t.startsWith('video/'))return'video';if(t.startsWith('audio/'))return'audio';if(t.startsWith('image/'))return'image';if(/\.(mov|mp4|m4v|webm|mkv)$/.test(n))return'video';if(/\.(mp3|m4a|wav|aac|ogg|flac)$/.test(n))return'audio';if(/\.(jpe?g|png|gif|webp|heic|avif)$/.test(n))return'image';return null}
async function probe(kind,url){
 if(kind==='image'){const im=new Image();im.src=url;try{await im.decode()}catch(e){if(!im.naturalWidth)throw e}return{dur:0,w:im.naturalWidth,h:im.naturalHeight}}
 const el=document.createElement(kind==='audio'?'audio':'video');el.preload='metadata';el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');el.src=url;
 const ok=await Promise.race([once(el,'loadedmetadata',20000),once(el,'error',20000).then(()=>false)]);
 if(!ok||el.error)throw new Error('unreadable');
 let dur=el.duration;
 if(!isFinite(dur)){el.currentTime=1e7;await once(el,'durationchange',4000);dur=el.duration;if(!isFinite(dur))dur=el.currentTime||10}
 const r={dur,w:el.videoWidth||0,h:el.videoHeight||0};el.removeAttribute('src');el.load();return r}
function makeEl(m){
 const url=M.url.get(m.id);if(!url)return null;let el=M.el.get(m.id);if(el)return el;
 if(m.kind==='image'){el=new Image();el.decoding='async';el.onload=requestDraw;el.src=url}
 else{el=document.createElement(m.kind==='audio'?'audio':'video');el.preload='auto';el.playsInline=true;el.setAttribute('playsinline','');el.src=url;el.addEventListener('seeked',requestDraw);el.addEventListener('loadeddata',requestDraw);$('#hiddenMedia').append(el)}
 M.el.set(m.id,el);attachAudio(m.id);return el}
async function anaEl(m){
 let el=M.ana.get(m.id);if(el)return el;const url=M.url.get(m.id);if(!url)throw new Error('offline');
 el=document.createElement('video');el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');el.preload='auto';el.src=url;$('#hiddenMedia').append(el);
 await once(el,'loadedmetadata',15000);try{await el.play();el.pause()}catch(e){}
 M.ana.set(m.id,el);return el}
function seekTo(el,t){return new Promise(res=>{let done=false;const fin=()=>{if(done)return;done=true;el.removeEventListener('seeked',on);clearTimeout(to);res()};
 const on=()=>{if(el.requestVideoFrameCallback){el.requestVideoFrameCallback(()=>fin());setTimeout(fin,70)}else setTimeout(fin,30)};
 const to=setTimeout(fin,2500);el.addEventListener('seeked',on);
 const tt=clamp(t,0,Math.max(0,(el.duration||0)-0.04));if(Math.abs(el.currentTime-tt)<0.001&&el.readyState>=2){el.removeEventListener('seeked',on);clearTimeout(to);done=true;res();return}el.currentTime=tt})}
async function grab(m,t,w,cv){const el=await anaEl(m);await seekTo(el,t);const h=Math.max(2,Math.round(w*(el.videoHeight||9)/(el.videoWidth||16)));cv=cv||document.createElement('canvas');if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;cv.getContext('2d',{willReadFrequently:true}).drawImage(el,0,0,w,h);return cv}
async function releaseMedia(){
 for(const el of M.el.values()){if(el instanceof HTMLMediaElement){try{el.pause();el.removeAttribute('src');el.load()}catch(e){}el.remove()}}
 for(const el of M.ana.values()){try{el.pause();el.removeAttribute('src');el.load()}catch(e){}el.remove()}
 for(const u of M.url.values())URL.revokeObjectURL(u);
 M.url.clear();M.el.clear();M.ana.clear();M.thumbs.clear();M.audio.clear();M.vana.clear();M.offline.clear();A.nodes.clear();A.last.clear()}

/* ---------- background job queue ---------- */
const JQ={q:[],run:false};
function job(fn){return new Promise((res,rej)=>{JQ.q.push({fn,res,rej});pump()})}
async function pump(){if(JQ.run)return;JQ.run=true;while(JQ.q.length){const j=JQ.q.shift();try{j.res(await j.fn())}catch(e){j.rej(e)}}JQ.run=false}

/* ---------- thumbnails ---------- */
async function genThumbs(m){
 if(M.thumbs.has(m.id)||!M.url.has(m.id))return;
 if(m.kind==='image'){const el=makeEl(m);try{await el.decode()}catch(e){}const c=document.createElement('canvas');const w=160,h=Math.max(2,Math.round(160*m.h/(m.w||1)));c.width=w;c.height=h;c.getContext('2d').drawImage(el,0,0,w,h);M.thumbs.set(m.id,[{t:0,c}]);thumbsChanged();return}
 if(m.kind!=='video')return;
 const arr=[];M.thumbs.set(m.id,arr);
 const n=clamp(Math.round(m.dur/4),3,24);
 const times=[Math.min(.15,m.dur/2)];for(let i=1;i<n;i++)times.push(m.dur*i/n);
 for(const t of times){try{const c=await job(()=>grab(m,t,160));arr.push({t,c});arr.sort((a,b)=>a.t-b.t);if(arr.length===1||arr.length%4===0)thumbsChanged()}catch(e){break}}
 thumbsChanged()}
function thumbAt(id,t){const a=M.thumbs.get(id);if(!a||!a.length)return null;let best=a[0];for(const x of a){if(Math.abs(x.t-t)<Math.abs(best.t-t))best=x}return best.c}
let thumbT=0;function thumbsChanged(){clearTimeout(thumbT);thumbT=setTimeout(()=>{if(S.view!=='editor')return;paintClipCanvases();if(S.panel==='media')renderPanel()},120)}

/* ---------- audio analysis (loudness envelope) ---------- */
async function analyzeAudio(m){
 if(M.audio.has(m.id))return M.audio.get(m.id);
 const cached=await IDB.get('cache','a:'+m.id+':'+m.size);if(cached&&cached.rms){M.audio.set(m.id,cached);return cached}
 const lim=isMob()?260e6:1500e6;if(m.size>lim)throw new Error('too-large');
 const blob=await mediaBlob(m);if(!blob)throw new Error('offline');
 const buf=await blob.arrayBuffer();
 const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const oac=new AC(1,1,8000);
 const ab=await new Promise((res,rej)=>{const p=oac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)});
 const rate=50,sr=ab.sampleRate,hop=Math.round(sr/rate),n=Math.ceil(ab.length/hop),rms=new Float32Array(n);
 const chs=[];for(let c=0;c<ab.numberOfChannels;c++)chs.push(ab.getChannelData(c));
 let peak=0;for(let i=0;i<n;i++){let s=0,k=0;const a=i*hop,b=Math.min(ab.length,a+hop);for(const ch of chs)for(let j=a;j<b;j+=2){s+=ch[j]*ch[j];k++}const v=k?Math.sqrt(s/k):0;rms[i]=v;if(v>peak)peak=v}
 const r={rate,rms,peak:peak||1};M.audio.set(m.id,r);IDB.set('cache','a:'+m.id+':'+m.size,r);return r}
async function mediaBlob(m){let b=await IDB.get('media',m.id);if(b)return b;const u=M.url.get(m.id);if(!u)return null;try{const r=await fetch(u);if(r.ok)return await r.blob()}catch(e){}return null}
function queueAnalysis(m){
 if(m.kind==='video'||m.kind==='image')genThumbs(m);
 if(m.kind==='audio'||m.kind==='video'){job(()=>analyzeAudio(m)).then(()=>{if(S.view==='editor')paintClipCanvases()}).catch(()=>{})}}
