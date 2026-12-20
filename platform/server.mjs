import {createServer} from 'node:http'
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {mkdirSync,readFileSync,existsSync,statSync,createReadStream} from 'node:fs'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {WebSocketServer} from 'ws'
import {store,ensure} from './store.mjs'
const digest=x=>createHash('sha256').update(x).digest('hex')
const derive=(pw,salt)=>promisify(scrypt)(pw,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.wasm':'application/wasm','.svg':'image/svg+xml','.txt':'text/plain','.webmanifest':'application/manifest+json'}
export function launch({file=':memory:',port=0,host='127.0.0.1',origin}={}){
 const state=store(file),{stmt,command,tick,authorized}=state
 const sockets=new WebSocketServer({noServer:true,maxPayload:32768,perMessageDeflate:false})
 const rates=new Map()
 let pending=0
 const matches=req=>req.headers.origin===(origin||'http://127.0.0.1:'+server.address().port)
 const session=req=>digest(req.headers.cookie?.match(/(?:^|; *)okul=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
 const user=token=>stmt('SELECT account FROM sessions WHERE token=? AND until>?').get(token,Date.now())?.account
 function limit(key,max){
   const item=rates.get(key)||{until:0,count:0}
   if(item.until<Date.now()){item.until=Date.now()+60000;item.count=0}
   rates.set(key,item)
   ensure(++item.count<=max,'Çok fazla istek. Bir dakika bekleyin.')
 }
 function notify(school){
  for(const ws of sockets.clients)if(ws.school===school){
   if(!user(ws.token)||!authorized(ws.uid,school)){ws.close(4001);continue}
   if(ws.bufferedAmount<65536)ws.send('refresh')
  }
 }
 const failure=e=>e.code||e.constructor!==Error?'İstek işlenemedi.':e.message
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' ws: wss:")
  function reply(data,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  try{
   const url=new URL(req.url,'http://localhost'),path=url.pathname,token=session(req),uid=user(token)
   if(req.method==='GET'){
    if(path==='/api/session')return reply({logged:!!uid})
    let name=path==='/'?'index.html':path.slice(1)
    let target=resolve('school-web',name)
    if(!/^[a-zA-Z0-9_.-]+$/.test(name)||!existsSync(target)||!statSync(target).isFile())return reply({},404)
    res.setHeader('Content-Type',types[extname(name)]||'application/octet-stream')
    return createReadStream(target).pipe(res)
   }
   if(req.method!=='POST'||!matches(req)||req.headers['content-type']!=='application/json')return reply({},403)
   let chunks=[],size=0
   for await(const x of req){size+=x.length;ensure(size<=32768,'İstek çok büyük.');chunks.push(x)}
   const a=JSON.parse(Buffer.concat(chunks).toString())
   if(path==='/api/auth'){
    const cookie=(v,age)=>res.setHeader('Set-Cookie','okul='+v+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Strict'+(origin?.startsWith('https:')?'; Secure':''))
    if(a.op==='logout'){
     stmt('DELETE FROM sessions WHERE token=?').run(token);cookie('',0)
     for(let ws of sockets.clients)if(ws.token===token)ws.close(4001)
     return reply({})
    }
    limit(req.socket.remoteAddress,40)
    ensure(pending<4,'Sunucu meşgul. Tekrar deneyin.')
    if(a.op==='delete'){
     ensure(uid&&typeof a.password==='string'&&a.password.length<=128)
     const account=stmt('SELECT * FROM accounts WHERE id=?').get(uid)
     ensure(account&&timingSafeEqual(await derive(a.password,account.salt),Buffer.from(account.digest,'hex')),'Parola hatalı.')
     ensure(user(token)===uid)
     state.removeAccount(uid)
     cookie('',0)
     for(const ws of sockets.clients)if(ws.uid===uid)ws.close(4001)
     return reply({})
    }
    ensure(typeof a.handle==='string')
    const name=a.handle.trim().toLowerCase()
    ensure(['register','login'].includes(a.op)&&/^[a-z0-9._-]{4,32}$/.test(name)&&typeof a.password==='string'&&a.password.length>=12&&a.password.length<=128,'Kullanıcı adını ve parolayı kontrol edin.')
    limit('name:'+name,8)
    const account=stmt('SELECT * FROM accounts WHERE handle=?').get(name)
    const salt=account?.salt||randomBytes(16).toString('hex')
    pending++
    let value
    try{value=await derive(a.password,salt)}finally{pending--}
    let id=account?.id
    if(a.op==='register'){
     ensure(!account,'Bu kullanıcı adı alınmış.')
     id=randomUUID();stmt('INSERT INTO accounts VALUES(?,?,?,?)').run(id,name,salt,value.toString('hex'))
    }else ensure(account&&timingSafeEqual(value,Buffer.from(account.digest,'hex')),'Kullanıcı adı veya parola hatalı.')
    const raw=randomBytes(32).toString('hex')
    stmt('DELETE FROM sessions WHERE token=? OR until<=?').run(token,Date.now())
    stmt('INSERT INTO sessions VALUES(?,?,?)').run(digest(raw),id,Date.now()+43200000)
    cookie(raw,43200);return reply({logged:true})
   }
   if(!uid)return reply({error:'Oturum sona erdi. Tekrar giriş yapın.'},401)
   if(path!=='/api/school')return reply({},404)
   limit(uid,500)
   if(['create','join','team','invite'].includes(a.op))limit('access:'+uid,25)
   const data=command(uid,a)
   reply(data)
   if(!['list','read'].includes(a.op)){
    notify(data.id)
    if(a.op==='team')notify(a.code.split('.')[0])
   }
  }catch(e){reply({error:failure(e)},400)}
 })
 server.on('upgrade',(req,socket,head)=>{
  try{
   const token=session(req),uid=user(token),url=new URL(req.url,'http://localhost'),school=url.searchParams.get('school')
   if(!matches(req)||url.pathname!=='/live'||!uid||!school||!authorized(uid,school))return socket.destroy()
   sockets.handleUpgrade(req,socket,head,ws=>{
    Object.assign(ws,{school,uid,token,alive:true})
    ws.on('error',()=>ws.terminate())
    ws.on('pong',()=>ws.alive=true)
    ws.on('message',raw=>{
     try{
      ensure(user(token)===uid&&authorized(uid,school));limit('ws:'+uid,150)
      const a=JSON.parse(raw.toString())
      ensure(['move','resign'].includes(a.op))
      command(uid,{...a,school})
      ws.send('ok');notify(school)
     }catch(e){ws.send(JSON.stringify({error:failure(e)}))}
    })
    ws.send('refresh')
   })
  }catch{socket.destroy()}
 })
 const heartbeat=setInterval(()=>{
  for(let ws of sockets.clients){
   if(!ws.alive||!user(ws.token)||!authorized(ws.uid,ws.school)){ws.terminate();continue}
   ws.alive=false;ws.ping()
  }
  for(let [k,v] of rates)if(v.until<Date.now())rates.delete(k)
 },20000)
 const timer=setInterval(()=>{try{for(let id of tick())notify(id)}catch(e){console.error('Saat hatası',e.code)}},500)
 server.on('close',()=>{clearInterval(timer);clearInterval(heartbeat);state.db.close()})
 server.listen(port,host)
 return {server,state,sockets}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077)
 mkdirSync('school-data',{recursive:true,mode:0o700})
 const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||8787),origin=process.env.ORIGIN
 if(host!=='127.0.0.1'&&!origin?.startsWith('https://'))throw Error('Dış erişim için HTTPS ORIGIN zorunludur.')
 launch({host,port,origin,file:'school-data/kasif.sqlite'})
 console.log('Satranç Kaşifi',origin||'http://127.0.0.1:'+port)
}
