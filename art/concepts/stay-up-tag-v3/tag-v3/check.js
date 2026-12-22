const l=require('./layout.json'),floors=require('./floors.json'),assert=require('node:assert')
const W=l.width/4,H=l.height/4,a=new Uint8Array(W*H),obs=l.objects.filter(v=>v.blocksMovement)
for(const [x,y,w,h] of floors)for(let j=Math.ceil(y/4);j<Math.floor((y+h)/4);j++)a.fill(1,j*W+x/4,j*W+(x+w)/4)
for(const {footprint:{x,y,width:w,height:h}} of obs)for(let j=Math.floor(y/4);j<Math.ceil((y+h)/4);j++)a.fill(0,j*W+Math.floor(x/4),j*W+Math.ceil((x+w)/4))
let m=new Uint8Array(a.length),b=new Uint8Array(a.length)
for(let i=0;i<a.length;i++)if(a[i])for(let k=-6;k<=6;k++){if(!a[i+k]||i%W<6||i%W>=W-6)break;if(k===6)m[i]=1}
for(let i=0;i<a.length;i++)if(m[i])for(let k=-6;k<=6;k++){if(!m[i+k*W])break;if(k===6)b[i]=1}
let idx=(x,y)=>Math.floor(y/4)*W+Math.floor(x/4)
let q=[idx(1594,2720)];assert(b[q[0]]);b[q[0]]=2
for(let i=0;i<q.length;i++)for(let j of [q[i]+1,q[i]-1,q[i]+W,q[i]-W])if(b[j]===1){b[j]=2;q.push(j)}
for(let o of l.openings)assert(b[idx(o.x+(o.width||0)/2,o.y+(o.height||0)/2)]===2,o.to)
let spots=[]
for(let v of obs){let f=v.footprint,x=Math.round(f.x+f.width/2),y=f.y-44;assert(b[idx(x,y)]===2,v.id);spots.push({id:v.id,x,y})}
console.log('Connected standing points:',spots.length,'Openings:',l.openings.length,'Unreachable grid cells:',b.filter(n=>n===1).length)
require('fs').writeFileSync('standing-points.json',JSON.stringify(spots,null,2))
