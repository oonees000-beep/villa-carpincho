import {suena,conSonido,ponerSonido,ambiente,cargados} from './sonidos.js';
import {load,Avatar,Motas,View,makeScene,furniture,shot,shotFurn,tex,movil,T} from './escena.js';
import {sala} from './sala.js';
import {BARRIOS,LOTES,CERCOS,FAROLES,LARGO,HONDO,PASO,MX,MZ,cama,entrada,loteEn} from './barrio.js';
import {LIM,wet,deck,zona,ZONAS,PUERTAS,MONEDAS,ARBOLES,cercaDe,piso,destapar,enMapa} from './mundo.js';
const $=i=>document.getElementById(i),K='#3a2219',TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Los carpinchos se animan siempre. Si el sistema pide menos movimiento, solo se calma lo decorativo, y se puede prender en Gestos.
const menos=matchMedia('(prefers-reduced-motion: reduce)');let efec=null;try{efec=localStorage.getItem('villa-carpincho-efectos')}catch(e){}
const calm={get matches(){return efec===null?menos.matches:efec==='0'}},verFx=()=>document.documentElement.classList.toggle('calma',calm.matches);verFx();menos.addEventListener?.('change',verFx);
/* ---------- datos ---------- */
const N1=['Yuyo','Chipá','Camalote','Totora','Irupé','Tereré','Ceibo','Junco','Mburucuyá','Pastito','Laguna','Bizcocho'],N2=['Veloz','Tranqui','Nadador','Mojado','Matero','Valiente','Saltarín','Remolón','Curioso','Risueño'];
const SAY=['¡Hola!','¿Jugamos?','¡Vamos al río!','¡Qué buena ropa!','Sí','No','¡Gracias!','¡Buenísimo!','¿Un mate?','¡Sumate a mi clan!','Jajaja','¡Chau!'];
const EMO=['Saltar','Bailar','Saludar','Siesta','Reír','Aplaudir','Girar','Tomar mate'],DUR=[1.560,5.250,2.600,9,2.600,2.400,1.600,4.800];
const CL=[{n:'Los Camalotes',c:'#4fae4a',d:'Amigos del agua y las plantas'},{n:'Río Bravo',c:'#2f8fdc',d:'Los más rápidos del nado'},{n:'Club de la Siesta',c:'#9a78d8',d:'Todo a su tiempo'},{n:'Mate y Sol',c:'#f08a2c',d:'Siempre hay lugar en la ronda'}];
const SL={cabeza:'Sombreros',cara:'Anteojos',cuello:'Pañuelos',cuerpo:'Ropa',mano:'En la mano'};
const IT={
paja:['cabeza','Sombrero de paja',60],gorra:['cabeza','Gorra roja',50],lana:['cabeza','Gorro de lana',70],flor:['cabeza','Flor de ceibo',40],naranja:['cabeza','Naranja',35],corona:['cabeza','Corona',300],
sol:['cara','Lentes de sol',80],redondos:['cara','Anteojos redondos',60],
pteal:['cuello','Pañuelo turquesa',0],projo:['cuello','Pañuelo rojo',25],pamar:['cuello','Pañuelo amarillo',25],mono:['cuello','Moño',45],flores:['cuello','Collar de flores',65],
rayas:['cuerpo','Remera a rayas',70],poncho:['cuerpo','Poncho',120],campera:['cuerpo','Campera verde',110],salva:['cuerpo','Salvavidas',90],
mate:['mano','Mate',0],globo:['mano','Globo',30],pelota:['mano','Pelota',55],paraguas:['mano','Sombrilla',75]};
const FU={planta:['Planta',30],alfombra:['Alfombra',50],mesa:['Mesita',60],lampara:['Lámpara',55],sillon:['Sillón',90],cama:['Cama',120],tele:['Tele',150],pileta:['Pelopincho',200]};
let S={v:1,t:0,name:[0,0,7],coins:120,own:['pteal','mate'],look:{cuello:'pteal',mano:'mate'},furn:[],cerco:0,casa:null,clan:-1,mis:{d:'',n:0,ok:0},in:0};
const LS='villa-carpincho';
const good=o=>o&&o.v===1&&Array.isArray(o.own)&&Array.isArray(o.furn)&&Array.isArray(o.name);
try{const o=JSON.parse(localStorage.getItem(LS));if(good(o))S={...S,...o}}catch(e){}
// los muebles de la casa vieja pasan al terreno; la planta de regalo no, porque el terreno arranca vacío
const alTerreno=()=>{if(S.furn.length===1&&S.furn[0].x===180&&S.furn[0].y===470)S.furn=[];S.furn=S.furn.filter(f=>f&&Object.hasOwn(FU,f.k)).slice(0,16).map(f=>'y'in f?{k:f.k,x:clamp((f.x-500)/130,-MX,MX),z:clamp((f.y-560)/55,-MZ,MZ)}:{k:f.k,x:clamp(+f.x||0,-MX,MX),z:clamp(+f.z||0,-MZ,MZ)});if(!(S.casa&&S.casa.b>=1&&S.casa.b<=BARRIOS&&LOTES[S.casa.l]))S.casa=null;if(!CERCOS[S.cerco])S.cerco=0};alTerreno();
// llave secreta de tu terreno: queda en este navegador y no se le muestra a nadie
let llave;try{llave=localStorage.getItem('villa-carpincho-llave')}catch(e){}if(!/^[a-f0-9]{32}$/.test(llave||'')){llave=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('villa-carpincho-llave',llave)}catch(e){}}
let store=null,busy=0,again=0,sv;
const push=async()=>{if(!store)return;if(busy){again=1;return}busy=1;try{await store.set(JSON.parse(JSON.stringify(S)))}catch(e){}busy=0;if(again){again=0;push()}};
const save=()=>{S.t=Date.now();try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}clearTimeout(sv);sv=setTimeout(push,900);hud()};
const nameOf=n=>`${N1[n[0]]} ${N2[n[1]]} ${n[2]}`;
const cleanName=n=>Array.isArray(n)?[clamp(n[0]|0,0,N1.length-1),clamp(n[1]|0,0,N2.length-1),clamp(n[2]|0,1,99)]:[0,0,1];
const cleanLook=l=>{const o={};for(const s in SL){const i=l&&l[s];if(typeof i==='string'&&Object.hasOwn(IT,i)&&IT[i][0]===s)o[s]=i}return o};
let tt;const toast=m=>{if(/faltan|llena/.test(m))suena('error');else if(/genial|cobrar|Misión/.test(m))suena('comprar');$('toast').textContent=m;$('toast').className='s';clearTimeout(tt);tt=setTimeout(()=>$('toast').className='',2400)};

/* ---------- pincel 2D (carteles y minijuegos) ---------- */
let g;const cache={};
const ink=(f,l)=>{if(f){g.fillStyle=f;g.fill()}if(l){g.strokeStyle=K;g.lineWidth=l;g.stroke()}};
const P=(d,f,l=4)=>{const p=cache[d]||(cache[d]=new Path2D(d));if(f){g.fillStyle=f;g.fill(p)}if(l){g.strokeStyle=K;g.lineWidth=l;g.stroke(p)}};
const E=(x,y,a,b,f,l=4)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);ink(f,l)};
const R=(x,y,w,h,f,r=0,l=4)=>{g.beginPath();r?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);ink(f,l)};
const at=(x,y,s,f)=>{g.save();g.translate(x,y);g.scale(s,s);f();g.restore()};
const sign=(t,x,y,bg='#fff',fs=22)=>{g.font=`900 ${fs}px Nunito,sans-serif`;const w=g.measureText(t).width+28;R(x-w/2,y+4,w,fs+18,K,12,4);R(x-w/2,y,w,fs+18,bg,12,4);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+fs/2+10)};

const emblem=i=>{E(0,0,42,42,'#fff');if(i===0)P('M0 26Q-34 12-26-22-2-20 0 26 2-20 26-22 34 12 0 26z','#4fae4a');if(i===1)P('M-30 4q10-16 20 0t20 0 20 0M-30 18q10-16 20 0t20 0 20 0M-30-10q10-16 20 0t20 0 20 0',null,5);if(i===2)P('M8-28A28 28 0 1 0 24 16 24 24 0 0 1 8-28z','#9a78d8');if(i===3){E(0,0,15,15,'#ffc93c');P('M0-24v-8M0 24v8M-24 0h-8M24 0h8M-17-17l-5-5M17-17l5-5M-17 17l-5 5M17 17l5 5',null,5)}};
const bird=(x,y,s,c)=>at(x,y,s,()=>{E(0,0,29,23,c);P('M26-6l17 6-17 7z','#f08a2c',3);E(13,-6,4,4,K,0);P('M-22-2q14-6 18 6-10 12-18-6z','rgba(0,0,0,.18)',3)});

/* carpincho en 2D: foto del modelo, con los pies en (x,y) */
const capy=(x,y,s,look,o={})=>{const q=shot(cleanLook(look)),u=s*92,h=3.2*u,w=2.6*u;if(!o.swim)E(x,y-2*s,62*s,11*s,'rgba(0,0,0,.18)',0);const b=o.t&&!calm.matches?Math.sin(o.t*3)*2.500*s:0;g.drawImage(q,x-w/2,y+.12*u-h+b,w,h)};

/* ---------- lugares ---------- b: límites x0,x1,z0,z1 */
const SC={
mundo:{n:'Plaza',ab:1,ex:1,b:LIM,st:[-1.1,3],wet,deck,cerca:cercaDe,ob:[],doors:PUERTAS},
tienda:{n:'Tienda',in:1,b:[-6,6,-2.4,3.6],st:[0,2.2],mx:0,out:[-4.55,-.7],ob:[[4.9,1.6,1.35],[3.900,1.6,1]],doors:[{x:-4.5,z:-2.2,l:[-4.5,3.75,-3.6],h:[-6.2,0,-4.2,-2.6,3.4,-3],t:'Ropa',shop:'cuerpo'},{x:0,z:-2.2,l:[0,5,-3.6],h:[-2.4,0,-4.2,2.4,4.8,-3.4],t:'Sombreros',shop:'cabeza'},{x:4.3,z:-2.2,l:[4.6,2.7,-3.6],h:[2.9,0,-4.2,6.3,2.4,-2.9],t:'Accesorios',shop:'cuello'}]},
club:{n:'Club de clanes',in:1,b:[-6.500,6.500,-2.3,3.6],st:[0,2],mx:0,out:[3.3,-1.2],ob:[[0,-2.2,1.5],[-4.6,-2.9,.9],[4.6,-2.9,.9]],doors:[{x:0,z:-.4,l:[0,1.95,-2.2],h:[-6.2,0,-4.2,6.2,4.7,-3.9],h2:[-1.4,0,-3.5,1.4,1.4,-.9],t:'Elegir clan y misión',clan:1}]}};
for(let n=1;n<=BARRIOS;n++)SC['b'+n]={n:'Barrio '+n,ba:n,ex:1,b:[-LARGO,LARGO,-HONDO,HONDO],st:[2.600,4.200],out:[-10.4,-.4],ob:[...FAROLES.map(([x,z])=>[x,z,.12]),[-.2,7.5,.9]],doors:[]};
const SCN={};
const flagTex=()=>CL.map((c,i)=>tex(340,640,(q)=>{q.fillStyle=c.c;q.fillRect(0,0,340,640);q.fillStyle='rgba(255,255,255,.22)';q.fillRect(22,0,14,640);q.fillRect(304,0,14,640);const o=g;g=q;g.lineJoin=g.lineCap='round';at(170,250,2.300,()=>emblem(i));g=o}));
const scene=id=>SCN[id]||(SCN[id]=makeScene(id,{flag:S.clan<0?'#ffc62e':CL[S.clan].c,flags:id==='club'?flagTex():null}));
let FM=[];
/* barrios: qué hay en cada terreno. Cada uno es [nombre, muebles, cerco] o null si está libre */
const BA={};let censo=null,guarda=false;const miCasa=()=>S.casa,esMia=(b,l)=>!!S.casa&&S.casa.b===b&&S.casa.l===l,misMuebles=()=>S.furn.map(f=>[f.k,r2(f.x),r2(f.z)]);
const casaDe=(b,l)=>esMia(b,l)?[S.name,misMuebles(),S.cerco]:BA[b]&&BA[b][l]||null;
const cartel=(b,l)=>{const c=casaDe(b,l),mia=esMia(b,l),e=entrada(l),q=LOTES[l];return{x:e[0],z:e[1],l:[q[0]+3,.750,q[2]*3.3],t:mia?`${l+1} · Tu casa`:c?`${l+1} · ${nameOf(cleanName(c[0]))}`:`${l+1} · Libre`,bg:mia?'#ffc93c':c?'#fff':'#dcefc6',lote:l}};
const letreros=b=>{const D=LOTES.map((q,l)=>cartel(b,l));LOTES.forEach((q,l)=>{const c=cama(l);D.push({x:c[0],z:c[1],l:[c[0]+1.500,0,c[1]+1.500],t:'Dormir',ver:3.200,cama:l,bg:'#cfeaff'})});D.push({x:0,z:5.900,l:[0,4.200,9.200],h:[-1.800,0,6.700,2.200,2.600,8],t:`Barrio ${b} · Parada`,ver:24,barrios:1,bg:'#fff'});SC['b'+b].doors=D};
const verLote=(b,l)=>{const s=SCN['b'+b];if(!s)return;s.lote(l,casaDe(b,l),esMia(b,l));if(esMia(b,l))FM=s.muebles[l].map((o,i)=>({f:S.furn[i],o}))};
const verBarrio=b=>{letreros(b);for(let l=0;l<LOTES.length;l++)verLote(b,l)};
const paint=()=>{if(SCN.mundo)SCN.mundo.bandera(S.clan<0?'#ffc62e':CL[S.clan].c);if(S.casa)verLote(S.casa.b,S.casa.l)};
const avisaCasa=()=>{if(room&&room.pedir)room.pedir({casa:{f:misMuebles(),c:S.cerco}})};
const enCasa=()=>!!SC[sc].ba&&S.casa&&S.casa.b===SC[sc].ba&&loteEn(me.x,me.z,1.600)===S.casa.l;
const aCasa=()=>{const c=S.casa||{b:1,l:0},e=entrada(c.l);suena('viajar');goTo('b'+c.b,[e[0],e[1]*.9])};

/* ---------- mundo ---------- */
const cv=$('c'),top2=$('c2'),wx=top2.getContext('2d');let view,W=0,H=0,D=1,T0=0,sc='mundo',edit=false,drag=null,snap1=1;
const me={x:-1.1,z:4.3,tx:-1.1,tz:4.3,then:null,sit:0,clan:-1};
const r2=v=>Math.round(v*100)/100;
const mk=(n,look,s,x,z,clan)=>({name:n,look,s,x,z,tx:x,tz:z,clan,wait:rnd(1,5),npc:1,ph:rnd(0,9),sit:0});
const bots=[mk('Yuyo',{cabeza:'paja',mano:'mate',cuello:'projo'},'mundo',-4.6,2.4,3),mk('Totora',{cabeza:'flor',cuerpo:'rayas'},'mundo',1.4,-.5,0),mk('Bizcocho',{cuello:'mono',cara:'redondos'},'mundo',3.6,2.2,2),mk('Pastito',{cuerpo:'poncho',cabeza:'gorra'},'mundo',12,4,1),
mk('Irupé',{cuerpo:'salva',cara:'sol'},'mundo',38,9,1),mk('Mburucuyá',{cuello:'flores',cabeza:'flor'},'mundo',45,24.5,0),mk('Ceibo',{cabeza:'gorra',mano:'pelota'},'mundo',4,34.5,3),mk('Camalote',{mano:'paraguas',cara:'sol'},'mundo',-10,35,1),mk('Bruma',{cabeza:'lana',cuello:'pteal'},'mundo',1,-31,2),mk('Copito',{cabeza:'lana',cuerpo:'campera'},'mundo',-5,-39,2),
mk('Hongo',{cuerpo:'campera',cara:'redondos'},'mundo',-39.4,-22.4,0),mk('Tereré',{mano:'mate',cabeza:'paja'},'mundo',-30,20.5,3),mk('Alfalfa',{cuerpo:'rayas',cuello:'pamar'},'mundo',-44,20.5,3),mk('Adobe',{cuerpo:'poncho',cabeza:'paja'},'mundo',49.5,-25,3),
mk('Doña Chipá',{cabeza:'lana',cuello:'flores'},'tienda',4.6,.1,-1),mk('Junco',{cuerpo:'campera',mano:'mate'},'club',3.200,.2,2)];
for(const b of bots){b.hx=b.x;b.hz=b.z}bots[2].home=1;bots[9].home=1;bots[14].home=1;
const motas=new Motas(),pals=new Map(),sube=[];let room=null,vivo=false,mseq=0,eseq=0;
const TAM=.66; // tamaño de los carpinchos en el mundo
const actors=()=>[me,...bots.filter(b=>b.s===sc),...[...pals.values()].filter(p=>p.s===sc)];
const send=o=>{if(room)room.presence(o).catch(()=>{})};
const sendPos=()=>send({s:sc,x:r2(me.tx),z:r2(me.tz),q:me.sit});
const sendMe=()=>send({n:S.name,l:S.look,c:S.clan});
const hud=()=>{$('where').textContent=SC[sc].ab?zona(me.x,me.z).n:SC[sc].n;$('coins').textContent=S.coins.toLocaleString('es-AR');const n=[...pals.values()].filter(p=>p.s===sc).length;$('on').textContent=n?`${n+1} jugadores acá`:vivo?'En línea':'';$('b-exit').hidden=!SC[sc].out;$('b-furn').hidden=$('b-edit').hidden=!(me.home=enCasa())&&!edit;$('b-exit').textContent=SC[sc].ba?'Plaza':'Salir'};
const setSit=v=>{me.sit=v;$('b-sit').textContent=v?'Pararse':'Sentarse';sendPos()};
const enter=()=>{const s=scene(sc);motas.en(s);for(const a of[me,...bots,...pals.values()])if(a.av){if(a===me||a.s===sc)s.add(a.av.o);else if(a.npc)a.av.o.removeFromParent();else{a.av.drop();a.av=null}}};
const goTo=(id,p)=>{sc=id;const nb=SC[id].ba;if(nb){scene(id);verBarrio(nb);if(room&&room.pedir)room.pedir({v:nb})}ambiente(nb?'parque':null);[me.x,me.z]=p||SC[id].st;if(id==='mundo'){me.x+=rnd(-.8,.8);me.z+=rnd(-.3,.8)}me.tx=me.x;me.tz=me.z;me.then=null;edit=false;$('b-edit').setAttribute('aria-pressed',false);setSit(0);enter();snap1=1;me.zona=null;hud()};
const fit=()=>{W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,movil?1.500:2);top2.width=W*D;top2.height=H*D;view.size(W,H);snap1=1};
const lim=(x,z)=>{const b=SC[sc].b;return[clamp(x,b[0],b[1]),clamp(z,b[2],b[3])]};
const walk=(x,z,then)=>{[me.tx,me.tz]=lim(x,z);me.then=then||null;me.emo=null;if(me.sit)setSit(0);else sendPos()};
const useDoor=d=>{if(d.go){suena('puerta');goTo(d.go,d.out)}else if(d.game)play(d.game);else if(d.shop)shop(d.shop);else if(d.clan)clans();else if(d.barrios)barrios();else if(d.cama!==undefined){me.sit=0;emote(me,3);send({e:[3,++eseq]});suena('sentar')}else if(d.lote!==undefined&&SC[sc].ba&&esMia(SC[sc].ba,d.lote))toast('Estás en tu casa. Tocá Muebles para armarla.')};
let signs=[];
top2.onpointerdown=e=>{const k=view.pick(e.clientX,e.clientY),p=k.ground;top2.focus({preventScroll:true});
 if(edit){if(!p)return;let b=null,bd=1.3;for(const m of FM){const q=Math.min(Math.hypot(m.o.position.x-p.x,m.o.position.z-p.z),Math.hypot(m.o.position.x-p.x-.7,m.o.position.z-p.z-.7));if(q<bd){bd=q;b=m}}if(b){drag={m:b,dx:p.x-b.o.position.x,dz:p.z-b.o.position.z};top2.setPointerCapture(e.pointerId)}return}
 let d=signs.find(q=>Math.abs(e.clientX-q.x)<q.w&&Math.abs(e.clientY-q.y)<24)?.d;if(!d){let bd=1e9;for(const q of SC[sc].doors)for(const h of[q.h,q.h2])if(h){const v=k.box(h);if(v&&v<bd){bd=v;d=q}}if(d&&p&&p.z>-1.700&&p.distanceTo(k.o)<bd)d=null}
 if(d)walk(d.x,d.z,()=>useDoor(d));else if(p){walk(p.x,p.z);guia=e.pointerId;gx0=e.clientX;gy0=e.clientY;try{top2.setPointerCapture(e.pointerId)}catch(x){}}};
let guia=null,gx0=0,gy0=0,gmov=0;
top2.onpointermove=e=>{if(guia===e.pointerId&&(gmov||Math.hypot(e.clientX-gx0,e.clientY-gy0)>12)){gmov=1;gx0=e.clientX;gy0=e.clientY}if(!drag)return;const p=view.pick(e.clientX,e.clientY).ground;if(p){const q=LOTES[S.casa.l],x=clamp(p.x-drag.dx-q[0],-MX,MX),z=clamp(p.z-drag.dz-q[1],-MZ,MZ);drag.m.o.position.set(q[0]+x,0,q[1]+z);drag.m.f.x=x;drag.m.f.z=z}};
top2.onpointerup=top2.onpointercancel=()=>{if(gmov){me.tx=me.x;me.tz=me.z;sendPos()}guia=null;gmov=0;if(drag){drag=null;save();suena('poner');avisaCasa()}};
const keys={};addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')){gameKey(e);return}if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='/'||e.key==='t'||e.key==='T'||(e.key==='Enter'&&e.target.tagName!=='BUTTON')){e.preventDefault();$('ct').focus();return}if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;keys[e.key.toLowerCase()]=1;if(/^Arrow| /.test(e.key))e.preventDefault();if(e.key.toLowerCase()==='c'&&!e.repeat)setSit(me.sit?0:1);
 if(e.key===' '&&!e.repeat){const d=SC[sc].doors.map(d=>[Math.hypot(d.x-me.x,d.z-me.z),d]).sort((a,b)=>a[0]-b[0])[0];if(d&&d[0]<(d[1].cama!==undefined?1.200:d[1].lote!==undefined?0:1.900))useDoor(d[1]);else if(!me.emo&&me.emo!==0){if(me.sit)setSit(0);emote(me,0);send({e:[0,++eseq]});suena('salto')}}});
addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
const step=(a,dt,sp,s)=>{if(a.x===a.tx&&a.z===a.tz){a.walk=false;return true}const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);if(d<.05){a.walk=false;return true}a.v=(a.walk?a.v||0:0);a.v+=((sp*(s.wet&&s.wet(a.x,a.z)?.62:1))-a.v)*Math.min(1,dt*9);const m=Math.min(d,a.v*dt),ox=a.x,oz=a.z;a.x+=dx/d*m;a.z+=dz/d*m;a.dir=Math.atan2(dx,dz);
 for(const[x,z,r]of s.cerca?s.cerca(a.x,a.z):s.ob){const ex=a.x-x,ez=a.z-z,q=Math.hypot(ex,ez),R=r+.35;if(q<R){const t=Math.atan2(ex,ez),side=ex*dz-ez*dx>0?1:-1;a.x=x+Math.sin(t)*R;a.z=z+Math.cos(t)*R;a.x+=Math.cos(t)*side*m*.8;a.z-=Math.sin(t)*side*m*.8;if(Math.hypot(a.tx-x,a.tz-z)<R){a.tx=a.x;a.tz=a.z}}}
 a.stuck=Math.hypot(a.x-ox,a.z-oz)<m*.2?(a.stuck||0)+dt:0;if(a.stuck>.6){a.stuck=0;a.tx=a.x;a.tz=a.z}a.walk=true;return false};
let ks=0;
const tick=dt=>{if(guia!==null&&gmov&&!edit){const p=view.pick(gx0,gy0).ground;if(p){[me.tx,me.tz]=lim(p.x,p.z);me.then=null;if(T0-(me.ls||0)>.15){me.ls=T0;sendPos()}}}
 const s=SC[sc],px=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),pz=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0),kn=Math.hypot(px,pz)||1,kx=(px+pz)/kn*.8,kz=(pz-px)/kn*.8;
 if((kx||kz)&&!edit){[me.tx,me.tz]=lim(me.x+kx*1.100,me.z+kz*1.100);me.then=null;me.emo=null;ks=1;if(me.sit)setSit(0);if(T0-(me.ls||0)>.15){me.ls=T0;sendPos()}}
 else if(ks){ks=0;me.tx=me.x;me.tz=me.z;sendPos()}
 const lejos=Math.hypot(me.tx-me.x,me.tz-me.z);me.run=!!s.ex&&(keys.shift||(!kx&&!kz&&(lejos>7||(me.run&&lejos>1.5))));if(step(me,dt,me.run?8:s.ex?4.600:3.700,s)&&me.then){const f=me.then;me.then=null;f()}
 for(const b of bots){if(b.s===sc&&!b.home&&!b.walk)for(const o of actors())if(o!==b&&!o.walk&&Math.hypot(o.x-b.x,o.z-b.z)<1){const an=Math.atan2(b.x-o.x,b.z-o.z)||1;b.tx=b.x+Math.sin(an)*1.300;b.tz=b.z+Math.cos(an)*1.300;b.sit=0;break}const q=SC[b.s];if(b.s!==sc||(q.ab&&Math.hypot(b.x-me.x,b.z-me.z)>45))continue;if(step(b,dt,1.700,q)&&(b.wait-=dt)<0){b.wait=rnd(3,9);const r=Math.random();if(r<.3)talk(b,Math.random()*SAY.length|0);else if(r<.45)emote(b,Math.random()*3|0);else if(r<.6)b.sit=b.sit?0:1;else if(!b.home){b.sit=0;let x,z,n=0;do{x=clamp(b.hx+rnd(-6,6),q.b[0]+1,q.b[1]-1);z=clamp(b.hz+rnd(-4,4),q.b[2]+.8,q.b[3]-1)}while(q.wet&&q.wet(x,z)&&n++<6);b.tx=x;b.tz=z}}}
 if(!!me.home!==!!enCasa())hud();if(s.ab){const z=zona(me.x,me.z).n;if(z!==me.zona){if(me.zona)toast(z);me.zona=z;ambiente(z==='Playa'?'playa':'parque');hud()}const m=mon();MONEDAS.forEach(([x,z],i)=>{if(Math.hypot(x-me.x,z-me.z)<1.100&&!m.includes(i)){m.push(i);S.coins+=5;save();suena('moneda');sube.push({t:0,x,z,s:'+5'});motas.tira(x,.8,z,'#ffd95a',10,1.500,2,.07);toast(m.length===MONEDAS.length?'¡Encontraste todas las monedas de hoy!':`+5 monedas · ${m.length} de ${MONEDAS.length} escondidas`);if(m.length===MONEDAS.length){S.coins+=100;save();suena('premio')}}})}
 for(const p of pals.values())if(p.s){const s=SC[p.s],l=Math.hypot(p.tx-p.x,p.tz-p.z);if(l>16){p.x=p.tx;p.z=p.tz}p.run=s.ex&&l>5;step(p,dt,!s.ex?3.9:l>5?9:5,s)}};
const talk=(a,i)=>dice(a,SAY[i]);const dice=(a,t)=>{a.msg=t;a.mt=T0+3.500+t.length*.06;a.m0=T0};
const LIMPIO=t=>String(t).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,90);
const callados=new Set();const renglon=(n,t,k,c)=>{const o=$('log'),d=document.createElement('div');if(n){const b=document.createElement(k?'button':'b');b.textContent=n;if(c)b.style.color=c;if(k){b.type='button';b.title='Silenciar';b.onclick=()=>{callados.has(k)?callados.delete(k):callados.add(k);renglon('',callados.has(k)?`Silenciaste a ${n}. Tocá su nombre para escucharlo.`:`Volvés a leer a ${n}.`);$('log').querySelectorAll('div').forEach(e=>{if(e.dataset.k===k)e.classList.toggle('mudo',callados.has(k))})};d.dataset.k=k}d.append(b,' ')}else d.className='av';d.append(t);o.append(d);while(o.children.length>40)o.firstChild.remove();o.scrollTop=o.scrollHeight;d.classList.add('nuevo');setTimeout(()=>d.classList.remove('nuevo'),9000)};const emote=(a,i)=>{a.emo=i;a.et=T0+DUR[i]};
const pill=(t,x,y,fs,bg,dot)=>{g.font=`900 ${fs}px Nunito,sans-serif`;const w=g.measureText(t).width+(dot?30:16);R(x-w/2,y,w,fs+9,bg,8,2);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+(dot?7:0),y+fs/2+5);if(dot)E(x-w/2+12,y+fs/2+4.500,4.500,4.500,dot,1.500);return w};
const draw=dt=>{const s=scene(sc),q=SC[sc];const ed=edit&&S.casa?LOTES[S.casa.l]:null;view.sigue(ed?ed[0]:q.ex?me.x:me.x*.45-.5,ed?ed[1]:q.ex?me.z:me.z*.45-1,snap1?1:Math.min(1,dt*8),!!q.in);if(q.ab){s.pintar(me.x,me.z,snap1);destapar(s,me.x,me.z);const m=mon();s.monedas.forEach((c,i)=>{c.visible=!m.includes(i)&&Math.abs(c.position.x-me.x)<30;if(c.visible){c.rotation.y=T0*2.500;c.position.y=(wet(c.position.x,c.position.z)?.55:.8)+Math.sin(T0*3+i)*.08}});if(!calm.matches)for(const[o,e,v]of s.gira)o.rotation[e]=T0*v}snap1=0;
 me.name=nameOf(S.name);me.look=S.look;me.clan=S.clan;const L=actors().filter(a=>{const dx=a.x-me.x,dz=a.z-me.z,v=a===me||!q.ex||(Math.abs(dx-dz)*.7071<view.alto*W/H/2+1.500&&Math.abs(dx+dz)*.4083<view.alto/2+2.500);if(a.av)a.av.o.visible=v;return v});
 for(const a of L){if(!a.av){a.av=new Avatar(a.npc?['#fff','#ffe9d2','#f3dcc8','#ffeccf'][Math.floor(a.ph)%4]:null);a.av.o.scale.setScalar(TAM);s.add(a.av.o)}if(a.av.lk!==JSON.stringify(a.look)){a.av.lk=JSON.stringify(a.look);a.av.set(a.look)}
  if(a.et&&T0>a.et){a.emo=null;a.et=0}const wet=!!(q.wet&&q.wet(a.x,a.z)),dy=q.deck&&q.deck(a.x,a.z)?.33:q.ba&&a.emo===3&&LOTES.some((l,i)=>{const c=cama(i);return Math.hypot(a.x-c[0],a.z-c[1])<.8})?.2:0;a.y=(a.y||0)+(dy-(a.y||0))*.3;a.av.o.position.set(a.x,a.y,a.z);if(a.walk)a.av.mira(a.dir,Math.min(1,dt*20));else if((a.q=(a.q||0)+dt)>1.200||a.emo!=null||a.sit)a.av.mira(a===me?.785:.785*(1+Math.round(1.200*Math.sin(a.ph||1))),Math.min(1,dt*9));if(a.walk)a.q=0;
  if(a.wet!==undefined&&wet!==a.wet){motas.tira(a.x,.1,a.z,'#c9f2ff',wet?14:8,1.700,3,.07);if(wet)motas.onda(a.x,a.z,1.300);if(a===me)suena(wet?'chapuzon':'sacudir')}
  a.av.pose(T0+(a.ph||0),{dt,walk:a.walk,run:a.run,emo:a.emo,sit:a.sit&&!wet,swim:wet});a.wet=wet;
  const zo=q.ab?zona(a.x,a.z).n:'',su=wet?'agua':dy||q.in||(q.ba&&Math.abs(a.z)<3)?'madera':zo==='Montaña nevada'?'nieve':zo==='Playa'||zo==='Quebrada'?'arena':'pasto';if(a.av.piso){if(a===me)suena('paso',su);if(!calm.matches&&q.ab&&!dy&&(a.run||su==='nieve'||su==='arena'))motas.tira(a.x,.04,a.z,su==='nieve'?'#ffffff':su==='arena'?'#e9c68a':'#d8e8a8',a.run?3:1,.5,.7,.075)}
  if(wet&&!calm.matches&&(a.on=(a.on||0)-dt)<0){a.on=a.walk?.28:1.100;motas.onda(a.x,a.z,a.walk?.8:1);if(a.walk){motas.tira(a.x,.05,a.z,'#d9f7ff',2,.8,1.700,.045);if(a===me)suena('paso','agua')}}
  if(a.emo===0){if(a.av.aire)a.al=1;else if(a.al){a.al=0;if(q.ab&&!wet)motas.tira(a.x,.04,a.z,'#e6dcb8',5,.9,.8,.08);if(a===me)suena('caer')}}else a.al=0}
 motas.anda(dt);
 if(!calm.matches){(s.flow||[]).forEach(w=>{w.userData.flow.offset.x=T0*.025;w.userData.flow.offset.y=Math.sin(T0*.5)*.03});(s.clouds||[]).forEach((c,i)=>{c.position.x+=dt*.12;if(c.position.x>34)c.position.x=-30});(s.birds||[]).forEach((b,i)=>{b.position.y=.7+Math.max(0,Math.sin(T0*3+i*2))*.12})}
 view.draw(s);
 g=wx;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.lineJoin=g.lineCap='round';signs=[];
 const bob=calm.matches?0:Math.sin(T0*2.500)*2;for(const d of q.doors){const[x,y,v]=view.px(...d.l);if(!v)continue;g.font='900 16px Nunito,sans-serif';const w=g.measureText(d.t).width+26,X=clamp(x,w/2+6,W-w/2-6),far=x<-60||x>W+60||y<50||y>H-70||(q.ex&&Math.hypot(d.x-me.x,d.z-me.z)>(d.ver||(q.ba?15:19)))||(edit&&q.ba)||(d.cama!==undefined&&me.emo===3);if(far)continue;R(X-w/2,y-14+bob+3,w,31,K,11,2);R(X-w/2,y-14+bob,w,31,d.bg||(d.game||d.barrios?'#ffc93c':'#fff'),11,2.500);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(d.t,X,y+2+bob);signs.push({d,x:X,y,w:w/2+6})}
 if(me.walk&&!ks){const[x,y]=view.px(me.tx,0,me.tz);E(x,y,13,6,null,2.500)}
 if(edit)for(const m of FM){const[x,y]=view.px(m.o.position.x,0,m.o.position.z);E(x,y,30,11,null,2.500)}
 for(let i=sube.length-1;i>=0;i--){const u=sube[i];u.t+=dt;if(u.t>1.100){sube.splice(i,1);continue}const[x,y]=view.px(u.x,1.200+u.t*1.100,u.z);g.globalAlpha=Math.min(1,(1.100-u.t)*3);txt(u.s,x,y,26,'center');g.globalAlpha=1}
 L.sort((a,b)=>a.x+a.z-b.x-b.z);for(const a of L){const[x,y]=view.px(a.x,a.wet?-.05:a.y,a.z+(a.wet?.2:.1)),n=a.name+(a===me?' (vos)':a.npc?' · vecino':'');pill(n,x,y+5,a===me?12:11,a===me?'#ffc93c':'#fff',a.clan>=0?CL[a.clan].c:null)}
 for(const a of L){const[x,y]=view.px(a.x,TAM*(a.wet?1.7:a.sit?2.4:a.emo===3?1.4:2.950)+a.y,a.z);if(a.msg&&T0<a.mt){g.font='900 15px Nunito,sans-serif';const li=[''];for(const w of a.msg.split(' ')){const u=li[li.length-1];if(u&&g.measureText(u+' '+w).width>190)li.push(w);else li[li.length-1]=u?u+' '+w:w}const m=Math.min(230,Math.max(...li.map(q=>g.measureText(q).width))+24),h=li.length*18+13,X=clamp(x,m/2+5,W-m/2-5),e=T0-a.m0,z=calm.matches?1:e<.22?1-Math.pow(1-e/.22,3)*Math.cos(e*22):a.mt-T0<.15?(a.mt-T0)/.15:1;g.save();g.translate(x,y+4);g.scale(z,z);g.translate(-x,-y-4);R(X-m/2,y-3-h,m,h,a===me?'#fff6d8':'#fff',13,2.500);g.beginPath();g.moveTo(x-6,y-4.500);g.lineTo(x,y+6);g.lineTo(x+7,y-4.500);ink(a===me?'#fff6d8':'#fff',2.500);R(x-5,y-10,11,6,a===me?'#fff6d8':'#fff',0,0);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';li.forEach((q,i)=>g.fillText(q,X,y+7-h+i*18,m-16));g.restore()}
  if(a.emo===3){g.font='400 20px "Lilita One",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle=K;g.fillStyle='#fff';const o=T0*10%20;g.strokeText('Zzz',x+16,y-o);g.fillText('Zzz',x+16,y-o)}}};

/* ---------- paneles ---------- */
const open=(t,f)=>{$('pt').textContent=t;const b=$('pb');b.replaceChildren();f(b);if(!$('pn').open)$('pn').showModal();$('pn').scrollTop=0};
const el=(p,tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;p.append(e);return e};
const btn=(p,txt,f,cls)=>{const b=el(p,'button',txt,cls);b.onclick=f;return b};
$('px').onclick=()=>$('pn').close();
const thumb=(p,f)=>{const c=el(p,'canvas');c.width=280;c.height=240;const o=g;g=c.getContext('2d');g.lineJoin=g.lineCap='round';f();g=o;return c};
const isOn=k=>S.look[IT[k][0]]===k;
const wear=k=>{const s=IT[k][0];if(isOn(k))delete S.look[s];else S.look[s]=k;save();sendMe()};
const pay=n=>{if(S.coins<n){toast(`Te faltan ${n-S.coins} monedas. ¡Buscalas por el mundo!`);return false}S.coins-=n;return true};
const shop=(slot,mine)=>open(mine?'Mi ropa':'Tienda',b=>{const r=el(b,'div',null,'row');for(const s in SL){const x=btn(r,SL[s],()=>shop(s,mine));x.setAttribute('aria-pressed',s===slot)}
 const q=el(b,'div',null,'g'),L=Object.keys(IT).filter(k=>IT[k][0]===slot&&(!mine||S.own.includes(k)));
 if(!L.length)el(b,'p','Todavía no tenés nada acá. Pasá por la tienda de la plaza.');
 for(const k of L){const c=el(q,'div',null,'it'),has=S.own.includes(k);thumb(c,()=>capy(140,226,.9,{[slot]:k}));el(c,'span',IT[k][1]);
 const x=btn(c,has?(isOn(k)?'Sacar':'Usar'):'',()=>{if(!S.own.includes(k)){if(!pay(IT[k][2]))return;S.own.push(k);S.look[slot]=k;save();sendMe();toast('¡Te queda genial!')}else wear(k);shop(slot,mine)},has?'':'go');if(!has){el(x,'i',null,'coin');x.append(String(IT[k][2]))}}});
const muebles=()=>open('Muebles',b=>{const r=el(b,'div',null,'row');r.style.alignItems='center';el(r,'span','Cerco:');CERCOS.forEach((c,i)=>{const x=btn(r,'',()=>{S.cerco=i;save();paint();avisaCasa();muebles()});x.style.background=c;x.style.width='48px';x.ariaLabel='Color de cerco '+(i+1);if(S.cerco===i)x.style.outline='4px solid #14a3a0'});
 const q=el(b,'div',null,'g');for(const k in FU){const c=el(q,'div',null,'it');thumb(c,()=>g.drawImage(shotFurn(k),0,0,280,240));const n=S.furn.filter(f=>f.k===k).length;el(c,'span',FU[k][0]+(n?` · tenés ${n}`:''));
 const x=btn(c,'',()=>{if(S.furn.length>=16){toast('Tu casa está llena');return}if(!pay(FU[k][1]))return;S.furn.push({k,x:rnd(-2.500,2.500),z:rnd(-1.500,1.500)});save();paint();avisaCasa();suena('comprar');toast('Tocá Acomodar para moverlo');muebles()},'go');el(x,'i',null,'coin');x.append(String(FU[k][1]));
 if(n)btn(c,'Guardar uno',()=>{S.furn.splice(S.furn.findIndex(f=>f.k===k),1);S.coins+=FU[k][1];save();paint();avisaCasa();muebles()})}});
const today=()=>new Date().toLocaleDateString('sv');
const mis=()=>{if(S.mis.d!==today())S.mis={d:today(),n:0,ok:0};return S.mis};
const mon=()=>{if(!S.mon||S.mon.d!==today()||!Array.isArray(S.mon.l))S.mon={d:today(),l:[]};return S.mon.l};
const clans=()=>open('Clanes',b=>{if(S.clan>=0){const m=mis(),k=mon().length,c=[...pals.values()].filter(p=>p.clan===S.clan).length;const x=el(b,'div',null,'it');x.style.marginBottom='12px';el(x,'strong',CL[S.clan].n);el(x,'span',c?`${c} de tu clan en línea`:'Nadie más de tu clan en línea ahora');el(x,'span',`Misión de hoy: encontrá 8 monedas escondidas (${Math.min(k,8)} de 8)`);const y=btn(x,m.ok?'Premio cobrado':'Cobrar 80 monedas',()=>{m.ok=1;S.coins+=80;save();toast('¡Misión cumplida!');clans()},'go');y.disabled=m.ok||k<8}
 const q=el(b,'div',null,'g');CL.forEach((c,i)=>{const x=el(q,'div',null,'it');thumb(x,()=>{P('M60 10h160v150l-80 60-80-60z',c.c,6);at(140,95,1.200,()=>emblem(i))});el(x,'strong',c.n);el(x,'span',c.d);const y=btn(x,S.clan===i?'Es tu clan':'Unirme',()=>{S.clan=i;save();paint();sendMe();toast('¡Bienvenido a '+c.n+'!');clans()},'go');y.disabled=S.clan===i})});
let mapaImg=null;const mapaBase=()=>{if(mapaImg)return mapaImg;const c=document.createElement('canvas');c.width=1000;c.height=600;const q=c.getContext('2d');{const[a,b]=enMapa(0,0),[e,f]=enMapa(1,0),[h,i]=enMapa(0,1);q.setTransform(e-a,f-b,h-a,i-b,a,b)}q.beginPath();q.roundRect(-62,-45.500,124,91.500,3);q.lineWidth=4;q.strokeStyle='#3a2219';q.stroke();q.clip();piso(q,-63,-46,63,47,true);const C={pino:'#2f7f4a',nevado:'#8fb9b4',palmera:'#3f9f3c',cardon:'#4a8f3c',arbol:'#3f9434',mata:'#4a9c40',roca:'#a59fb0'};for(const[t,x,z,k]of ARBOLES)if(C[t]){q.fillStyle=C[t];q.beginPath();q.arc(x,z-.5,t==='mata'||t==='roca'?.5:1.050*k,0,7);q.fill()}
 for(const[x,z,a,b,f]of[[-3.6,-3.6,2.2,1.500,'#e2583f'],[-10.4,-3.8,2.2,1.500,'#f0932e'],[3.3,-4.6,1.4,1.4,'#6e66cc'],[9.8,-4.4,1.2,.9,'#2f86b8'],[-46.4,-25.2,2.2,1.500,'#4f8f5a'],[-45,14.8,2.7,1.9,'#d8483f'],[54.6,34.6,1.100,1.100,'#e8485f'],[-14,-40,1.500,1.500,'#eef8fd'],[-14.6,7.6,1.8,1.8,'#e8485f']]){q.fillStyle='#3a2219';q.beginPath();q.roundRect(x-a-.3,z-b-.3,a*2+.6,b*2+.6,.8);q.fill();q.fillStyle=f;q.beginPath();q.roundRect(x-a,z-b,a*2,b*2,.6);q.fill()}return mapaImg=c};
$('b-map').onclick=()=>open('Mapa',b=>{const w=el(b,'canvas');w.width=1000;w.height=600;w.style.cssText='width:100%;border:3px solid var(--k);border-radius:16px;display:block;margin-bottom:12px';w.setAttribute('role','img');w.ariaLabel='Mapa del mundo con tu posición';const o=g;g=w.getContext('2d');g.drawImage(mapaBase(),0,0);g.lineJoin='round';const P=enMapa;
 g.textAlign='center';g.textBaseline='middle';g.font='400 34px "Lilita One",sans-serif';for(const z of ZONAS){if(z.n==='Pradera')continue;const c={Plaza:[4,14],Bosque:[-40,-9],Quebrada:[50,-25],Esteros:[47,8],Playa:[-12,34.500],Campo:[-34,20],'Montaña nevada':[1,-26]}[z.n],[x,y]=P(...c);g.lineWidth=8;g.strokeStyle='#3a2219';g.strokeText(z.n,x,y);g.fillStyle='#fff';g.fillText(z.n,x,y)}
 for(const p of pals.values())if(p.s==='mundo'){const[x,y]=P(p.x,p.z);E(x,y,11,11,'#6fc0ff',4)}const yo=SC[sc].ab?[me.x,me.z]:SC[sc].out,[x,y]=P(...yo);E(x,y,16,16,'#ffc93c',5);g.fillStyle=K;g.font='900 22px Nunito,sans-serif';g.lineWidth=6;g.strokeStyle='#fff';g.strokeText('Vos',x,y-30);g.fillText('Vos',x,y-30);g=o;
 el(b,'p',`Monedas escondidas de hoy: ${mon().length} de ${MONEDAS.length}. Caminá para encontrarlas.`).style.margin='0 0 10px';
 const go=(t,f)=>btn(r1,t,()=>{$('pn').close();f()});el(b,'h2','Viajar').style.margin='0 0 10px';const r1=el(b,'div',null,'row');for(const z of ZONAS)go(z.n,()=>{suena('viajar');goTo('mundo',[z.x,z.z])});for(const k of['tienda','club'])go(SC[k].n,()=>{suena('puerta');goTo(k)}).className='go';go('Mi casa',aCasa).className='go';btn(r1,'Barrios',()=>barrios(),'go')});
const barrios=()=>{if(room&&room.pedir)room.pedir({censo:1});verBarrios()};
const verBarrios=()=>open('Barrios',b=>{const ir=(n,p)=>{$('pn').close();suena('viajar');goTo('b'+n,p)},c=el(b,'div',null,'it');c.style.marginBottom='12px';el(c,'strong',S.casa?`Tu casa: Barrio ${S.casa.b}, terreno ${S.casa.l+1}`:'Todavía no tenés terreno');el(c,'span',S.casa?(guarda?'Tu terreno queda guardado para vos.':'Por ahora se guarda en este dispositivo.'):vivo?'Todos los barrios están llenos.':'Se te asigna solo cuando te conectás.');if(S.casa)btn(c,'Ir a mi casa',()=>{$('pn').close();aCasa()},'go');
 const q=el(b,'div',null,'bs');for(let n=1;n<=BARRIOS;n++){const x=btn(q,'',()=>ir(n),S.casa&&S.casa.b===n?'go':'');el(x,'b','Barrio '+n);el(x,'small',censo?(censo[n-1]>=LOTES.length?'Completo':`${censo[n-1]} de ${LOTES.length} casas`):`${LOTES.length} casas`);x.dataset.son='no'}
 const n=SC[sc].ba;if(n){const V=LOTES.map((_,l)=>l).filter(l=>casaDe(n,l)&&!esMia(n,l));el(b,'h2','Vecinos del barrio '+n).style.margin='14px 0 10px';if(!V.length)el(b,'p','Todavía no se mudó nadie más acá.');const r=el(b,'div',null,'row');for(const l of V){const e=entrada(l);btn(r,`${l+1} · ${nameOf(cleanName(casaDe(n,l)[0]))}`,()=>{$('pn').close();walk(e[0],e[1])})}btn(b,'Volver a la plaza',()=>{$('pn').close();suena('viajar');goTo('mundo',SC[sc].out)},'go').dataset.son='no'}});
$('b-emo').onclick=()=>open('Gestos',b=>{const q=el(b,'div',null,'row');EMO.forEach((s,i)=>{const x=btn(q,s,()=>{me.tx=me.x;me.tz=me.z;me.then=null;if(me.sit)setSit(0);emote(me,i);send({e:[i,++eseq]});$('pn').close();suena(i===0?'salto':'gesto')},'go');x.dataset.son='no'});const f=btn(b,calm.matches?'Prender todos los efectos':'Usar menos efectos',()=>{efec=calm.matches?'1':'0';try{localStorage.setItem('villa-carpincho-efectos',efec)}catch(e){}verFx();$('pn').close()});f.style.marginTop='6px'});
let ultimo=0;$('chat').onsubmit=e=>{e.preventDefault();const t=LIMPIO($('ct').value);if(!t){top2.focus();return}if(Date.now()-ultimo<900){suena('error');return}ultimo=Date.now();$('ct').value='';dice(me,t);renglon(nameOf(S.name),t,null,'#b9720a');send({t:[t,++mseq]});suena('enviar');if(matchMedia('(pointer:coarse)').matches)$('ct').blur()};
$('ct').onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')top2.focus()};$('ct').onkeyup=e=>e.stopPropagation();if(!movil)$('ct').placeholder='Escribí algo… (T o /)';$('ct').onfocus=()=>{for(const k in keys)delete keys[k];$('caja').classList.add('abierta')};$('ct').onblur=()=>$('caja').classList.remove('abierta');
const son=()=>{$('b-son').setAttribute('aria-pressed',conSonido());$('b-son').ariaLabel=conSonido()?'Apagar sonido':'Prender sonido';$('b-son').querySelector('.x').style.display=conSonido()?'none':''};$('b-son').onclick=()=>{ponerSonido(!conSonido());son()};son();
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||b.dataset.son==='no'||b.id==='b-son')return;suena(b.id==='px'||b.id==='gx'?'cerrar':b.id==='b-map'||b.id==='b-emo'||b.id==='b-look'||b.id==='b-furn'?'abrir':b.hasAttribute('aria-pressed')?'tic':'pop')},true);
$('b-exit').onclick=()=>{suena(SC[sc].ba?'viajar':'puerta');goTo('mundo',SC[sc].out);top2.focus()};$('b-look').onclick=()=>shop('cabeza',true);$('b-furn').onclick=muebles;
$('b-sit').dataset.son='no';$('b-sit').onclick=()=>{suena(me.sit?'parar':'sentar');me.tx=me.x;me.tz=me.z;me.then=null;me.emo=null;setSit(me.sit?0:1)};$('b-edit').onclick=()=>{edit=!edit;$('b-edit').setAttribute('aria-pressed',edit);if(edit){me.tx=me.x;me.tz=me.z}hud();toast(edit?'Arrastrá los muebles':'¡Quedó lindo!')};

/* ---------- minijuegos (lienzo 360×480) ---------- */
const gx=$('gc').getContext('2d');let G=null;
const water=t=>{R(0,0,360,480,'#3fa9e0',0,0);g.strokeStyle='#8fdcf8';g.lineWidth=4;for(let i=0;i<12;i++){const y=(i*44+t*90)%520-20,x=(i*97)%320;g.beginPath();g.moveTo(x,y);g.lineTo(x+32,y);g.stroke()}};
const txt=(s,x,y,z=26,al='left')=>{g.font=`400 ${z}px "Lilita One",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.strokeStyle=K;g.lineWidth=6;g.strokeText(s,x,y);g.fillStyle='#fff';g.fillText(s,x,y)};
const GM={
nado:{n:'Carrera de nado',h:'Tocá a la izquierda o a la derecha para cambiar de carril. Juntá monedas y esquivá los troncos.',k:2,
 init:()=>({l:1,x:180,o:[],nx:.6,v:3,pts:0,inv:0}),
 tap(q,x){q.l=clamp(q.l+(x<180?-1:1),0,2)},key(q,d){if(d)q.l=clamp(q.l+d,0,2)},
 up(q,dt,t){q.x+=((q.l*110+70)-q.x)*Math.min(1,dt*12);q.inv-=dt;if((q.nx-=dt)<0){q.nx=Math.max(.42,.95-t*.012);const l=Math.random()*3|0;q.o.push({l,y:-40,c:Math.random()<.45});}
 const sp=170+t*5;for(const o of q.o){o.y+=sp*dt;if(!o.z&&Math.abs(o.y-390)<34&&Math.abs(o.l*110+70-q.x)<48){if(o.c){o.z=1;q.pts++}else if(q.inv<0){q.v--;q.inv=1.200}}}q.o=q.o.filter(o=>o.y<530&&!o.z);return q.v<=0},
 dr(q,t){water(t);for(const o of q.o){const x=o.l*110+70;if(o.c){E(x,o.y,17,17,'#ffc93c');E(x,o.y,9,9,'#ffe08a',2)}else{R(x-46,o.y-15,92,30,'#a4633a',14);E(x+38,o.y,9,13,'#e0a963',3)}}
 if(q.inv<0||t*10%2<1){g.save();g.beginPath();g.rect(0,0,360,408);g.clip();capy(q.x,466,.62,{...S.look,mano:null,cuerpo:null},{t,swim:1});g.restore();E(q.x,408,56,9,'#c9f0ff',3)}txt('Vidas '+q.v,14,26)}},
naranjas:{n:'Lluvia de naranjas',h:'Mové el dedo o el mouse para atrapar naranjas. ¡Cuidado con las piedras! Tenés 30 segundos.',k:1,
 init:()=>({x:180,to:180,o:[],nx:.3,pts:0}),
 mv(q,x){q.to=clamp(x,45,315)},tap(q,x){q.to=clamp(x,45,315)},key(q,d){q.to=clamp(q.to+d*55,45,315)},
 up(q,dt,t){q.x+=(q.to-q.x)*Math.min(1,dt*14);if((q.nx-=dt)<0){q.nx=Math.max(.3,.7-t*.012);q.o.push({x:rnd(30,330),y:-20,b:Math.random()<.24,v:rnd(150,210)+t*4})}for(const o of q.o){o.y+=o.v*dt;if(!o.z&&o.y>296&&o.y<345&&Math.abs(o.x-q.x)<50){o.z=1;q.pts=Math.max(0,q.pts+(o.b?-3:1))}}q.o=q.o.filter(o=>o.y<500&&!o.z);return t>30},
 dr(q,t){R(0,0,360,480,'#a8e6f0',0,0);P('M-10 330Q90 270 190 320T370 300V490H-10z','#4fb98a');R(-10,420,380,80,'#9bdc5c');E(40,-10,90,54,'#5fb336');E(180,-20,100,60,'#5fb336');E(320,-10,90,54,'#5fb336');
 capy(q.x,462,.6,{...S.look,cabeza:null},{t});P(`M-46 0h92l-14 34h-64z`,null,0);at(q.x,308,1,()=>{P('M-46 0h92l-14 32h-64z','#d9a05a');P('M-40 14h80',null,3)});
 for(const o of q.o)if(o.b)P(`M${Math.round(o.x)-16} ${Math.round(o.y)+12}l4-22 18-6 14 14-4 16z`,'#8d99a6');else{E(o.x,o.y,15,15,'#ff9f2e');E(o.x+3,o.y-16,6,3,'#4fae4a',2)}
 txt(Math.max(0,Math.ceil(30-t))+' s',346,28,26,'right')}},
torre:{n:'Torre de pajaritos',h:'Tocá para soltar cada pajarito justo arriba del anterior. Si fallás tres, se termina.',k:3,
 init:()=>({s:[180],f:null,v:3,pts:0,c:0}),
 tap(q){if(!q.f)q.f={x:q.bx,y:70}},key(q,d,e){if(e===' '||e==='Enter')this.tap(q)},
 up(q,dt,t){q.bx=180+Math.sin(t*(1.700+q.pts*.07))*130;q.c+=((Math.max(0,q.s.length-5)*36)-q.c)*Math.min(1,dt*5);if(q.f){q.f.y+=460*dt;const top=q.s[q.s.length-1],ty=300-(q.s.length-1)*36+q.c;if(!q.f.m&&q.f.y>=ty){if(Math.abs(q.f.x-top)<30){q.s.push(q.f.x);q.pts++;q.f=null}else q.f.m=1}if(q.f&&q.f.y>520){q.v--;q.f=null}}return q.v<=0},
 dr(q,t){R(0,0,360,480,'#ffd0b0',0,0);E(290,90,44,44,'#ffe08a');P('M-10 360Q90 300 190 350T370 330V490H-10z','#e0838f');at(0,q.c,1,()=>{R(-10,440,380,90,'#9bdc5c');capy(180,460,.68,{...S.look,cabeza:null},{t})});
 const C=['#ffc93c','#6fc0ff','#ff8f9d','#9bdc5c'];q.s.forEach((x,i)=>i&&bird(x,336-i*36+q.c,.8,C[i%4]));if(q.f)bird(q.f.x,q.f.y,.8,C[q.s.length%4]);else bird(q.bx,70,.8,C[q.s.length%4]);txt('Vidas '+q.v,14,26)}}
};
const play=id=>{const m=GM[id];G={id,m,q:m.init(),t:0,end:0};$('gt').textContent=m.n;$('gp').textContent=m.h;$('gr').hidden=true;if(!$('game').open)$('game').showModal();$('gc').focus()};
const endGame=()=>{G.end=1;suena('fin');const c=G.q.pts*G.m.k;S.coins+=c;mis().n+=c;save();$('gp').textContent=c?`¡Terminó! Hiciste ${G.q.pts} puntos y ganaste ${c} monedas.`:'¡Casi! Probá otra vez.';$('gr').hidden=false};
$('gr').onclick=()=>play(G.id);$('gx').onclick=()=>$('game').close();$('game').onclose=()=>{if(G&&!G.end&&G.q.pts)endGame();G=null;top2.focus()};
const gp=e=>(e.clientX-$('gc').getBoundingClientRect().left)/$('gc').getBoundingClientRect().width*360;
$('gc').onpointerdown=e=>{e.preventDefault();if(G&&!G.end)G.m.tap(G.q,gp(e))};$('gc').onpointermove=e=>{if(G&&!G.end&&G.m.mv)G.m.mv(G.q,gp(e))};
const gameKey=e=>{if(!G||G.end)return;const d=e.key==='ArrowLeft'||e.key==='a'?-1:e.key==='ArrowRight'||e.key==='d'?1:0;if(d||((e.key===' '||e.key==='Enter')&&e.target.tagName!=='BUTTON')){e.preventDefault();if(!e.repeat||G.id==='naranjas')G.m.key(G.q,d,e.key)}};

/* ---------- entrada ---------- */
const pic=()=>{const c=$('ic').getContext('2d');c.clearRect(0,0,380,400);const o=g;g=c;g.lineJoin=g.lineCap='round';capy(190,384,1.480,S.look);g=o;$('nm').textContent=nameOf(S.name)};
$('i-n').onclick=()=>{S.name=[Math.random()*N1.length|0,Math.random()*N2.length|0,1+(Math.random()*99|0)];pic()};
$('i-go').onclick=()=>{S.in=1;save();sendMe();if(room&&room.pedir)room.pedir({d:llave,casa:saludo()});$('intro').close();toast('Tocá el piso para caminar');top2.focus()};
$('intro').oncancel=e=>e.preventDefault();
const saludo=()=>({...(S.casa||{}),f:misMuebles(),c:S.cerco});
/* calidad automática: baja si el equipo no llega y vuelve a subir si le sobra (no insiste si ya se trabó dos veces) */
let last=0,fa=16,fn=0,lvl=0,caidas=0,cuadro=0,resto=0;const loop=n=>{requestAnimationFrame(loop);if(!G&&$('pn').open&&++cuadro%3)return;if(n-last<400&&!G&&!$('pn').open){fa+=(n-last-fa)*.04;if(++fn>90&&fa>27&&lvl<3){lvl++;caidas++;fn=0;fa=20;view.lite(lvl)}else if(fn>900&&fa<18.500&&lvl>0&&caidas<3){lvl--;fn=0;view.lite(lvl)}}const dt=Math.min(.05,(n-last)/1000||0);last=n;T0+=dt;tick(dt);if(!G)draw(dt);if(G){g=gx;g.setTransform(2,0,0,2,0,0);g.lineJoin=g.lineCap='round';if(!G.end){G.t+=dt;const p0=G.q.pts,v0=G.q.v,fin=G.m.up(G.q,dt,G.t);if(G.q.pts>p0)suena('punto');else if(G.q.pts<p0||G.q.v<v0)suena('golpe');if(fin)endGame()}if(G){G.m.dr(G.q,G.t);txt(String(G.q.pts),180,28,32,'center')}}};
const start=async d=>{try{await Promise.all([load(),document.fonts?Promise.race([document.fonts.load('400 20px "Lilita One"'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}):0]);view=new View(cv);if(location.hash==='#medir'){window.medir=view;window.sonidos=cargados}}catch(e){$('load').textContent='No se pudo abrir el mundo 3D en este navegador. Probá recargar o usar otro.';return}
 addEventListener('resize',fit);fit();paint();const id=d&&SC[d.sc]?d.sc:'mundo';goTo(id,d&&Number.isFinite(d.x)&&Number.isFinite(d.z)?[d.x,d.z]:null);draw(.016);$('load').remove();if(!S.in){$('i-n').onclick();$('intro').showModal()}requestAnimationFrame(loop);online()};

/* ---------- guardado y otros jugadores ---------- */
const online=async()=>{const c=window.claude&&window.claude.use?window.claude:null;
 if(c)(async()=>{try{const[db,u]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!u)return;const id=await u.id();if(!id)return;const r=db.doc('data/users/'+id+'/partida'),s=await r.get();if(s.metadata&&s.metadata.fromCache)return;const o=s.exists?s.data():null;if(good(o)&&(o.t||0)>S.t){S={...S,...JSON.parse(JSON.stringify(o))};alTerreno();hud();paint();if(S.in&&$('intro').open)$('intro').close();sendMe()}store=r;if(S.t&&!(o&&o.t>=S.t))push()}catch(e){}})();
 try{room=c?await c.use('room'):sala(()=>S.in?llave:undefined,()=>saludo());if(!room)return;if(room.onEstado)room.onEstado(v=>{vivo=v;hud();if(v&&SC[sc].ba)room.pedir({v:SC[sc].ba})});if(room.onCasas)room.onCasas(casas);sendMe();sendPos();const gone=k=>{const a=pals.get(k);if(a&&a.av)a.av.drop();pals.delete(k)};
 room.onPeers(ch=>{for(const p of ch.left)gone(p.peer);for(const p of[...ch.joined,...ch.updated]){if(p.sameTab||p.kind!=='viewer')continue;const q=p.presence||{};if(!q.n||typeof q.s!=='string'||!Object.hasOwn(SC,q.s)){gone(p.peer);continue}
  let a=pals.get(p.peer);if(!a&&pals.size>=60)continue;const b=SC[q.s].b,x=clamp(+q.x||0,b[0],b[1]),z=clamp(+q.z||0,b[2],b[3]),e=Array.isArray(q.e)?q.e:[0,0];
  if(!a){a={x,z,ms:Array.isArray(q.t)?q.t[1]:0,es:e[1],ph:rnd(0,9)};pals.set(p.peer,a)}if(a.s!==q.s){a.s=q.s;a.x=x;a.z=z;if(a.av){a.av.drop();a.av=null}}
  a.tx=x;a.tz=z;a.sit=q.q?1:0;a.name=nameOf(cleanName(q.n));a.look=cleanLook(q.l);a.clan=Number.isInteger(q.c)&&CL[q.c]?q.c:-1;
  if(Array.isArray(q.t)&&q.t[1]!==a.ms){a.ms=q.t[1];const t=LIMPIO(q.t[0]);if(t&&!callados.has(p.peer)){dice(a,t);if(a.s===sc){renglon(a.name,t,p.peer,a.clan>=0?CL[a.clan].c:'#1a6fb0');suena('mensaje')}}}if(e[1]!==a.es){a.es=e[1];if(EMO[e[0]])emote(a,e[0])}}hud()},()=>{for(const k of[...pals.keys()])gone(k);hud()})}catch(e){}};
const casas=o=>{if(o.t==='n'){if(Array.isArray(o.n)){censo=o.n;if($('pn').open&&$('pt').textContent==='Barrios')verBarrios()}return}
 if(o.t==='mia'){guarda=!!o.g;if(!o.k)return;const[b,l]=o.k,v=S.casa;if(!LOTES[l]||!SC['b'+b])return;if(!v||v.b!==b||v.l!==l){S.casa={b,l};save();if(edit)$('b-edit').click();if(v&&SCN['b'+v.b])verBarrio(v.b);if(SCN['b'+b])verBarrio(b);toast(`Tu casa está en el Barrio ${b}, terreno ${l+1}`)}avisaCasa();hud();return}
 const ok=d=>Array.isArray(d)&&Array.isArray(d[1])?[d[0],d[1].filter(m=>Array.isArray(m)&&Object.hasOwn(FU,m[0])).slice(0,16).map(m=>[m[0],+m[1]||0,+m[2]||0]),d[2]|0]:null;
 if(o.t==='b'&&SC['b'+o.b]){BA[o.b]=Array(LOTES.length).fill(null);for(const[l,...d]of o.l)if(LOTES[l])BA[o.b][l]=ok(d);if(SCN['b'+o.b])verBarrio(o.b)}
 if(o.t==='c1'&&SC['b'+o.b]&&LOTES[o.l]){(BA[o.b]??=Array(LOTES.length).fill(null))[o.l]=ok(o.d);if(!esMia(o.b,o.l)&&SCN['b'+o.b]){verLote(o.b,o.l);SC['b'+o.b].doors[o.l]=cartel(o.b,o.l)}}};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({sc,x:me.x,z:me.z}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
