import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import Panel from '../app/panel'
import {SchoolTools,GameTools} from './tools'
import '../app/globals.css'
import './school.css'
const features={SchoolTools,GameTools}
function Root(){
 const [logged,L]=useState(null),[register,R]=useState(false),[guest,G]=useState(false),[err,F]=useState(''),[busy,B]=useState(false)
 useEffect(()=>{fetch('/api/session').then(x=>x.json()).then(x=>L(x.logged)).catch(()=>{L(false);G(true)})},[])
 async function login(ev){
  ev?.preventDefault();B(true);F('')
  try{
   let a=ev?{...Object.fromEntries(new FormData(ev.currentTarget)),op:register?'register':'login'}:{op:'logout'}
   let res=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)})
   let data=await res.json();if(!res.ok)throw Error(data.error)
   if(!ev){localStorage.removeItem('kasif-active');sessionStorage.clear()}
   G(false);L(!!data.logged)
  }catch(e){F(e.message)}finally{B(false)}
 }
 if(logged===null)return <center>Oturum kontrol ediliyor…</center>
 if(logged||guest)return <><Panel logged={logged} features={features} exit={()=>logged?login():G(false)}/>{err&&<p role="alert">{err}</p>}</>
 return <div className="welcome"><div className="loginArt"><div className="brand"><img src="/favicon.svg" alt=""/>Satranç Kaşifi</div><h1>Okulun satranç kulübü</h1><p>Bir hamle öğren, takımınla çalış, turnuvaya katıl.</p></div>
 <section><h2>{register?'Kulüp hesabı oluştur':'Kulübe giriş'}</h2>
 <p>Okulun verdiği davet kodunu girişten sonra kullanabilirsin.</p>
 <form onSubmit={login}><label>Kullanıcı adı<input name="handle" required pattern={"[A-Za-z0-9._\\-]{4,32}"} autoComplete="username" placeholder="Örnek: mavi.at"/></label>
 <small>4–32 karakter. İngilizce harfler, rakam, nokta, alt çizgi veya kısa çizgi kullan.</small>
 <label>Parola<input name="password" required type="password" minLength="12" maxLength="128" placeholder="En az 12 karakter" autoComplete={register?'new-password':'current-password'}/></label>
 {register&&<small>Gerçek adını yazma. Çocuk hesaplarını veli gözetiminde oluşturun. Parolanı güvenli bir yerde sakla, e-posta ile kurtarma yok.</small>}
 {err&&<p role="alert">{err}</p>}
 <button className="primary" disabled={busy}>{register?'Hesap oluştur':'Giriş yap'}</button></form>
 <button className="link" onClick={()=>{R(!register);F('')}}>{register?'Mevcut hesabımla giriş yap':'Yeni hesap oluştur'}</button>
 <button onClick={()=>G(true)}>Üye olmadan dersleri dene →</button></section></div>
}
createRoot(document.getElementById('root')).render(<Root/>)
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
