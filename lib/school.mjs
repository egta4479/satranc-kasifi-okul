import {startClock,remaining,adjudicate,flag} from './clock.mjs'
import {Chess} from './chess.mjs'
const id=()=>crypto.randomUUID()
function check(x,msg="Bu işlem için yetkiniz yok."){if(!x)throw Error(msg)}
function label(x){check(typeof x==='string'&&x.trim().length>=2&&x.length<=54,'2 ile 54 karakter arasında bir ad girin.');return x.trim()}
export function create(name,uid,nick){
 return {id:id(),name:label(name),members:[{uid,name:label(nick),role:'Yönetici',id:id()}],invites:[],groups:[],kids:[],events:[]}
}
export function scores(e){
 let t=Object.fromEntries(e.players.map((k,i)=>[k.id,{...k,i,pts:0,wins:0,games:0,byes:0,opp:[],balance:0}]))
 for(let {a,b,result:r} of e.rounds.flat()){
 let x=t[a],y=t[b]
 if(!b){x.byes++;if(e.type!=='Eleme'&&e.type!=='Lig')x.pts++;continue}
 if(!r)continue
 x.balance++;y.balance--;x.games++;y.games++;x.opp.push(b);y.opp.push(a)
 if(r==='½'){x.pts+=.5;y.pts+=.5}else{let w=r==='1-0'?x:y;w.pts++;w.wins++}
 }
 for(let x of Object.values(t))x.bh=x.opp.reduce((n,k)=>n+t[k].pts,0)
 return Object.values(t).sort((a,b)=>b.pts-a.pts||b.bh-a.bh||b.wins-a.wins||a.i-b.i)
}
export const ready=e=>e.rounds.at(-1)?.every(g=>g.result)
export const done=e=>ready(e)&&e.rounds.length===e.limit
export const win=g=>g.result==='0-1'?g.b:g.a
export function next(e){
 check(!done(e)&&(!e.rounds.length||ready(e)),'Önce tüm sonuçları kaydedin.')
 let n=e.rounds.length,p=e.players.map(x=>x.id),r=[],t=scores(e)
 function add(a,b){r.push({id:id(),a,b,result:b?'':'Bay',moves:[]})}
 if(e.type==='Lig'){
 if(p.length%2)p.push(null)
 for(let i=0;i<n;i++)p.splice(1,0,p.pop())
 while(p.length){let a=p.shift(),b=p.pop();if(!a||!b)add(a||b,null);else if(!r.length&&n%2)add(b,a);else add(a,b)}
 }else if(e.type==='Eleme'){
 if(n)p=e.rounds.at(-1).map(win)
 let count=2**Math.ceil(Math.log2(p.length))-p.length
 while(count--)add(p.shift(),null)
 while(p.length)add(p.shift(),p.pop())
 }else{
 let budget=60000
 const recent=new Map(t.map(x=>[x.id,e.rounds.slice(-2).map(r=>{
   let g=r.find(g=>g.b&&(g.a===x.id||g.b===x.id))
   return !g?0:g.a===x.id?1:-1
 }).reduce((a,b)=>a+b,0)]))
 const color=(x,side)=>Math.abs(x.balance+side)*2+(recent.get(x.id)===side*2?15:0)
 const cost=(x,y)=>color(x,1)+color(y,-1)
 const priority=(x,y)=>100*Math.abs(x.pts-y.pts)+Math.min(cost(x,y),cost(y,x))
 function pair(list){
 if(!list.length)return []
 if(--budget<0)return null
 let [x,...rest]=list
 for(let y of rest.filter(y=>!x.opp.includes(y.id)).sort((a,b)=>priority(x,a)-priority(x,b))){
 let tail=pair(rest.filter(k=>k!==y))
 if(tail)return [[x,y],...tail]
 }return null
 }
 let pairs
 if(t.length%2){for(let z of [...t].reverse().filter(x=>!x.byes)){pairs=pair(t.filter(x=>x!==z));if(pairs){add(z.id,null);break}}}
 else pairs=pair(t)
 check(pairs,'Tekrarsız eşleşme bulunamadı. Mevcut sıralamayla bitirebilirsiniz.')
 for(let [x,y] of pairs)cost(y,x)<cost(x,y)?add(y.id,x.id):add(x.id,y.id)
 }
 for(let g of r) startClock(e,g)
 e.rounds.push(r.sort((a,b)=>Number(!a.b)-Number(!b.b)))
}
export function run(s,uid,a,now=Date.now()){
 let m=s.members.find(x=>x.uid===uid),admin=m?.role==='Yönetici',staff=admin||m?.role==='Öğretmen'
 if(a.op==='join'){
 let v=s.invites.find(x=>x.code===a.code&&x.until>Date.now())
 check(!m&&v,'Davet geçersiz, süresi dolmuş veya zaten üyesiniz.')
 s.members.push({uid,name:label(a.name),role:v.role,kid:v.kid,id:id()});s.invites=s.invites.filter(x=>x!==v);return
 }
 check(m)
 let e=s.events.find(x=>x.id===a.event),g=e?.rounds.at(-1)?.[a.index]
 if(['result','move','resign','finish','start'].includes(a.op))check(e&&!done(e),'Turnuva sona erdi. Sonuçlar kilitli.')
 if(a.op==='move'||a.op==='resign'){
 check(Number.isInteger(a.index)&&a.index>=0)

 check(e?.online&&g&&g.b&&!g.result&&e.rounds.length===a.round&&a.ply===g.moves.length,'Tahtayı yenileyin.')
 check(m.role==='Oyuncu'&&[g.a,g.b].includes(m.kid))
 if(flag(e,g,now))return
 if(a.op==='resign')return adjudicate(e,g,m.kid===g.a?'0-1':'1-0',now,'Terk')
 check(m.kid===(g.moves.length%2?g.b:g.a))
 if(g.time){
   let i=g.moves.length%2
   g.spent.push(Math.max(0,now-g.since))
   g.time=remaining(g,now)
   g.time[i]+=e.increment*1000
   g.since=now
 }
 let c=new Chess()
 try{for(let x of g.moves)c.move(x);g.moves.push(c.move({from:a.from,to:a.to,promotion:a.promotion||'q'}).san)}catch{throw Error('Bu hamle yapılamaz.')}
 if(c.isCheckmate())adjudicate(e,g,c.turn()==='b'?'1-0':'0-1',now,'Mat')
 else if(c.isDraw())adjudicate(e,g,'½',now,'Beraberlik')
 return
 }
 check(staff)
 switch(a.op){
 case 'group':{let name=label(a.name);check(!s.groups.includes(name),'Bu sınıf zaten var.');s.groups.push(name);break}
 case 'kid':check(s.groups.includes(a.group),'Bir sınıf seçin.')
 for(let l of String(a.name||'').split('\n').filter(x=>x.trim())){
 let name=label(l);check(!s.kids.some(x=>x.name.toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')),name+' zaten kayıtlı. Farklı bir takma ad kullanın.')
 s.kids.push({id:id(),name,group:a.group})}break
 case 'erase':{
 check(admin&&s.kids.some(x=>x.id===a.kid))
 check(!s.events.some(e=>!done(e)&&e.players.some(x=>x.id===a.kid)),'Önce öğrencinin turnuvalarını bitirin.')
 s.kids=s.kids.filter(x=>x.id!==a.kid)
 s.members=s.members.filter(x=>x.kid!==a.kid)
 s.invites=s.invites.filter(x=>x.kid!==a.kid)
 for(let e of s.events){
   const player=e.players.find(x=>x.id===a.kid)
   if(!player)continue
   const replacement=id()
   e.players=e.players.map(x=>x===player?{id:replacement,name:'Silinen oyuncu'}:x)
   for(let g of e.rounds.flat())for(let key of ['a','b'])if(g[key]===a.kid)g[key]=replacement
 }
 break
 }
 case 'invite':check(admin&&['Öğretmen','Oyuncu','Veli'].includes(a.role))
 check(a.role==='Öğretmen'||s.kids.some(x=>x.id===a.kid),'Oyuncu seçin.')
 s.invites=s.invites.filter(x=>x.until>Date.now())
 s.invites.unshift({role:a.role,kid:a.role==='Öğretmen'?null:a.kid,code:s.id+'.'+id(),until:Date.now()+604800000});break
 case 'revoke':check(admin);s.members=s.members.filter(x=>x.id!==a.id||x.role==='Yönetici');s.invites=s.invites.filter(x=>x.code!==a.code);break
 case 'event':{
 check(Array.isArray(a.ids))
 let minutes=Number(a.minutes??10),increment=Number(a.increment??5)
 check([1,3,5,10,15,30,60].includes(minutes)&&[0,1,2,3,5,10,30].includes(increment),'Geçersiz zaman kontrolü.')

 check(['İsviçre','Lig','Eleme'].includes(a.type))
 let players=s.kids.filter(x=>a.ids.includes(x.id)),n=players.length
 check(n>=2&&n<=100,'2–100 oyuncu seçin.')
 for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[players[i],players[j]]=[players[j],players[i]]}
 let max=Math.floor((n+1)/2)
 let limit=a.type==='Lig'?n-1+n%2:a.type==='Eleme'?Math.ceil(Math.log2(n)):Math.min(max,Number(a.limit))
 check(Number.isInteger(limit)&&limit>0&&limit<=12+(a.type==='Lig'?100:0),'Tur sayısını kontrol edin.')
 s.events.unshift({id:id(),name:label(a.name),type:a.type,online:!!a.online,minutes,increment,season:a.season?label(a.season):String(new Date(now).getFullYear()),players,limit,rounds:[]});break}
 case 'start':check(e);next(e);break
 case 'finish':check(e&&ready(e)&&e.type==='İsviçre');e.limit=e.rounds.length;break
 case 'result':check(Number.isInteger(a.index)&&g?.b&&e.rounds.length===a.round&&['1-0','0-1',...(e.type==='Eleme'?[]:['½'])].includes(a.result));check(!e.online||!g.result,'Otomatik sonuç değiştirilemez.')
 adjudicate(e,g,a.result,now,'Hakem');break
 default:throw Error('Geçersiz işlem.')
 }
}
export function view(s,uid){
 let me=s.members.find(x=>x.uid===uid);check(me)
 let admin=me.role==='Yönetici',staff=admin||me.role==='Öğretmen'
 let {uid:_,...self}=me
 return {...s,me:self,members:admin?s.members.map(({uid,...x})=>x):[],invites:admin?s.invites.filter(x=>x.until>Date.now()):[],
 groups:staff?s.groups:[],kids:s.kids.filter(x=>staff||x.id===me.kid),events:staff?s.events:s.events.filter(e=>e.players.some(x=>x.id===me.kid)).map(e=>({...e,players:e.players.map((x,i)=>x.id===me.kid?x:{name:'Oyuncu '+(i+1),id:x.id}),rounds:e.rounds.map(r=>r.map(g=>[g.a,g.b].includes(me.kid)?g:{...g,moves:[]}))}))}
}
