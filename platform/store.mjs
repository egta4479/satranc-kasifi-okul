import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {create,run,view,done} from '../lib/school.mjs'
import {flag} from '../lib/clock.mjs'
import {tasks} from './tasks.mjs'
export function ensure(ok,message='Bu işlem için yetkiniz yok.'){
 if(!ok)throw new Error(message)
}
const types=['members','kids','invites','events','games','assignments','attempts','passes']
const keyOf={members:'uid',kids:'id',invites:'code',events:'id',games:'id',assignments:'id',attempts:'id',passes:'code'}
export function store(file){
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,handle TEXT UNIQUE,salt TEXT,digest TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT REFERENCES accounts ON DELETE CASCADE,until INTEGER);
 CREATE TABLE IF NOT EXISTS schools(id TEXT PRIMARY KEY,name TEXT,groups_json TEXT,rev INTEGER);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,school TEXT REFERENCES schools ON DELETE CASCADE,actor TEXT,op TEXT,stamp INTEGER,detail TEXT);
 CREATE INDEX IF NOT EXISTS log_school ON audit(school,id);
 CREATE TABLE IF NOT EXISTS deadlines(school TEXT,game TEXT,at INTEGER,PRIMARY KEY(school,game));
 CREATE INDEX IF NOT EXISTS timeout_at ON deadlines(at);`)
 for(const type of types)db.exec(`CREATE TABLE IF NOT EXISTS ${type}(school TEXT REFERENCES schools ON DELETE CASCADE,k TEXT,data TEXT NOT NULL,PRIMARY KEY(school,k))`)
 db.exec('CREATE INDEX IF NOT EXISTS memberships ON members(k)')
 const statements=new Map()
 function stmt(sql){if(!statements.has(sql))statements.set(sql,db.prepare(sql));return statements.get(sql)}
 function tx(f){
  db.exec('BEGIN IMMEDIATE')
  try{let result=f();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
 }
 function load(id){
  const row=stmt('SELECT * FROM schools WHERE id=?').get(id)
  ensure(row,'Okul veya davet bulunamadı.')
  const s={id,name:row.name,rev:row.rev,groups:JSON.parse(row.groups_json)}
  for(const type of types)s[type]=stmt('SELECT data FROM '+type+' WHERE school=? ORDER BY rowid').all(id).map(x=>JSON.parse(x.data))
  s.events.reverse();s.invites.reverse();s.assignments.reverse()
  let map=new Map(s.games.map(g=>[g.id,g]))
  for(const e of s.events)e.rounds=e.rounds.map(r=>r.map(k=>map.get(k)))
  delete s.games
  return s
 }
 function rows(s){
  const result={}
  for(const type of types){
   let list=type==='games'?s.events.flatMap(e=>e.rounds.flat()):s[type]||[]
   if(type==='events')list=list.map(e=>({...e,rounds:e.rounds.map(r=>r.map(g=>g.id))}))
   result[type]=new Map(list.map(x=>[x[keyOf[type]],JSON.stringify(x)]))
  }
  return result
 }
 function save(s,before,actor,op,detail={}){
  s.rev=(s.rev||0)+1
  stmt('INSERT INTO schools VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,groups_json=excluded.groups_json').run(s.id,s.name,JSON.stringify(s.groups),s.rev)
  const after=rows(s)
  for(const type of types){
   const old=before?.[type]||new Map()
   for(let k of old.keys())if(!after[type].has(k))stmt('DELETE FROM '+type+' WHERE school=? AND k=?').run(s.id,k)
   for(let [k,data] of after[type])if(data!==old.get(k)){
    stmt('INSERT INTO '+type+' VALUES(?,?,?) ON CONFLICT(school,k) DO UPDATE SET data=excluded.data').run(s.id,k,data)
    if(type==='games'){
     let g=JSON.parse(data)
     if(g.time&&!g.result)stmt('INSERT OR REPLACE INTO deadlines VALUES(?,?,?)').run(s.id,k,g.since+g.time[g.moves.length%2])
     else stmt('DELETE FROM deadlines WHERE school=? AND game=?').run(s.id,k)
    }
   }
  }
  stmt('INSERT INTO audit(school,actor,op,stamp,detail) VALUES(?,?,?,?,?)').run(s.id,actor,op,Date.now(),JSON.stringify(detail))
 }
 function present(s,uid){
  const out=view(s,uid),admin=out.me.role==='Yönetici',staff=admin||out.me.role==='Öğretmen'
  out.assignments=(s.assignments||[]).filter(x=>staff||x.ids.includes(out.me.kid)).map(x=>staff?x:{...x,ids:[out.me.kid]})
  out.attempts=(s.attempts||[]).filter(x=>staff||x.kid===out.me.kid)
  out.passes=admin?(s.passes||[]).filter(x=>x.until>Date.now()):[]
  out.audit=admin?stmt('SELECT actor,op,stamp,detail FROM audit WHERE school=? ORDER BY id DESC LIMIT 120').all(s.id).map(x=>({...x,detail:JSON.parse(x.detail)})):[]
  out.now=Date.now()
  return out
 }
 function authorized(uid,id){return !!stmt('SELECT 1 FROM members WHERE school=? AND k=?').get(id,uid)}
 function command(uid,a,now=Date.now()){
  if(a.op==='list')return {list:stmt('SELECT id,name FROM schools JOIN members ON id=school WHERE k=?').all(uid)}
  return tx(()=>{
   if(a.op==='create'){
    const s=create(a.name,uid,a.nick)
    save(s,null,s.members[0].id,'create')
    return present(s,uid)
   }
   let id=a.op==='join'?String(a.code).split('.')[0]:a.school
   ensure(typeof id==='string'&&(a.op==='join'||authorized(uid,id)))
   const s=load(id),me=s.members.find(x=>x.uid===uid)
   if(a.op==='read')return present(s,uid)
   const admin=me?.role==='Yönetici',staff=admin||me?.role==='Öğretmen'
   const e=s.events.find(x=>x.id===a.event),g=e?.rounds.at(-1)?.[a.index]
   if(!['move','resign','join','answer','result'].includes(a.op))ensure(a.rev===s.rev,'Okul bilgileri güncellendi. Yenileyip tekrar deneyin.')
   if(['move','resign','result'].includes(a.op))ensure(Number.isInteger(a.index)&&g&&g.id===a.game&&(a.replay||0)===(g.replays||0)&&g.result===a.previous,'Masa değişti. Yenileyin.')
   const before=rows(s),detail={}
   if(e)detail.event=e.id
   if(g&&Number.isInteger(a.index)){detail.table=a.index+1;detail.round=e.rounds.length;detail.before=g.result}
   switch(a.op){
    case 'transfer':{
     const target=s.members.find(x=>x.id===a.member&&x.role==='Öğretmen')
     ensure(admin&&target)
     me.role='Öğretmen'
     target.role='Yönetici'
     s.invites=[];s.passes=[]
     break
    }
    case 'assign':{
     ensure(staff&&tasks.has(a.task))
     const ids=s.kids.filter(x=>!a.group||x.group===a.group).map(x=>x.id)
     ensure(ids.length,'Sınıfta öğrenci yok.')
     ensure(/^\d{4}-\d{2}-\d{2}$/.test(a.due)&&Number.isFinite(Date.parse(a.due)),'Teslim tarihi seçin.')
     s.assignments.unshift({id:randomUUID(),ids,task:a.task,due:a.due})
     break
    }
    case 'answer':{
     const assignment=s.assignments.find(x=>x.id===a.assignment)
     ensure(me?.role==='Oyuncu'&&assignment?.ids.includes(me.kid))
     const key=assignment.id+'.'+me.kid
     const old=s.attempts.find(x=>x.id===key)
     ensure(!old?.ok,'Bu çalışmayı tamamladın.')
     const solution=tasks.get(assignment.task).line.filter((_,i)=>i%2===0)
     ensure(Array.isArray(a.moves)&&a.moves.length>0&&a.moves.length<=solution.length)
     const ok=JSON.stringify(a.moves)===JSON.stringify(solution)
     if(!ok)ensure(a.moves.some((x,i)=>x!==solution[i]),'Çalışma henüz bitmedi.')
     s.attempts=s.attempts.filter(x=>x.id!==key)
     s.attempts.push({id:key,kid:me.kid,assignment:assignment.id,tries:(old?.tries||0)+1,ok,stamp:now})
     break
    }
    case 'erase':
     ensure(admin)
     s.attempts=s.attempts.filter(x=>x.kid!==a.kid)
     s.assignments=s.assignments.map(x=>({...x,ids:x.ids.filter(k=>k!==a.kid)})).filter(x=>x.ids.length)
     run(s,uid,a,now)
     break
    case 'pass':
     ensure(admin&&e&&!e.online&&!e.rounds.length)
     s.passes=s.passes.filter(x=>x.until>now&&x.event!==e.id)
     s.passes.push({event:e.id,code:s.id+'.'+randomUUID(),until:now+604800000})
     break
    case 'team':{
     ensure(admin&&Array.isArray(a.ids)&&typeof a.code==='string')
     const other=load(a.code.split('.')[0]),prior=rows(other)
     const pass=other.passes.find(x=>x.code===a.code&&x.until>now)
     const cup=other.events.find(x=>x.id===pass?.event)
     ensure(other.id!==s.id&&cup&&!cup.online&&!cup.rounds.length,'Davet geçersiz veya turnuva başlamış.')
     const team=s.kids.filter(x=>a.ids.includes(x.id))
     ensure(team.length&&team.length+cup.players.length<=100,'Takım büyüklüğünü kontrol edin.')
     ensure(!cup.players.some(x=>x.team===s.name),'Bu okul adına zaten kayıt var.')
     team.forEach((x,i)=>cup.players.push({id:randomUUID(),name:s.name+' · '+(i+1),team:s.name}))
     if(cup.type==='Lig')cup.limit=cup.players.length-1+cup.players.length%2
     if(cup.type==='Eleme')cup.limit=Math.ceil(Math.log2(cup.players.length))
     other.passes=other.passes.filter(x=>x!==pass)
     save(other,prior,'Misafir okul','team',{event:cup.id,count:team.length})
     detail.count=team.length
     break
    }
    default:
     if(a.op==='join'){
      const v=s.invites.find(x=>x.code===a.code)
      ensure(v&&(v.role!=='Oyuncu'||!s.members.some(x=>x.role==='Oyuncu'&&x.kid===v.kid)),'Geçersiz davet veya oyuncu zaten bağlı.')
     }
     if(a.op==='result'&&e?.online)ensure(admin,'Çevrimiçi hakem kararı yöneticiye aittir.')
     if(a.op==='start'&&e?.online)ensure(e.players.every(x=>s.members.some(m=>m.role==='Oyuncu'&&m.kid===x.id)),'Her oyuncuyu ayrı bir oyuncu hesabına bağlayın.')
     run(s,uid,a,now)
   }
   if(e&&done(e))e.closed=now
   if(g&&Number.isInteger(a.index))detail.after=g.result
   save(s,before,me?.id||s.members.at(-1).id,a.op,detail)
   return present(s,uid)
  })
 }
 function tick(now=Date.now()){
  return tx(()=>{
   const changed=[]
   for(const {school} of stmt('SELECT DISTINCT school FROM deadlines WHERE at<=?').all(now)){
    const s=load(school),before=rows(s)
    for(const e of s.events.filter(e=>e.online&&!done(e))){
     for(const g of e.rounds.at(-1)||[])flag(e,g,now)
     if(done(e))e.closed=now
    }
    save(s,before,'Saat','timeout');changed.push(school)
   }
   return changed
  })
 }
 function removeAccount(uid){
  tx(()=>{
   const linked=stmt('SELECT school,data FROM members WHERE k=?').all(uid)
   ensure(!linked.some(x=>JSON.parse(x.data).role==='Yönetici'),'Yönetici hesabı için önce okul sorumluluğunu devredin.')
   for(const {school,data} of linked){
    const s=load(school),before=rows(s),member=JSON.parse(data)
    s.members=s.members.filter(m=>m.uid!==uid)
    save(s,before,member.id,'revoke')
   }
   stmt('DELETE FROM accounts WHERE id=?').run(uid)
  })
 }
 return {db,stmt,command,tick,authorized,removeAccount}
}
