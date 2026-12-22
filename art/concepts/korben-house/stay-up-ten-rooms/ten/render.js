const l=require('./layout.json'), run=(...args)=>require('child_process').execFileSync('convert',args)
let a=['-size',l.width+'x'+l.height,'xc:none']
for(let v of [...l.layers,...l.objects]){a.push('(',v.file);if(v.width)a.push('-resize',v.width+'x'+v.height+'!');a.push(')','-geometry','+'+v.x+'+'+v.y,'-composite')}
run(...a,'-depth','8','../korben-house-complete.png')
run('../korben-house-complete.png','-crop','2112x1360+456+0','+repage','../living-room-junction.png')
