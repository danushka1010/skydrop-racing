// The invite fragment stays in the browser. Signalling and fallback packets use a room key.
const enc=new TextEncoder(),dec=new TextDecoder(),bytes=s=>enc.encode(s)
const word=n=>[n>>8,n&255],str=s=>[...word(bytes(s).length),...bytes(s)]
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('')
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const servers=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt']
function socket(id,server,topic,deliver,drop){
 let ws=new WebSocket(servers[server],'mqtt'),opened=false,alive=true,ready
 ws.binaryType='arraybuffer'
 const send=(type,data)=>{
  if(ws.readyState!==1||ws.bufferedAmount>48000)return
  let size=data.length,head=[type]
  do{let b=size%128;size=Math.floor(size/128);head.push(size?b|128:b)}while(size)
  ws.send(new Uint8Array([...head,...data]))
 }
 const connected=new Promise((resolve,reject)=>{
  ready=resolve
  let timeout=setTimeout(()=>{if(!opened){reject();ws.close()}},8000)
  ws.onclose=()=>{clearTimeout(timeout);if(!opened)reject();else if(alive)drop()}
  ws.onerror=()=>{if(!opened)reject()}
  ws.onopen=()=>send(16,[...str('MQTT'),4,2,0,35,...str('sd'+id)])
  ws.onmessage=e=>{
   let a=new Uint8Array(e.data),p=0
   while(p<a.length){
    let type=a[p++]>>4,size=0,k=1,x
    do{x=a[p++];size+=(x&127)*k;k*=128}while(x&128&&k<=2097152)
    let end=p+size
    if(end>a.length||size>32768)return
    if(type===2){
      if(a[p+1]!==0)return ws.close()
      send(130,[0,1,...str(topic.in),0])
    }else if(type===9){
      if(a[p+2]===128)return ws.close()
      opened=true;clearTimeout(timeout);ready()
    }else if(type===3)deliver(a.slice(p+2+a[p]*256+a[p+1],end))
    p=end
   }
  }
 })
 return {connected,send:a=>send(48,[...str(topic.out),...a]),close:()=>{alive=false;send(224,[]);ws.close()}}
}
const $=id=>document.getElementById(id)
export function multiplayer(begin,end,ondata,snapshot){
 let room=null,invite=location.hash.slice(6),serial=0
 const invited=/^#join=[01][a-f0-9]{32}$/.test(location.hash)
 const status=t=>$('netstatus').textContent=t
 const ui=b=>{$('lobby').hidden=!b}
 const state={online:false,host:false,until:0,send:obj=>room?.send(obj),open:()=>ui(true)}
 function leave(txt=''){
  serial++
  let old=room;room=null
  if(old){old.send({quit:1});setTimeout(old.close,180)}
  if(state.online){state.online=false;state.until=0;end()}
  $('duo').textContent='Вдвоём';$('livenet').hidden=true
  $('truckChoice').hidden=false;$('makeRoom').hidden=false;$('joinRoom').hidden=!invited;$('share').hidden=true
  $('cancelRoom').textContent='Закрыть';status(txt||'Создай комнату и отправь другу ссылку. Выбери стартовую машину для обоих.')
  ui(!!txt)
 }
 async function connect(host){
  let ticket=++serial
  $('truckChoice').hidden=$('makeRoom').hidden=$('joinRoom').hidden=true
  status('Соединяемся…')
  try{
   const id=hex(random(8)),secret=host?random(16):new Uint8Array(invite.slice(1).match(/../g).map(x=>parseInt(x,16)))
   const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt'])
   const prefix='skydrop/v4/'+hex(new Uint8Array(await crypto.subtle.digest('SHA-256',secret))).slice(0,32)+'/'
   let initial=host?Number($('trucks').value):0,peer='',sock,last=Date.now(),tick,pc,dc,seq=0,lastSeq=-1,signalQueue=[],joined=false,closed=false
   const topic={in:prefix+(host?'a':'b'),out:prefix+(host?'b':'a')}
   let server=host?0:Number(invite[0])
   async function relay(obj){
    let iv=random(12)
    let b=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes(JSON.stringify({id,to:peer,...obj})))
    if(!closed)sock?.send([...iv,...new Uint8Array(b)])
   }
   function send(obj){
    const data={n:seq++,...obj}
    if(dc?.readyState==='open'&&Date.now()-last<2700&&dc.bufferedAmount<26000){
     try{dc.send(JSON.stringify(data));return}catch{}
    }
    relay(data).catch(()=>{})
   }
   function channel(c){
    dc=c
    c.onmessage=e=>{try{if(ticket===serial&&e.data.length<4096)handle(JSON.parse(e.data))}catch{}}
   }
   function setup(){
    if(!window.RTCPeerConnection)return
    try{
     pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
     pc.onicecandidate=e=>{if(e.candidate)relay({ice:e.candidate.toJSON()})}
     pc.ondatachannel=e=>channel(e.channel)
     if(host){
      channel(pc.createDataChannel('race',{ordered:false,maxRetransmits:1}))
      pc.createOffer().then(async offer=>{await pc.setLocalDescription(offer);await relay({desc:offer})}).catch(()=>{})
     }
    }catch{}
   }
   function start(){
    if(joined)return
    joined=state.online=true;state.host=host;last=Date.now();state.until=performance.now()+3200
    ui(false);$('duo').textContent='В сети · 2';$('livenet').hidden=false
    $('cancelRoom').textContent='Выйти из заезда'
    $('share').hidden=true;status('Вы в одном заезде. Пока открыто меню, друг может продолжать движение.')
    begin(host,initial);setup()
   }
   function handle(a){
    last=Date.now()
    if(a.quit){leave('Друг вышел из заезда.');return}
    if(a.busy){leave('В комнате уже два гонщика.');return}
    if(a.hello&&host){
      if(peer&&peer!==a.id){relay({busy:1,to:a.id});return}
      peer=a.id;relay({ready:1,initial});return
    }
    if(a.ready&&!host){initial=Number.isInteger(a.initial)&&a.initial>=0&&a.initial<9?a.initial:0;peer=a.id;relay({ok:1});return}
    if(a.ok&&host){relay({go:1});start();return}
    if((a.go||a.p)&&!host&&!joined&&peer){start();return}
    if(!joined)return
    if(a.p){if(a.n<=lastSeq)return;lastSeq=a.n}
    ondata(a)
   }
   async function receive(a){
    if(ticket!==serial||a.length<29)return
    try{
     let data=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))
     let obj=JSON.parse(dec.decode(data))
     if(ticket!==serial||obj.id===id||obj.to&&obj.to!==id||peer&&obj.id!==peer&&!obj.hello)return
     if(obj.desc&&pc){
       await pc.setRemoteDescription(obj.desc)
       if(obj.desc.type==='offer'){
        let answer=await pc.createAnswer();await pc.setLocalDescription(answer);await relay({desc:answer})
       }
       for(let i of signalQueue)await pc.addIceCandidate(i)
       signalQueue=[];return
     }
     if(obj.ice&&pc){if(pc.remoteDescription)await pc.addIceCandidate(obj.ice);else signalQueue.push(obj.ice);return}
     handle(obj)
    }catch{}
   }
   function close(){closed=true;clearInterval(tick);sock?.close();pc?.close()}
   function dropped(){if(ticket===serial&&dc?.readyState!=='open')leave('Соединение прервалось. Создай комнату заново.')}
   for(;;){
    sock=socket(id,server,topic,receive,dropped)
    try{await sock.connected;break}catch{sock.close();if(!host||++server>=servers.length)throw Error()}
   }
   if(ticket!==serial){close();return}
   room={close,send}
   if(host){
    let url=location.protocol==='file:'?'https://danushka1010.github.io/skydrop-racing/':location.href.split('#')[0]
    $('invite').value=url+'#join='+server+hex(secret);$('share').hidden=false
    status('Оставь эту вкладку открытой. Когда друг войдёт по ссылке, начнётся отсчёт.')
   }else status('Ждём создателя комнаты…')
   let sent=0,ping=0
   tick=setInterval(()=>{
    if(ticket!==serial)return
    let t=Date.now()
    if(!joined){
     if(!host&&t-last>25000)return leave('Комната не отвечает. Попроси друга создать новую ссылку.')
     if(!host&&t-sent>720){relay({hello:1});sent=t}
     else if(host&&t-sent>12000){relay({alive:1});sent=t}
     return
    }
    if(t-ping>15000){ping=t;relay({alive:1})}
    if(t-last>15000)return leave('Потеряна связь со вторым игроком.')
    if(t-sent>=(dc?.readyState==='open'?32:95)){
      sent=t;send({p:snapshot()})
    }
   },33)
  }catch{if(ticket===serial)leave('Нет связи с сервером комнат. Попробуй подключиться ещё раз.')}
 }
 $('duo').onclick=()=>ui(true)
 $('makeRoom').onclick=()=>connect(true)
 $('joinRoom').onclick=()=>connect(false)
 $('cancelRoom').onclick=()=>leave()
 $('hideRoom').onclick=()=>{if(state.online)ui(false);else leave()}
 $('copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText($('invite').value);$('copyLink').textContent='Скопировано'}catch{$('invite').select()}
  setTimeout(()=>$('copyLink').textContent='Скопировать',2000)
 }
 if(invited){$('joinRoom').hidden=false;status('Тебя пригласили в заезд. Стартовую машину выбирает создатель комнаты.');ui(true)}
 return state
}
