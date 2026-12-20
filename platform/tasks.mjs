import lessons from '../content/lessons.json' with {type:'json'}
import a from '../content/set0.json' with {type:'json'}
import b from '../content/set1.json' with {type:'json'}
import c from '../content/set2.json' with {type:'json'}
import d from '../content/set3.json' with {type:'json'}
import e from '../content/set4.json' with {type:'json'}
import f from '../content/set5.json' with {type:'json'}
export const library=[
 ...lessons.map(([title,fen,line,...steps],i)=>({id:'film-'+i,title,fen,line:line.split(' '),steps})),
 ...[a,b,c,d,e,f].flat().map((p,i)=>({...p,id:'p-'+p.id,title:'Bulmaca '+(i+1)+' · '+p.rating}))
]
export const tasks=new Map(library.map(t=>[t.id,t]))
