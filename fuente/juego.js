import {suena,conSonido,ponerSonido,ambiente,cargados} from './sonidos.js';
import {load,Avatar,Motas,View,makeScene,furniture,shot,cuadros,shotFurn,tex,movil,T} from './escena.js';
import {sala} from './sala.js';
import {ROPA,COSAS,GRUPOS} from './objetos.js';
import {ACENTO,BARRIOS,LOTES,CERCOS,FAROLES,LARGO,HONDO,PASO,MX,MZ,cama,entrada,loteEn} from './barrio.js';
import {LIM,wet,deck,zona,ZONAS,PUERTAS,MONEDAS,cercaDe,destapar,MAPA} from './mundo.js';
import {resolver,libre,ruta} from './paso.js';
import * as MJ from './juegos.js';
import {abrirMapa,prepararMapa,refrescaMapa,icono} from './mapa.js';
const $=i=>document.getElementById(i),K='#3a2219',TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Los carpinchos se animan siempre. Si el sistema pide menos movimiento, solo se calma lo decorativo, y se puede prender en Gestos.
const menos=matchMedia('(prefers-reduced-motion: reduce)');let efec=null;try{efec=localStorage.getItem('villa-carpincho-efectos')}catch(e){}
const calm={get matches(){return efec===null?menos.matches:efec==='0'}},verFx=()=>document.documentElement.classList.toggle('calma',calm.matches);verFx();menos.addEventListener?.('change',verFx);
/* ---------- datos ---------- */
const N1=['Yuyo','Chipá','Camalote','Totora','Irupé','Tereré','Ceibo','Junco','Mburucuyá','Pastito','Laguna','Bizcocho'],N2=['Veloz','Tranqui','Nadador','Mojado','Matero','Valiente','Saltarín','Remolón','Curioso','Risueño'];
const SAY=['¡Hola!','¿Jugamos?','¡Vamos al río!','¡Qué buena ropa!','Sí','No','¡Gracias!','¡Buenísimo!','¿Un mate?','Jajaja','¡Chau!'];
const EMO=['Saltar','Bailar','Saludar','Siesta','Reír','Aplaudir','Girar','Tomar mate'],DUR=[1.560,5.250,2.600,9,2.600,2.400,1.600,4.800];
const SL={cabeza:'Sombreros',cara:'Anteojos',cuello:'Pañuelos',cuerpo:'Ropa',mano:'En la mano'};
const IT={
paja:['cabeza','Sombrero de paja',60],gorra:['cabeza','Gorra roja',50],lana:['cabeza','Gorro de lana',70],flor:['cabeza','Flor de ceibo',40],naranja:['cabeza','Naranja',35],corona:['cabeza','Corona',300],
sol:['cara','Lentes de sol',80],redondos:['cara','Anteojos redondos',60],
pteal:['cuello','Pañuelo turquesa',0],projo:['cuello','Pañuelo rojo',25],pamar:['cuello','Pañuelo amarillo',25],mono:['cuello','Moño',45],flores:['cuello','Collar de flores',65],
rayas:['cuerpo','Remera a rayas',70],poncho:['cuerpo','Poncho',120],campera:['cuerpo','Campera verde',110],salva:['cuerpo','Salvavidas',90],
mate:['mano','Mate',0],globo:['mano','Globo',30],pelota:['mano','Pelota',55],paraguas:['mano','Sombrilla',75],...ROPA};
const FU={planta:['Planta',30],alfombra:['Alfombra',50],mesa:['Mesita',60],lampara:['Lámpara',55],sillon:['Sillón',90],cama:['Cama',120],tele:['Tele',150],pileta:['Pelopincho',200],...COSAS};
let S={v:1,t:0,name:[0,0,7],coins:120,own:['pteal','mate'],look:{cuello:'pteal',mano:'mate'},furn:[],nido:null,cerco:0,casa:null,alta:0,apodo:'',cambio:0,in:0};
const LS='villa-carpincho';
const good=o=>o&&o.v===1&&Array.isArray(o.own)&&Array.isArray(o.furn)&&Array.isArray(o.name);
try{const o=JSON.parse(localStorage.getItem(LS));if(good(o))S={...S,...o}}catch(e){}
// los muebles de la casa vieja pasan al terreno; la planta de regalo no, porque el terreno arranca vacío
const MAXM=24,alTerreno=()=>{if(S.furn.length===1&&S.furn[0].x===180&&S.furn[0].y===470)S.furn=[];S.furn=S.furn.filter(f=>f&&Object.hasOwn(FU,f.k)).slice(0,MAXM).map(f=>'y'in f?{k:f.k,x:clamp((f.x-500)/130,-MX,MX),z:clamp((f.y-560)/55,-MZ,MZ)}:{k:f.k,x:clamp(+f.x||0,-MX,MX),z:clamp(+f.z||0,-MZ,MZ)});if(!(S.casa&&S.casa.b>=1&&S.casa.b<=BARRIOS&&LOTES[S.casa.l]))S.casa=null;if(!CERCOS[S.cerco])S.cerco=0;S.nido=S.nido&&Number.isFinite(S.nido.x)&&Number.isFinite(S.nido.z)?{x:clamp(S.nido.x,-MX,MX),z:clamp(S.nido.z,-MZ,MZ)}:null;if(!S.alta)S.alta=Math.floor(Date.now()/864e5);};alTerreno();
// llave secreta de tu terreno: queda en este navegador y no se le muestra a nadie
let llave;try{llave=localStorage.getItem('villa-carpincho-llave')}catch(e){}if(!/^[a-f0-9]{32}$/.test(llave||'')){llave=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('villa-carpincho-llave',llave)}catch(e){}}
let store=null,busy=0,again=0,sv;
const push=async()=>{if(!store)return;if(busy){again=1;return}busy=1;try{await store.set(JSON.parse(JSON.stringify(S)))}catch(e){}busy=0;if(again){again=0;push()}};
const save=()=>{S.t=Date.now();try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}clearTimeout(sv);sv=setTimeout(push,900);hud()};
const nameOf=n=>typeof n==='string'?n:`${N1[n[0]]} ${N2[n[1]]} ${n[2]}`;
const miNombre=()=>S.apodo||S.name,cleanName=n=>typeof n==='string'&&n.trim()?n.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g,'').slice(0,16)||[0,0,1]:Array.isArray(n)?[clamp(n[0]|0,0,N1.length-1),clamp(n[1]|0,0,N2.length-1),clamp(n[2]|0,1,99)]:[0,0,1];
const cleanLook=l=>{const o={};for(const s in SL){const i=l&&l[s];if(typeof i==='string'&&Object.hasOwn(IT,i)&&IT[i][0]===s)o[s]=i}return o};
let tt;const toast=m=>{if(/faltan|llena/.test(m))suena('error');else if(/genial/.test(m))suena('comprar');$('toast').textContent=m;$('toast').className='s';clearTimeout(tt);tt=setTimeout(()=>$('toast').className='',2400)};

/* ---------- pincel 2D (carteles y minijuegos) ---------- */
let g;const cache={};
const ink=(f,l)=>{if(f){g.fillStyle=f;g.fill()}if(l){g.strokeStyle=K;g.lineWidth=l;g.stroke()}};
const P=(d,f,l=4)=>{const p=cache[d]||(cache[d]=new Path2D(d));if(f){g.fillStyle=f;g.fill(p)}if(l){g.strokeStyle=K;g.lineWidth=l;g.stroke(p)}};
const E=(x,y,a,b,f,l=4)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);ink(f,l)};
const R=(x,y,w,h,f,r=0,l=4)=>{g.beginPath();r?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);ink(f,l)};
const at=(x,y,s,f)=>{g.save();g.translate(x,y);g.scale(s,s);f();g.restore()};
const sign=(t,x,y,bg='#fff',fs=22)=>{g.font=`900 ${fs}px Nunito,sans-serif`;const w=g.measureText(t).width+28;R(x-w/2,y+4,w,fs+18,K,12,4);R(x-w/2,y,w,fs+18,bg,12,4);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+fs/2+10)};


/* carpincho en 2D: foto del modelo, con los pies en (x,y) */
const capy=(x,y,s,look,o={})=>{const q=shot(cleanLook(look)),u=s*92,h=3.6*u,w=2.925*u;if(!o.swim)E(x,y-2*s,62*s,11*s,'rgba(0,0,0,.18)',0);const b=o.t&&!calm.matches?Math.sin(o.t*3)*2.500*s:0;g.drawImage(q,x-w/2,y+.14*u-h+b,w,h)};

/* ---------- lugares ---------- b: límites x0,x1,z0,z1 */
const SC={
mundo:{n:'Plaza',ab:1,ex:1,b:LIM,st:[-2,2.2],wet,deck,cerca:cercaDe,ob:[],doors:PUERTAS},
tienda:{n:'Tienda',in:1,b:[-6,6,-2.4,3.6],st:[0,2.2],mx:0,out:[-2.1,-1.6],ob:[[4.9,1.6,1.4,.5]],doors:[{x:-4.5,z:-2.2,l:[-4.5,3.75,-3.6],h:[-6.2,0,-4.2,-2.6,3.4,-3],t:'Ropa',shop:'cuerpo'},{x:0,z:-2.2,l:[0,5,-3.6],h:[-2.4,0,-4.2,2.4,4.8,-3.4],t:'Sombreros',shop:'cabeza'},{x:4.3,z:-2.2,l:[4.6,2.7,-3.6],h:[2.9,0,-4.2,6.3,2.4,-2.9],t:'Accesorios',shop:'cuello'}]}};
for(let n=1;n<=BARRIOS;n++)SC['b'+n]={n:'Barrio '+n,ba:n,ex:1,b:[-LARGO,LARGO,-HONDO,HONDO],st:[2.600,4.200],out:[-7.4,-.2],ob:[...FAROLES.map(([x,z])=>[x,z,.12]),[-.2,7.55,1.25,.35],[-1.7,9.2,.16],[1.7,9.2,.16],[1.75,6.8,.08]],doors:[]};
const SCN={};
const scene=id=>SCN[id]||(SCN[id]=makeScene(id,{flag:'#ffc62e'}));
let FM=[];
/* barrios: qué hay en cada terreno. Cada uno es [nombre, muebles, cerco] o null si está libre */
const BA={};let censo=null,guarda=false;const miCasa=()=>S.casa,esMia=(b,l)=>!!S.casa&&S.casa.b===b&&S.casa.l===l,misMuebles=()=>[...(S.nido?[['nido',r2(S.nido.x),r2(S.nido.z)]]:[]),...S.furn.map(f=>[f.k,r2(f.x),r2(f.z)])];
const casaDe=(b,l)=>esMia(b,l)?[miNombre(),misMuebles(),S.cerco]:BA[b]&&BA[b][l]||null;
const cartel=(b,l)=>{const c=casaDe(b,l),mia=esMia(b,l),e=entrada(l),q=LOTES[l];return{x:e[0],z:e[1],l:[q[0]+3,.750,q[2]*3.3],t:mia?`${l+1} · Tu casa`:c?`${l+1} · ${nameOf(cleanName(c[0]))}`:`${l+1} · Libre`,bg:mia?'#ffc93c':c?'#fff':'#dcefc6',lote:l}};
const letreros=b=>{const D=LOTES.map((q,l)=>cartel(b,l));LOTES.forEach((q,l)=>{const c=cama(l,casaDe(b,l));D.push({x:c[0],z:c[1],l:[c[0]+1.500,0,c[1]+1.500],t:'Dormir',ver:3.200,cama:l,bg:'#cfeaff'})});D.push({x:0,z:5.900,l:[0,4.200,9.200],h:[-1.800,0,6.700,2.200,2.600,8],t:`Barrio ${b} · Parada`,ver:24,barrios:1,bg:'#fff'});SC['b'+b].doors=D};
const verLote=(b,l)=>{const s=SCN['b'+b];if(!s)return;if(view)view.sombra();s.lote(l,casaDe(b,l),esMia(b,l));if(esMia(b,l)){FM=s.muebles[l].map((o,i)=>({f:S.furn[i],o}));const c=cama(l,casaDe(b,l)),q=LOTES[l];FM.push({f:S.nido||{x:c[0]-q[0],z:c[1]-q[1],nueva:1},cama:1,o:{position:{x:c[0],z:c[1],set(x,y,z){this.x=x;this.z=z;s.cama(l,x,z)}}}})}};
const verBarrio=b=>{letreros(b);for(let l=0;l<LOTES.length;l++)verLote(b,l)};
const paint=()=>{if(S.casa)verLote(S.casa.b,S.casa.l)};
const avisaCasa=()=>{if(room&&room.pedir)room.pedir({casa:{f:misMuebles(),c:S.cerco}})};
const enCasa=()=>!!SC[sc].ba&&S.casa&&S.casa.b===SC[sc].ba&&loteEn(me.x,me.z,1.600)===S.casa.l;
const aCasa=()=>{const c=S.casa||{b:1,l:0},e=entrada(c.l);suena('viajar');goTo('b'+c.b,[e[0],e[1]*.9])};

/* ---------- mundo ---------- */
const cv=$('c'),top2=$('c2'),wx=top2.getContext('2d');let view,W=0,H=0,D=1,T0=0,sc='mundo',edit=false,drag=null,snap1=1;
const me={x:-2,z:2.2,tx:-2,tz:2.2,then:null,sit:0};
const r2=v=>Math.round(v*100)/100;
const mk=(n,look,s,x,z,quieto)=>({name:n,look,s,x,z,tx:x,tz:z,home:quieto,wait:rnd(1,5),npc:1,ph:rnd(0,9),sit:0});
const bots=[mk('Yuyo',{cabeza:'paja',mano:'mate',cuello:'projo'},'mundo',-5,3.4),mk('Totora',{cabeza:'flor',cuerpo:'rayas'},'mundo',2.4,2.6),mk('Bizcocho',{cuello:'mono',cara:'redondos'},'mundo',9.6,5.8,1),mk('Pastito',{cuerpo:'poncho',cabeza:'gorra'},'mundo',11.6,-3.9,1),
mk('Irupé',{cuerpo:'salva',cara:'sol'},'mundo',22.8,4),mk('Ceibo',{cabeza:'gorra',mano:'pelota'},'mundo',4.4,20.4),mk('Camalote',{mano:'paraguas',cara:'sol'},'mundo',-7,20.6),mk('Bruma',{cabeza:'lana',cuello:'pteal'},'mundo',.2,-14.4),mk('Copito',{cabeza:'lana',cuerpo:'campera'},'mundo',-4,-21,1),
mk('Hongo',{cuerpo:'campera',cara:'redondos'},'mundo',-22.4,-11.4),mk('Tereré',{mano:'mate',cabeza:'paja'},'mundo',-17,10.6),mk('Adobe',{cuerpo:'poncho',cabeza:'paja'},'mundo',26.6,-12),
mk('Doña Chipá',{cabeza:'lana',cuello:'flores'},'tienda',4.6,.5,1)];
for(const b of bots){b.hx=b.x;b.hz=b.z}
const motas=new Motas(),pals=new Map(),sube=[];let room=null,vivo=false,mseq=0,eseq=0;
const TAM=.66; // tamaño de los carpinchos en el mundo
const actors=()=>[me,...bots.filter(b=>b.s===sc),...[...pals.values()].filter(p=>p.s===sc)];
const send=o=>{if(room)room.presence(o).catch(()=>{})};
const sendPos=()=>send({s:sc,x:r2(me.tx),z:r2(me.tz),q:me.sit});
const sendMe=()=>send({n:S.name,l:S.look,c:-1,i:info()});
const hud=()=>{$('where').textContent=SC[sc].ab?zona(me.x,me.z).n:SC[sc].n;$('coins').textContent=S.coins.toLocaleString('es-AR');const n=[...pals.values()].filter(p=>p.s===sc).length;$('on').textContent=n?`${n+1} jugadores acá`:vivo?'En línea':'';$('b-exit').hidden=!SC[sc].out;$('b-furn').hidden=$('b-edit').hidden=!(me.home=enCasa())&&!edit;$('b-exit').lastChild.textContent=SC[sc].ba?'Plaza':'Salir'};
const setSit=v=>{me.sit=v;$('b-sit').lastChild.textContent=v?'Parar':'Sentar';sendPos()};
const enter=()=>{const s=scene(sc);motas.en(s);for(const a of[me,...bots,...pals.values()])if(a.av){if(a===me||a.s===sc)s.add(a.av.o);else if(a.npc)a.av.o.removeFromParent();else{a.av.drop();a.av=null}}};
const goTo=(id,p,exacto)=>{sc=id;const nb=SC[id].ba;if(nb){scene(id);verBarrio(nb);if(room&&room.pedir)room.pedir({v:nb})}ambiente(nb?'parque':null);[me.x,me.z]=p||SC[id].st;if(id==='mundo'&&!exacto){me.x+=rnd(-.8,.8);me.z+=rnd(-.3,.8)}[me.x,me.z]=resolver(SC[id],me.x,me.z);me.tx=me.x;me.tz=me.z;me.via=null;me.then=null;edit=false;$('b-edit').setAttribute('aria-pressed',false);setSit(0);enter();snap1=1;me.zona=null;hud()};
const fit=()=>{W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,movil?1.500:2);top2.width=W*D;top2.height=H*D;view.size(W,H);snap1=1};
const lim=(x,z)=>{const b=SC[sc].b;return[clamp(x,b[0],b[1]),clamp(z,b[2],b[3])]};
const walk=(x,z,then)=>{const R=ruta(SC[sc],me.x,me.z,...lim(x,z));me.via=R;[me.tx,me.tz]=R.shift();me.fx=R.length?R[R.length-1][0]:me.tx;me.fz=R.length?R[R.length-1][1]:me.tz;me.then=then||null;me.tr=0;me.emo=null;if(me.sit)setSit(0);else sendPos()};
const useDoor=d=>{if(d.go){suena('puerta');goTo(d.go,d.out)}else if(d.game)jugar(d.game);else if(d.shop)shop(d.shop);else if(d.barrios)barrios();else if(d.cama!==undefined){me.sit=0;emote(me,3);send({e:[3,++eseq]});suena('sentar')}else if(d.lote!==undefined&&SC[sc].ba&&esMia(SC[sc].ba,d.lote))toast('Estás en tu casa. Tocá Muebles para armarla.')};
let signs=[];
top2.onpointerdown=e=>{const k=view.pick(e.clientX,e.clientY),p=k.ground;top2.focus({preventScroll:true});
 if(edit){if(!p)return;let b=null,bd=1.3;for(const m of FM){const q=Math.min(Math.hypot(m.o.position.x-p.x,m.o.position.z-p.z),Math.hypot(m.o.position.x-p.x-.7,m.o.position.z-p.z-.7));if(q<bd){bd=q;b=m}}if(b){drag={m:b,dx:p.x-b.o.position.x,dz:p.z-b.o.position.z};top2.setPointerCapture(e.pointerId)}return}
 let d=signs.find(q=>Math.abs(e.clientX-q.x)<q.w&&Math.abs(e.clientY-q.y)<24)?.d;if(!d){let bd=1e9;for(const q of SC[sc].doors)for(const h of[q.h,q.h2])if(h){const v=k.box(h);if(v&&v<bd){bd=v;d=q}}if(d&&p&&p.z>-1.700&&p.distanceTo(k.o)<bd)d=null}
 if(d)walk(d.x,d.z,()=>useDoor(d));else if(ficha1=tocaJugador(e.clientX,e.clientY)){}else if(p){walk(p.x,p.z);guia=e.pointerId;gx0=e.clientX;gy0=e.clientY;try{top2.setPointerCapture(e.pointerId)}catch(x){}}};
let ficha1=null;top2.addEventListener('click',()=>{const f=ficha1;ficha1=null;if(f){suena('abrir');f()}});
let guia=null,gx0=0,gy0=0,gmov=0;
top2.onpointermove=e=>{if(guia===e.pointerId&&(gmov||Math.hypot(e.clientX-gx0,e.clientY-gy0)>12)){gmov=1;gx0=e.clientX;gy0=e.clientY}if(!drag)return;const p=view.pick(e.clientX,e.clientY).ground;if(p){const q=LOTES[S.casa.l],x=clamp(p.x-drag.dx-q[0],-MX,MX),z=clamp(p.z-drag.dz-q[1],-MZ,MZ);drag.m.o.position.set(q[0]+x,0,q[1]+z);drag.m.f.x=x;drag.m.f.z=z;if(drag.m.cama)S.nido={x,z}}};
top2.onpointerup=top2.onpointercancel=()=>{if(gmov){me.via=null;me.tx=me.x;me.tz=me.z;sendPos()}guia=null;gmov=0;if(drag){const eraCama=drag.m.cama;drag=null;save();suena('poner');avisaCasa();view.sombra();if(eraCama&&S.casa){letreros(S.casa.b);paint()}}};
const keys={};addEventListener('keydown',e=>{if(MJ.activo()){MJ.tecla(e,true);return}if(document.querySelector('dialog[open]'))return;if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='/'||e.key==='t'||e.key==='T'||(e.key==='Enter'&&e.target.tagName!=='BUTTON')){e.preventDefault();$('ct').focus();return}if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;keys[e.key.toLowerCase()]=1;if(/^Arrow| /.test(e.key))e.preventDefault();if(!e.repeat){const q=e.key.toLowerCase();if(q==='c')setSit(me.sit?0:1);if(q==='m')$('b-map').click()}
 if(e.key===' '&&!e.repeat){const d=SC[sc].doors.map(d=>[Math.hypot(d.x-me.x,d.z-me.z),d]).sort((a,b)=>a[0]-b[0])[0];if(d&&d[0]<(d[1].cama!==undefined?1.200:d[1].lote!==undefined?0:1.900))useDoor(d[1]);else if(!me.emo&&me.emo!==0){if(me.sit)setSit(0);emote(me,0);send({e:[0,++eseq]});suena('salto')}}});
addEventListener('keyup',e=>{if(MJ.activo())MJ.tecla(e,false);delete keys[e.key.toLowerCase()]});addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
/* un paso hacia el destino: acelera, resbala por los bordes y, si de verdad no puede avanzar, se detiene sin temblar */
const step=(a,dt,sp,s,choca)=>{let dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);if(a.via&&a.via.length&&d<.32){[a.tx,a.tz]=a.via.shift();if(a===me)sendPos();dx=a.tx-a.x;dz=a.tz-a.z;d=Math.hypot(dx,dz)}if(d<.06){a.walk=false;a.v=0;return true}
 a.v=a.v||0;a.v+=((sp*(s.wet&&s.wet(a.x,a.z)?.62:1))-a.v)*Math.min(1,dt*9);const m=Math.min(d,a.v*dt),ox=a.x,oz=a.z;let x=a.x+dx/d*m,z=a.z+dz/d*m;if(choca)[x,z]=resolver(s,x,z);a.x=x;a.z=z;a.dir=Math.atan2(dx,dz);const real=Math.hypot(x-ox,z-oz);a.tr=choca&&real<m*.3&&m>1e-4?(a.tr||0)+dt:0;if(a.tr>.12){a.v=Math.min(a.v,sp*.3);a.walk=false}else a.walk=true;
 if(a.tr>.5&&!a.tecla){a.tr=0;a.tx=a.x;a.tz=a.z;a.via=null;a.walk=false;if(a.then&&Math.hypot(a.fx-a.x,a.fz-a.z)>1.300)a.then=null;return true}return false};
let ks=0;
const tick=dt=>{if(guia!==null&&gmov&&!edit){const p=view.pick(gx0,gy0).ground;if(p){[me.tx,me.tz]=lim(p.x,p.z);me.via=null;me.then=null;if(T0-(me.ls||0)>.15){me.ls=T0;sendPos()}}}
 const s=SC[sc],px=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),pz=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0),kn=Math.hypot(px,pz)||1,kx=(px+pz)/kn*.8,kz=(pz-px)/kn*.8;
 me.tecla=!!((kx||kz)&&!edit)||(guia!==null&&gmov);if((kx||kz)&&!edit){me.via=null;const w=lim(me.x+kx*1.100,me.z+kz*1.100);[me.tx,me.tz]=w;me.then=null;me.emo=null;ks=1;if(me.sit)setSit(0);if(T0-(me.ls||0)>.12){me.ls=T0;const q=resolver(s,me.x+kx*.7,me.z+kz*.7);send({s:sc,x:r2(q[0]),z:r2(q[1]),q:me.sit})}}
 else if(ks){ks=0;me.tx=me.x;me.tz=me.z;sendPos()}
 const lejos=me.via&&me.via.length?9:Math.hypot(me.tx-me.x,me.tz-me.z);me.run=!!s.ex&&(keys.shift||(!kx&&!kz&&(lejos>7||(me.run&&lejos>1.5))));if(step(me,dt,me.run?8:s.ex?4.600:3.700,s,1)&&me.then){const f=me.then;me.then=null;f()}
 for(const b of bots){if(b.s===sc&&!b.home&&!b.walk)for(const o of actors())if(o!==b&&!o.walk&&Math.hypot(o.x-b.x,o.z-b.z)<1){const an=Math.atan2(b.x-o.x,b.z-o.z)||1;b.tx=b.x+Math.sin(an)*1.300;b.tz=b.z+Math.cos(an)*1.300;b.sit=0;break}const q=SC[b.s];if(b.s!==sc||(q.ab&&Math.hypot(b.x-me.x,b.z-me.z)>45))continue;if(step(b,dt,1.700,q,1)&&(b.wait-=dt)<0){b.wait=rnd(3,9);const r=Math.random();if(r<.3)talk(b,Math.random()*SAY.length|0);else if(r<.45)emote(b,Math.random()*3|0);else if(r<.6)b.sit=b.sit?0:1;else if(!b.home){b.sit=0;let x,z,n=0;do{x=clamp(b.hx+rnd(-6,6),q.b[0]+1,q.b[1]-1);z=clamp(b.hz+rnd(-4,4),q.b[2]+.8,q.b[3]-1)}while(((q.wet&&q.wet(x,z))||!libre(q,x,z,.5))&&n++<9);b.tx=x;b.tz=z}}}
 if(!!me.home!==!!enCasa())hud();if(s.ab){const z=zona(me.x,me.z).n;if(z!==me.zona){if(me.zona)toast(z);me.zona=z;ambiente(z==='Playa'?'playa':'parque');hud()}const m=mon();MONEDAS.forEach(([x,z],i)=>{if(Math.hypot(x-me.x,z-me.z)<1.100&&!m.includes(i)){m.push(i);S.coins+=5;save();view.sombra();suena('moneda');sube.push({t:0,x,z,s:'+5'});motas.tira(x,.8,z,'#ffd95a',10,1.500,2,.07);toast(m.length===MONEDAS.length?'¡Encontraste todas las naranjas de hoy!':`+5 naranjas · ${m.length} de ${MONEDAS.length} escondidas`);if(m.length===MONEDAS.length){S.coins+=100;save();suena('premio')}}})}
 for(const p of pals.values())if(p.s){const s=SC[p.s],l=Math.hypot(p.tx-p.x,p.tz-p.z);if(l>16){p.x=p.tx;p.z=p.tz}p.run=s.ex&&l>5;if(l<.05){p.q0=(p.q0||0)+dt;if(p.q0>.2){p.walk=false;p.v=0}}else{p.q0=0;const v=clamp(l*4.500,1.200,s.ex?9:5);p.v=(p.v||0)+(v-(p.v||0))*Math.min(1,dt*7);const m=Math.min(l,p.v*dt);p.dir=Math.atan2(p.tx-p.x,p.tz-p.z);p.x+=(p.tx-p.x)/l*m;p.z+=(p.tz-p.z)/l*m;p.walk=true}}};
const talk=(a,i)=>dice(a,SAY[i]);const dice=(a,t)=>{a.msg=t;a.mt=T0+3.500+t.length*.06;a.m0=T0};
const LIMPIO=t=>String(t).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,90);
const callados=new Set();const renglon=(n,t,k,c)=>{const o=$('log'),d=document.createElement('div');if(n){const b=document.createElement(k?'button':'b');b.textContent=n;if(c)b.style.color=c;if(k){b.type='button';b.title='Silenciar';b.onclick=()=>{callados.has(k)?callados.delete(k):callados.add(k);renglon('',callados.has(k)?`Silenciaste a ${n}. Tocá su nombre para escucharlo.`:`Volvés a leer a ${n}.`);$('log').querySelectorAll('div').forEach(e=>{if(e.dataset.k===k)e.classList.toggle('mudo',callados.has(k))})};d.dataset.k=k}d.append(b,' ')}else d.className='av';d.append(t);o.append(d);while(o.children.length>40)o.firstChild.remove();o.scrollTop=o.scrollHeight;d.classList.add('nuevo');setTimeout(()=>d.classList.remove('nuevo'),9000)};const emote=(a,i)=>{a.emo=i;a.et=T0+DUR[i]};
const pill=(t,x,y,fs,bg,dot)=>{g.font=`900 ${fs}px Nunito,sans-serif`;const w=Math.round(g.measureText(t).width)+(dot?30:16);x=Math.round(x*D)/D;y=Math.round(y*D)/D;R(x-w/2,y,w,fs+9,bg,8,2);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+(dot?7:0),y+fs/2+5);if(dot)E(x-w/2+12,y+fs/2+4.500,4.500,4.500,dot,1.500);return w};
const draw=dt=>{const s=scene(sc),q=SC[sc];const ed=edit&&S.casa?LOTES[S.casa.l]:null;view.sigue(ed?ed[0]:q.ex?me.x:me.x*.45-.5,ed?ed[1]:q.ex?me.z:me.z*.45-1,snap1?1:1-Math.exp(-dt*(ed?6:14)),!!q.in);if(q.ab){s.pintar(me.x,me.z,snap1);destapar(s,me.x,me.z);const m=mon();s.monedas.forEach((c,i)=>{c.visible=!m.includes(i)&&Math.abs(c.position.x-me.x)<30;});if(!calm.matches)for(const[o,e,v]of s.gira)o.rotation[e]=T0*v}snap1=0;
 me.name=nameOf(miNombre());me.look=S.look;const L=actors().filter(a=>{const dx=a.x-me.x,dz=a.z-me.z,v=a===me||!q.ex||(Math.abs(dx-dz)*.7071<view.alto*W/H/2+1.500&&Math.abs(dx+dz)*.4083<view.alto/2+2.500);if(a.av)a.av.o.visible=v;return v});
 for(const a of L){if(!a.av){a.av=new Avatar(a.npc?['#fff','#ffe9d2','#f3dcc8','#ffeccf'][Math.floor(a.ph)%4]:null);a.av.o.scale.setScalar(TAM);s.add(a.av.o)}if(a.av.lk!==JSON.stringify(a.look)){a.av.lk=JSON.stringify(a.look);a.av.set(a.look)}
  if(a.et&&T0>a.et){a.emo=null;a.et=0}const wet=!!(q.wet&&q.wet(a.x,a.z)),dy=q.deck&&q.deck(a.x,a.z)?.33:q.ba&&a.emo===3&&LOTES.some((l,i)=>{const c=cama(i,casaDe(q.ba,i));return Math.hypot(a.x-c[0],a.z-c[1])<.8})?.2:0;a.y=(a.y||0)+(dy-(a.y||0))*.3;a.av.o.position.set(a.x,a.y,a.z);if(a.walk)a.av.mira(a.dir,Math.min(1,dt*20));else if((a.q=(a.q||0)+dt)>1.200||a.emo!=null||a.sit)a.av.mira(a===me?.785:.785*(1+Math.round(1.200*Math.sin(a.ph||1))),Math.min(1,dt*9));if(a.walk)a.q=0;
  if(a.wet!==undefined&&wet!==a.wet){motas.tira(a.x,.1,a.z,'#c9f2ff',wet?14:8,1.700,3,.07);if(wet)motas.onda(a.x,a.z,1.300);if(a===me)suena(wet?'chapuzon':'sacudir')}
  a.av.pose(T0+(a.ph||0),{dt,walk:a.walk,run:a.run,emo:a.emo,sit:a.sit&&!wet,swim:wet});a.wet=wet;
  const zo=q.ab?zona(a.x,a.z).n:'',su=wet?'agua':dy||q.in||(q.ba&&Math.abs(a.z)<3)?'madera':zo==='Montaña nevada'?'nieve':zo==='Playa'||zo==='Quebrada'?'arena':'pasto';if(a.av.piso){if(a===me)suena('paso',su);if(!calm.matches&&q.ab&&!dy&&(a.run||su==='nieve'||su==='arena'))motas.tira(a.x,.04,a.z,su==='nieve'?'#ffffff':su==='arena'?'#e9c68a':'#d8e8a8',a.run?3:1,.5,.7,.075)}
  if(wet&&!calm.matches&&(a.on=(a.on||0)-dt)<0){a.on=a.walk?.28:1.100;motas.onda(a.x,a.z,a.walk?.8:1);if(a.walk){motas.tira(a.x,.05,a.z,'#d9f7ff',2,.8,1.700,.045);if(a===me)suena('paso','agua')}}
  if(a.emo===0){if(a.av.aire)a.al=1;else if(a.al){a.al=0;if(q.ab&&!wet)motas.tira(a.x,.04,a.z,'#e6dcb8',5,.9,.8,.08);if(a===me)suena('caer')}}else a.al=0}
 motas.anda(dt);
 if(!calm.matches){(s.flow||[]).forEach(w=>{w.userData.flow.offset.x=T0*.025;w.userData.flow.offset.y=Math.sin(T0*.5)*.03});(s.clouds||[]).forEach((c,i)=>{c.position.x+=dt*.12;if(c.position.x>34)c.position.x=-30});(s.birds||[]).forEach((b,i)=>{b.position.y=.7+Math.max(0,Math.sin(T0*3+i*2))*.12})}
 view.draw(s);
 g=wx;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.lineJoin=g.lineCap='round';signs=[];
 const bob=calm.matches?0:Math.sin(T0*2.500)*2;for(const d of q.doors){const[x,y,v]=view.px(...d.l);if(!v)continue;g.font='900 16px Nunito,sans-serif';const w=g.measureText(d.t).width+26,X=clamp(x,w/2+6,W-w/2-6),far=x<-60||x>W+60||y<50||y>H-70||(q.ex&&Math.hypot(d.x-me.x,d.z-me.z)>(d.ver||(q.ba?15:19)))||(edit&&q.ba)||(d.cama!==undefined&&me.emo===3);if(far)continue;R(X-w/2,y-14+bob+3,w,31,K,11,2);R(X-w/2,y-14+bob,w,31,d.bg||(d.game?'#ffc93c':'#fff'),11,2.500);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.fillText(d.t,X,y+2+bob);signs.push({d,x:X,y,w:w/2+6})}
 if(me.walk&&!ks&&!gmov){const[x,y]=view.px(me.fx??me.tx,0,me.fz??me.tz);E(x,y,13,6,null,2.500)}
 if(edit)for(const m of FM){const[x,y]=view.px(m.o.position.x,0,m.o.position.z);E(x,y,30,11,null,2.500)}
 for(let i=sube.length-1;i>=0;i--){const u=sube[i];u.t+=dt;if(u.t>1.100){sube.splice(i,1);continue}const[x,y]=view.px(u.x,1.200+u.t*1.100,u.z);g.globalAlpha=Math.min(1,(1.100-u.t)*3);txt(u.s,x,y,26,'center');g.globalAlpha=1}
 L.sort((a,b)=>a.x+a.z-b.x-b.z);for(const a of L){const[x,y]=view.px(a.x,a.wet?-.05:a.y,a.z+(a.wet?.2:.1)),n=a.name+(a===me?' (vos)':a.npc?' · vecino':'');a.pw=pill(n,x,y+5,a===me?12:11,a===me?'#ffc93c':'#fff',amigoDe(a)?'#ff8f9d':null);{const[u,v]=view.px(a.x,TAM*1.400+a.y,a.z);a.px=[u,v,x,y+14,a.pw]}}
 for(const a of L){const[x,y]=view.px(a.x,TAM*(a.wet?1.7:a.sit?2.4:a.emo===3?1.4:2.950)+a.y,a.z);if(a.msg&&T0<a.mt){g.font='900 15px Nunito,sans-serif';const li=[''];for(const w of a.msg.split(' ')){const u=li[li.length-1];if(u&&g.measureText(u+' '+w).width>190)li.push(w);else li[li.length-1]=u?u+' '+w:w}const m=Math.min(230,Math.max(...li.map(q=>g.measureText(q).width))+24),h=li.length*18+13,X=clamp(x,m/2+5,W-m/2-5),e=T0-a.m0,z=calm.matches?1:e<.22?1-Math.pow(1-e/.22,3)*Math.cos(e*22):a.mt-T0<.15?(a.mt-T0)/.15:1;g.save();g.translate(x,y+4);g.scale(z,z);g.translate(-x,-y-4);R(X-m/2,y-3-h,m,h,a===me?'#fff6d8':'#fff',13,2.500);g.beginPath();g.moveTo(x-6,y-4.500);g.lineTo(x,y+6);g.lineTo(x+7,y-4.500);ink(a===me?'#fff6d8':'#fff',2.500);R(x-5,y-10,11,6,a===me?'#fff6d8':'#fff',0,0);g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';li.forEach((q,i)=>g.fillText(q,X,y+7-h+i*18,m-16));g.restore()}
  if(a.emo===3){g.font='400 20px "Lilita One",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle=K;g.fillStyle='#fff';const o=T0*10%20;g.strokeText('Zzz',x+16,y-o);g.fillText('Zzz',x+16,y-o)}}};

/* ---------- paneles ---------- */
let dedo=0,tapado=0;addEventListener('pointerdown',()=>{dedo=1;tapado=0},true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{dedo=0},true);addEventListener('click',e=>{if(tapado){tapado=0;e.stopPropagation();e.preventDefault()}},true);const tapa=()=>{if(dedo)tapado=1};
const open=(t,f)=>{tapa();$('pt').textContent=t;const b=$('pb');b.replaceChildren();f(b);if(!$('pn').open)$('pn').showModal();$('pn').scrollTop=0};
const el=(p,tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;p.append(e);return e};
const btn=(p,txt,f,cls)=>{const b=el(p,'button',txt,cls);b.onclick=f;return b};
$('px').onclick=()=>$('pn').close();
// tocar afuera de una ventana la cierra
for(const i of['pn','md'])$(i).addEventListener('pointerdown',e=>{if(e.target!==$(i))return;const r=$(i).getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){suena('cerrar');tapa();$(i).close()}});$('mx').onclick=()=>$('md').close();
const thumb=(p,f)=>{const c=el(p,'canvas');c.width=280;c.height=240;const o=g;g=c.getContext('2d');g.lineJoin=g.lineCap='round';f();g=o;return c};
const isOn=k=>S.look[IT[k][0]]===k;
const wear=k=>{const s=IT[k][0];if(isOn(k))delete S.look[s];else S.look[s]=k;save();sendMe()};
const pay=n=>{if(S.coins<n){toast(`Te faltan ${n-S.coins} naranjas. ¡Buscalas por el mundo o ganalas en los minijuegos!`);return false}S.coins-=n;return true};
const shop=(slot,mine)=>open(mine?'Mi ropa':'Tienda',b=>{const r=el(b,'div',null,'row');for(const s in SL){const x=btn(r,SL[s],()=>shop(s,mine));x.setAttribute('aria-pressed',s===slot)}
 const q=el(b,'div',null,'g'),L=Object.keys(IT).filter(k=>IT[k][0]===slot&&(!mine||S.own.includes(k)));
 if(!L.length)el(b,'p','Todavía no tenés nada acá. Pasá por la tienda de la plaza.');
 for(const k of L){const c=el(q,'div',null,'it'),has=S.own.includes(k);thumb(c,()=>capy(140,...{cabeza:[348,1.150],cara:[404,1.600],cuello:[300,1.350]}[slot]||[230,.9],{[slot]:k}));el(c,'span',IT[k][1]);
 const x=btn(c,has?(isOn(k)?'Sacar':'Usar'):'',()=>{if(!S.own.includes(k)){if(!pay(IT[k][2]))return;S.own.push(k);S.look[slot]=k;save();sendMe();toast('¡Te queda genial!')}else wear(k);shop(slot,mine)},has?'':'go');if(!has){el(x,'i',null,'coin');x.append(String(IT[k][2]))}}});
let grupo=0;const GRUPO0={planta:2,pileta:1};const muebles=()=>open('Muebles',b=>{const r=el(b,'div',null,'row');r.style.alignItems='center';el(r,'span','Cerco:');CERCOS.forEach((c,i)=>{const x=btn(r,'',()=>{S.cerco=i;save();paint();avisaCasa();muebles()});x.style.background=c;x.style.width='48px';x.ariaLabel='Color de cerco '+(i+1);if(S.cerco===i)x.style.outline='4px solid #14a3a0'});
 const tabs=el(b,'div',null,'row');GRUPOS.forEach((t,i)=>{const x=btn(tabs,t,()=>{grupo=i;muebles()});x.setAttribute('aria-pressed',grupo===i)});el(b,'p',`${S.furn.length} de ${MAXM} lugares ocupados. La cama también se mueve.`).style.margin='0 0 10px';const q=el(b,'div',null,'g');for(const k in FU){if((FU[k][2]??GRUPO0[k]??0)!==grupo)continue;const c=el(q,'div',null,'it');thumb(c,()=>g.drawImage(shotFurn(k),0,0,280,240));const n=S.furn.filter(f=>f.k===k).length;el(c,'span',FU[k][0]+(n?` · tenés ${n}`:''));
 const x=btn(c,'',()=>{if(S.furn.length>=MAXM){toast('Tu casa está llena');return}if(!pay(FU[k][1]))return;S.furn.push({k,x:rnd(-2.500,2.500),z:rnd(-1.500,1.500)});save();paint();avisaCasa();suena('comprar');toast('Tocá Mover para acomodarlo');muebles()},'go');el(x,'i',null,'coin');x.append(String(FU[k][1]));
 if(n)btn(c,'Guardar uno',()=>{S.furn.splice(S.furn.findIndex(f=>f.k===k),1);S.coins+=FU[k][1];save();paint();avisaCasa();muebles()})}});
const today=()=>new Date().toLocaleDateString('sv');
const mis=()=>{if(S.mis.d!==today())S.mis={d:today(),n:0,ok:0};return S.mis};
const mon=()=>{if(!S.mon||S.mon.d!==today()||!Array.isArray(S.mon.l))S.mon={d:today(),l:[]};return S.mon.l};
prepararMapa({foto:()=>{const s=scene('mundo'),L=[...bots,...pals.values(),me].filter(a=>a.av).map(a=>[a.av.o,a.av.o.visible]);L.forEach(a=>a[0].visible=false);const f=s.pisoEntero(),c=view.foto(s,MAPA.w,MAPA.h,MAPA.k);f();L.forEach(a=>a[0].visible=a[1]);return c},
 yo:()=>SC[sc].ab?[me.x,me.z]:SC[sc].out,casa:()=>S.casa?`Mi casa (Barrio ${S.casa.b})`:'Mi casa',aCasa:()=>aCasa(),viaja:p=>{suena('viajar');goTo('mundo',[p.x,p.z],1)},amigos:()=>AM.l.filter(a=>a[1]==='a'&&a[6]).map(a=>{const p=[...pals.values()].find(p=>p.f===a[0]);return{id:a[0],n:nameOf(cleanName(a[2])),...(p&&p.s==='mundo'?{x:p.x,z:p.z}:{}),ir:()=>irCon(a)}}),monedas:()=>`Naranjas escondidas de hoy: ${mon().length} de ${MONEDAS.length}`,suena});
$('b-map').onclick=()=>abrirMapa();$('b-yo').onclick=()=>miFicha();
/* ---------- minijuegos ---------- */
const jugar=i=>{tapa();MJ.jugar(i,{look:cleanLook(S.look),record:i=>S.rec&&S.rec[i]||0,fin:(i,p,c)=>{S.rec??={};S.rec[i]=Math.max(S.rec[i]||0,p);S.coins+=c;save();sendMe()},sale:()=>{me.tx=me.x;me.tz=me.z;last=0;top2.focus();snap1=1}})};MJ.preparar();
/* ---------- amigos ---------- AM.l: [código, estado, nombre, ropa, casa, última vez, dónde está] */
const AM={yo:'',l:[]},amigoDe=a=>!!a.f&&AM.l.some(q=>q[0]===a.f&&q[1]==='a'),bonito=c=>c?(c.slice(0,4)+'-'+c.slice(4)).toUpperCase():'',am=o=>{if(!(room&&room.pedir&&room.pedir(o)))toast('Sin conexión. Probá en un ratito.')};
const irCon=a=>{const p=[...pals.values()].find(p=>p.f===a[0]);$('pn').close();if(!p){toast('Tu amigo ya no está ahí');return}suena('viajar');goTo(p.s,[p.x+.9,p.z+.6],1)};
const visitar=h=>{if(!h||!SC['b'+h[0]]||!LOTES[h[1]])return;$('pn').close();suena('viajar');const e=entrada(h[1]);goTo('b'+h[0],[e[0],e[1]*.9])};
const retrato=(p,l)=>thumb(p,()=>capy(140,226,.9,cleanLook(l)));
const hace=t=>{const m=(Date.now()-t)/6e4;return m<60?'hace un rato':m<1440?`hace ${Math.round(m/60)} h`:`hace ${Math.round(m/1440)} días`};
const lugar=s=>SC[s]?(s==='mundo'?'paseando':'en '+SC[s].n):'en línea';
const verAmigos=()=>open('Amigos',b=>{const A=AM.l.filter(a=>a[1]==='a').sort((a,b)=>(b[6]?1:0)-(a[6]?1:0)||b[5]-a[5]),R=AM.l.filter(a=>a[1]==='r'),E=AM.l.filter(a=>a[1]==='e');
 const c=el(b,'div',null,'cod');el(c,'span','Tu código:');el(c,'b',AM.yo?bonito(AM.yo):'conectando…');if(AM.yo)btn(c,'Copiar',async e=>{try{await navigator.clipboard.writeText(bonito(AM.yo));toast('Código copiado')}catch(x){toast('Tu código es '+bonito(AM.yo))}});
 const f=el(b,'form',null,'agr'),i=el(f,'input');i.placeholder='Código de tu amigo';i.maxLength=12;i.ariaLabel='Código de tu amigo';i.autocapitalize='characters';i.autocomplete='off';i.spellcheck=false;el(f,'button','Agregar','go');f.onsubmit=e=>{e.preventDefault();const k=i.value.toLowerCase().replace(/[^a-z0-9]/g,'');if(k.length!==8){toast('El código tiene 8 letras y números');return}am({am:'pedir',f:k});i.value='';i.blur()};
 if(R.length){el(b,'h2','Te quieren agregar','sub');for(const a of R){const d=el(b,'div',null,'ami');retrato(d,a[3]);const t=el(d,'div',null,'nom');el(t,'b',nameOf(cleanName(a[2])));const r=el(d,'div',null,'acc');btn(r,'Aceptar',()=>am({am:'aceptar',f:a[0]}),'go');btn(r,'No',()=>am({am:'quitar',f:a[0]}))}}
 el(b,'h2',A.length?`Tus amigos (${A.length})`:'Tus amigos','sub');if(!A.length)el(b,'p','Todavía no agregaste a nadie. Tocá a otro jugador en el mundo, o pasale tu código.');
 for(const a of A){const d=el(b,'div',null,'ami');retrato(d,a[3]);const t=el(d,'div',null,'nom');el(t,'b',nameOf(cleanName(a[2])));el(t,'small',a[6]?'● '+lugar(a[6]):'Se conectó '+hace(a[5]),a[6]?'on':'');const r=el(d,'div',null,'acc');if(a[6])btn(r,'Ir',()=>irCon(a),'go').dataset.son='no';if(a[4])btn(r,'Casa',()=>visitar(a[4])).dataset.son='no';const q=btn(r,'✕',()=>{if(q.dataset.ok){am({am:'quitar',f:a[0]})}else{q.dataset.ok=1;q.textContent='¿Sacar?';setTimeout(()=>{if(q.isConnected){delete q.dataset.ok;q.textContent='✕'}},3000)}});q.ariaLabel='Sacar de amigos a '+nameOf(cleanName(a[2]))}
 if(E.length){el(b,'h2','Pedidos enviados','sub');for(const a of E){const d=el(b,'div',null,'ami');retrato(d,a[3]);const t=el(d,'div',null,'nom');el(t,'b',nameOf(cleanName(a[2])));el(t,'small','Esperando respuesta');btn(el(d,'div',null,'acc'),'Cancelar',()=>am({am:'quitar',f:a[0]}))}}});
$('b-ami').onclick=()=>{if(room&&room.pedir)room.pedir({am:'lista'});verAmigos()};
/* tocar a otro jugador abre su ficha */
const tocaJugador=(x,y)=>{let m=null,md=30;const ve=(k,p)=>{if(p.s!==sc||!p.px||!p.av||!p.av.o.visible)return;const d=Math.min(Math.hypot(p.px[0]-x,p.px[1]-y),Math.abs(p.px[2]-x)<p.px[4]/2+4&&Math.abs(p.px[3]-y)<14?8:99);if(d<md){md=d;m=[k,p]}};for(const[k,p]of pals)ve(k,p);for(const b of bots)ve(null,b);return m&&(()=>m[1].npc?fichaVecino(m[1]):ficha(...m))};
const dia=()=>Math.floor(Date.now()/864e5),info=()=>[S.alta||dia(),0,0,0,S.own.length,0];
const verFicha=(p,o)=>{const d=el(o.b,'div',null,'pf');retrato(d,p.look);const t=el(d,'div',null,'dat'),i=o.i;const lin=(k,x)=>{const l=el(t,'div',null,'lin');l.append(icono(k,18));el(l,'span',x)};if(o.casa)lin('barrios',o.casa);if(i){const n=Math.max(0,dia()-i[0]);lin('lugares',n?`En la villa hace ${n} ${n===1?'día':'días'}`:'Llegó hoy a la villa');lin('tiendas',`${i[4]} prendas en el ropero`)}if(o.sc)lin('amigos',o.sc);const s=el(o.b,'div',null,'row');s.style.margin='12px 0 0';return s};
const ficha=(k,p)=>open(p.name,b=>{const q=p.f&&AM.l.find(a=>a[0]===p.f),e=q&&q[1],r=verFicha(p,{b,i:p.i,casa:p.h?`Vive en el Barrio ${p.h[0]}, terreno ${p.h[1]+1}`:'',sc:e==='a'?'Son amigos':''});if(!p.f)el(r,'p','Este jugador todavía se está conectando.');else if(e!=='a')btn(r,e==='r'?'Aceptar amistad':e==='e'?'Pedido enviado':'Agregar amigo',()=>{am({am:e==='r'?'aceptar':'pedir',f:p.f});$('pn').close()},'go').disabled=e==='e';if(p.h)btn(r,'Visitar su casa',()=>visitar(p.h)).dataset.son='no';btn(r,'Saludar',saluda).dataset.son='no';btn(r,callados.has(k)?'Volver a leerlo':'Silenciar',()=>{callados.has(k)?callados.delete(k):callados.add(k);$('pn').close();toast(callados.has(k)?`Silenciaste a ${p.name}`:`Volvés a leer a ${p.name}`)})});
const saluda=()=>{$('pn').close();emote(me,2);send({e:[2,++eseq]});suena('gesto')};
const fichaVecino=v=>open(v.name,b=>{const n=[...v.name].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),r=verFicha(v,{b,i:[dia()-40-n%200,0,0,0,Object.keys(v.look).length+n%7],casa:'Vecino de toda la vida'});btn(r,'Saludar',()=>{saluda();setTimeout(()=>{v.sit=0;emote(v,2);talk(v,0)},700)},'go').dataset.son='no'});
const miFicha=()=>open('Mi carpincho',b=>{const n=el(b,'h2',nameOf(miNombre()),'sub');n.style.marginTop='0';const r=verFicha(me,{b,i:info(),casa:S.casa?`Barrio ${S.casa.b}, terreno ${S.casa.l+1}`:'',sc:`${AM.l.filter(a=>a[1]==='a').length} amigos`});btn(r,'Mi ropa',()=>shop('cabeza',true));if(S.casa)btn(r,'Ir a mi casa',()=>{$('pn').close();aCasa()}).dataset.son='no';
 el(b,'h2','Nombre de perfil','sub');const espera=S.apodo&&S.cambio>Date.now();if(espera)el(b,'p',`Vas a poder cambiarlo el ${new Date(S.cambio).toLocaleDateString('es-AR',{day:'numeric',month:'long'})}.`).style.margin='0';else{const f=el(b,'form',null,'agr'),i=el(f,'input');i.style.textTransform='none';i.maxLength=16;i.placeholder='Tu nombre';i.ariaLabel='Nombre de perfil';i.autocomplete='off';i.spellcheck=false;const x=el(f,'button','Guardar','go');f.onsubmit=e=>{e.preventDefault();const t=i.value.replace(/\s+/g,' ').trim();if(t.length<3){toast('Tiene que tener 3 letras o más');return}if(!x.dataset.ok){x.dataset.ok=1;x.textContent='¿Seguro?';i.oninput=()=>{delete x.dataset.ok;x.textContent='Guardar'};return}delete x.dataset.ok;x.textContent='Guardar';am({nombre:t})};el(b,'p','De 3 a 16 letras o números. Lo ven todos y se puede cambiar una vez por mes.').style.margin='4px 0 0'}
 el(b,'h2','Código de regalo','sub');const g=el(b,'form',null,'agr'),k=el(g,'input');k.maxLength=40;k.placeholder='Tengo un código';k.ariaLabel='Código de regalo';k.autocomplete='off';k.spellcheck=false;el(g,'button','Usar');g.onsubmit=e=>{e.preventDefault();if(k.value.trim())am({codigo:k.value.trim()});k.value='';k.blur()}});
const barrios=()=>{elegido=SC[sc].ba||(S.casa&&S.casa.b)||1;if(room&&room.pedir){room.pedir({censo:1});room.pedir({v:elegido})}verBarrios()};
/* el barrio como un planito: la calle en el medio y los 25 terrenos a los costados, en su lugar real */
let elegido=0;const casita=c=>{const q=document.createElement('div');q.innerHTML=`<svg width="58" height="54" viewBox="0 0 58 54" aria-hidden="true"><g stroke="#3a2219" stroke-width="3.500" stroke-linejoin="round"><path d="M10 25h38v24H10z" fill="#fff4e0"/><path d="M4 28L29 5l25 23z" fill="${c}"/><path d="M23 49V36a6 6 0 0 1 12 0v13z" fill="#a4683a"/></g></svg>`;return q.firstChild};
const verBarrios=n=>{if(n)elegido=n;n=elegido||=SC[sc].ba||(S.casa&&S.casa.b)||1;const ya=$('pn').open&&$('pt').textContent==='Barrios',y=ya?$('pn').scrollTop:0,vx=ya?$('pb').querySelector('.bch')?.scrollLeft:null;
 open('Barrios',b=>{const ir=(f)=>{$('pn').close();suena('viajar');f()},ac=ACENTO[n-1];b.style.setProperty('--ac',ac);
 const t=el(b,'div',null,'tuc');t.append(casita(S.casa?ACENTO[S.casa.b-1]:'#e9e2dc'));const d=el(t,'div');el(d,'b',S.casa?'Tu casa':'Sin terreno todavía');el(d,'small',S.casa?`Barrio ${S.casa.b}, terreno ${S.casa.l+1}${guarda?'':' (se guarda en este dispositivo)'}`:vivo?'Todos los barrios están llenos.':'Se te asigna solo cuando te conectás.');if(S.casa)btn(t,'Ir',()=>ir(aCasa),'go').dataset.son='no';
 const h=el(b,'div',null,'bch');h.setAttribute('role','group');h.ariaLabel='Elegí un barrio';for(let k=1;k<=BARRIOS;k++){const x=btn(h,'',()=>{elegido=k;if(room&&room.pedir)room.pedir({v:k});verBarrios()}),q=censo?censo[k-1]:0;x.style.setProperty('--ac',ACENTO[k-1]);x.style.setProperty('--p',q/LOTES.length*100+'%');x.setAttribute('aria-pressed',k===n);const e=el(x,'b',String(k));if(S.casa&&S.casa.b===k)e.append(icono('barrios',17));el(x,'i');el(x,'small',q>=LOTES.length?'Lleno':`${q} de ${LOTES.length}`);x.ariaLabel=`Barrio ${k}, ${q} de ${LOTES.length} casas`}
 const ti=el(b,'div',null,'bti'),h2=el(ti,'h2','Barrio '+n),V=LOTES.filter((_,l)=>casaDe(n,l)).length;el(h2,'small',V?`${V} ${V===1?'casa ocupada':'casas ocupadas'} · ${LOTES.length-V} libres`:'Todavía no vive nadie');const acá=SC[sc].ba===n;btn(ti,acá?'Volver a la plaza':'Ir al barrio',()=>ir(()=>acá?goTo('mundo',SC[sc].out):goTo('b'+n)),acá?'':'go').dataset.son='no';
 const c=el(b,'div',null,'cal'),lado=s=>{const p=el(c,'div',null,'lad');for(let k=-6;k<=6;k++){const l=LOTES.findIndex(q=>q[2]===s&&Math.round(q[0]/PASO)===k);if(l<0){const x=btn(p,'Parada',()=>ir(()=>goTo('b'+n)),'par');x.dataset.son='no';continue}const h=casaDe(n,l),mia=esMia(n,l),x=btn(p,'',()=>ir(()=>mia?aCasa():visitar([n,l])),mia?'mia':h?'':'lib');x.dataset.son='no';el(x,'b',String(l+1));x.append(mia?'Tu casa':h?nameOf(cleanName(h[0])):'Libre');if(h&&!mia)x.style.boxShadow=`inset 5px 0 0 ${CERCOS[h[2]]==='#ffffff'?ac:CERCOS[h[2]]}`}};lado(-1);const via=el(c,'div',null,'via');if(acá){const m=el(via,'span','Vos');m.style.top=clamp((me.x/PASO+6.500)/13*100,3,97)+'%'}lado(1)});
 if(ya)$('pn').scrollTop=y;const q=$('pb').querySelector('.bch');if(vx!=null)q.scrollLeft=vx;else{const e=q.children[n-1];q.scrollLeft=e.offsetLeft-q.offsetLeft-q.clientWidth/2+37}};
$('b-emo').onclick=()=>open('Gestos',b=>{const q=el(b,'div',null,'row');EMO.forEach((s,i)=>{const x=btn(q,s,()=>{me.tx=me.x;me.tz=me.z;me.then=null;if(me.sit)setSit(0);emote(me,i);send({e:[i,++eseq]});$('pn').close();suena(i===0?'salto':'gesto')},'go');x.dataset.son='no'});const f=btn(b,calm.matches?'Prender todos los efectos':'Usar menos efectos',()=>{efec=calm.matches?'1':'0';try{localStorage.setItem('villa-carpincho-efectos',efec)}catch(e){}verFx();$('pn').close()});f.style.marginTop='6px'});
let ultimo=0;$('chat').onsubmit=e=>{e.preventDefault();const t=LIMPIO($('ct').value);if(!t){top2.focus();return}if(Date.now()-ultimo<900){suena('error');return}ultimo=Date.now();$('ct').value='';dice(me,t);renglon(nameOf(miNombre()),t,null,'#b9720a');send({t:[t,++mseq]});suena('enviar');if(matchMedia('(pointer:coarse)').matches)$('ct').blur()};
/* en el celu, tocar Enviar cerraba el teclado y movía el botón antes de que contara el toque: se manda apenas se levanta el dedo */
{const b=$('chat').querySelector('button');let toco=0;b.addEventListener('pointerdown',e=>{e.preventDefault();toco=1});b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('touchend',e=>{e.preventDefault();if(toco){toco=0;$('chat').requestSubmit()}},{passive:false})}
$('ct').onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')top2.focus()};$('ct').onkeyup=e=>e.stopPropagation();if(!movil)$('ct').placeholder='Escribí algo… (T o /)';$('ct').onfocus=()=>{for(const k in keys)delete keys[k];$('caja').classList.add('abierta')};$('ct').onblur=()=>$('caja').classList.remove('abierta');
const son=()=>{$('b-son').setAttribute('aria-pressed',conSonido());$('b-son').ariaLabel=conSonido()?'Apagar sonido':'Prender sonido';$('b-son').querySelector('.x').style.display=conSonido()?'none':''};$('b-son').onclick=()=>{ponerSonido(!conSonido());son()};son();
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||b.dataset.son==='no'||b.id==='b-son')return;suena(b.id==='px'||b.id==='gx'||b.id==='mx'?'cerrar':b.id==='b-map'||b.id==='b-ami'||b.id==='b-yo'||b.id==='b-emo'||b.id==='b-look'||b.id==='b-furn'?'abrir':b.hasAttribute('aria-pressed')?'tic':'pop')},true);
$('b-exit').onclick=()=>{suena(SC[sc].ba?'viajar':'puerta');goTo('mundo',SC[sc].out);top2.focus()};$('b-look').onclick=()=>shop('cabeza',true);$('b-furn').onclick=muebles;
$('b-sit').dataset.son='no';$('b-sit').onclick=()=>{suena(me.sit?'parar':'sentar');me.tx=me.x;me.tz=me.z;me.then=null;me.emo=null;setSit(me.sit?0:1)};$('b-edit').onclick=()=>{edit=!edit;$('b-edit').setAttribute('aria-pressed',edit);if(edit){me.tx=me.x;me.tz=me.z}hud();toast(edit?'Arrastrá los muebles o la cama':'¡Quedó lindo!')};

const txt=(s,x,y,z=26,al='left')=>{g.font=`400 ${z}px "Lilita One",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.strokeStyle=K;g.lineWidth=6;g.strokeText(s,x,y);g.fillStyle='#fff';g.fillText(s,x,y)};
/* ---------- entrada ---------- */
const pic=()=>{const c=$('ic').getContext('2d');c.clearRect(0,0,380,400);const o=g;g=c;g.lineJoin=g.lineCap='round';capy(190,384,1.480,S.look);g=o;$('nm').textContent=nameOf(S.name)};
$('i-n').onclick=()=>{S.name=[Math.random()*N1.length|0,Math.random()*N2.length|0,1+(Math.random()*99|0)];pic()};
$('i-go').onclick=()=>{S.in=1;save();sendMe();if(room&&room.pedir)room.pedir({d:llave,casa:saludo()});$('intro').close();toast('Tocá el piso para caminar');top2.focus()};
$('intro').oncancel=e=>e.preventDefault();
const saludo=()=>({...(S.casa||{}),f:misMuebles(),c:S.cerco});
/* calidad automática: baja si el equipo no llega y vuelve a subir si le sobra (no insiste si ya se trabó dos veces) */
let paso=.0167,last=0,fa=16,fn=0,lvl=0,caidas=0,cuadro=0;const loop=n=>{requestAnimationFrame(loop);const ven=$('pn').open||$('md').open;if(ven&&!MJ.activo()&&++cuadro%3)return;const dt=Math.min(.05,Math.max(0,(n-last)/1000||0));
 if(MJ.activo()){last=n;if(!MJ.enPausa())MJ.cuadro(dt);return}
 if(n-last<400&&!ven){fa+=(n-last-fa)*.04;if(++fn>90&&fa>27&&lvl<3){lvl++;caidas++;fn=0;fa=20;view.lite(lvl)}else if(fn>900&&fa<18.500&&lvl>0&&caidas<3){lvl--;fn=0;view.lite(lvl)}}last=n;if(ven)paso=dt;else paso+=(dt-paso)*(Math.abs(dt-paso)>.012?.6:.15);T0+=paso;tick(paso);draw(paso)};
/* carga por partes: entre una y otra deja respirar a la página, así la barra avanza de verdad */
const avance=p=>{const b=$('lb');if(b)b.style.transform=`translateX(${p-100}%)`},aire=()=>new Promise(r=>{let y=0;const f=()=>{if(!y){y=1;setTimeout(r,0)}};requestAnimationFrame(f);setTimeout(f,120)});
const start=async d=>{avance(35);try{await Promise.all([load().then(()=>avance(55)),document.fonts?Promise.race([document.fonts.load('400 20px "Lilita One"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}):0]);await aire();view=new View(cv);scene('mundo');avance(80);await aire();if(location.hash==='#medir'){window.medir=view;window.sonidos=cargados;window.prueba={barrios,cama:()=>cama(S.casa.l,casaDe(S.casa.b,S.casa.l)),MJ,S,shop,muebles,me,SC,goTo,scene,libre,resolver,ruta,cuadros,pals,AM,bots,jugar,get sc(){return sc}}}}catch(e){$('ltx').textContent='No se pudo abrir el mundo en este navegador. Probá recargar o usar otro.';$('load').classList.add('mal');return}
 addEventListener('resize',fit);fit();paint();const id=d&&SC[d.sc]?d.sc:'mundo';goTo(id,d&&Number.isFinite(d.x)&&Number.isFinite(d.z)?[d.x,d.z]:null);draw(.016);avance(100);await aire();{const q=$('load');q.classList.add('chau');setTimeout(()=>q.remove(),420)}if(!S.in){$('i-n').onclick();$('intro').showModal()}requestAnimationFrame(loop);online()};

/* ---------- guardado y otros jugadores ---------- */
const online=async()=>{const c=window.claude&&window.claude.use?window.claude:null;
 if(c)(async()=>{try{const[db,u]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!u)return;const id=await u.id();if(!id)return;const r=db.doc('data/users/'+id+'/partida'),s=await r.get();if(s.metadata&&s.metadata.fromCache)return;const o=s.exists?s.data():null;if(good(o)&&(o.t||0)>S.t){S={...S,...JSON.parse(JSON.stringify(o))};alTerreno();hud();paint();if(S.in&&$('intro').open)$('intro').close();sendMe()}store=r;if(S.t&&!(o&&o.t>=S.t))push()}catch(e){}})();
 try{room=c?await c.use('room'):sala(()=>S.in?llave:undefined,()=>saludo());if(!room)return;if(room.onEstado)room.onEstado(v=>{vivo=v;hud();if(v){if(SC[sc].ba)room.pedir({v:SC[sc].ba});if(S.in)room.pedir({am:'lista'})}});if(room.onCasas)room.onCasas(casas);sendMe();sendPos();const gone=k=>{const a=pals.get(k);if(a&&a.av)a.av.drop();pals.delete(k)};
 room.onPeers(ch=>{for(const p of ch.left)gone(p.peer);for(const p of[...ch.joined,...ch.updated]){if(p.sameTab||p.kind!=='viewer')continue;const q=p.presence||{};if(!q.n||typeof q.s!=='string'||!Object.hasOwn(SC,q.s)){gone(p.peer);continue}
  let a=pals.get(p.peer);if(!a&&pals.size>=60)continue;const b=SC[q.s].b,x=clamp(+q.x||0,b[0],b[1]),z=clamp(+q.z||0,b[2],b[3]),e=Array.isArray(q.e)?q.e:[0,0];
  if(!a){a={x,z,ms:Array.isArray(q.t)?q.t[1]:0,es:e[1],ph:rnd(0,9)};pals.set(p.peer,a)}if(a.s!==q.s){a.s=q.s;a.x=x;a.z=z;if(a.av){a.av.drop();a.av=null}}
  a.tx=x;a.tz=z;a.sit=q.q?1:0;a.name=nameOf(cleanName(q.n));a.look=cleanLook(q.l);a.f=typeof q.f==='string'&&/^[2-9a-z]{8}$/.test(q.f)?q.f:null;a.i=Array.isArray(q.i)&&q.i.length===6&&q.i.every(Number.isInteger)?q.i:null;a.h=Array.isArray(q.h)&&q.h.length===2?q.h:null;
  if(Array.isArray(q.t)&&q.t[1]!==a.ms){a.ms=q.t[1];const t=LIMPIO(q.t[0]);if(t&&!callados.has(p.peer)){dice(a,t);if(a.s===sc){renglon(a.name,t,p.peer,amigoDe(a)?'#d8486a':'#1a6fb0');suena('mensaje')}}}if(e[1]!==a.es){a.es=e[1];if(EMO[e[0]])emote(a,e[0])}}hud()},()=>{for(const k of[...pals.keys()])gone(k);hud()})}catch(e){}};
const casas=o=>{if(o.t==='pre'){if(o.c>0){S.coins+=o.c;save();toast(`¡Recibiste ${o.c.toLocaleString('es-AR')} naranjas!`);suena('premio')}else{toast('Ese código no sirve');suena('error')}return}
 if(o.t==='nom'){if(o.r==='es'||o.r==='listo'||o.r==='igual'||o.r==='espera'){const antes=S.apodo;S.apodo=typeof o.n==='string'?o.n:'';S.cambio=o.hasta||0;if(antes!==S.apodo||o.r==='listo'){save();paint();if(S.casa&&SCN['b'+S.casa.b])letreros(S.casa.b)}}const M={listo:`¡Ahora te llamás ${o.n}!`,igual:'Ya te llamás así',espera:'Todavía no pasó un mes desde el último cambio',mal:'Ese nombre no se puede usar. Probá con otro.',usado:'Ese nombre ya lo tiene otro carpincho',despacio:'Esperá un segundito y probá de nuevo',error:'No se pudo. Probá de nuevo.'}[o.r];if(M){toast(M);suena(o.r==='listo'?'premio':'error')}if($('pn').open&&$('pt').textContent==='Mi carpincho'&&(o.r==='listo'||o.r==='espera'))miFicha();return}
 if(o.t==='am'){if(Array.isArray(o.l)){const n=AM.l.filter(a=>a[1]==='r').length;AM.yo=o.yo;AM.l=o.l;const m=o.l.filter(a=>a[1]==='r').length;$('n-ami').textContent=m||'';$('n-ami').hidden=!m;if($('pn').open&&$('pt').textContent==='Amigos'&&!$('pb').contains(document.activeElement&&document.activeElement.tagName==='INPUT'?document.activeElement:null))verAmigos();refrescaMapa()}return}
 if(o.t==='amr'){const M={nuevo:'¡Pedido enviado!',enviado:'El pedido ya está enviado',amigos:'¡Ahora son amigos!',ya:'Ya son amigos',vos:'¡Ese es tu propio código!',nadie:'No encontramos ese código',lleno:'Tenés la lista llena',error:'No se pudo. Probá de nuevo.'}[o.r];if(M)toast(M);if(o.r==='amigos')suena('premio');return}
 if(o.t==='amn'){const n=nameOf(cleanName(o.n));toast(o.r==='amigos'?`¡${n} ahora es tu amigo!`:`${n} te quiere agregar. Mirá en Amigos.`);suena(o.r==='amigos'?'premio':'mensaje');return}
 if(o.t==='n'){if(Array.isArray(o.n)){censo=o.n;if($('pn').open&&$('pt').textContent==='Barrios')verBarrios()}return}
 if(o.t==='mia'){guarda=!!o.g;if(!o.k)return;const[b,l]=o.k,v=S.casa;if(!LOTES[l]||!SC['b'+b])return;if(!v||v.b!==b||v.l!==l){S.casa={b,l};save();if(edit)$('b-edit').click();if(v&&SCN['b'+v.b])verBarrio(v.b);if(SCN['b'+b])verBarrio(b);toast(`Tu casa está en el Barrio ${b}, terreno ${l+1}`)}avisaCasa();hud();return}
 const ok=d=>Array.isArray(d)&&Array.isArray(d[1])?[d[0],d[1].filter(m=>Array.isArray(m)&&(m[0]==='nido'||Object.hasOwn(FU,m[0]))).slice(0,25).map(m=>[m[0],+m[1]||0,+m[2]||0]),d[2]|0]:null;
 if((o.t==='b'||o.t==='c1')&&$('pn').open&&$('pt').textContent==='Barrios'&&o.b===elegido)setTimeout(verBarrios,0);if(o.t==='b'&&SC['b'+o.b]){BA[o.b]=Array(LOTES.length).fill(null);for(const[l,...d]of o.l)if(LOTES[l])BA[o.b][l]=ok(d);if(SCN['b'+o.b])verBarrio(o.b)}
 if(o.t==='c1'&&SC['b'+o.b]&&LOTES[o.l]){(BA[o.b]??=Array(LOTES.length).fill(null))[o.l]=ok(o.d);if(!esMia(o.b,o.l)&&SCN['b'+o.b]){verLote(o.b,o.l);letreros(o.b)}}};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({sc,x:me.x,z:me.z}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
