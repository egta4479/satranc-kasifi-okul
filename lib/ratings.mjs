import {done} from './school.mjs'
const scale=173.7178
export const initial=()=>({rating:1500,rd:350,sigma:.06,elo:1500,games:0,points:0})
// One completed event is one Glicko-2 rating period. All opponents use pre-event ratings.
export function update(p,results,tau=.5){
 if(!results.length)return p
 let sum=0,info=0,elo=p.elo,points=p.points
 for(const [q,score] of results){
  const g=1/Math.sqrt(1+3*(q.rd/scale)**2/Math.PI**2)
  const expected=1/(1+Math.exp(g*(q.rating-p.rating)/scale))
  info+=g*g*expected*(1-expected)
  sum+=g*(score-expected)
  elo+=24*(score-1/(1+10**((q.elo-p.elo)/400)))
  points+=score
 }
 const v=1/info,delta=v*sum,phi2=(p.rd/scale)**2,a=Math.log(p.sigma**2)
 function f(x){const t=Math.exp(x),d=phi2+v+t;return t*(delta**2-d)/(2*d*d)-(x-a)/(tau*tau)}
 let left=a,right=a
 for(let k=1;k<=100&&f(left)<0;k++)left=a-k*tau
 for(let k=1;k<=100&&f(right)>0;k++)right=a+k*tau
 for(let i=0;i<50;i++){let x=(left+right)/2;if(f(x)>0)left=x;else right=x}
 const sigma=Math.exp((left+right)/4),variance=1/(1/(phi2+sigma*sigma)+info)
 return {rating:p.rating+scale*variance*sum,rd:scale*Math.sqrt(variance),sigma,elo,points,games:p.games+results.length}
}
export function ratings(events){
 const all=new Map()
 for(const e of [...events].reverse().filter(done).sort((a,b)=>(a.closed||0)-(b.closed||0))){
  const games=new Map()
  for(let p of e.players){if(!all.has(p.id))all.set(p.id,{...initial(),name:p.name,id:p.id});games.set(p.id,[])}
  for(let g of e.rounds.flat())if(g.b){
   const n=g.result==='½'?.5:g.result==='1-0'?1:0
   games.get(g.a).push([all.get(g.b),n]);games.get(g.b).push([all.get(g.a),1-n])
  }
  for(const [id,list] of games)all.set(id,{...all.get(id),...update(all.get(id),list)})
 }
 return [...all.values()].sort((a,b)=>b.rating-a.rating)
}
export function review(g){
 if(!g.result||!g.spent)return []
 return [0,1].flatMap(i=>{
  const times=g.spent.filter((_,j)=>j%2===i).slice(5)
  if(times.length<10)return []
  const avg=times.reduce((a,b)=>a+b)/times.length
  const sd=Math.sqrt(times.reduce((a,b)=>a+(b-avg)**2,0)/times.length)
  return avg>=1500&&sd/avg<.08?[i?g.b:g.a]:[]
 })
}
