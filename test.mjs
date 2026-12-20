import assert from 'node:assert/strict'
import {create,run,next,scores,done,view} from './lib/school.mjs'
let s=create('Okul','u','Yönetici'),op=(a,uid='u')=>run(s,uid,a)
op({op:'group',name:'2A'});op({op:'kid',group:'2A',name:Array.from({length:100},(_,i)=>'kişi'+i).join('\n')})
for(let type of ['Lig','İsviçre','Eleme'])for(let n of [2,3,4,5,7,8,11,16,24,53,100]){
op({op:'event',type,ids:s.kids.slice(0,n).map(x=>x.id),limit:7,name:'Kupa',online:true})
let e=s.events[0],seen=new Set()
while(!done(e)){next(e);let played=new Set();for(let g of e.rounds.at(-1)){
let key=[g.a,g.b].sort().join();assert(!seen.has(key));seen.add(key)
for(let k of [g.a,g.b].filter(Boolean)){assert(!played.has(k));played.add(k)}
if(g.b)g.result=Math.random()<.5?'1-0':'0-1'
}
if(type!=='Eleme')assert.equal(played.size,n)
}
if(type==='Lig')assert(scores(e).every(x=>x.games===n-1))
if(type==='Eleme')assert.equal(e.rounds.flat().filter(g=>g.b).length,n-1)
s.events=[]
}
op({op:'event',type:'Lig',ids:s.kids.slice(0,2).map(x=>x.id),name:'Kupa',online:true})
let e=s.events[0];next(e);let g=e.rounds[0][0]
for(let uid of [g.a,g.b]){
op({op:'invite',role:'Oyuncu',kid:uid});let code=s.invites[0].code
op({op:'join',code,name:'Oyuncu'},uid);assert.throws(()=>op({op:'join',code,name:'Oyuncu'},'other'))
assert.throws(()=>op({op:'group',name:'2C'},uid))
assert.equal(view(s,uid).kids.length,1)
}
for(let [ply,m] of ['f2f3','e7e5','g2g4','d8h4'].entries()){
let a={op:'move',event:e.id,index:0,round:1,ply,from:m.slice(0,2),to:m.slice(2)}
assert.throws(()=>op(a,ply%2?g.a:g.b));op(a,ply%2?g.b:g.a)}
assert.equal(g.result,'0-1');console.log('OK')
