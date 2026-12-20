import {useState,useEffect} from 'react'
import {Chess} from '../lib/chess.mjs'
import {ratings,review} from '../lib/ratings.mjs'
import {done,scores,win} from '../lib/school.mjs'
import {library,tasks} from './tasks.mjs'
const pad=n=>String(n).padStart(2,'0')
const day=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const caption={transfer:'Yöneticilik devredildi',create:'Okul açıldı',join:'Üye katıldı',group:'Sınıf oluşturuldu',kid:'Öğrenci eklendi',erase:'Öğrenci profili silindi',invite:'Davet oluşturuldu',revoke:'Erişim kaldırıldı',move:'Hamle',resign:'Terk',result:'Hakem kararı',assign:'Ödev verildi',answer:'Ödev denemesi',event:'Turnuva oluşturuldu',start:'Tur başladı',timeout:'Süre doldu',finish:'Turnuva kapandı',pass:'Okul daveti',team:'Misafir takım'}
function Grid({c,select,selected,highlight='',reverse=false}){
 const cells=c.board().flat().map((piece,i)=>({piece,key:'abcdefgh'[i%8]+(8-Math.floor(i/8))}))
 if(reverse)cells.reverse()
 const targets=selected?c.moves({square:selected,verbose:true}).map(m=>m.to):[]
 return <div className="board gamegrid">{cells.map(({piece:p,key},i)=>{
 const sym=p?'kqrbnp'.indexOf(p.type):-1
 const label=p?(p.color==='w'?'beyaz ':'siyah ')+['şah','vezir','kale','fil','at','piyon'][sym]:'boş'
 return <button type="button" aria-label={key+' '+label} key={key} className={selected===key?'sel':targets.includes(key)?'dest':highlight.includes(key)?'recent':(i+Math.floor(i/8))%2?'dark':''} onClick={()=>select?.(key)}><span>{key}</span>{p&&'♔♕♖♗♘♙♚♛♜♝♞♟'[sym+(p.color==='w'?0:6)]}</button>
 })}</div>
}
function Lesson({task:t,assignment,act}){
 const [step,P]=useState(0),[pick,S]=useState(''),[message,M]=useState(''),[promotion,Q]=useState('q'),[play,A]=useState(false)
 const study=!!t.steps&&!assignment,complete=step>=t.line.length
 const c=new Chess(t.fen==='start'?undefined:t.fen),reverse=c.turn()==='b'
 for(const m of t.line.slice(0,step))c.move(m)
 useEffect(()=>{
  if(!play||complete){if(complete)A(false);return}
  const id=setTimeout(()=>P(step+1),1900);return ()=>clearTimeout(id)
 },[step,play,complete])
 function choose(to){
  if(complete||study)return
  const m=pick&&c.moves({square:pick,verbose:true}).find(x=>x.to===to&&(!x.promotion||x.promotion===promotion))
  if(!m){S(to);return}
  S('')
  let answer=[...t.line.slice(0,step).filter((_,i)=>i%2===0),m.lan]
  const ok=m.lan===t.line[step],end=step+2>=t.line.length
  if(assignment&&(!ok||end))act({op:'answer',assignment:assignment.id,moves:answer})
  if(!ok){M('Bu hamle yasal. Hedefe ulaşmak için başka bir yol dene.');return}
  M(end?'Tebrikler, çalışmayı tamamladın!':'Doğru! Rakibin yanıtını tahtada görebilirsin.')
  P(Math.min(step+2,t.line.length))
 }
 return <section><h2>{t.title}</h2><p aria-live="polite">{study?t.steps[step]:message||(reverse?'Siyah':'Beyaz')+' oynar. Önce taşı, sonra gideceği kareyi seç.'}</p>
 <Grid c={c} reverse={reverse} selected={pick} select={choose} highlight={t.line[step-1]}/>
 <div className="line">{study?<><button disabled={!step} onClick={()=>{A(false);P(step-1)}}>Geri</button><button className="primary" onClick={()=>{if(complete)P(0);A(!play)}}>{play?'Durdur':'Oynat'}</button><button disabled={complete} onClick={()=>{A(false);P(step+1)}}>İleri</button></>:<label>Terfi taşı<select value={promotion} onChange={v=>Q(v.target.value)}>{['Vezir','At','Fil','Kale'].map((x,i)=><option key={x} value={'qnbr'[i]}>{x}</option>)}</select></label>}
 <button onClick={()=>{P(0);M('');S('');A(false)}}>Baştan</button></div>
 {t.url&&<small>Lichess · CC0 · {t.id.slice(2)}</small>}</section>
}
function Academy({s,staff,test,act}){
 const [find,F]=useState(''),[id,T]=useState(library[0].id),[aid,H]=useState(''),[page,P]=useState(0),[kind,K]=useState('ders')
 const task=tasks.get(id),results=library.filter(t=>(kind==='ders'?!!t.steps:!t.steps)&&t.title.toLocaleLowerCase('tr').includes(find.toLocaleLowerCase('tr')))
 const jobs=s.assignments||[],attempts=s.attempts||[]
 const assignment=jobs.find(x=>x.id===aid)
 const solved=attempts.some(x=>x.assignment===aid&&x.ok)
 return <div className="cols"><div><Lesson key={id+aid} task={task} assignment={assignment} act={solved?()=>{}:act}/>{solved&&<p role="status">Ödevin tamamlandı ve kaydedildi.</p>}
 {staff&&!test&&<section><h2>Bu konudan ödev ver</h2><p>Öğrenci, ilk hamleyi yapan tarafın hamlelerini tahtada bulacak.</p>
 <form onSubmit={ev=>{ev.preventDefault();act({op:'assign',task:id,...Object.fromEntries(new FormData(ev.currentTarget))})}}>
 <label>Sınıf<select name="group"><option value="">Tüm sınıflar</option>{s.groups.map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Son gün<input type="date" name="due" required min={day()} defaultValue={day(new Date(Date.now()+604800000))}/></label><button className="primary">Ödevi gönder</button></form></section>}
 </div><div><section><h2>Ödevler</h2>{!jobs.length&&<p>{test?'Kendi okulunuzda sınıflara ödev verebilirsiniz.':'Atanmış ödev yok.'}</p>}
 {jobs.map(x=>{
 let n=attempts.filter(a=>a.assignment===x.id&&a.ok).length
 return <button key={x.id} className="row" onClick={()=>{H(s.me.role==='Oyuncu'?x.id:'');T(x.task);window.scrollTo(0,0)}}><span>{tasks.get(x.task).title}<small>{x.due} · {n}/{x.ids.length} tamamlandı {x.due<day()&&n<x.ids.length?'· Süresi geçti':''}</small></span></button>})}</section>
 <section><h2>Çalışma kitaplığı</h2><div className="line"><button className={kind==='ders'?'on':''} onClick={()=>{K('ders');P(0);F('')}}>103 ders</button><button className={kind==='soru'?'on':''} onClick={()=>{K('soru');P(0);F('')}}>6.000 bulmaca</button></div>
 <input aria-label="Konu ara" placeholder="Başlık veya puan ara" value={find} onChange={v=>{F(v.target.value);P(0)}}/>
 {results.slice(page*8,page*8+8).map(t=><button className={'row '+(id===t.id?'chosen':'')} key={t.id} onClick={()=>{H('');T(t.id);window.scrollTo(0,0)}}>{t.title}</button>)}
 <div className="line"><button disabled={!page} onClick={()=>P(page-1)}>Önceki</button><small>{results.length} sonuç</small><button disabled={(page+1)*8>=results.length} onClick={()=>P(page+1)}>Sonraki</button></div></section></div></div>
}
function Progress({s,staff,admin,act,test}){
 const [id,I]=useState(''),kid=s.kids.find(x=>x.id===id)||s.kids[0]
 if(!kid)return <section>Önce bir öğrenci ekleyin.</section>
 const jobs=(s.assignments||[]).filter(x=>x.ids.includes(kid.id)),answers=(s.attempts||[]).filter(x=>x.kid===kid.id)
 const ok=answers.filter(x=>x.ok).length,first=answers.filter(x=>x.ok&&x.tries===1).length
 const events=s.events.filter(e=>e.players.some(x=>x.id===kid.id)&&done(e))
 const rating=ratings(events).find(x=>x.id===kid.id)
 const badges=[ok&&'İlk çözüm',first>=5&&'Beş isabet',events.length&&'Turnuva deneyimi',rating?.games>=10&&'On maç'].filter(Boolean)
 return <section><div className="line"><h2>{staff?'Öğrenci gelişimi':s.me.role==='Veli'?'Veli raporu':'Gelişimim'}</h2>
 <select aria-label="Öğrenci seç" value={kid.id} onChange={v=>I(v.target.value)}>{s.kids.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
 <button onClick={()=>print()}>Raporu yazdır</button></div>
 <h1>{kid.name} · {kid.group}</h1><p>{jobs.length} ödevden {ok} tanesi tamamlandı. İlk denemede doğru yanıt sayısı {first}.</p>
 <progress max={jobs.length||1} value={ok}/><p>Haftalık hedef · Son 7 günde {answers.filter(x=>x.ok&&Date.now()-x.stamp<604800000).length} / 3 ödev</p>
 {badges.map(b=><span className="badge" key={b}>★ {b}</span>)}
 <table><thead><tr><th>Konu</th><th>Son gün</th><th>Deneme</th><th>Durum</th></tr></thead><tbody>{jobs.map(j=>{let a=answers.find(x=>x.assignment===j.id);return <tr key={j.id}><td>{tasks.get(j.task).title}</td><td>{j.due}</td><td>{a?.tries||0}</td><td>{a?.ok?'Tamamlandı':a?'Tekrar çalış':'Bekliyor'}</td></tr>})}</tbody></table>
 <h2>Turnuva geçmişi</h2><p>{events.length} turnuva · {rating?.games||0} maç · Elo {Math.round(rating?.elo||1500)} · Glicko-2 {Math.round(rating?.rating||1500)}</p>
 {events.map(e=><p key={e.id}>{e.name} · {scores(e).find(x=>x.id===kid.id).pts} puan</p>)}
 {admin&&!test&&<button className="danger" onClick={()=>confirm(kid.name+' profili, ödev kayıtları ve üyelik bağlantıları silinecek. Sonuçlar anonim kalacak. Bu işlem geri alınamaz. Devam edilsin mi?')&&act({op:'erase',kid:kid.id})}>Profili sil ve sonuçları anonimleştir</button>}</section>
}
function Seasons({s,staff}){
 const [season,S]=useState(''),events=s.events.filter(e=>!season||season===e.season)
 return <section><div className="line"><h2>Sezon sıralaması</h2><select aria-label="Sezon seç" value={season} onChange={v=>S(v.target.value)}><option value="">Tüm sezonlar</option>{[...new Set(s.events.map(x=>x.season))].filter(Boolean).map(x=><option key={x}>{x}</option>)}</select></div>
 <p>Tamamlanan turnuvalar üzerinden hesaplanan kulüp puanları. Başlangıç 1500. Her turnuva bir değerlendirme dönemidir. RD azaldıkça puan daha güvenilir olur.</p>
 <table><thead><tr><th>Oyuncu</th><th>Maç</th><th>Elo</th><th>Glicko-2</th><th>RD</th></tr></thead><tbody>{ratings(events).filter(x=>staff||x.id===s.me.kid).map(x=><tr key={x.id}><td>{x.name}</td><td>{x.games}</td><td>{Math.round(x.elo)}</td><td>{Math.round(x.rating)}</td><td>{Math.round(x.rd)}</td></tr>)}</tbody></table>
 {!staff&&<p>Bu görünüm yalnızca katıldığın turnuvaları hesaba katar.</p>}</section>
}
function Manage({s,act,test}){
 if(test)return <section>Okullar arası davetler ve işlem geçmişi kendi okulunuzda kullanılabilir.</section>
 return <><section><h2>Okullar arası yüz yüze turnuvaya katıl</h2><p>Ev sahibi yalnızca okul adınızı ve sıra numaralarını görür. Numaralar aşağıdaki seçim sırasına göre verilir. Eşleşmeleri ev sahibi yönetir.</p>
 <form onSubmit={v=>{v.preventDefault();let f=new FormData(v.currentTarget);act({op:'team',code:f.get('code').trim(),ids:f.getAll('ids')})}}>
 <label>Ev sahibinin davet kodu<input required name="code"/></label><div className="pick">{s.kids.map(x=><label className="check" key={x.id}><input type="checkbox" name="ids" value={x.id}/>{x.name}</label>)}</div><button className="primary">Takımı kaydet</button></form></section>
 <section><h2>Yönetici değişikliği</h2><p>Yetki devredildiğinde öğretmen olursunuz ve bekleyen tüm davetler iptal edilir.</p>{s.members.filter(m=>m.role==='Öğretmen').map(m=><button key={m.id} onClick={()=>confirm(m.name+' okulun yeni yöneticisi olacak. Devam edilsin mi?')&&act({op:'transfer',member:m.id})}>{m.name} adlı öğretmene devret</button>)}</section>
 <section><h2>İşlem geçmişi</h2><p>Son 120 işlem</p>{s.audit.map((x,i)=><div className="row" key={i}><span><b>{caption[x.op]||x.op}</b> · {s.members.find(m=>m.id===x.actor)?.name||(['Saat','Misafir okul'].includes(x.actor)?x.actor:'Eski üye')}<small>{new Date(x.stamp).toLocaleString('tr-TR')} · {s.events.find(e=>e.id===x.detail.event)?.name} {x.detail.table?' · Tur '+x.detail.round+' / Masa '+x.detail.table:''} {x.detail.before} {x.detail.after?'→ '+x.detail.after:''}</small></span></div>)}</section></>
}
function Account(){
 const [err,F]=useState('')
 async function erase(ev){
  ev.preventDefault()
  if(!confirm('Tüm okullardaki üyeliklerin ve giriş hesabın kalıcı olarak silinsin mi?'))return
  try{
   const res=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'delete',password:new FormData(ev.currentTarget).get('password')})})
   if(!res.ok)throw Error((await res.json()).error)
   sessionStorage.clear();localStorage.removeItem('kasif-active');location.reload()
  }catch(e){F(e.message)}
 }
 return <details><summary>Hesap ve gizlilik</summary><p>Hesabı silmek tüm üyelikleri kaldırır. Okulun tuttuğu öğrenci profili ve ders kayıtları için okul yöneticisi Gelişim ekranından ayrıca silme işlemi yapabilir.</p><form onSubmit={erase}><label>Mevcut parola<input type="password" name="password" required autoComplete="current-password"/></label><button className="danger">Giriş hesabımı sil</button></form>{err&&<p role="alert">{err}</p>}</details>
}
export function SchoolTools(props){
 const [notification,N]=useState(globalThis.Notification?.permission)
 return <>{props.logged&&props.page===6&&<Account/>}{!props.test&&notification==='default'&&<button onClick={async()=>N(await Notification.requestPermission())}>Uygulama açıkken yeni tur ve ödev bildirimlerini etkinleştir</button>}
 {props.page===5?<Academy {...props}/>:props.page===6?<Progress {...props}/>:props.page===7?<Seasons {...props}/>:<Manage {...props}/>}</>
}
function MatchReport({moves,show}){
 const [active,A]=useState(false),[data,D]=useState([]),[err,F]=useState('')
 useEffect(()=>{
  if(!active)return
  let worker=new Worker('/stockfish.js'),i=0,points,timer
  function fail(){F('Analiz durdu. Yeniden deneyin.');A(false)}
  function step(){
   clearTimeout(timer)
   timer=setTimeout(fail,20000)
   points=null
   worker.postMessage('position startpos'+(i?' moves '+moves.slice(0,i).join(' '):''))
   worker.postMessage('go depth 10')
  }
  worker.onerror=fail
  worker.onmessage=({data:line})=>{
   if(line==='uciok')worker.postMessage('isready')
   if(line==='readyok')step()
   const match=line.match(/score (cp|mate) (-?\d+)/)
   if(match)points=match[1]==='cp'?Number(match[2]):Number(match[2])>0?10000:-10000
   if(line.startsWith('bestmove')){
    const best=line.split(' ')[1],point=points
    D(list=>[...list,{best,point}])
    if(++i<=moves.length)step()
    else A(false)
   }
  }
  timer=setTimeout(fail,20000)
  worker.postMessage('uci')
  return ()=>{clearTimeout(timer);worker.terminate()}
 },[active])
 return <div><button onClick={()=>{if(!active){D([]);F('')}A(!active)}}>{active?'Durdur · '+data.length+' / '+(moves.length+1):'Tüm maçı analiz et'}</button>
 {err&&<p role="alert">{err}</p>}
 {data.length>moves.length&&<>
 <h2>Maç raporu</h2>
 {[0,1].map(side=>{
 const items=moves.map((m,i)=>({m,i,best:data[i].best,loss:Math.max(0,data[i].point+data[i+1].point)})).filter(x=>x.i%2===side)
 const losses=items.filter(x=>x.loss>=150)
 return <div key={side}><p><b>{side?'Siyah':'Beyaz'}</b> · {items.length} hamlede {items.filter(x=>x.best===x.m).length} motor tercihiyle eşleşme · {losses.length} kritik hamle</p>
 {losses.map(x=><button className="notation" key={x.i} onClick={()=>show(x.i)}>{Math.floor(x.i/2)+1}. {x.m} → {x.best}</button>)}</div>})}
 <small>Derinlik 10. Kritik eşik 1,5 piyon. Motorla aynı hamleyi yapmak tek başına hile kanıtı değildir.</small></>}
 </div>
}
function Analysis({game}){
 const [ply,P]=useState(0),[report,R]=useState(null),[busy,B]=useState(false),[err,F]=useState('')
 const c=new Chess(),moves=game.moves.map(x=>c.move(x).lan)
 const board=new Chess();moves.slice(0,ply).forEach(x=>board.move(x))
 useEffect(()=>{
  if(!busy)return
  const worker=new Worker('/stockfish.js')
  let pos=ply,result={},timer,finished=false
  const fail=()=>{if(!finished){F('Motor başlatılamadı. Bağlantıyı kontrol edin.');B(false)}}
  worker.onerror=fail
  function analyze(){
   clearTimeout(timer);timer=setTimeout(fail,20000)
   worker.postMessage('position startpos'+(pos?' moves '+moves.slice(0,pos).join(' '):''))
   worker.postMessage('go depth 12')
  }
  worker.onmessage=({data})=>{
   if(data==='uciok'){worker.postMessage('isready');return}
   if(data==='readyok'){analyze();return}
   const score=data.match(/score (cp|mate) (-?\d+)/)
   if(score)result[pos]=score[1]==='cp'?Number(score[2]):(Number(score[2])>0?10000:-10000)
   if(data.startsWith('bestmove')){
    if(pos===ply){
     result.best=data.split(' ')[1]
     if(pos<moves.length){pos++;analyze();return}
    }
    finished=true;R(result);B(false)
   }
  }
  timer=setTimeout(fail,20000);worker.postMessage('uci')
  return ()=>{clearTimeout(timer);worker.terminate()}
 },[busy,ply])
 const show=i=>{P(i);B(false);R(null);F('')}
 const loss=report&&Number.isFinite(report[ply+1])?Math.max(0,report[ply]+report[ply+1]):null
 return <div><Grid c={board} highlight={moves[ply-1]}/>
 <div className="line"><button disabled={!ply} onClick={()=>show(ply-1)}>← Geri</button><b>{ply} / {moves.length}</b><button disabled={ply===moves.length} onClick={()=>show(ply+1)}>İleri →</button></div>
 <p>{game.moves.map((x,i)=><button className="notation" key={i} onClick={()=>show(i+1)}>{i%2?'':i/2+1+'. '}{x}</button>)}</p>
 {ply<moves.length&&<button className="primary" disabled={busy} onClick={()=>{F('');B(true)}}>{busy?'İnceleniyor…':'Stockfish ile bu hamleyi incele'}</button>}
 {err&&<p role="alert">{err}</p>}
 {report&&<p>Oynanan hamle <b>{moves[ply]}</b> · Motor önerisi <b>{report.best}</b>. {loss!==null&&(loss>5000?'Mat olasılığı değişti.':loss>150?'Bu hamlede yaklaşık '+(loss/100).toFixed(1)+' piyon değerinde avantaj kaybı var. Rakibin tehdidini incele.':'Tahmini kayıp '+(loss/100).toFixed(2)+' piyon.')}</p>}
 <MatchReport moves={moves} show={show}/><small>Stockfish.js 17.1 · Derinlik 12 · Sonuçlar yaklaşık değerlerdir.</small><a href="/Copying.txt">GPL lisansı</a><a href="https://github.com/nmrugg/stockfish.js">Motor kaynak kodu ↗</a></div>
}
export function GameTools({s,e,admin,staff,test,act,champion}){
 const [record,R]=useState(''),[person,P]=useState('')
 const invite=s.passes?.find(x=>x.event===e.id)
 const games=e.rounds.flat().filter(g=>g.moves.length&&g.result&&(staff||[g.a,g.b].includes(s.me.kid)))
 const match=games.find(x=>x.id===record)
 const name=id=>e.players.find(p=>p.id===id)?.name
 const player=e.players.find(p=>p.id===person)
 const winners=e.type==='Eleme'&&done(e)?[win(e.rounds.at(-1)[0])]:scores(e).filter((x,i,t)=>x.pts===t[0].pts&&x.bh===t[0].bh&&x.wins===t[0].wins).map(x=>x.id)
 return <>
 {admin&&!test&&!e.online&&!e.rounds.length&&<details><summary>Başka okul davet et</summary><p>Bir okul için tek kullanımlık kod oluşturun. Misafir okulun yöneticisi kodu Yönetim ekranında kullanabilir.</p>
 {invite?<input readOnly aria-label="Okul daveti" onFocus={x=>x.target.select()} value={invite.code}/>:<button onClick={()=>act({op:'pass',event:e.id})}>Davet kodu oluştur</button>}</details>}
 {staff&&games.some(g=>review(g).length)&&<details><summary>Hakem incelemesi</summary><p>Açılıştan sonra en az on hamlede sürelerin birbirine çok yakın olması inceleme için işaretlenir. Bu tek başına hile kanıtı değildir ve yaptırım uygulanmaz.</p>{games.flatMap(g=>review(g).map(id=><p key={g.id+id}>{name(id)} · {name(g.a)} – {name(g.b)}</p>))}</details>}
 {done(e)&&games.length>0&&<details><summary>Maç tekrarı ve analiz</summary>
 <select aria-label="Maç seç" value={record} onChange={v=>R(v.target.value)}><option value="">Maç seç</option>{games.map(g=><option key={g.id} value={g.id}>{name(g.a)} – {name(g.b)} · {g.result}</option>)}</select>
 {match&&<Analysis key={record} game={match}/>}</details>}
 {champion&&<details><summary>Katılım ve başarı belgeleri</summary><div className="line"><select aria-label="Belge alacak oyuncu" value={person} onChange={v=>P(v.target.value)}><option value="">Oyuncu seç</option>{e.players.filter(p=>staff||p.id===s.me.kid).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 {player&&<button onClick={()=>{document.body.classList.add('certificate');window.print();document.body.classList.remove('certificate')}}>Yazdır / PDF</button>}</div>
 {player&&<article className="award"><strong>{s.name}</strong><h1>{winners.includes(person)?'Başarı':'Katılım'} Belgesi</h1><h2>{player.name}</h2><p>{e.name} turnuvasına {winners.includes(person)?'katılarak birincilik kazandı.':'katıldı.'}</p><small>{e.season} · {e.type} · {e.limit} tur {test?' · ÖRNEK':''}</small></article>}</details>}
 </>}
