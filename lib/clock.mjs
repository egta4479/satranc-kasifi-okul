export function startClock(e,g,now=Date.now()){
 if(e.online&&e.minutes&&g.b){
   g.time=[e.minutes*60000,e.minutes*60000]
   g.since=now
   g.spent=[]
 }
}
export function remaining(g,now=Date.now()){
 if(!g.time)return null
 const t=g.time.slice(),turn=g.moves.length%2
 if(!g.result)t[turn]=Math.max(0,t[turn]-Math.max(0,now-g.since))
 return t
}
export function adjudicate(e,g,result,now,reason){
 g.time=remaining(g,now)
 if(result==='½'&&e.type==='Eleme'){
   g.replays=(g.replays||0)+1
   g.moves=[]
   ;[g.a,g.b]=[g.b,g.a]
   startClock(e,g,now)
   return
 }
 g.result=result
 g.reason=reason
}
export function flag(e,g,now){
 if(!g?.time||g.result)return false
 let i=g.moves.length%2
 if(remaining(g,now)[i]>0)return false
 adjudicate(e,g,i?'1-0':'0-1',now,'Süre doldu')
 return true
}
