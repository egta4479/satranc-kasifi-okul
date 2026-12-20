import {create,run,next} from './school.mjs'
export function demo(){
 let s=create('Çınar İlkokulu','demo','Deniz Öğretmen')
 let groups=s.groups=['2-A','2-B','3-A','3-B']
 for(let [i,name] of 'Ada Ege Nil Ali Ela Can Ece Arda Duru Zeynep Bora Deniz Arya Mert Eren İdil Defne Cem Ayaz Umut Nehir Emre Işıl Yağmur'.split(' ').entries())run(s,'demo',{op:'kid',name,group:groups[Math.floor(i/6)]})
 for(let [name,type,n,count] of [['Sınıflar Arası Kupa','Eleme',8,3],['Minikler Ligi','Lig',6,0],['Kış Satranç Turnuvası','İsviçre',16,2]]){
 run(s,'demo',{op:'event',type,name,ids:s.kids.slice(0,n).map(x=>x.id),limit:5})
 let e=s.events[0]
 for(let i=0;i<count;i++){next(e);e.rounds[i].forEach((g,j)=>{if(i!==1||j<4)g.result=type==='Eleme'?'1-0':['1-0','½','0-1'][j%3]})}
 if(type==='Eleme'){
   e.online=true
   const final=e.rounds.at(-1)[0]
   final.moves=['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#']
   final.reason='Mat'
 }
 }
 return s
}
