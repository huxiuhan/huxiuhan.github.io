import { PerspectiveCamera, Vector3 } from "./three.core.js";
const $ = (s) => document.querySelector(s),
  cv = $("#bridge"),
  cam = new PerspectiveCamera(43, 1, 0.1, 3000),
  V = new Vector3(),
  coat = new Image(),
  url = new URL(location.href),
  quiet = matchMedia("(prefers-reduced-motion:reduce)").matches;
coat.src = "coat.png";
let c = cv.getContext("2d"),
  W,
  H,
  D,
  zoom = 1,
  time = 0,
  last = 0,
  auto = false,
  p = 0,
  chapter = -1,
  drag = false,
  walk = 0,
  zh = /^zh/.test(url.searchParams.get("lang")),
  route = [],
  settle = 0,
  length = 0,
  facing = 1,
  mask = Number(url.searchParams.get("edition")) & 7;
const ink = "#163751",
  paper = "#f9f8f4",
  red = "#bc3117",
  pale = "#91a4b0",
  clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  mix = (a, b, f) => a + (b - a) * f,
  { cos, sin, PI, hypot } = Math;
const incoming =
  url.searchParams.get("trail") ||
  location.hash.slice(1).split("trail=")[1] ||
  "";
if (/^[0-9a-f]{4,800}$/.test(incoming) && incoming.length % 4 === 0)
  for (let i = 0; i < incoming.length; i += 4)
    route.push([
      (parseInt(incoming.slice(i, i + 2), 16) / 255) * 128 - 64,
      (parseInt(incoming.slice(i + 2, i + 4), 16) / 255) * 100 - 50,
    ]);
const keys = ["chair", "tree", "window", "reset", "print", "copy"];let grown=[0,0,0],lamps=[],beam=null;
function ui() {
  for(const link of document.querySelectorAll('a[href*="blog/"], a[href*="projects/"]')){
    const page = new URL(link.href);
    if(page.origin!==location.origin) continue;
    if(zh)page.searchParams.set('lang','zh-CN');else page.searchParams.delete('lang');
    link.href=page.href;
  }
  document.querySelectorAll('article, .proofs .strip a').forEach(el=>{
  const pic=el.querySelector('img'),label=el.querySelector((el.matches('article')?'h4 ':'')+(zh?'.zh':'.en'));
  if(label&&pic){pic.alt=label.textContent;if(el.matches('a'))el.ariaLabel=pic.alt}
 });document.title=(zh?"胡修涵":"Hu Xiuhan")+" · A little different.";document.documentElement.lang = zh ? "zh-CN" : "en";
  $("#locale").textContent = zh ? "EN" : "中文";
  const names = zh
    ? ["邀朋友上岛", "种一片树林", "点亮灯火", "清空重来", "下载这幅版画", "复制分享链接", "播放"]
    : ["Invite friends to the island", "Plant a grove", "Light it up", "Start over", "Save this print", "Copy a share link", "Play"];
  keys.forEach((id, i) => {
    let b = $("#" + id);
    b.title = b.ariaLabel =
      i === 6 && auto ? (zh ? "暂停" : "Pause") : names[i];
    if (i < 3) b.setAttribute("aria-pressed", !!(mask & (1 << i)));
  });

  $(".credit i").hidden = !mask && !route.length;
  cv.ariaLabel = zh ? "画下你想走的路" : "Draw your own path";
  cv.title = cv.ariaLabel;
}
function save() {
  const u = new URL(location.href);
  u.searchParams.set("lang", zh ? "zh-CN" : "en");
  u.searchParams.set("edition", mask);
  const code = route
    .map(([x, z]) =>
      [x / 128 + 0.5, z / 100 + 0.5]
        .map((q) =>
          Math.round(clamp(q) * 255)
            .toString(16)
            .padStart(2, "0"),
        )
        .join(""),
    )
    .join("");
  if (code) u.searchParams.set("trail", code);
  else u.searchParams.delete("trail");
  if (u.hash.includes("trail=")) u.hash = "";
  history.replaceState(null, "", u);
  ui();
}
$("#locale").onclick = () => {
  zh = !zh;
  save();
};
for (let i = 0; i < 4; i++)
  $("#" + keys[i]).onclick = () => {
    if (i === 3) {
      route = [];
      mask = walk = 0;
    } else mask ^= 1 << i;
    save();
  };
$("#copy").onclick = async () => {
  save();
  let u = new URL(location.href);
  u.hash = "arrival";
  try {
    await navigator.clipboard.writeText(u.href);
    const tag=$("#copy b "+(zh?".zh":".en")),was=tag.textContent;tag.textContent=zh?"已复制":"Copied";$("#copy").classList.add("done");
    setTimeout(() => {tag.textContent=was;$("#copy").classList.remove("done")}, 1400);
  } catch {
    prompt(zh ? "这幅画" : "Print", u.href);
  }
};
let clock=0;const ticks=[0,2400,4800,7200,9600,12000,14400,18000];const chapterAt=()=>Math.min(6,Math.floor(clock/2400));
const printed=["./images/dormsite.png","./images/pkuplatform-small.jpg","./images/ironing-small.png","./images/d11.jpg","./images/cs.png","./images/dam.png"].map(src=>{let im=new Image();im.src=src;return im});
const entries=[...document.querySelectorAll('.entry')];let opening=1;

const glass=$('#viewer'),proof=$('#proof'),large=$('#enlarge'),mat=$('#mat');let current=-1;
const words={zh:['关闭','放大','适应屏幕','打开原图','放大查看'],en:['Close','Zoom in','Fit to screen','Open original','Enlarge']};
function zoomPhoto(big){mat.classList.toggle('big',big);$('#size').textContent=words[zh?'zh':'en'][big?2:1];$('#size').setAttribute('aria-pressed',big);if(big){mat.scrollLeft=(mat.scrollWidth-mat.clientWidth)/2;mat.scrollTop=(mat.scrollHeight-mat.clientHeight)/2}}
function view(src,caption){let t=words[zh?'zh':'en'];proof.src=src;proof.alt=caption;$('#caption').textContent=caption;$('#original').href=src;$('#original').textContent=t[3];$('#dismiss').textContent=t[0];glass.showModal();zoomPhoto(false);$('#dismiss').focus({preventScroll:true})}
$('#dismiss').onclick=()=>glass.close();glass.onclick=e=>{if(e.target===glass)glass.close()};proof.onclick=$('#size').onclick=()=>zoomPhoto(!mat.classList.contains('big'));
large.onclick=()=>{if(current>=0)view(printed[current].src,legends[current].querySelector('h3').innerText)};
document.querySelectorAll('#archive .photo').forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();view(a.href,a.closest('article').querySelector('h4').innerText)}});
function placeInsert(j,x,y,w,h){if(c!==cv.getContext('2d'))return;current=j;large.hidden=false;large.style.left=(cv.offsetLeft+x)+'px';large.style.top=(y+offset)+'px';large.style.width=w+'px';large.style.height=h+'px';large.ariaLabel=words[zh?'zh':'en'][4]+' · '+legends[j].querySelector(zh?'h3 .zh':'h3 .en').textContent;}
let mobile=false,offset=0,viewportH=0,unit=0;
const legends=entries.map(e=>e.querySelector('.legend')),plate=$('.plate'),cover=$('#cover');
const reading=document.createElement('div');reading.className='reading';plate.append(reading);
let follow=NaN,previous=0,tracking=false;
// Continuous cubic beats; the scroll position itself stays native.
function chapterClock(raw){
 const now=performance.now(),dt=Math.min(90,now-previous);previous=now;
 if(quiet||!Number.isFinite(follow)||Math.abs(raw-follow)>.72||dt>=89)follow=raw;
 const gap=raw-follow;
 tracking=Math.abs(gap)>.00018;
 follow=tracking?raw-gap*Math.exp(-dt/34):raw;
 const index=Math.min(5,Math.floor(follow)),u=follow-index;
 const beats=[[0,850,.42],[mobile?.10:.148,1008,.74],[.395,1512,.76],[.73,2400,1.12],[.85,2712,1.14],[1,3250,.42]];
 if(index===5)beats.splice(3,3,[.53,2400,3.4],[.835,6000,0],[1,6000,0]);
 for(let i=1;i<beats.length;i++){
   const [a,x,m]=beats[i-1],[b,y,n]=beats[i];if(u>b)continue;
   const t=clamp((u-a)/(b-a));return index*2400+mix(x,y,ease(t))+2400*(b-a)*t*(1-t)*((1-t)*m-t*n);
 }
 return 18000;
}
function fullPage(){
  if(legends[0].parentNode!==reading)reading.append(...legends);
  const height=plate.clientHeight,top=plate.getBoundingClientRect().top;
  const departing=ease((1-$('#archive').getBoundingClientRect().top/height-.025)/.55);plate.style.opacity=String(1-departing);
  let positions=entries.map(el=>el.getBoundingClientRect().top-top);
  const stride=positions[1]-positions[0];unit=clamp(-positions[0]/stride+1)*1;
  opening=1-ease((unit-.12)/.76);
  const v=Math.max(0,Math.min(6,-positions[0]/stride));let index=Math.min(5,Math.floor(v)),f=ease((v-index-.19)/.62);
  clock=chapterClock(v);
  let chosen=Math.min(6,Math.max(0,Math.round(v))),end=clock>=17999;
  $('#tools').hidden=!end;plate.classList.toggle('on-island',end);plate.classList.toggle('authored',!!route.length||!!mask);
  const textH=Math.max(...legends.slice(0,6).map(a=>a.offsetHeight));
  const bottom=Math.max(22,height*.043),natural=height-textH-bottom;
  const baseline=Math.min(height*.728,natural);plate.style.setProperty('--tools-y',Math.round(Math.min(height*.728,height-legends[6].offsetHeight-bottom)-64)+'px');
  legends.forEach((el,i)=>{
    let d=positions[i]/stride,alpha=(1-ease((Math.abs(d)-.27)/.23))*ease((unit-.6)/.32);
    const target=i===6?Math.min(height*.728,height-el.offsetHeight-bottom):baseline;
    el.style.top=Math.round(target)+'px';
    el.style.opacity=alpha;el.style.visibility=alpha>.002?'visible':'hidden';el.style.pointerEvents=alpha>.45?'auto':'none';
  });
  cover.style.opacity=1-ease((unit-.02)/.45);cover.style.pointerEvents=unit>.43?'none':'';
  const frame=Math.min(height*.84,baseline*1.2),arrival=ease((clock-14400)/3300);
  viewportH=mix(mix(frame,Math.max(height*.48,Math.min(height*.728,height-legends[6].offsetHeight-bottom)-82),arrival),height*.79,opening);
  offset=opening*(height*.264)+arrival*9;
  plate.style.setProperty('--fade',mix(baseline-14,height,opening)+'px');
  plate.style.setProperty('--open',opening.toFixed(3));
  cv.style.width='100%';cv.style.height='100%';cv.style.left='0';
  cv.style.touchAction=end?'none':'pan-y';cv.style.cursor=end?'crosshair':'default';
  cv.ariaLabel=end?(zh?'在岛上画一条路':'Draw your path'):(zh?'过桥':'Across the bridge');cv.removeAttribute('title');
}
function readPage(){
 const portrait=matchMedia('(max-width:760px),(orientation:portrait)').matches;
 if(portrait){mobile=true;fullPage();return}
 if(mobile){plate.style.opacity="";legends.forEach((el,i)=>entries[i].append(el));mobile=false;offset=0;cover.style.cssText='';legends.forEach(el=>el.style.cssText='');plate.classList.remove('on-island')}
 const root=$('#top'),stage=$('.plate'),box=root.getBoundingClientRect();
 const port=innerHeight,base=box.top+scrollY,lead=Math.max(port*.45,port-base);
 const run=portrait?Math.max(250,port*.47):Math.max(280,port*.52);opening=1-ease(scrollY/run);
 const rail=stage.getBoundingClientRect(),place=(portrait?0:rail.left),wide=rail.width+(innerWidth-rail.width)*opening;
 const high=mix(rail.height-(portrait?($('#tools').hidden?40:63):68),lead+Math.min(scrollY,base),opening);
 const gap=portrait?Math.max(0,port-base-rail.height+run*.14):Math.max(lead,run+port*.22);
 const set=(node,key,val)=>{let value=Math.round(val)+'px';if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value)};
 $('.pages').style.opacity=portrait?1:ease((.62-opening)/.45);set(root,'--gap',gap);set(cv,'width',wide);set(cv,'height',high);set(cv,'left',-place*opening);stage.style.setProperty('--open',opening.toFixed(3));
 const marker=portrait?rail.bottom+(innerHeight-rail.height)*.42:innerHeight*.49;
 const points=entries.map(el=>{let b=el.getBoundingClientRect();return b.top+b.height*.43});

 let v=0;for(let i=0;i<6;i++)v+=clamp((marker-points[i])/(points[i+1]-points[i]));
 let index=Math.min(5,Math.floor(v));let f=ease((v-index-.12)/.72);
 clock=chapterClock(v);
 const edit=clock>=17999;$('#tools').hidden=!edit;cv.style.touchAction=edit?'none':'pan-y';cv.style.cursor=edit?'crosshair':'default';cv.ariaLabel=edit?(zh?'画一条路':'Draw a path'):(zh?'经历铺成的桥':'A bridge built from my projects');cv.removeAttribute('title');
}
function stop(){}
function gait(){let i=chapterAt(),t=(clock-ticks[i])/2400;return i<6?-80+i*24+24*ease((t-.63)/.37):64+40*ease((clock-14400)/2800)}
let threadEye=null;function leavesOnBridge(y){threadEye=null;
 const i=chapterAt();
 for(let j=0;j<6;j++){
 const start=-80+j*24,im=printed[j];if(!im.naturalWidth||j>i)continue;
 let t=(clock-ticks[j])/2400,fold=ease((t-.416)/.214),lift=j===0?1:ease(t/.12),k=lift*(1-fold)*ease((.85-opening)/.76);
 const base=(x,z)=>proj(x,y(x)+.15,z);
 const A=base(start,-7),B=base(start+24,-7),C=base(start,7);
 if(j<i&&A[2]>18)continue;
 const ratio=im.naturalWidth/im.naturalHeight;
 const head=proj(gait(),Math.min(0,y(gait())),0),limit=head[1]-20.5*head[2]-Math.max(16,H*.041);
 const cap=mobile?.92*Math.min(H*.48,Math.max(H*.31,limit-H*.065)):Math.min(H*.51,Math.max(H*.34,limit-H*.055));
 const w=Math.min(W*(mobile?.846:W<600?.89:.80),cap*ratio),h=w/ratio;
 const mid=Math.max(w/2+10,Math.min(W-w/2-10,W*.5+(A[0]-W/2)*(mobile?.012:.06)));
 const left=mid-w/2,top=Math.max(H*.045,Math.min(limit-h,H*(mobile?.264:.289)-h/2));
 const a=[mix(A[0],left,k),mix(A[1],top,k)],b=[mix(B[0],left+w,k),mix(B[1],top,k)],d=[mix(C[0],left,k),mix(C[1],top+h,k)];
 if(i===j)threadEye=[mix(a[0],d[0],.81),mix(a[1],d[1],.81)];if(k>.03){const R=[d[0]+b[0]-a[0],d[1]+b[1]-a[1]];for(let [q,r] of [[A,d],[B,R]]){c.beginPath();c.moveTo(q[0],q[1]);c.quadraticCurveTo((r[0]+q[0])/2,(r[1]+q[1])/2+5*k,r[0],r[1]);c.lineWidth=.86;c.strokeStyle=ink;c.stroke();dot(q[0],q[1],1.55,ink)}}
 if(k>.98&&j===i&&opening<.06)placeInsert(j,left,top,w,h);
 c.save();c.transform((b[0]-a[0])/w,(b[1]-a[1])/w,(d[0]-a[0])/h,(d[1]-a[1])/h,...a);
 const pad=Math.min(11,w*.03,H*.023)*(.45+.55*k),fw=w+pad*2,fh=h+pad*2;
 // Hinge, leaf and thread are separate from the photograph.
 c.fillStyle='#c1bcad';c.fillRect(-pad,-pad+2.8*k,fw,fh);
 c.fillStyle=paper;c.fillRect(-pad,-pad,fw,fh);c.strokeStyle='#193a54a6';c.lineWidth=.75;c.strokeRect(-pad,-pad,fw,fh);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(im,0,0,w,h);
 for(let side of [-1,1]){const x=side<0?-pad*.54:w+pad*.54;for(let u of [.19,.81]){const mid=h*u;for(let m of [-1,1])dot(x,mid+m*pad*.65,pad*.18,ink);line([x,mid-pad*.65],[x,mid+pad*.65],ink,1.2)} }
 for(let end of [0,w]){let sign=end? -1:1;for(let m of [0,1,2]){let x=end+sign*(m*6+4);line([x,h+pad*.22],[x,h+pad*.84],ink,1);line([x+1.9*sign,h+pad*.22],[x+1.9*sign,h+pad*.84],ink,.6)}}
 if(k<.27)for(let n=1;n<12;n++)line([w*n/12,0],[w*n/12,h],`rgba(18,40,60,${(.27-k)*2.1})`,1.5);c.restore();
 }
}

function camera() {
  let f = ease(p / 0.8),
    turn = ease((p - 0.12) / 0.5),
    rise = ease((p - 0.53) / 0.31),
    near = ease(p / 0.43),
    X = -9 + 127 * ease(p / 0.77) + 56 * ease((p - 0.67) / 0.17) - 13 * settle,
    height = 56 + 54 * sin(PI * ease(p / 0.52)) + (126 + 51 * settle) * rise,
    angle = 1.49 * turn - (1.29 + 0.47 * settle) * rise,
    extra = Math.max(1, ((mobile&&c===cv.getContext("2d")?1.54:(W<H?1.22:1.38)) + 0.04 * settle) / (W / H));
  let radius =
    (263 - 143 * near - (59 - 34 * settle) * rise) *
    mix(extra, 1, turn * (1 - rise));
  const focus=1-ease((clock-13900)/2150);
  X=mix(X,gait()+(W<H?9:20),focus);angle=mix(angle,.24+.55*clock/14400,focus);
  height=mix(height,W<H?52:68,focus);radius=mix(radius,(204-64*ease(clock/15000))*Math.max(1,(W<H?.66:1.22)*H/W),focus);
  if(mobile&&c===cv.getContext("2d")){radius=mix(radius,Math.max(170,118*H/W)*1.085,focus);X=mix(X,gait()+9,focus)}X=mix(X,mobile?-9:-13,opening);angle=mix(angle,.035,opening);radius=mix(radius,Math.max(176,(mobile?333:375)*H/W),opening);height=mix(height,31,opening);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  cam.position.set(
    X - radius * sin(angle),
    height * mix(1, extra, rise),
    radius * cos(angle),
  );
  cam.lookAt(X,mix(mix(-6+6*rise,24,focus),6,opening),0);
  cam.updateMatrixWorld();
  zoom = H / (2 * Math.tan((43 * PI) / 360));
}
function proj(x, y, z) {
  V.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
  let k = zoom / Math.max(0.01, -V.z);
  return [W / 2 + V.x * k, H / 2 - V.y * k, k];
}
function line(a, b, color = ink, w = 1) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
function poly(arr, color, edge = ink) {
  c.beginPath();
  arr.forEach((a) => c.lineTo(...a));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 0.9;
    c.stroke();
  }
}
function dot(x, y, r, col) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * PI);
  c.fillStyle = col;
  c.fill();
}
let distanceLayer;
function makeBanks(){
 const sheet=document.createElement('canvas');sheet.width=3600;sheet.height=840;let g=sheet.getContext('2d');g.scale(2,2);g.translate(0,390);
 const shade='#50708c',blue='#2d506d',light='#f6f5ee',fog='#c4d1d5';
 const mark=(x,y,u,v,col=shade,l=.65)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=l;g.stroke()};
 const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const shape=(a,col,edge)=>{g.beginPath();for(let [x,y] of a)g.lineTo(x,y);g.closePath();g.fillStyle=col;g.fill();if(edge){g.lineWidth=.68;g.strokeStyle=edge;g.stroke()}};
 const curve=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,2*PI);g.strokeStyle=col;g.lineWidth=.8;g.stroke()};
 // Bands of distant etched ridges.
 for(let band=0;band<3;band++){
  let ridge=x=>-104+band*36+19*sin(x*.014+band*2)+16*sin(.023*x+band)+7*cos(.068*x)+5*cos(.119*x+band)+1.8*sin(.63*x)+1.6*cos(.86*x);
  const cols=['#dce5e5','#cedbdc','#b9cccf'];
  for(let i=0;i<1800;i++){let y=ridge(i);fill(i,y,1,-y+2,cols[band]);if(i%2===0){mark(i,y,i+1,ridge(i+1),'#97acb8',.85);mark(i,y,i+7,y+12+6*cos(i/7),'#7e94a755',.6)}}
 }
 const tree=(x,y,h,col)=>{mark(x,y,x,y-h,col,1.2);for(let j=0;j<23;j++){let v=j/25,r=h*(.026+.18*v)*(.89+.21*sin(3*j+x));let z=y-h+h*.88*v;mark(x-r,z+.5*r,x,z,col,1);mark(x,z,x+r,z+.42*r,col,.92)}};
 for(let x=0;x<1770;x+=4)tree(x,-1,10+18*(1+sin(.031*x))+.7*(10+10*sin(7*x)),'#849fae');
 function hall(x,y,w,h){
  fill(x,y-h,w,h,light);fill(x+1,y-h,w,3,blue);for(let a=0;a<=w;a+=7){mark(x+a,y-h,x+a,y,shade,.9);fill(x+a+1,y-h+5,3,h-7,shade)}
  shape([[x-10,y-h-4],[x+4,y-h-7],[x+w*.16,y-h-18],[x+w*.84,y-h-18],[x+w-4,y-h-7],[x+w+10,y-h-4]],blue);
  for(let a=0;a<30;a++)mark(x+w*a/30,y-h-6,x+w*(.16+.68*a/30),y-h-17,'#9fb6be',.54);mark(x-12,y-h-6,x+w+12,y-h-6,shade,.8);
 }
 for(let i=0;i<9;i++)hall(234+i*87,-8,66,22+12*sin(4*i));
 const tower=638;
 for(let i=0;i<13;i++){
  let y=-12-i*11.5,w=22-i*.94;
  fill(tower-w*.71,y-14,w*1.42,14,light);for(let j=-3;j<=3;j++)fill(tower+w*.193*j-1.2,y-10,2.3,7,blue);
  shape([[tower-w-5,y-13],[tower-w*.7,y-12],[tower-w*.55,y-15],[tower+w*.55,y-15],[tower+w*.7,y-12],[tower+w+5,y-13],[tower+w*.76,y-9],[tower-w*.76,y-9]],blue);
  mark(tower-w*.72,y-8,tower+w*.72,y-8,shade);
 }
 shape([[tower-14,-161],[tower,-179],[tower+14,-161]],blue);mark(tower,-177,tower,-198,blue,1.5);for(let j=0;j<6;j++)mark(tower-3,-178-2*j,tower+3,-178-2*j,blue);
 for(let i=0;i<36;i++)tree(187+i*23,-6,21+11*cos(i*3)+18*(1+sin(i*.71)),i%3?shade:blue);
 // On the other shore: a town slowly opening out into a lattice.
 for(let j=0;j<15;j++){
  let x=865+j*49,h=39+16*sin(j*8)+j*3;
  fill(x,-h,38,h,light);for(let u=0;u<38;u+=2)mark(x+u,-h,x+u,0,'#acbfca',.5);for(let z=-h+5;z<-6;z+=9)for(let k=0;k<5;k++)fill(x+4+6*k,z,3,5,shade);
  shape([[x-4,-h],[x+19,-h-16],[x+43,-h]],shade);
 }
 for(let x=0;x<18;x++)for(let y=0;y<13;y++){
  const a=1040+x*17,b=-17*y;if(y>4+5*sin(x*.38+.7)+x*.28)continue;
  const k=cos(x*173+y*41);if(k>.52){fill(a,b-17,17,17,k>.92?'#486680':'#adc0c8');for(let d=1;d<17;d+=3)mark(a,b-d,a+d,b-17,'#e4e9e7',.5)}
  else{mark(a,b,a,b-17,blue);mark(a,b,a+17,b,blue);if(k<-.15)mark(a,b,a+17,b-17,shade);if(k<-.8)mark(a,b-17,a+17,b,shade)}
 }
 for(let i=0;i<28;i++){let x=1150+150*sin(i*45),y=-130-78*cos(i*4.48);let z=3+i%8;fill(x,y,z,z,i%2?'#c9d8da':'#87a4b6')}
 let x=1030,y=-94;for(let r of [47,43,15])curve(x,y,r,shade);
 for(let j=0;j<14;j++){let a=2*PI*j/14;mark(x,y,x+47*sin(a),y+47*cos(a));fill(x+47*sin(a)-3,y+47*cos(a),6,6,blue)}
 for(let k of [-1,1])mark(x,y,x+28*k,0,blue,2);
 for(let i=0;i<260;i++){let x=i*7;mark(x,0,x+13,-5+3*sin(i*7),blue);mark(x+6,4+4*sin(i*.4),x+22,4+4*sin(i*.4),'#9aafba',.6)}
 return sheet;
}
function horizon(){
 const opacity=1-ease((p-.28)/.29);if(opacity<=0)return;
 if(!distanceLayer){distanceLayer=makeBanks();const edge=document.createElement('div');edge.className='shoreline';edge.ariaHidden='true';edge.append(distanceLayer);$('#writing').prepend(edge)}
 const u=clamp(clock/14400),scale=Math.max(.60, W/1140),x=W*.5-(735+u*435)*scale,y=H*(.532-(mobile?.044:.028)*opening);
 c.save();c.globalAlpha=opacity;
 const sky=c.createLinearGradient(0,0,0,y);sky.addColorStop(0,paper);sky.addColorStop(.58,'#e1ebeb');sky.addColorStop(1,'#f4f2e9');c.fillStyle=sky;c.fillRect(0,0,W,y);
 // Engraved cloud filaments and a small rising sun.
 const sx=W*(.705-.15*u),sy=y-Math.min(H*.273,scale*234),r=Math.min(W*.074,H*.083);
 dot(sx,sy,r,'#fbf8e9');for(let j=0;j<50;j++){let a=j*PI/25;line([sx+(r+4)*cos(a),sy+(r+4)*sin(a)],[sx+(r+6+(j%3)*2)*cos(a),sy+(r+6+(j%3)*2)*sin(a)],'#7492a25c',.63)}
 for(let j=0;j<7;j++){let a=W*(.1+j*.18-.1*u),b=y-H*(.24+.078*sin(5*j));for(let v=0;v<7;v++){let m=W*(.032+.064*sin((v+.6)*.41));line([a-m+v*2,b+v*2],[a+m,b+v*2],'#7492a23f',.62)}}
 c.globalAlpha=opacity*(.63+.21*opening);c.drawImage(distanceLayer,x,y-scale*390,1800*scale,420*scale);
 c.globalAlpha=opacity;const wash=c.createLinearGradient(0,y,0,H);wash.addColorStop(0,'#95b3c530');wash.addColorStop(1,'#f9f8f400');c.fillStyle=wash;c.fillRect(0,y,W,H-y);c.restore();
}

function sea(){
  horizon();
  const coast=proj(0,-34,4)[1],fall=ease((p-.31)/.42),origin=mix(Math.max(H*.57,Math.min(H*.78,coast)),H*.06,fall);
  c.save();c.lineCap='round';
  for(let n=0;n<14;n++){
   let u=(n*.6180339+.11)%1,base=origin+(.025+.89*n/14)*(H-origin),span=W*(.07+.12*(.5+.5*cos(n*17))),phase=time*.42+n*2.7;
   let x=W*u-span*.5+sin(phase)*W*.012;
   c.beginPath();c.moveTo(x,base);c.bezierCurveTo(x+span*.32,base+sin(phase)*2.8,x+span*.57,base-2.3,x+span,base+sin(phase)*.8);c.lineWidth=n%3?.72:1;c.strokeStyle=n%3?'#42647f67':'#34577392';c.stroke();
   if(n%4===1)line([x+span*.28,base+3],[x+span*.64,base+2.7],'#46658255',.68);
  }
  c.restore();
  for (let j = 0; j < 4; j++) {
    let x = (W * (0.03 + (0.94 * ((j * 137) % 41)) / 41) + time * 6) % W,
      y = H * ((mobile?.235:.09) + (mobile?.062:.16) * (0.5 + 0.5 * sin(j * 39))) + sin(time + j) * 3;
    let h = sin(time * 2.3 + j) * 2;
    line([x - 5, y - h], [x, y + 2]);
    line([x, y + 2], [x + 5, y - h]);
  }
}
function island(cx) {
  let ring = [];
  for (let i = 0; i < 100; i++) {
    let a = (2 * PI * i) / 100,
      r = 1 + 0.037 * sin(7 * a) + 0.021 * cos(27 * a),
      x = cx + 94 * r * cos(a),
      z = 78 * r * sin(a);
    ring.push(proj(x, 0, z));
  }
  for (let i = 0; i < 100; i++) {
    const a = ring[i],
      b = ring[(i + 1) % 100];
    if (b[0] >= a[0] || a[2] > 30) continue;
    let foot = (j) => {
        let t = (2 * PI * j) / 100;
        return proj(cx + 98 * cos(t), -34 + sin(j * 35) * 2, 81 * sin(t));
      },
      q = foot(i),
      r = foot(i + 1);
    poly([a, b, r, q], i % 4 ? "#587084" : "#25445b");
    for (let j = 0; j < 11; j++) {
      let f = j / 11,
        x = mix(a[0], b[0], f),
        y = mix(a[1], b[1], f),
        u = mix(q[0], r[0], f),
        v = mix(q[1], r[1], f);
      let m = [mix(x, u, 0.42) + 4 * sin(i), mix(y, v, 0.42)];
      line([x, y], m, j % 3 ? ink : paper, 0.8);
      line(m, [u, v], j % 2 ? paper : ink, 0.65);
      if (j % 2) line([x, y], [u + 7, v - 8], ink, 0.65);
    }
    for (let j = 0; j < 5; j++) {
      let f = j * 0.17;
      line(
        [mix(a[0], q[0], f), mix(a[1], q[1], f)],
        [mix(b[0], r[0], f + 0.08), mix(b[1], r[1], f + 0.08)],
        ink,
        0.8,
      );
    }
    line([q[0] - 4, q[1] + 2], [r[0] + 4, r[1] + 1], paper, 2);
  }
  poly(ring, paper);
  for(let j=0;j<84;j++){
   const a=j*2.39996,r=.912+.037*sin(6*j),x=cx+94*r*cos(a),z=78*r*sin(a),h=1.5+2.6*(1+cos(j*11.2));
   if(z<-18||Math.abs(x-cx)>83&&Math.abs(z)<16)continue;
   const base=proj(x,0,z);if(base[0]<-30||base[0]>W+30||base[2]>13)continue;
   const A=proj(x-h,0,z),B=proj(x-h*.37,h*.75,z-.8),C=proj(x+h*.27,h*.96,z),E=proj(x+h,0,z+.4),D=proj(x+h*.4,0,z+1.1);
   poly([A,B,C,E,D],paper,'#345570');poly([C,E,D],ink,null);
   for(let i=1;i<=5;i++)line([mix(A[0],D[0],i/6),mix(A[1],D[1],i/6)],[mix(B[0],C[0],i/6),mix(B[1],C[1],i/6)],i%3?'#264763':'#7d92a2',.51);
  }
 for(let n=0;n<72;n++){let angle=n*2.4,dist=67+14*sin(n*5),px=cx+dist*cos(angle),pz=dist*.79*sin(angle);for(let j=0;j<8;j++){let a=proj(px+j*.7,0,pz+sin(j)),b=proj(px+j*.7+1,0,pz-2-j*.2);line(a,b,'#31567199',.65)}}
  for (let j = 0; j < 13; j++) {
    c.beginPath();
    for (let i = 0; i <= 150; i++) {
      let a = (i * PI) / 75,
        r =
          0.97 -
          j * 0.011 +
          0.024 * sin(7 * a + j * 0.12) +
          0.018 * cos(a * 25);
      let q = proj(cx + 94 * r * cos(a), 0, 78 * r * sin(a));
      if (sin(i * 0.25 + j * 0.53) > 0.1) c.lineTo(...q);
      else c.moveTo(...q);
    }
    c.strokeStyle = j < 4 ? ink : pale;
    c.lineWidth = 0.64;
    c.stroke();
  }
  for (let j = 0; j < 900; j++) {
    let a = j * 2.4,
      r = Math.sqrt(j / 970),
      x = cx + r * 91 * cos(a),
      z = r * 76 * sin(a);
    if (j % 4 === 0) {
      let [u, v, k] = proj(x, 0, z);
      for (let d = -1; d <= 1; d++)
        line([u, v], [u + d * k, v - k * (1.4 + sin(j * 17 + d))], pale, 0.6);
    }
    line(
      proj(x, 0, z),
      proj(x + 3, 0, z - 0.3),
      j % 5 ? "#58789985" : pale,
      0.7,
    );
  }
}
function pine(x, z, h) {
  let [a, b, k] = proj(x, 0, z);
  if (k > 22 || a < -130 || a > W + 130) return;
  let l = h * k;
  for (let i = 0; i < 6; i++)
    line(
      [a, b + i * 0.6],
      [a + l * 0.44 + i, b + i * 0.8 - l * 0.05],
      pale,
      0.75,
    );
  line([a, b], [a, b - l], ink, k * 0.75);
  for (let i = 1; i < 46; i++) {
    let y = b - l + (l * i) / 53,
      r = l * (0.018 + i * 0.005) * (0.74 + 0.28 * sin(i * 7 + x) + .15*cos(i*2));
    line([a - r, y + r * 0.45], [a, y], ink, 0.45 + l / 92);
    line([a, y], [a + r, y + r * 0.54], i % 5 ? ink : pale, 0.45 + l / 90);
  }
}
function house(x, z, h) {
  let u = (a, b, d) => proj(x + a, b, z + d);
  for (let j = 0; j < 27; j++)
    line(u(j - 12, 0, 10), u(j + 3, 0, 16), pale, 0.8);
  poly(
    [u(-17, h, -12), u(17, h, -12), u(17, h + 12, 0), u(-17, h + 12, 0)],
    "#617a8a",
  );
  poly([u(-15, 0, 10), u(15, 0, 10), u(15, h, 10), u(-15, h, 10)], paper);
  poly(
    [
      u(-15, 0, 10),
      u(-15, 0, -10),
      u(-15, h, -10),
      u(-15, h + 12, 0),
      u(-15, h, 10),
    ],
    "#cbd1ce",
  );
  for (let i = 1; i < h; i++) line(u(-15, i, 10), u(15, i, 10), pale, 0.6);
  poly([u(-17, h, 12), u(17, h, 12), u(17, h + 12, 0), u(-17, h + 12, 0)], ink);
  for (let i = -16; i < 17; i++) line(u(i, h, 12), u(i, h + 12, 0), paper, 0.6);
  for (let a of [-10, 0, 9])
    poly(
      [u(a, 5, 10), u(a + 4, 5, 10), u(a + 4, 11, 10), u(a, 11, 10)],
      (lamps.push([u(a, 5, 10), u(a + 4, 5, 10), u(a + 4, 11, 10), u(a, 11, 10)]), ink),
    );
  for (let i = 0; i < 10; i++)
    line(
      u(-17, h + i * 1.2, 12 - i * 1.2),
      u(17, h + i * 1.2, 12 - i * 1.2),
      ink,
      0.9,
    );
  for (let i = -10; i < 10; i++)
    line(u(-15, 0, i), u(-15, h + 11 - Math.abs(i), i), ink, 0.75);
  poly([u(-15, 0, -3), u(-15, 10, -3), u(-15, 10, 3), u(-15, 0, 3)], ink);
  for (let a of [-10, 0, 9]) {
    line(u(a + 2, 5, 10), u(a + 2, 11, 10), paper, 0.9);
    line(u(a, 8, 10), u(a + 4, 8, 10), paper, 0.9);
  }
  line(u(-12, h + 11, 0), u(-12, h + 21, 0), ink, 4);
  if (x > 0)
    for (let j = 0; j < 22; j++) {
      let f = ((time * 4 + j) % 22) / 22;
      let [a, b, k] = u(-12 + f * 9 + f * 3 * sin(j), h + 21 + f * 17, 0);
      dot(a, b, k * (0.3 + f), `rgba(48,74,100,${0.3 * (1 - f)})`);
    }
}
function beacon(x, z) {
  let u = (a, h, d = 0) => proj(x + a, h, z + d);
  poly([u(-7, 0), u(-4, 42), u(4, 42), u(7, 0)], paper);
  for (let j = 0; j < 18; j++)
    line(u(j * 0.48 - 7, 0), u(j * 0.28 - 4, 42), ink, j < 9 ? 0.95 : 0.45);
  for (let j = 0; j < 7; j++) line(u(-6, 17 + j), u(6, 17 + j), ink, 1.15);
  for (let j of [0, 12, 28, 37]) line(u(2, j), u(2, j + 3), ink, 2);
  line(u(-7, 42), u(7, 42), ink, 3);
  poly([u(-4, 42), u(-4, 50), u(4, 50), u(4, 42)], paper);
  for (let j = -4; j <= 4; j += 2) line(u(j, 42), u(j, 50));
  poly([u(-6, 50), u(0, 56), u(6, 50)], ink);
  line(u(0, 56), u(0, 61));
  let [a, b, k] = u(0, 46);beam=[a, b, k];
  dot(a, b, k * (1.3 + sin(time * 2) * 0.6), red);
}
function vignette(cx){
 if(!plateArt.naturalWidth)return;
 const dir=Math.sign(cx),[x,y,k]=proj(89*dir,0,7),width=125*k,height=73*k;
 c.save();c.translate(x,y);c.scale(-dir,1);
 c.beginPath();c.moveTo(0,0);
 for(let i=0;i<=83;i++){
   let t=i/83;c.lineTo(-width*t,-height*(.020+.13*Math.sqrt(t)+.042*sin(i*.42)+.015*cos(i*2.6)+.085*sin(i*.13)))
 }
 c.lineTo(-width,height);for(let i=80;i>=0;i--){let t=i/80;c.lineTo(-width*t,height*(.68+.29*t+.023*sin(i*1.98)+.042*cos(i*.24)))}
 c.lineTo(-width*.044,height*.36);c.lineTo(-width*.025,height*.25);c.closePath();c.clip();
 c.drawImage(plateArt,dir<0?0:95,dir<0?652:670,dir<0?430:344,dir<0?185:167,-width,-.32*height,width,height*1.37);
 c.restore();
}
function panes(){
 if(!plateArt.naturalWidth)return;
 let [x,y,k]=proj(-94,0,13);c.save();c.translate(x,y);c.scale(k,k);
 c.beginPath();c.moveTo(-92,1);c.lineTo(-92,-53);c.lineTo(-61,-53);c.lineTo(-61,-60);c.lineTo(-11,-60);c.lineTo(-11,-29);c.lineTo(-1,-29);c.lineTo(-1,1);c.closePath();c.clip();
 c.drawImage(plateArt,0,384,417,272,-94,-60,94,61.5);c.restore();
}
function world() {
  sea();
  if (p < .34 || p > .805) {
    island(-180);
    for (let i = 0; i < 36; i++)
      pine(-211 + 80 * sin(i * 33), -43 + i * 2, 19 + 11 * sin(i * 43));
    for (const [x, z, h] of [
      [-207, -23, 32],
      [-166, -15, 29],
      [-140, -8, 25],
      [-202, 12, 21],
      [-176, 15, 27],
      [-131, 23, 16],
    ])
      house(x, z, h);
    for (let i = 0; i < 15; i++)
      pine(-224 + i * 6, 37 + sin(i) * 9, 13 + sin(i * 5) * 6);
  }
  island(180);
  for (let i = 0; i < 68; i++)
    pine(
      175 + 73 * cos(3.3 + i * 0.045),
      59 * sin(3.3 + i * 0.045),
      12 + 8 * sin(i * 31),
    );
  beacon(155, -47);
  house(209, -37, 17);
  pine(228, -14, 31);grove();
  if(opening>0){c.save();c.globalAlpha=ease(opening*1.3);panes();c.globalAlpha=ease(opening*1.75);vignette(-180);vignette(180);c.restore()}
  const y = (x) => -14 + 14 * (x / 89) ** 2;
  for (let side of [-7, 7])
    for (let i = -90; i < 90; i += 2) {
      let cable = (x) => proj(x, 5 + 24 * (x / 90) ** 2, side),
        q = cable(i);
      if (q[2] > 22 || q[0] < -90 || q[1] > H + 180) continue;
      line(q, cable(i + 2), ink, 1.6);const b=cable(i+2);line([q[0],q[1]+2],[b[0],b[1]+2],ink,.55);if(i%6===0){dot(q[0],q[1],2.2,ink);dot(q[0],q[1],.82,paper)}
      if (i % 6 === 0) line(q, proj(i, y(i) + 11, side), ink, 0.88);
      if(clock<14400 && i>=-80+24*chapterAt() && i<64){
        for(let h of [0,11]) line(proj(i,y(i)+h,side),proj(i+2,y(i+2)+h,side),'#284969a8',.8);
        if(i%6===0)line(proj(i,y(i),side),proj(i,y(i)+11,side),'#284969ab',.94);
      }
      if (Math.abs(i) == 84) line(proj(i, 0, side), proj(i, 31, side), ink, 4);
    }
  for (let i = 0; i < 74; i++) {
    let x = 90 - i * 2.5;
    if(x>=-80&&x<64&&clock<14400&&x>=-80+24*chapterAt()&&opening<=0)continue; c.save();if(x>=-80&&x<64&&x>=-80+24*chapterAt())c.globalAlpha=opening;
    if (proj(x, 0, 0)[0] < -50){c.restore();continue}
    let a = (u, b, z) => proj(x + u, y(x + u) + b, z);
    if (a(0, 0, 0)[2] > 29 || a(0, 0, 0)[1] > H + 250){c.restore();continue}
    poly(
      [a(0, 0, -7), a(2.1, 0, -7), a(2.1, 0, 7), a(0, 0, 7)],
      i % 3 ? "#b4bfc2" : ink,
    );
    for (let s of [-7, 7]) {
      for (let h of [0, 11, 12]) line(a(0, h, s), a(2.6, h, s), ink, 1.25);
      if (i % 3 === 0) line(a(0, 0, s), a(0, 12, s), ink, 1.7);
    }
    for(let j=0;j<4;j++)line(a(.27+j*.42,0,-7),a(.34+j*.42,0,7),j%2?paper:ink,.48);
    line(a(0,-1.2,7),a(2.6,-1.2,7),ink,1.4);line(a(0,-1.2,7),a(2.5,0,7),ink,.79);c.restore();
  }
  if(c===cv.getContext('2d'))current=-1;
  if(clock<16200 && opening<1){c.save();c.globalAlpha=ease((.85-opening)/.83);leavesOnBridge(y);c.restore()}
  if(current<0&&c===cv.getContext('2d'))large.hidden=true;
  if(p>.55){
    c.save();c.globalAlpha=ease((p-.55)/.29)*(route.length?.32:1);
    const trail=t=>proj(104+51*t+8*sin(t*PI*2),.16,-47*t+4*sin(t*3*PI));
    for(let i=0;i<70;i++)line(trail(i/70),trail((i+1)/70),paper,5);
    for(let i=0;i<70;i++){let b=trail(i/70),d=trail((i+1)/70);for(let side of [-1,1])if(i%7)line([b[0]+side*2,b[1]+side],[d[0]+side*2,d[1]+side],'#485f72a8',.73);if(i%3===0)dot(b[0],b[1],.86,'#486577ab')}
    c.restore();
  }
  dusk();
  const foot = [gait(), 0],
    path = [foot, ...route.map(([x, z]) => [174 + x, z])];
  let L = 0,
    next = 2;
  for (let i = 1; i < path.length; i++) {
    let [x, z] = path[i - 1],
      [u, v] = path[i],
      dx = u - x,
      dz = v - z,
      l = hypot(dx, dz);
    if (l < 0.001) continue;
    let A = proj(x, 0.25, z),
      B = proj(u, 0.25, v),
      f = clamp((walk - L) / l),
      tip = proj(x + f * dx, 0.25, z + f * dz);
    if (i === 1 && route.length > 1) {
      for (let j = 2; j < l * f; j += 3) {
        let [m, n] = proj(x + (dx * j) / l, 0, z + (dz * j) / l);
        dot(m, n + sin(j) * 0.8, 0.87, pale);
      }
      L += l;
      next = L + 2;
      continue;
    }
    line(A, B, paper, 5);
    line(A, B, red, 1.3);
    if (f > 0) {
      line(A, tip, "#e0ccb1", 5);
      line(A, tip, red, 2);
    }
    for (; next < L + l; next += 2.5) {
      let d = (next - L) / l,
        g = ease((walk - next) / 14);
      if (g <= 0) continue;
      let s = Math.floor(next / 2.5) % 2 ? 1 : -1,
        r = s * (3 + sin(next));
      let a = x + dx * d,
        b = z + dz * d;
      let [m, n, k] = proj(a - (dz / l) * r, 0, b + (dx / l) * r);
      let h = k * g * (1.8 + cos(next));
      line([m, n], [m + 1, n - h], ink, 0.9);
      line([m, n], [m - 2, n - h * 0.7], ink, 0.65);
      dot(m + 1, n - h, Math.max(0.45, k * 0.65 * g), s > 0 ? red : ink);
      if (Math.floor(next / 2.5) % 9 === 3)
        pine(a - (dz / l) * r * 2.5, b + (dx / l) * r * 2.5, 8 * g);
    }
    L += l;
  }
  length = L;
  let dist = Math.min(walk, L) * ease((p - 0.7) / 0.16),
    x = foot[0],
    z = 0;
  for (let i = 1; i < path.length && dist > 0; i++) {
    let [a, b] = path[i],
      l = hypot(a - x, b - z),
      f = clamp(dist / (l || 1));
    facing = a < x ? -1 : 1;
    x = mix(x, a, f);
    z = mix(z, b, f);
    dist -= l;
  }
  if (!route.length) facing = 1;
  let [a, b, k] = proj(x, Math.min(0, y(x)), z);
  gathering();
  if (k > 20) return;
  c.save();
  c.translate(a, b);
  const scale=k*(.15+(mobile?.14:.11)*opening); c.scale(facing*scale,scale);
  const travelled=gait()+80+Math.min(walk,L),stridePos=(clock%2400)/2400;
  const stepping=clock<14400?ease((stridePos-.63)/.085)*(1-ease((stridePos-.9)/.1)):Math.max(ease((clock-14400)/420)*(1-ease((clock-16800)/400)),L?ease(walk/6)*(1-ease((walk-L+6)/6)):0);
  walker(travelled/10.35,stepping,clock<14400?stridePos:0,threadEye&&[(threadEye[0]-a)/(scale*facing),(threadEye[1]-b)/scale]);
  c.restore();
  if (!route.length && clock===18000) {
    if (c !== cv.getContext("2d")) return;
    c.fillStyle = paper;
    c.fillRect(W / 2 - 109, H - 37, 218, 31);
    c.fillStyle = red;
    c.font = "17px Georgia, serif";
    c.textAlign = "center";
    c.fillText(
      zh ? "画一条路，我跟着你走" : "Draw a path for me to follow",
      W / 2,
      H - 16,
    );
    const ghost = (t) => proj(174 + 24 * sin(t), 0, 9 - 11 * sin(t * 2));
    for (let i = 0; i < 23; i++)
      line(
        ghost(time - i * 0.04),
        ghost(time - i * 0.04 - 0.038),
        `rgba(178,47,22,${0.7 - i * 0.03})`,
        1.8,
      );
    let [u, v] = ghost(time);
    c.beginPath();
    c.arc(u, v, 8 + 3 * sin(time * 4), 0, 2 * PI);
    c.strokeStyle = red;
    c.stroke();
    line([u, v], [u + 4, v - 5], red, 3);
  }
}
function point(e) {
  const v = V.set((e.offsetX / W) * 2 - 1, 1 - ((e.offsetY-offset) / (mobile?viewportH:H)) * 2, 0.4)
      .unproject(cam)
      .sub(cam.position),
    s = -cam.position.y / v.y;
  let x = cam.position.x + s * v.x - 174,
    z = cam.position.z + s * v.z;
  const r = Math.max(1, hypot(x / 64, z / 50));
  return [x / r, z / r];
}
cv.onpointerdown = (e) => {
  if (clock < 18000 || !e.isPrimary) return;
  stop();
  cv.setPointerCapture(e.pointerId);
  drag = true;
  walk = 0;
  route = [point(e)];
  ui();
};
cv.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  let a = point(e),
    b = route.at(-1);
  if (hypot(a[0] - b[0], a[1] - b[1]) > 1.3) {
    route.push(a);
    if (route.length > 196) route = route.filter((_, i) => i % 2 === 0);
  }
};
cv.onlostpointercapture = () => {
  if (drag) {
    drag = false;
    save();
  }
};
function render() {
  camera();
  c.fillStyle = paper;
  c.fillRect(0, 0, W, H);
  c.lineCap = "round";
  world();
}
const plateArt=new Image();plateArt.src='frontispiece.webp';
let prevY=-1;function frame(ms) {
  requestAnimationFrame(frame);
  if (!tracking && ms-last<28 && Math.abs(prevY-scrollY)<.1)return;prevY=scrollY;
  let dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  if(glass.open||$('#top').getBoundingClientRect().bottom<0||document.hidden)return; if($('#top').getBoundingClientRect().top>innerHeight)return;
 readPage();const leadLink=$('.prologue'),introAlpha=ease((opening-.78)/.22);leadLink.style.opacity=introAlpha;leadLink.hidden=introAlpha<.01;leadLink.style.pointerEvents=introAlpha>.55?'auto':'none';if(!mobile)plate.style.setProperty('--introHeight',cv.clientHeight+'px');p=(1-opening)*(clock<14400?.32*clock/14400:.32+.59*(clock-14400)/3600);
  if (!quiet) time += dt;
  for(let i=0;i<3;i++)grown[i]+=((mask>>i&1)-grown[i])*(quiet?1:1-Math.exp(-dt*1.7));
  if (!drag && p >= 0.79) walk += quiet ? 1e5 : dt * Math.max(41, length / 6.4);
  if (!drag) {
    let target = route.length ? ease((walk - length - 12) / 70) : 0;
    settle += (target - settle) * (quiet ? 1 : 1 - Math.exp(-dt * 6));
  }
  if (p < 0.68) {
    walk = 0;
  }
  W = cv.clientWidth;
  H = cv.clientHeight;
  D = Math.min(devicePixelRatio, 2);
  if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) {
    cv.width = W * D;
    cv.height = H * D;
  }
  c.setTransform(D, 0, 0, D, 0, 0);
  if(mobile){
    const total=H;c.fillStyle=paper;c.fillRect(0,0,W,total);H=viewportH;c.save();c.translate(0,offset);render();c.restore();H=total;
  }else render();
}
$("#print").onclick = () => {
  let out = document.createElement("canvas");
  const prev = [W, H, p, walk, settle];
  W = 1200;
  H = 680;
  p = 0.91;
  walk = 1e6;
  settle = 1;
  out.width = W * 2;
  out.height = 1640;
  c = out.getContext("2d");
  c.scale(2, 2);
  render();
  c.fillStyle = paper;
  c.fillRect(0, H, W, 140);
  line([54, H + 25], [1146, H + 25]);
  c.fillStyle = ink;
  c.textAlign = "left";
  c.font = "italic 38px Georgia";
  c.fillText("A little different.", 54, H + 88);
  c.font = "21px Georgia";
  c.textAlign = "right";
  c.fillText(zh?"胡修涵 作":"Created by Hu Xiuhan.", 1146, H + 69);
  if (route.length || mask) {
    c.fillStyle = red;
    c.fillText(zh?"与你合创":"Recreated by you.", 1146, H + 99);
  }
  [W, H, p, walk, settle] = prev;
  camera();
  c = cv.getContext("2d");
  const a = document.createElement("a");
  a.href = out.toDataURL();
  a.download = "my-island.png";
  a.click();
};
ui();

coat.decode().then(() => requestAnimationFrame(frame));

// What the three island buttons add.
const onIsland=()=>ease((p-.62)/.2);
const fx=i=>(c===cv.getContext('2d')?grown[i]:(mask>>i&1))*onIsland();
const trailAt=t=>[104+51*t+8*sin(t*PI*2),-47*t+4*sin(t*3*PI)];
const grovePts=(()=>{const out=[];for(let i=0;i<190;i++){const r=Math.sqrt((i+.5)/190),th=i*2.39996,x=180+80*r*cos(th),z=62*r*sin(th);
 if(r<.5||i%3===0)continue;if(z<-30&&x>132)continue;if(hypot(x-155,z+47)<17||hypot(x-209,z+37)<25||hypot(x-196,z-13)<17)continue;if(x<124&&Math.abs(z)<15)continue;
 let near=false;for(let t=0;t<=1;t+=.04){const q=trailAt(t);if(hypot(x-q[0],z-q[1])<8)near=true}if(near)continue;
 out.push([x,z,12+14*(.5+.5*sin(i*12.9898)),i])}return out.sort((a,b)=>a[1]-b[1])})();
function grove(){const g=fx(1);if(g<.01)return;const n=grovePts.length;
 grovePts.forEach(([x,z,h,i],j)=>{const s=ease(g*1.8-(i/190)*.8);if(s<.02)return;pine(x,z,h*s);
  if(i%3===0){const [a,b,k]=proj(x+3.5,0,z+2.5);for(let m=0;m<3;m++)dot(a+(m-1)*1.5*k,b+sin(i+m)*.7*k,Math.max(.6,.62*k*s),m===1?ink:red)}})}
function dusk(){const list=lamps.splice(0),g=fx(2),top=beam;beam=null;if(g<.01)return;c.save();
 const mid=proj(180,0,0),R=Math.max(W,H)*.78,wash=c.createRadialGradient(mid[0],mid[1]-H*.08,R*.18,mid[0],mid[1]-H*.08,R);wash.addColorStop(0,'rgba(52,80,118,'+(.5*g)+')');wash.addColorStop(.62,'rgba(52,80,118,'+(.42*g)+')');wash.addColorStop(1,'rgba(52,80,118,0)');const off=dusk.off||(dusk.off=document.createElement('canvas'));off.width=Math.ceil(W);off.height=Math.ceil(H);const o=off.getContext('2d'),ow=o.createRadialGradient(mid[0],mid[1]-H*.08,R*.18,mid[0],mid[1]-H*.08,R);ow.addColorStop(0,'rgba(52,80,118,'+(.5*g)+')');ow.addColorStop(.62,'rgba(52,80,118,'+(.42*g)+')');ow.addColorStop(1,'rgba(52,80,118,0)');o.fillStyle=ow;o.fillRect(0,0,W,H);
 const live=c===cv.getContext('2d'),r0=live?cv.getBoundingClientRect():{left:0,right:innerWidth},fl=live&&r0.left>2,fr=live&&r0.right<innerWidth-2;
 if(fl||fr){o.globalCompositeOperation='destination-in';const e=o.createLinearGradient(0,0,W,0);e.addColorStop(0,fl?'#0000':'#000');e.addColorStop(.14,'#000');e.addColorStop(.86,'#000');e.addColorStop(1,fr?'#0000':'#000');o.fillStyle=e;o.fillRect(0,0,W,H)}
 c.globalCompositeOperation='multiply';c.drawImage(off,0,0,W,H);c.globalCompositeOperation='source-over';
 for(let i=0;i<34;i++){const x=(i*197.3)%W,y=H*(.03+.24*((i*.6180339)%1)),tw=.55+.45*sin(time*1.3+i*2.1);dot(x,y,(i%5?.8:1.25),'rgba(250,246,232,'+(.8*g*tw)+')')}
 for(const q of list){const cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2,r=Math.max(5,Math.abs(q[2][1]-q[0][1])*2.4);
  const gr=c.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,'rgba(255,212,135,'+(.5*g)+')');gr.addColorStop(1,'rgba(255,212,135,0)');c.fillStyle=gr;c.fillRect(cx-r,cy-r,2*r,2*r);
  c.globalAlpha=g;poly(q,'#f7d991','#4a3a22');c.globalAlpha=1}
 if(top){const [a,b,k]=top,swing=sin(time*.55),len=Math.min(W*.75,120*k)*(.35+.65*Math.abs(swing)),dir=swing<0?-1:1,spread=(5+9*(1-Math.abs(swing)))*k;
  const gr=c.createLinearGradient(a,b,a+dir*len,b);gr.addColorStop(0,'rgba(255,226,160,'+(.62*g)+')');gr.addColorStop(1,'rgba(255,226,160,0)');
  c.fillStyle=gr;c.beginPath();c.moveTo(a,b);c.lineTo(a+dir*len,b-spread);c.lineTo(a+dir*len,b+spread);c.closePath();c.fill();
  const halo=c.createRadialGradient(a,b,0,a,b,16*k);halo.addColorStop(0,'rgba(255,230,170,'+(.85*g)+')');halo.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=halo;c.fillRect(a-16*k,b-16*k,32*k,32*k)}
 c.restore()}
function table(){const u=(x,y,z)=>proj(x,y,z);for(const [x,z] of [[187,11],[205,11],[187,16],[205,16]])line(u(x,0,z),u(x,5,z),ink,1.2);
 for(const z of [8,19])poly([u(186,3,z-.8),u(206,3,z-.8),u(206,3,z+.8),u(186,3,z+.8)],'#7d93a1');poly([u(185,5,10),u(207,5,10),u(207,5,17),u(185,5,17)],'#d9dedb');for(let x=187;x<206;x+=1.6)line(u(x,5.05,10.4),u(x+.6,5.05,16.6),'#7d93a1',.6);line(u(185,5,17),u(207,5,17),ink,1.4);
 if(fx(2)>.02){const [a,b,k]=u(196,6.4,13.5);const gr=c.createRadialGradient(a,b,0,a,b,9*k);gr.addColorStop(0,'rgba(255,214,140,'+(.7*fx(2))+')');gr.addColorStop(1,'rgba(255,214,140,0)');c.fillStyle=gr;c.fillRect(a-9*k,b-9*k,18*k,18*k);dot(a,b,.9*k,'#f7d991')}}
function person(x,z,i,s){if(s<.02)return;const [a,b,k]=proj(x,0,z);if(k>20)return;c.save();c.globalAlpha=Math.min(1,s*1.5);c.translate(a,b+(1-s)*5*k);c.scale(k,k);
 const body=i%2?ink:'#3f5b72',step=sin(time*2.2+i*1.7)*.45;
 line([-1.3,0],[-.4+step*.3,-7.4],'#1d2b38',1.25);line([1.3,0],[.4-step*.3,-7.4],'#1d2b38',1.25);
 poly([[-2.2,-6.8],[2.2,-6.8],[1.55,-13.6],[-1.55,-13.6]],body,'#0d1d2c');
 line([-1.55,-13],[-3,-8.4+step*.4],body,1.05);
 if(i===1)line([1.55,-13],[3.6+sin(time*4.4)*.8,-17.2],body,1.05);else line([1.55,-13],[3,-8.6-step*.4],body,1.05);
 c.beginPath();c.arc(0,-15.6,1.9,0,2*PI);c.fillStyle=paper;c.fill();c.lineWidth=.6;c.strokeStyle=ink;c.stroke();
 if(fx(2)>.05&&i%2===0){const gr=c.createRadialGradient(3.1,-8,0,3.1,-8,5.5);gr.addColorStop(0,'rgba(255,214,140,'+(.75*fx(2))+')');gr.addColorStop(1,'rgba(255,214,140,0)');c.fillStyle=gr;c.fillRect(-2.4,-13.5,11,11);dot(3.1,-8,.75,'#f7d991')}
 c.restore()}
function gathering(){const g=fx(0);if(g<.01)return;let spots,atTable=route.length<6;
 if(!atTable)spots=[.2,.4,.6,.8].map((f,i)=>{const q=route[Math.floor(f*(route.length-1))];return[174+q[0]+(i%2?3.5:-3.5),q[1]+(i%2?-2.5:2.5),i]});
 else spots=[[189,7,0],[203,6.5,1],[192,21,2],[206,20.5,3],[182,14,4]];
 spots.sort((a,b)=>a[1]-b[1]);const show=([x,z,i])=>person(x,z,i,ease(g*1.9-i*.22));
 spots.filter(q=>!atTable||q[1]<13).forEach(show);if(atTable){c.save();c.globalAlpha=ease(g*2);table();c.restore();spots.filter(q=>q[1]>=13).forEach(show)}}

function xiuhan(c,turn=0,blink=0,gaze=0){
 c.save();c.lineJoin='round';c.lineCap='round';const black='#231f23',skin='#f9dfc4',shade='#d89571',u=turn;
 function shape(d,col,stroke=black,w=.8){let a=new Path2D(d);if(col){c.fillStyle=col;c.fill(a)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(a)}}
 c.scale(.92,1.055);
 shape('M-20 13 Q-18 40 -23 48 Q-9 61 13 55 L16 18Z',skin);shape('M-20 13 Q-18 22 -19 34 Q-8 44 14 48L15 20Z',shade,null);
 let jaw=8+10*u;
 shape(`M-32 -8 C-33 -54 34 -62 42 -23 Q45 -13 41 2 Q40 6 39 10 C36 22 ${jaw+16} 32 ${jaw+7} 37 Q${jaw} 40 ${jaw-7} 37 C-9 32 -22 26 -26 14 Q-31 6 -32 -8Z`,skin,'#503835',.98);
 shape(`M-26 12 C-16 29 ${jaw-8} 35 ${jaw+3} 38 Q${jaw} 39 ${jaw-7} 37 Q-22 28 -26 12`,'#e6ae90',null);
 shape('M-31 6 Q-44 -10 -40 -25 L-43 -21 Q-41 -33 -28 -43 L-34 -40 Q-29 -47 -17 -52 L-15 -56 L-14 -53 Q-7 -60 5 -62 L0 -59 Q12 -63 25 -59 L16 -59 Q34 -55 40 -45 L38 -51 Q48 -39 46 -28 L48 -22 L45 -24 L43 -9 L40 -21 Q39 -28 33 -31 Q37 -26 36 -19 Q32 -28 26 -30 L30 -22 Q24 -31 18 -32 L23 -25 Q15 -33 9 -33 L16 -26 Q6 -33 0 -34 L5 -28 L-8 -35 Q-5 -31 0 -27 Q-10 -31 -15 -36 Q-14 -32 -9 -30 L-17 -33 Q-25 -24 -25 -9 L-26 4Z','#201f20');
 for(let d of ['M-39 -24Q-34 -36 -21 -44L-31 -33L-26 -40Z','M-25 -46Q-11 -58 8 -57L-5 -55L-3 -57Z','M-13 -42L2 -36L-1 -40L17 -34L9 -41L25 -34Q7 -45 -13 -42','M16 -53Q33 -47 39 -32L31 -41L33 -39Z'])shape(d,'#464448',null);
 for(let i=0;i<11;i++)shape(`M${-37+i*.65} ${-15-i*.9}q3 -14 ${12+i} -22`,null,'#89807a55',.38);
 shape('M-25 2 Q-31 -9 -35 -3 C-39 3 -31 17 -24 15',skin);shape('M-33 6Q-34 -5 -28 4L-28 10L-31 8Z',shade,'#975d4a',.58);
 function eye(x,y,k){c.save();c.translate(x,y);c.scale(k,1);shape('M-10 -8 Q-6 -12 9 -9 L10 -7 Q0 -9 -10 -8','#332724',null);c.scale(1,1-.96*blink);shape('M-9 0 Q-1 -7 9 -1 Q6 4 -5 3Z','#fffaf0',null);c.save();c.translate(1.2+1.65*u,.85*gaze);shape('M-4 -2.6 Q-4 4 1 3.6 Q4 3 3.6 -3Z','#634431','#291e1b',.78);shape('M-2 -3Q-2 3 1 2Q4 2 2 -3Z','#17181a',null);shape('M-2 -2h1.8v1.8h-1.8Z','white',null);c.restore();shape('M-10 0 Q-3 -7 9 -1',null,black,1.24);shape('M-8 -3Q-3 -7 5 -4',null,'#a36d50',.42);c.restore()}
 const mat=c.getTransform(),px=Math.hypot(mat.a,mat.b);
 if(px<.54){
  // Preserve the dark pupil and separate brow when the head is only a few pixels wide.
  const r=Math.min(8.7,Math.max(4.7,1.16/px));
  function smallEye(x,k){
   c.save();c.translate(x,-2+gaze*1.4);c.scale(k,1);
   shape('M-10 -10 Q-5 -13 8 -11',null,'#493229',2.45);
   c.scale(1,1-.9*blink);
   shape('M-10 0Q-1 -8 9 -2Q6 6 -7 4Z','#fffcf3',null);
   shape('M-10 0Q-3 -6 8 -2',null,'#221d20',2.4);
   c.beginPath();c.ellipse(1.1,.5,r*.88,r,0,0,Math.PI*2);c.fillStyle='#141820';c.fill();c.restore();
  }
  smallEye(-8+15*u,1);smallEye(24+9*u,.88);
 }else{eye(-7+18*u,-4,1-.08*u);eye(26+10*u,-4,.92-.64*u);}
 c.translate(13*u,0);shape('M12 -1 L10 8 L13 10Z','#da9979',null);shape('M13 2L14 10',null,'#925944',.55);shape('M4 20 Q12 18 20 19',null,'#714937',.86);shape('M9 24 Q12 23 15 24',null,'#dbab96',.85);c.restore()
}

function walker(distance,weight,phase,anchor){
const path=(points,col,w)=>{for(let n=1;n<points.length;n++)line(points[n-1],points[n],col,w)},T=17,K=71,P=(x,y,z)=>[K*x,-K*(y-.115*z)],deck=()=>0,sheet=()=>[0,0,0],cl=clamp,sm=ease,q=(a,b)=>sm((T-a)/(b-a)),j=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),{max,min,abs,sqrt}=Math;
// Feet travel only during swing. Pelvis has a continuous velocity through support changes.
function actor(travel){
 let pulse=(a,b,d,e)=>q(a,b)-q(d,e),bow=pulse(7,8.98,9.2,10.36),sit=pulse(7.35,8.97,9.32,10.42),look=pulse(.38,1.65,2.2,2.91),reach=pulse(2.09,2.96,3.11,4.15),check=pulse(9.97,10.79,10.96,11.46),walk=pulse(11.48,12.41,15.22,16.46);
 const [distance,w,seconds,phase,eyelet]=travel;
 const step=(a,b)=>sm((phase-a)/(b-a)),gesture=(a,b,d,e)=>step(a,b)-step(d,e);
 const take=gesture(.355,.442,.611,.717),press=step(.424,.629),test=gesture(.585,.647,.66,.714),idle=1-w;
 bow=.64*gesture(.407,.616,.639,.758);sit=.54*gesture(.421,.625,.647,.763);look=.75*gesture(.389,.55,.644,.78);check=.34*test;
 let A,B,x=0,beat=distance*PI/.58,twist=w*cos(beat-.29),breath=sin(seconds*2.53)*.009*idle;
 walk=w;
 {
  function planted(offset,rest,z){
   const f=((distance/.58+offset)%2+2)%2,k=cl((f-1.015)/.985),arc=sin(PI*k)**2;
   const toe=sm((f-.79)/.27)*(1-sm(k/.53)),heel=sm((k-.56)/.36)*(1-sm((k-.92)/.08));
   const r=(.42*toe-.175*heel)*w-.14*test*(1-offset),lift=.139*arc*(1.22-.48*k)*w+.048*test*(1-offset);
   return {x:mix(rest,.293-.58*f+1.16*sm(k),w)+.122*test*(1-offset),y:.069+lift+max(.14*sin(r),-.064*sin(r)),z,r,lift}
  }
  A=planted(0,.157,-.062);B=planted(1,-.164,.062)
 }
 let y=.943+deck(x)-.438*sit-.093*check-.019*reach-.014*look+breath-.041*walk*(1+cos(2*beat-.42))*.5-.027*pulse(11.48,11.93,12.06,12.3);
 const lean=.032+.102*look-.081*reach+.87*bow+.086*check+.089*(travel?walk:pulse(11.24,11.94,15.06,16.32))+.021*twist+breath;
 let hip=P(x,y,.028*twist),s=K,rel=([a,b])=>[(a-hip[0])/s,(b-hip[1])/s],rot=([a,b])=>[a*cos(lean)-b*sin(lean),a*sin(lean)+b*cos(lean)];
 function joint(a,b,sign,len){let m=b[0]-a[0],n=b[1]-a[1],d=hypot(m,n),k=sign*sqrt(max(.00005,len*len-d*d/4))/max(.01,d);return[(a[0]+b[0])/2+n*k,(a[1]+b[1])/2-m*k]}
 function fill(d,col,edge='#251f24',w=.008){let p=new Path2D(d);c.fillStyle=col;c.fill(p);if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}}
 function segment(a,b,w,h,col,shade,fold){let d=hypot(a[0]-b[0],a[1]-b[1]);c.save();c.translate(...a);c.rotate(Math.atan2(a[0]-b[0],b[1]-a[1]));c.scale(w,d);h/=w;
 fill(`M-1 0Q-.9 -.16 0 -.15Q1 -.15 1 .04Q1.04 .4 ${h+.09} .72L${h-.08} .83L${h} 1Q0 1.1 ${-h} 1L${-h-.09} .91L${-h} .88Q-1.1 .45 -1 0`,col,null);
 fill(`M-.99 0 Q-.67 .4 ${-h} .8 L.41 .71L${-h} .86L.18 .83L${-h} .95L${-h} 1L${-h-.09} .91L${-h} .88Q-1.12 .42 -.99 0`,shade,null);c.restore();
 let n=[(b[1]-a[1])/d,(a[0]-b[0])/d];for(let e of [-1,1]){let p=u=>j(a,b,u).map((r,i)=>r+n[i]*e*w*mix(1,h,u));path([p(.04),p(.53),p(.96)],'#271e24',.006);if(fold)for(let i=0;i<6;i++)line(p(.66+i*.043),j(p(.58+i*.046),j(a,b,.77),.4),'#351e2277',.003)}}
 c.save();c.translate(...hip);c.scale(s,s);
 function leg(f,near){let ankle=rel(P(f.x,f.y,f.z)),base=[(near?-1:1)*(.034+.042*twist),-.015],knee=j(j(base,ankle,.51),joint(base,ankle,1,.424+.015*f.lift),min(1,.15+.85*max(sit,check,walk,cl(9*f.lift),reach*.35))),color=near?'#384354':'#202d3b';
 if(f.x>0){let v=rel(P(f.x+.034,deck(f.x)+.018,f.z));c.save();c.globalAlpha=.29*cl(1-6*f.lift);c.beginPath();c.ellipse(...v,.125,.014,f.r*.25,0,2*PI);c.fillStyle=ink;c.fill();c.restore()}
 segment(base,knee,.092,.075,color,'#172736',true);segment(knee,ankle,.077,.054,color,'#182536',false);c.save();c.translate(...ankle);c.rotate(f.r);fill('M-.065 -.034Q-.009 -.012 .047 -.028Q.077 .007 .143 .021Q.176 .027 .163 .055Q.137 .068 -.073 .06Z','#1d2530');fill('M-.075 .046Q.091 .053 .165 .039L.164 .056Q.123 .073 -.074 .064Z','#cab99c');for(let i=0;i<3;i++)line([.041+i*.018,-.014+i*.01],[.053+i*.018,-.019+i*.01],'#c5b29b',.005);c.restore()}
 leg(A,false);leg(B,true);
 const pull=q(3.1,4.35),grip=pulse(2.23,3.07,9.12,9.68),swing=(.211*cos(beat-.31)+.019*sin(2*beat))*walk,turn=.044*twist+.051*reach;
 function arm(near){let e=near?1:-1,shoulder=rot([-.008+e*turn,-.514+e*.012*twist]),hand=[.032+e*swing+.043*look, .027-.11*abs(swing)-.062*walk+.009*sin(T*2.8)];
 if(near){let grab=rel(P(...sheet(0,.5)));let aim=j(rot([-.294,-.12]),grab,sm(pull*6));hand=j(hand,aim,grip);hand[0]-=.067*sin(PI*grip);hand[1]+=.072*sin(PI*grip)}else{hand=j(hand,rel(P(...sheet(0,.39))),pulse(3.76,4.58,8.05,8.98));hand=j(hand,[.324,.14],pulse(8.15,8.88,9.5,10.3))}
 const lag=e*sin(beat-.56)*walk,forward=max(0,e*swing);
 hand[0]+=.034*lag+.014*sin(seconds*2.4+e)*idle;hand[1]-=.42*forward+.036*lag;
 if(near)hand=j(hand,[.443+.111*sin(press*PI),-.742+.964*press],take);
 else hand=j(hand,[-.257,-.08],take*.8);
 if(near&&eyelet&&take>.01){let anchor=rel(eyelet);c.save();c.globalAlpha*=take*.82;c.strokeStyle='#812d22';c.lineWidth=.013;c.beginPath();c.moveTo(...anchor);c.quadraticCurveTo((anchor[0]+hand[0])/2,(anchor[1]+hand[1])/2+.094,...hand);c.stroke();c.restore()}
 let elbow=joint(shoulder,hand,-1,.304+.012*lag),wrist=j(elbow,hand,.85),color=near?'#b33722':'#802113';segment(shoulder,elbow,.085,.069,color,'#76231a',true);segment(elbow,wrist,.076,.054,color,'#651d15',true);c.save();c.translate(...wrist);c.rotate(Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0])+.28*lag+.07*idle*sin(seconds*2.53-.55)+(near?.33*take:0));c.translate(.055,0);c.scale(1-.26*take,1+.12*take);fill('M-.065 -.031Q-.026 -.03 .008 -.047Q.038 -.052 .012 -.021Q.081 -.031 .061 .004Q.055 .04 -.016 .033L-.06 .029Z','#efd1af');line([.014,.018],[.045,.009],'#b47f64',.004);c.restore()}
 arm(false);c.save();c.rotate(lean);
 fill('M-.095 -.597 Q.12 -.63 .147 -.49Q.198 -.406 .155 -.23L.167 -.133L.152 -.096L.18 .046Q.04 .084 -.215 .047L-.187 -.085Q-.155 -.33 -.17 -.44Q-.183 -.54 -.095 -.597Z','#b8341c');
 fill('M-.167 -.4L-.018 -.16L-.09 -.163L.12 -.09L-.12 -.129L.081 -.03L-.178 -.065L-.19 .036L-.212 .044Z','#84251a',null);path([[.125,-.47],[.128,-.149],[.146,.045]],'#63201a',.008);
 c.save();c.translate(-.131,-.521);c.rotate(.036*sin(beat*2-.92)*walk-.12*sit);fill('M-.008 .007 Q-.165 -.035 -.207 .11 Q-.247 .226 -.217 .405Q-.16 .481 .014 .431 L.034 .14Z','#48312b');fill('M-.201 .261Q-.154 .23 -.071 .236L-.079 .401Q-.128 .425 -.209 .386Z','#604034');path([[-.193,.29],[-.089,.278],[-.093,.317]],'#c59f71',.006);for(let i=0;i<18;i++)line([-.183,.115+i*.018],[-.11,.076+i*.019],'#211e2066',.003);c.restore();
 path([[-.22,-.448],[-.107,-.552],[.023,-.538],[.057,-.373],[-.129,-.118]],'#342829',.039);path([[-.17,-.5],[-.102,-.556],[.013,-.537],[.055,-.374]],'#a37c5d',.005);
 fill('M-.139 -.435Q-.245 -.491 -.216 -.582Q-.166 -.664 -.069 -.634L.026 -.58Q-.042 -.454 -.139 -.435Z','#8d2117');
 c.translate(.045+.034*bow,-.703);c.rotate(.27*pulse(.2,1.53,2,2.63)+.15*pulse(2.53,3.24,3.7,4.29)-.49*bow+.25*pulse(9.45,10.29,11.13,12.64)-.07*q(15.05,16.7)-.016*twist);
 c.scale(.00294,.00294);xiuhan(c,.03+.58*q(.56,2.45)-.37*reach,max(0,...[1.94,6.36,10.31,16.86].map(t=>1-abs(T-t)/.096)),look+check);c.restore();arm(true);c.restore()
}

actor([distance,weight,time,phase,anchor]);}
