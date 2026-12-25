/* ÁGILMENTE. Estudio de voz: graba, revisa y empaqueta. Nada sale de este equipo. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)};

var TONOS={permiso:'Tu permiso. Léelo con tu voz normal.',
  explicativo:'Tono explicativo: con calma y seguridad, como en un documental.',
  entusiasta:'Tono entusiasta: con energía, como en un anuncio.',
  cercano:'Tono cercano: conversando con un amigo.'};
var TEXTOS=[
 ['permiso',''],
 ['explicativo','Diseñar una casa empieza mucho antes de dibujar la primera línea. Primero miramos el terreno, la dirección del sol y la brisa, y después pensamos en cómo vive la familia que va a habitarla.'],
 ['explicativo','Un buen plano se entiende de un vistazo. Cada pared, cada puerta y cada ventana tiene una razón, y cuando algo no funciona en el papel, corregirlo cuesta apenas unos minutos.'],
 ['explicativo','Publicar un artículo científico tiene su propio camino. Hay que ordenar los datos, escribir con claridad, citar cada fuente y elegir una revista que de verdad esté indexada.'],
 ['entusiasta','¡Imagina abrir la puerta de tu casa y reconocer cada rincón que dibujaste! La sala llena de luz, la cocina con espacio para todos, y ese balcón que siempre quisiste tener.'],
 ['entusiasta','¡Tu investigación merece que la lean! Llevas meses trabajando en ella, así que vamos a darle la forma, el orden y la fuerza que necesita para llegar lejos.'],
 ['entusiasta','¿Listo para empezar? Cuéntanos tu idea hoy mismo, aunque todavía esté en una servilleta. ¡Nosotros nos encargamos de convertirla en un proyecto de verdad!'],
 ['cercano','Te cuento algo que nos pasa seguido. Llega una persona con un terreno angosto, convencida de que ahí no entra nada, y al final del día se va con una casa completa en la mano.'],
 ['cercano','A veces la pregunta más sencilla es la más importante. ¿Quién cocina en tu casa? ¿Dónde hacen los deberes los niños? ¿Te gusta escuchar la lluvia cuando duermes?'],
 ['cercano','No te preocupes si no sabes por dónde empezar, a todos nos pasa. Respira, busca un café, y conversemos con calma sobre lo que tienes en mente.']
];
var N=TEXTOS.length, MAX=45;

var nombre='', tomas={}, cual=0, desdeLista=false, url=null;
var ctx=null, flujo=null, nodo=null, trozos=[], grabando=false, inicio=0, pico=0, alSilencio=null, abriendo=false;

function texto(i){return i===0?'Yo, '+nombre+', autorizo que se cree una voz artificial a partir de mis grabaciones, para narrar videos. Lo hago por decisión propia.':TEXTOS[i][1]}
function ver(id){['p-inicio','p-silencio','p-grabar','p-final'].forEach(function(p){$(p).hidden=p!==id});
  var t=$(id).querySelector('h2'); if(t)t.focus({preventScroll:true}); window.scrollTo(0,0)}
function db(x){return 20*Math.log10(Math.max(x,1e-6))}
function seg(s){s=Math.round(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}

/* Guardado en el navegador, para seguir otro día. Si no se puede, se trabaja en memoria. */
function base(hacer){return new Promise(function(ok){
  try{var r=indexedDB.open('agilmente-voz',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('c')};
    r.onerror=function(){ok(null)};
    r.onsuccess=function(){try{var t=r.result.transaction('c','readwrite'),q=hacer(t.objectStore('c'));
      t.oncomplete=function(){ok(q&&q.result);r.result.close()};t.onerror=t.onabort=function(){ok(null);r.result.close()}}catch(e){ok(null)}};
  }catch(e){ok(null)}})}
function guardar(){return base(function(c){return c.put({nombre:nombre,tomas:tomas},'sesion')})}

/* Micrófono */
var MODULO='class G extends AudioWorkletProcessor{process(e){var c=e[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor("g",G)';
function cerrar(){if(flujo)flujo.getTracks().forEach(function(t){t.onended=null;t.stop()});if(ctx&&ctx.state!=='closed')ctx.close();ctx=flujo=nodo=null}
async function abrir(){
  if(ctx&&flujo&&flujo.active){if(ctx.state!=='running')await ctx.resume();return}
  cerrar();
  if(!navigator.mediaDevices||!window.AudioWorkletNode)throw new Error('viejo');
  /* Sin filtros del equipo: recortan la voz y la clonación sale metálica. */
  flujo=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  var u=URL.createObjectURL(new Blob([MODULO],{type:'text/javascript'}));
  await ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u);
  nodo=new AudioWorkletNode(ctx,'g'); var mudo=ctx.createGain(); mudo.gain.value=0;
  ctx.createMediaStreamSource(flujo).connect(nodo); nodo.connect(mudo); mudo.connect(ctx.destination);
  nodo.port.onmessage=function(e){recibe(e.data)};
  flujo.getTracks()[0].onended=function(){if(grabando)cancelar('Se desconectó el micrófono. Conéctalo y graba este texto otra vez.');cerrar()};
  if(ctx.state!=='running')await ctx.resume();
}
function porque(e){
  if(e.message==='viejo')return 'Este navegador no puede grabar. Abre la página en Chrome, Edge o Safari actualizado.';
  if(e.name==='NotAllowedError')return 'El navegador tiene bloqueado el micrófono. Permítelo desde el candado junto a la dirección y vuelve a intentar.';
  if(e.name==='NotFoundError')return 'No encontramos un micrófono. Conecta uno y vuelve a intentar.';
  if(e.name==='NotReadableError')return 'Otra aplicación está usando el micrófono. Ciérrala y vuelve a intentar.';
  return 'No pudimos abrir el micrófono. Recarga la página y vuelve a intentar.'}
function recibe(b){
  for(var i=0,m=0;i<b.length;i++){var a=Math.abs(b[i]);if(a>m)m=a} if(m>pico)pico=m;
  if(grabando||alSilencio)trozos.push(b)}
function juntar(){var n=0,o=0;trozos.forEach(function(t){n+=t.length});var r=new Float32Array(n);trozos.forEach(function(t){r.set(t,o);o+=t.length});trozos=[];return r}

/* Niveles en ventanas de 20 ms */
function ventanas(x,sr){var w=Math.round(sr*.02),r=[];for(var i=0;i+w<=x.length;i+=w){for(var s=0,j=i;j<i+w;j++)s+=x[j]*x[j];r.push(db(Math.sqrt(s/w)))}return r}
function centil(v,p){v=v.slice().sort(function(a,b){return a-b});return v[Math.min(v.length-1,Math.floor(p*v.length))]}

function revisar(x,sr,i){
  /* El último instante trae el clic del botón. */
  x=x.subarray(0,Math.max(0,x.length-Math.round(sr*.12)));
  var v=ventanas(x,sr),w=Math.round(sr*.02);
  if(v.length<25)return {fallo:'Quedó muy corto. Toca Grabar, lee todo el texto y al final toca Terminar.'};
  var fondo=centil(v,.05),voz=centil(v,.85),corte=Math.max(fondo+8,voz-26);
  if(voz<-58||voz-fondo<8)return {fallo:'No se distingue tu voz. Revisa que el micrófono correcto esté activo y acércate un poco.'};
  var a=v.findIndex(function(n,k){return n>corte&&v[k+1]>corte}),z=v.length-1;while(z>a&&!(v[z]>corte&&v[z-1]>corte))z--;
  var margen=Math.round(sr*.25),y=x.slice(Math.max(0,a*w-margen),Math.min(x.length,(z+1)*w+margen));
  for(var k=0,tope=0,m=0;k<y.length;k++){var q=Math.abs(y[k]);if(q>m)m=q;if(q>.985)tope++}
  var dur=y.length/sr,habla=(z-a+1)*.02,ritmo=texto(i).split(/\s+/).length/habla,av=[];
  if(tope>4)av.push('La voz se satura. Aléjate un poco del micrófono.');
  else if(voz<-38)av.push('Se oye bajito. Acércate al micrófono o habla más fuerte.');
  if(voz-fondo<24)av.push('Hay ruido de fondo. Apaga lo que suene cerca o cierra la ventana.');
  if(ritmo>4.3)av.push('Fue muy rápido o faltó una parte del texto.');
  if(ritmo<1.35)av.push('Hubo pausas largas. Léelo más seguido.');
  /* Volumen parejo entre tomas, sin comprimir. */
  if(tope<=4&&m>0){var g=Math.min(.85/m,8);for(k=0;k<y.length;k++)y[k]*=g}
  return {wav:wav(y,sr),dur:dur,avisos:av,limpieza:Math.round(voz-fondo)}}

function wav(x,sr){var b=new ArrayBuffer(44+x.length*2),d=new DataView(b);
  function t(o,s){for(var i=0;i<s.length;i++)d.setUint8(o+i,s.charCodeAt(i))}
  t(0,'RIFF');d.setUint32(4,36+x.length*2,true);t(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);
  d.setUint32(24,sr,true);d.setUint32(28,sr*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);t(36,'data');d.setUint32(40,x.length*2,true);
  for(var i=0;i<x.length;i++)d.setInt16(44+i*2,Math.max(-1,Math.min(1,x[i]))*32767,true);
  return b}

/* Inicio y prueba del cuarto */
$('f-inicio').addEventListener('submit',async function(e){
  e.preventDefault(); if(abriendo)return; abriendo=true; $('e-inicio').hidden=true;
  var n=$('nombre').value.trim().replace(/\s+/g,' ');
  if(!n){abriendo=false;$('nombre').value='';$('nombre').reportValidity();return}
  if(n!==nombre){if(tomas[0])delete tomas[0];nombre=n}
  try{await abrir();guardar();silencio()}catch(err){cerrar();$('e-inicio').textContent=porque(err);$('e-inicio').hidden=false}
  abriendo=false});

function silencio(){
  ver('p-silencio');$('r-silencio').hidden=$('m-silencio').hidden=true;trozos=[];alSilencio=true;
  var t0=performance.now();
  (function paso(){var p=Math.min(1,(performance.now()-t0)/4000);$('b-silencio').style.transform='scaleX('+p+')';
    if(p<1)return setTimeout(paso,60);
    alSilencio=null;var sr=ctx?ctx.sampleRate:48000,x=juntar(),v=ventanas(x.subarray(Math.round(sr*.5)),sr),r=v.length?centil(v,.6):0,c=$('r-silencio');
    if(!v.length)c.textContent='No llegó sonido del micrófono. Revísalo y mide otra vez.';
    else if(r<-52)c.textContent='El cuarto está en silencio. Se puede grabar.';
    else if(r<-42)c.textContent='Hay algo de ruido. Si puedes, apaga lo que esté sonando y mide otra vez.';
    else c.textContent='Hay bastante ruido y se va a colar en la voz. Prueba en otro cuarto.';
    c.className='dicho'+(r<-52?'':' mal');c.hidden=$('m-silencio').hidden=false;$('s-seguir').hidden=!v.length})()}
$('s-otra').onclick=async function(){try{await abrir();silencio()}catch(e){ver('p-inicio');$('e-inicio').textContent=porque(e);$('e-inicio').hidden=false}};
$('s-seguir').onclick=function(){var f=falta();if(f<0)final();else mostrar(f)};
function falta(){for(var i=0;i<N;i++)if(!tomas[i])return i;return -1}

/* Grabación */
function suelta(){if(url){URL.revokeObjectURL(url);url=null}}
function mostrar(i,lista){
  cual=i;desdeLista=!!lista;ver('p-grabar');
  $('g-cual').textContent='Texto '+(i+1)+' de '+N;$('g-tono').textContent=TONOS[TEXTOS[i][0]];$('g-texto').textContent=texto(i);
  $('g-reloj').textContent='0:00';$('e-grabar').hidden=true;$('g-lista').hidden=!lista;pinta()}
function pinta(aviso){
  var h=Object.keys(tomas).length,t=tomas[cual],s=0;Object.keys(tomas).forEach(function(k){s+=tomas[k].dur});
  $('g-total').textContent=seg(s)+' grabados';$('b-avance').style.transform='scaleX('+h/N+')';
  var b=$('g-boton'),d=$('g-dicho');b.className='btn'+(grabando?' grabando':'');suelta();d.hidden=true;$('g-otra').hidden=true;
  if(grabando){b.textContent='Terminar';$('g-lista').hidden=true;return}
  $('g-lista').hidden=!desdeLista;
  if(aviso){d.className='dicho mal';d.textContent=aviso;d.hidden=false}
  if(!t){b.textContent='Grabar';return}
  if(!aviso){d.className='dicho'+(t.avisos.length?' mal':'');d.textContent='';
    var p=document.createElement('p');p.textContent=t.avisos.length?t.avisos.join(' ')+' Te conviene repetirlo.':'Quedó bien. Escúchalo y confirma que leíste todo el texto.';
    var a=document.createElement('audio');a.controls=true;url=URL.createObjectURL(new Blob([t.wav],{type:'audio/wav'}));a.src=url;d.append(p,a);d.hidden=false}
  b.textContent=falta()<0?'Ver mis grabaciones':'Siguiente texto';$('g-otra').hidden=false}

async function empezar(){
  if(abriendo||grabando)return;abriendo=true;$('e-grabar').hidden=true;
  try{await abrir()}catch(e){abriendo=false;cerrar();$('e-grabar').textContent=porque(e);$('e-grabar').hidden=false;return}
  abriendo=false;trozos=[];pico=0;grabando=true;inicio=performance.now();pinta();window.scrollTo(0,0);reloj()}
function reloj(){
  if(!grabando){$('b-nivel').style.transform='scaleX(0)';return}
  var s=(performance.now()-inicio)/1000;$('g-reloj').textContent=seg(Math.floor(s));
  $('b-nivel').style.transform='scaleX('+Math.max(0,Math.min(1,(db(pico)+54)/54))+')';pico*=.7;
  if(s>MAX)return terminar();
  setTimeout(reloj,50)}
function terminar(){
  if(!grabando)return;grabando=false;
  var r=revisar(juntar(),ctx.sampleRate,cual);
  if(r.fallo){pinta(r.fallo);return}
  tomas[cual]=r;guardar();pinta()}
function cancelar(m){grabando=false;trozos=[];pinta(m)}
$('g-boton').onclick=function(){
  if(grabando)return terminar();
  if(!tomas[cual])return empezar();
  var f=falta();if(f<0)final();else mostrar(f)};
$('g-otra').onclick=empezar;
$('g-lista').onclick=function(){final()};
document.addEventListener('visibilitychange',function(){if(document.hidden&&grabando)cancelar('La grabación se detuvo al salir de la página. Graba este texto otra vez.')});
window.addEventListener('pagehide',cerrar);

/* Final */
function final(){
  suelta();cerrar();ver('p-final');$('f-seguro').hidden=true;
  var s=0,mal=0,l=$('f-lista'),f=falta();l.textContent='';
  TEXTOS.forEach(function(t,i){var k=tomas[i];if(k){s+=k.dur;if(k.avisos.length)mal++}
    var li=document.createElement('li'),d=document.createElement('div'),m=document.createElement('small'),b=document.createElement('button');
    d.textContent=i===0?'Permiso':texto(i).split(' ').slice(0,6).join(' ')+'…';
    m.textContent=!k?'Falta grabar':(i?t[0][0].toUpperCase()+t[0].slice(1)+', ':'')+seg(k.dur)+(k.avisos.length?'. '+k.avisos[0]:'');
    b.textContent=k?'Revisar':'Grabar';b.setAttribute('aria-label',b.textContent+' texto '+(i+1));b.onclick=function(){mostrar(i,true)};d.append(m);li.append(d,b);l.append(li)});
  $('p-final').querySelector('h2').textContent=f<0?'Tu voz está grabada':'Te faltan textos por grabar';
  $('f-resumen').textContent='Tienes '+seg(s)+' de grabación.'+(mal?' '+(mal===1?'Un texto tiene':mal+' textos tienen')+' algo por mejorar; repetirlo ayuda a que la voz salga más real.':'');
  $('f-bajar').disabled=f>=0}

/* ZIP sin compresión */
var CRC=(function(){for(var t=[],n=0;n<256;n++){for(var c=n,k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(b){for(var c=~0,i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return ~c>>>0}
function zip(archivos){
  var partes=[],indice=[],o=0,te=new TextEncoder();
  archivos.forEach(function(a){var n=te.encode(a[0]),c=new Uint8Array(a[1]),k=crc(c);
    function cab(central){var h=new DataView(new ArrayBuffer(central?46:30)),p=central?2:0;
      h.setUint32(0,central?0x02014b50:0x04034b50,true);if(central)h.setUint16(4,20,true);
      h.setUint16(4+p,20,true);h.setUint16(6+p,0x800,true);h.setUint16(12+p,0x21,true);
      h.setUint32(14+p,k,true);h.setUint32(18+p,c.length,true);h.setUint32(22+p,c.length,true);h.setUint16(26+p,n.length,true);
      if(central)h.setUint32(42,o,true);return h.buffer}
    indice.push(cab(true),n);partes.push(cab(false),n,c);o+=30+n.length+c.length});
  var t=0;indice.forEach(function(x){t+=x.byteLength});
  var f=new DataView(new ArrayBuffer(22));f.setUint32(0,0x06054b50,true);f.setUint16(8,archivos.length,true);f.setUint16(10,archivos.length,true);f.setUint32(12,t,true);f.setUint32(16,o,true);
  return new Blob(partes.concat(indice,[f.buffer]),{type:'application/zip'})}
$('f-bajar').onclick=function(){
  var datos={formato:'agilmente-voz-1',nombre:nombre,fecha:new Date().toISOString(),tomas:[]},ar=[];
  TEXTOS.forEach(function(t,i){var k=tomas[i],n=('0'+i).slice(-2)+'-'+t[0]+'.wav';ar.push([n,k.wav]);
    datos.tomas.push({archivo:n,tono:t[0],texto:texto(i),segundos:+k.dur.toFixed(2),limpieza_db:k.limpieza,avisos:k.avisos})});
  ar.unshift(['voz.json',new TextEncoder().encode(JSON.stringify(datos,null,1))]);
  var a=document.createElement('a'),u=URL.createObjectURL(zip(ar));a.href=u;
  a.download='voz-'+(nombre.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'agilmente')+'.zip';
  document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)};
$('f-borrar').onclick=function(){$('f-seguro').hidden=false;$('f-no').focus()};
$('f-no').onclick=function(){$('f-seguro').hidden=true;$('f-borrar').focus()};
$('f-si').onclick=async function(){await base(function(c){return c.clear()});tomas={};nombre='';$('f-inicio').reset();ver('p-inicio')};

/* Retomar una sesión anterior */
base(function(c){return c.get('sesion')}).then(function(s){
  if(!s||!s.nombre||nombre)return;nombre=s.nombre;tomas=s.tomas||{};
  if(!$('nombre').value)$('nombre').value=nombre;
  if(falta()<0)final()});
})();
