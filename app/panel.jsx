'use client'
import {useEffect,useState,useRef} from 'react'
import {LayoutDashboard,Trophy,School,Users,KeyRound,Plus,ChevronRight,ChevronsUpDown,Menu,X,ArrowRight,GraduationCap,Activity,CalendarDays,LogOut,Download,RefreshCw,BookOpen,Medal,Printer,Copy} from 'lucide-react'
import {run,view,scores,done,ready,win} from '../lib/school.mjs'
import {remaining} from '../lib/clock.mjs'
import {demo} from '../lib/demo.mjs'
import {Chess} from '../lib/chess.mjs'
const nav=['Genel bakış','Turnuvalar','Sınıflar','Öğrenciler','Üyelikler'],icons=[LayoutDashboard,Trophy,School,Users,KeyRound]
const phase=e=>done(e)?2:e.rounds.length?1:0
function Badge({e}){return <span className={'badge b'+phase(e)}>{['Planlandı','Devam ediyor','Tamamlandı'][phase(e)]}</span>}
async function api(a){
 let res=await fetch('/api/school',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)})
 let data=await res.json();if(!res.ok)throw Error(data.error||'İşlem yapılamadı.');return data
}
const field=(title,name='name')=><label>{title}<input name={name} required maxLength={54} minLength={2}/></label>
export default function Panel({logged,auth,features,exit}){
 const {SchoolTools,GameTools}=features||{}
 const channel=useRef(null), [online,connected]=useState(false),[offset,skew]=useState(0)

 const [s,set]=useState(null),[list,L]=useState([]),[page,P]=useState(0),[event,E]=useState(''),[modal,M]=useState(''),[err,F]=useState(''),[open,O]=useState(false),[group,G]=useState(''),[type,T]=useState('İsviçre'),[role,R]=useState('Öğretmen'),[round,H]=useState(-1),[idx,I]=useState(null),[busy,B]=useState(false),[big,Z]=useState(false)
 const raw=useRef(null),dialog=useRef(null)
 function sample(){raw.current=JSON.parse(sessionStorage.getItem('kasif-demo')||'null')||demo();set(view(raw.current,'demo'));localStorage.removeItem('kasif-active');go(0)}
 function go(p,id=''){P(p);E(id);M('');O(false);G('');H(-1);I(null);F('');window.scrollTo(0,0)}
 function show(m){F('');M(m);O(false);G('')}
 useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
 useEffect(()=>{(async()=>{try{
 if(logged){let {list}=await api({op:'list'});L(list);let id=localStorage.getItem('kasif-active');if(!id&&features&&list.length)id=list[0].id;if(list.some(x=>x.id===id)){set(await api({op:'read',school:id}));return}}
 sample();if(features&&logged)M("schools")
 }catch(x){sample();F(x.message)}})()},[])
 let e=s?.events.find(x=>x.id===event),test=s?.me.id===raw.current?.members[0].id&&!!s
 useEffect(()=>{if(s?.now)skew(s.now-Date.now())},[s?.now])
 useEffect(()=>{
  if(!features||!s||test)return
  let alive=true,timer,ws,delay=750,running=false,again=false,last=s
  async function refresh(){
   if(running){again=true;return}
   running=true
   try{
    const data=await api({op:'read',school:s.id})
    if(!alive)return
    set(old=>old?.id===data.id&&old.rev<data.rev?data:old)
    skew(data.now-Date.now())
    if(data.rev>last.rev&&document.hidden&&'Notification' in window&&Notification.permission==='granted'){
      if(data.assignments.length>last.assignments.length||data.events.some(e=>e.rounds.length>(last.events.find(x=>x.id===e.id)?.rounds.length||0)))
       navigator.serviceWorker?.ready.then(r=>r.showNotification('Satranç Kaşifi',{body:'Yeni ödev veya tur var.',tag:'okul'}))
    }
    last=data
   }catch(err){if(alive)F(err.message)}
   finally{running=false;if(again&&alive){again=false;refresh()}}
  }
  function connect(){
   ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live?school='+s.id)
   channel.current=ws
   ws.onopen=()=>{if(alive){delay=750;connected(true)}}
   ws.onmessage=msg=>{
    if(!alive)return
    if(msg.data==='refresh')refresh()
    else if(msg.data!=='ok'){F(JSON.parse(msg.data).error);refresh()}
   }
   ws.onclose=ev=>{
    if(!alive)return
    connected(false)
    if(ev.code===4001){location.reload();return}
    timer=setTimeout(connect,delay);delay=Math.min(15000,delay*2)
   }
  }
  connect()
  const poll=setInterval(()=>{if(ws.readyState!==1)refresh()},4000)
  return ()=>{alive=false;clearInterval(poll);clearTimeout(timer);ws.close();channel.current=null}
 },[s?.id,features,test])
 useEffect(()=>{if(features||!s||test||!e?.online||modal||busy)return
 let live=true,t=setInterval(async()=>{try{let updated=await api({op:'read',school:s.id});if(live&&updated.rev>s.rev)set(updated)}catch{if(live)F('Bağlantı kesildi. Yeniden bağlanmayı deneyin.')}},3500)
 return ()=>{live=false;clearInterval(t)}},[s,test,e,modal,busy])
 if(!s)return <center>Satranç kulübü açılıyor…</center>
 let admin=s.me.role==='Yönetici',staff=admin||s.me.role==='Öğretmen',name=id=>e?.players.find(x=>x.id===id)?.name||'Bay',kid=id=>s.kids.find(x=>x.id===id)?.name,active=s.events.filter(x=>phase(x)===1),roster=s.kids.filter(x=>!group||x.group===group)
 async function act(a){
 if(busy)return;B(true);F('')
 try{
 let data
 if(['result','move','resign'].includes(a.op)){
   const match=e.rounds[a.round-1][a.index]
   a={...a,game:match.id,replay:match.replays||0,previous:match.result}
   if(features&&['move','resign'].includes(a.op)&&channel.current?.readyState===1){
    channel.current.send(JSON.stringify(a));return
   }
 }
 if(test&&!['create','join','read'].includes(a.op)){
 let copy=structuredClone(raw.current);run(copy,'demo',a);sessionStorage.setItem('kasif-demo',JSON.stringify(copy));raw.current=copy;data=view(copy,'demo')
 }else{
 data=await api({school:s.id,rev:s.rev,...a});localStorage.setItem('kasif-active',data.id)
 if(['create','join'].includes(a.op))L(l=>[...l,{name:data.name,id:data.id}])
 }
 set(old=>old?.id===data.id&&old.rev>data.rev?old:data);M('')
 if(['create','read','join'].includes(a.op)&&data.id!==s.id)go(0)
 if(a.op==='event')go(1,data.events[0].id)
 if(a.op==='transfer')go(0)
 if(a.op==='group')go(2)
 if(a.op==='kid')go(3)
 if(a.op==='invite')go(4)
 if(a.op==='start'){H(-1);I(null)}
 }catch(x){F(x.message)}finally{B(false)}
 }
 function submit(ev){ev.preventDefault();let f=new FormData(ev.target);act({op:modal,...Object.fromEntries(f),ids:f.getAll('ids')})}
 const addEvent=staff&&<button className="primary" onClick={()=>show(s.kids.length>=2?'event':s.groups.length?'kid':'group')}><Plus/> {s.kids.length>=2?'Turnuva oluştur':s.groups.length?'Öğrenci ekle':'Sınıf oluştur'}</button>
 const groups=<select aria-label="Sınıf" value={group} onChange={ev=>G(ev.target.value)}><option value="">Tüm sınıflar</option>{s.groups.map(x=><option key={x}>{x}</option>)}</select>
 const events=s.events.map((v,i)=><button className="row" key={v.id} onClick={()=>go(1,v.id)}><span className={'ic c'+[1,2,0][phase(v)]}><Trophy/></span><span className="grow"><b>{v.name}</b><small>{v.type} · {v.players.length} oyuncu · {v.rounds.length}/{v.limit} tur</small></span><Badge e={v}/><ChevronRight/></button>)
 const actions=[['Öğrenci ekle',GraduationCap,s.groups.length?'kid':'group'],['Sınıf oluştur',School,'group'],...(admin?[['Üye davet et',KeyRound,'invite']]:[])]
 let warning=err&&<p role="alert">{err}</p>,rn=round===-1?e?.rounds.length:round,matches=e?.rounds[rn-1],current=rn===e?.rounds.length,table=e?scores(e):[]
 let champion=doneSafe(e)?e.type==='Eleme'?name(win(e.rounds.at(-1)[0])):table.filter(x=>x.pts===table[0].pts&&x.bh===table[0].bh&&x.wins===table[0].wins).map(x=>x.name).join(', '):''
 return <div className={big?'large':''}>
 {open&&<button className="shade" aria-label="Kapat" onClick={()=>O(false)}/>}
 <aside className={open?'opened':''}><div className="brand"><img src="/favicon.svg" alt=""/>Satranç Kaşifi</div>
 <button className="school" onClick={()=>show('schools')}><School/><span className="grow">{s.name}<small>{test?'Örnek okul':'Okul değiştir'}</small></span><ChevronsUpDown/></button>
 <h4>MENÜ</h4>{nav.map((x,i)=>{let Icon=icons[i];return (i<2||i===4&&admin||i<4&&staff)&&<button key={x} className={page===i?'on':''} onClick={()=>go(i)}><Icon/>{x}</button>})}
 {features?["Akademi","Gelişim","Sezonlar",...(admin?["Yönetim"]:[])].map((x,i)=><button key={x} className={page===i+5?"on":""} onClick={()=>go(i+5)}><BookOpen/>{x}</button>):<a href="https://satranc-kasifi.sassy-luck-3810.chatgpt.site/coach6.html" target="_blank" rel="noreferrer"><BookOpen/>Eğitim uygulaması ↗</a>}
 <div className="foot"><button onClick={()=>show('schools')}><span className="avatar">{s.me.name[0]}</span><span>{s.me.name}<small>{s.me.role}</small></span></button>{features?<button onClick={exit}><LogOut/>{logged?'Çıkış yap':'Giriş yap'}</button>:logged&&<a href={auth} target="_top"><LogOut/>Çıkış yap</a>}</div></aside>
 <main><header><button className="mobile" aria-label="Menü" onClick={()=>O(true)}><Menu/></button><b>{nav[page]||["Akademi","Gelişim","Sezonlar","Yönetim"][page-5]}</b><span className="grow"/><span className="date"><CalendarDays/>{new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'})}</span><button onClick={()=>Z(!big)} aria-label="Yazı boyutunu değiştir">Aa{big?'−':'+'}</button>{!test&&<button aria-label="Yenile" onClick={()=>act({op:'read',school:s.id})}><RefreshCw/></button>}<button className="tag" onClick={()=>show('schools')}>{test?'Demo · Okuluna geç':s.me.role}<ChevronRight/></button></header>
 <div className="wrap">{!modal&&warning}
 {features&&!test&&<div className="live" role="status">{online?'● Canlı bağlantı':'Bağlantı yenileniyor · Maç saati işlemeye devam eder'}</div>}
 {features&&page>=5&&<SchoolTools key={s.id+page} {...{s,page,admin,staff,test,act,go,logged}}/>}

 {page===0&&<>
 <section className="hero"><div><strong>{test?'ÖRNEK OKUL':s.name}</strong><h1>Merhaba, {s.me.name}!</h1><p>{active.length?active.length+' turnuva devam ediyor. '+(staff?'Eşleşmeleri inceleyip sonuçları girebilirsiniz.':'Eşleşmeleri ve puanları buradan takip edebilirsiniz.'):'Satranç kulübünüze hoş geldiniz.'}</p><div className="line">{addEvent}{test&&<button onClick={()=>show('schools')}>Okul oluştur <ArrowRight/></button>}</div></div></section>
 {staff&&<div className="stats">{[['Öğrenci',s.kids.length,Users,3],['Sınıf',s.groups.length,School,2],['Turnuva',s.events.length,Trophy,1],['Aktif turnuva',active.length,Activity,1]].map(([x,n,Icon,p],i)=><button key={x} onClick={()=>go(p,i===3&&n?active[0].id:'')}><span className={'ic c'+i}><Icon/></span><span><small>{x}</small><strong>{n}</strong></span></button>)}</div>}
 <div className={staff?'cols':''}><section><div className="line"><h2>Turnuvalar</h2><button className="link" onClick={()=>go(1)}>Tümü <ArrowRight/></button></div>{events.slice(0,4)}{!events.length&&<p>Henüz turnuva yok.</p>}</section>
 {staff&&<section><h2>Hızlı işlemler</h2>{actions.map(([x,Icon,m])=><button className="row" key={x} onClick={()=>show(m)}><Icon/><b className="grow">{x}</b><Plus/></button>)}</section>}</div>
 {test&&<p>Demo verileri yalnızca bu sekmede tutulur. Kalıcı kayıt için kendi okulunuzu oluşturun.</p>}</>}
 {page===1&&!e&&<section><div className="line"><h2>Tüm turnuvalar</h2>{addEvent}</div>{events.length?events:<p>Henüz turnuva yok.</p>}</section>}
 {page===1&&e&&<><button className="link" onClick={()=>go(1)}>← Turnuvalar</button><section><div className="line"><h1>{e.name}</h1><Badge e={e}/></div><p>{e.type} · {e.players.length} oyuncu · {e.limit} tur · {e.online?'Çevrimiçi · '+(e.minutes?e.minutes+' dk + '+e.increment+' sn':'Süresiz'):'Yüz yüze'} · {e.season}</p>
 {features&&<GameTools {...{e,s,champion,admin,staff,test,act}}/>}
 {champion&&<h2><Medal/> Birinci — {champion}</h2>}
 <div className="line">{staff&&!done(e)&&<button className="primary" disabled={busy||!!e.rounds.length&&!ready(e)} onClick={()=>act({op:'start',event})}>{e.rounds.length?'Sonraki turu başlat':'İlk turu başlat'}</button>}
 {staff&&ready(e)&&!done(e)&&e.type==='İsviçre'&&<button onClick={()=>confirm('Turnuva bu turla bitsin mi?')&&act({op:'finish',event})}>Erken bitir</button>}
 <button onClick={()=>print()}><Printer/> Yazdır</button><button onClick={()=>csv(table)}><Download/> CSV indir</button></div></section>
 <div className="cols"><section><div className="line"><h2>Eşleşmeler</h2>{rn>0&&<select value={rn} aria-label="Tur" onChange={v=>{H(+v.target.value);I(null)}}>{e.rounds.map((_,i)=><option key={i} value={i+1}>{i+1}. tur</option>)}</select>}</div>
 {!rn&&<p>İlk tur başladığında masalar burada görünecek.</p>}
 {rn>0&&staff&&<p>Önce beyaz oyuncu yazılır. {e.type==='Eleme'?'Beraberlikte maç tekrarlanır. ':''}{done(e)?'Sonuçlar kilitlendi.':e.online?'Maç saati turla birlikte başlar.':'Son tur bittiğinde veya yeni tur başladığında sonuçlar kilitlenir.'}</p>}
 {matches?.map((g,i)=><div className="match" key={i}><div className="line"><small>{g.b?'Masa '+(i+1):'Bay'}</small><b>{name(g.a)}{g.b?' – '+name(g.b):''}</b>
 {staff&&current&&g.b&&!done(e)&&(!e.online||admin&&!g.result)?<select aria-label={'Masa '+(i+1)+' sonucu'} value={g.result} onChange={v=>(!e.online||confirm('Hakem kararıyla bu maçı bitirmek istiyor musunuz?'))&&act({op:'result',event,round:rn,index:i,result:v.target.value})}><option disabled value="">Sonuç gir</option><option>1-0</option>{e.type!=='Eleme'&&<option value="½">½-½</option>}<option>0-1</option></select>:<b>{g.result||'Bekliyor'}</b>}
 {e.online&&g.b&&(staff||[g.a,g.b].includes(s.me.kid))&&<button onClick={()=>I(idx===i?null:i)}>{idx===i?'Kapat':'Tahtayı aç'}</button>}</div>
 {g.reason&&<small>{g.reason}</small>}
 {idx===i&&<Board key={g.id+':'+g.replays} offset={offset} resign={()=>act({op:'resign',event,round:rn,index:i,ply:g.moves.length})} g={g} me={s.me} name={name} move={a=>act({...a,op:'move',event,round:rn,index:i,ply:g.moves.length})}/>}</div>)}</section>
 <section><h2>{e.type==='Eleme'?'Maç istatistikleri':'Puan durumu'}</h2><table><thead><tr><th>Oyuncu</th><th>Maç</th><th>Gal.</th><th>Puan</th></tr></thead><tbody>{table.map((x,i)=><tr key={x.id}><td>{i+1}. {x.name}</td><td>{x.games}</td><td>{x.wins}</td><td>{x.pts}</td></tr>)}</tbody></table><small>{e.type==='Eleme'?'Kupayı finali kazanan alır.':'Eşit puanda önce rakiplerin toplam puanı, ardından galibiyet sayısı dikkate alınır.'}</small></section></div></>}
 {page===2&&<section><div className="line"><h2>Sınıflar</h2><button className="primary" onClick={()=>show('group')}>Sınıf oluştur</button></div>{s.groups.map(x=><button className="row" key={x} onClick={()=>{go(3);G(x)}}><School/>{x}<span className="grow"/>{s.kids.filter(k=>k.group===x).length} öğrenci<ChevronRight/></button>)}</section>}
 {page===3&&<section><div className="line"><h2>Öğrenciler</h2>{groups}<button className="primary" onClick={()=>show(s.groups.length?'kid':'group')}>{s.groups.length?'Öğrenci ekle':'Sınıf oluştur'}</button></div>{roster.map(x=><div className="row" key={x.id}><span className="avatar">{x.name[0]}</span><b className="grow">{x.name}</b>{x.group}<small>{s.events.filter(v=>v.players.some(p=>p.id===x.id)).length} turnuva</small></div>)}</section>}
 {page===4&&admin&&<><section><div className="line"><h2>Okul üyeleri</h2><button className="primary" onClick={()=>show('invite')}>Üye davet et</button></div>{s.members.map(x=><div className="row" key={x.id}><b className="grow">{x.name}</b>{x.role} {kid(x.kid)}{x.id!==s.me.id&&<button onClick={()=>confirm('Üyelik kaldırılsın mı?')&&act({op:'revoke',id:x.id})}>Kaldır</button>}</div>)}</section>
 <section><h2>Bekleyen davetler</h2><p>{test?'Deneme kodları başka hesaplarda çalışmaz.':'Üye, giriş yaptıktan sonra Okuluna geç menüsünden kodla katılabilir.'} Kodlar tek kullanımlıktır ve 7 gün geçerlidir.</p>
 {s.invites.map(x=><div className="match" key={x.code}>{x.role} {kid(x.kid)}<input aria-label="Davet kodu" readOnly value={x.code} onFocus={ev=>ev.target.select()}/><button onClick={async ev=>{let b=ev.currentTarget;try{await navigator.clipboard.writeText(x.code);b.textContent='Kopyalandı'}catch{F('Kodu seçip kopyalayın.')}}}><Copy/> Kopyala</button><button onClick={()=>act({op:'revoke',code:x.code})}>İptal et</button></div>)}</section></>}
 </div></main>
 <dialog ref={dialog} onCancel={()=>M('')}><div className="line"><h2>{{schools:'Okullarım',create:'Okul oluştur',join:'Kodla katıl',kid:'Öğrenci ekle',group:'Sınıf oluştur',invite:'Üye davet et',event:'Turnuva oluştur'}[modal]}</h2><button aria-label="Kapat" onClick={()=>M('')}><X/></button></div>
 {modal==='schools'?<><button className="row" onClick={sample}>Çınar İlkokulu · Demo</button>{list.map(x=><button className="row" key={x.id} onClick={()=>act({op:'read',school:x.id})}>{x.name}<ChevronRight/></button>)}{logged?<div className="line"><button className="primary" onClick={()=>show('create')}>Okul oluştur</button><button onClick={()=>show('join')}>Kodla katıl</button></div>:features?<button className="primary" onClick={exit}>Giriş yap veya hesap oluştur</button>:<a className="primary" href={auth} target="_top">Okul oluşturmak veya katılmak için ChatGPT ile giriş yap</a>}</>:<form key={modal} onSubmit={submit}>
 {modal==='create'&&<>{field('Okul veya kulüp adı')}{field('Yönetici olarak görünen adınız','nick')}<p>Bu okulun ilk yöneticisi siz olacaksınız.</p></>}
 {modal==='join'&&<><label>Davet kodu<input name="code" required/></label>{field('Görünen adınız')}</>}
 {modal==='group'&&field('Sınıf adı')}
 {modal==='kid'&&<><label>Sınıf<select name="group">{s.groups.map(x=><option key={x}>{x}</option>)}</select></label><label>Her satıra bir takma ad yazın<textarea name="name" required rows="5" placeholder="Örnek: Mavi At"/></label><small>Öğrencilerin tam adını veya iletişim bilgilerini girmeyin.</small></>}
 {modal==='invite'&&<><label>Yetki<select name="role" value={role} onChange={v=>R(v.target.value)}><option>Öğretmen</option><option>Veli</option><option>Oyuncu</option></select></label>{role!=='Öğretmen'&&<label>Öğrenci<select name="kid" required>{s.kids.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>}<small>{role==='Öğretmen'?'Öğretmen tüm sınıfları ve turnuvaları yönetebilir.':'Küçük çocukların oyuncu profilini bir yetişkin kendi hesabından yönetmelidir. Veli rolü yalnızca izleyebilir.'} Her hesap aynı okulda tek rol alabilir.</small></>}
 {modal==='event'&&<>{field('Turnuva adı')}<label>Turnuva sistemi<select name="type" value={type} onChange={v=>T(v.target.value)}><option>İsviçre</option><option>Lig</option><option>Eleme</option></select></label>{type==='İsviçre'&&<label>Tur sayısı<input name="limit" type="number" min="1" max="12" defaultValue="5"/><small>Oyuncu sayısının yukarı yuvarlanmış yarısını aşan tur sayısı otomatik azaltılır. Bay geçen 1 puan alır.</small></label>}
 <label>Sezon<input name="season" defaultValue={new Date().getFullYear()} minLength={2} maxLength={54} required/></label>
 <label className="check"><input type="checkbox" name="online" disabled={test}/>Çevrimiçi tahta {test?'(kendi okulunuzda)':'· Oyuncu üyeliği gerekir'}</label>
 {features&&!test&&<div className="line"><label>Çevrimiçi süre (dk)<select name="minutes" defaultValue="10">{[1,3,5,10,15,30,60].map(n=><option key={n}>{n}</option>)}</select></label><label>Hamle artışı (sn)<select name="increment" defaultValue="5">{[0,1,2,3,5,10,30].map(n=><option key={n}>{n}</option>)}</select></label></div>}
 <div className="line"><b>Oyuncular</b>{groups}</div><div className="pick" key={group}>{roster.map(x=><label className="check" key={x.id}><input name="ids" type="checkbox" value={x.id} defaultChecked/>{x.name}</label>)}</div></>}
 <button disabled={busy} className="primary">{modal==='invite'?'Davet kodu üret':modal==='join'?'Katıl':'Kaydet'}</button></form>}{warning}</dialog></div>
}
function doneSafe(e){return e&&done(e)}
function csv(t){
 let data=['Oyuncu;Maç;Galibiyet;Puan;Rakip puanları',...t.map(x=>['"'+x.name.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"',x.games,x.wins,x.pts,x.bh].join(';'))].join('\r\n')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+data],{type:'text/csv'}));a.download='turnuva.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function Board({g,me,name,move,resign,offset}){
 const [stamp,clock]=useState(Date.now())
 useEffect(()=>{if(!g.time||g.result)return;const t=setInterval(()=>clock(Date.now()),250);return ()=>clearInterval(t)},[g.id,g.result])
 const times=remaining(g,stamp+offset)

 let [sel,S]=useState(''),[promotion,Q]=useState('q'),c=new Chess()
 g.moves.forEach(x=>c.move(x))
 let player=c.turn()==='w'?g.a:g.b,can=!g.result&&me.role==='Oyuncu'&&player===me.kid
 let cells=c.board().flat().map((x,i)=>({x,key:'abcdefgh'[i%8]+(8-Math.floor(i/8))}));if(me.kid===g.b)cells.reverse()
 let dest=sel?c.moves({square:sel,verbose:true}).map(x=>x.to):[]
 return <>{times&&<div className="line clocks">{times.map((x,i)=><b className={g.moves.length%2===i&&!g.result?'running':''} key={i}>{name(i?g.b:g.a)} · {Math.floor(Math.ceil(x/1000)/60)}:{String(Math.ceil(x/1000)%60).padStart(2,'0')}</b>)}</div>}
 {!g.result&&me.role==='Oyuncu'&&[g.a,g.b].includes(me.kid)&&<button onClick={()=>confirm('Oyunu terk etmek istediğine emin misin?')&&resign()}>Terk et</button>}
 <p>{g.result?'Sonuç '+g.result:'Sıra '+name(player)+' adlı oyuncuda.'}</p><div className="board">{cells.map(({x,key},i)=><button aria-label={key+(x?' '+(x.color==='w'?'beyaz ':'siyah ')+['şah','vezir','kale','fil','at','piyon']['kqrbnp'.indexOf(x.type)]:'')} key={key} className={key===sel?'sel':dest.includes(key)?'dest':(i+Math.floor(i/8))%2?'dark':''} onClick={()=>{if(!can)return;if(dest.includes(key)){move({from:sel,to:key,promotion});S('')}else S(key)}}>{x&&'♔♕♖♗♘♙♚♛♜♝♞♟'['kqrbnp'.indexOf(x.type)+(x.color==='w'?0:6)]}</button>)}</div>
 {can&&<label>Terfi taşı<select value={promotion} onChange={v=>Q(v.target.value)}><option value="q">Vezir</option><option value="n">At</option><option value="r">Kale</option><option value="b">Fil</option></select></label>}<small>{g.moves.join(' ')}</small></>
}
