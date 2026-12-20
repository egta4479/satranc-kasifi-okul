import {env} from 'cloudflare:workers'
import {create,run,view} from '../../../lib/school.mjs'
export const dynamic='force-dynamic'
const send=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function POST(req){
 let uid=req.headers.get('oai-authenticated-user-id')
 if(!uid)return send({error:'Önce giriş yapın.'},401)
 if(req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'||!req.headers.get('content-type')?.startsWith('application/json'))return send({},403)
 try{
 let a=await req.json(),db=env.DB
 if(a.op==='list')return send({list:(await db.prepare("SELECT s.id,json_extract(s.payload,'$.name') name FROM schools s WHERE EXISTS (SELECT 1 FROM json_each(s.payload,'$.members') m WHERE json_extract(m.value,'$.uid')=?)").bind(uid).all()).results})
 if(a.op==='create'){
 let s=create(a.name,uid,a.nick)
 await db.prepare('INSERT INTO schools VALUES(?,1,?)').bind(s.id,JSON.stringify(s)).run()
 return send({...view(s,uid),rev:1})
 }
 let row=await db.prepare('SELECT * FROM schools WHERE id=?').bind(a.op==='join'?a.code.split('.')[0]:a.school).first()
 if(!row)return send({error:'Okul veya davet bulunamadı.'},404)
 let s=JSON.parse(row.payload),rev=row.rev
 if(a.op!=='read'){
 if(a.op!=='join'&&a.rev!==rev)return send({error:'Başka bir değişiklik yapıldı. Sayfayı yenileyin.'},409)
 run(s,uid,a)
 let res=await db.prepare('UPDATE schools SET payload=?,rev=rev+1 WHERE id=? AND rev=?').bind(JSON.stringify(s),s.id,rev).run()
 if(!res.meta.changes)return send({error:'Veriler değişti. Yenileyip tekrar deneyin.'},409)
 rev++
 }
 return send({...view(s,uid),rev})
 }catch(err){return send({error:/D1|SQL|database|undefined|JSON/i.test(err.message)?'İşlem tamamlanamadı. Lütfen yeniden deneyin.':err.message},400)}
}
