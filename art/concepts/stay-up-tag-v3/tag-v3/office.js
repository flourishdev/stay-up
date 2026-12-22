const fs=require('fs')
let s='',i=0
function rect(x,y,w,h,c,o=1){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'}
function art(x,y,w,h,a,b,c,d){let id='c'+i++;s+='<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath><g clip-path="url(#'+id+')"><use xlink:href="#a" transform="translate('+x+' '+y+') scale('+w/c+' '+h/d+') translate('+-a+' '+-b+')"/></g>'}
function wall(x,y,w,h){rect(x,y,w,h,'#291f35');rect(x+3,y+3,w-6,h-6,'#624755');rect(x+4,y+4,w-8,h-11,'#956961');rect(x+5,y+5,w-10,3,'#d39a78')}
function floor(x,y,w,h){for(let j=0;j<h;j+=400){let k=Math.min(400,h-j);art(x,y+j,w,k,0,685,1254,k*1.4)}rect(x,y,w,h,'#392454',.19)}
function save(name,w,h){fs.writeFileSync(name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'"><defs><image id="a" width="1254" height="1254" xlink:href="data:image/png;base64,'+fs.readFileSync('atlas.png').toString('base64')+'"/><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#20112f" stop-opacity=".48"/><stop offset="1" stop-color="#251937" stop-opacity="0"/></linearGradient><radialGradient id="moon"><stop stop-color="#a7a0ff" stop-opacity=".48"/><stop offset="1" stop-color="#988aff" stop-opacity="0"/></radialGradient></defs>'+s+'</svg>')}
s+='<defs><image id="office" width="1402" height="1122" xlink:href="data:image/png;base64,'+fs.readFileSync('office-art.png').toString('base64')+'"/></defs>'
art(24,24,848,168,0,0,1402,332)
art(24,192,848,512,0,332,1402,790)
s=s.replaceAll('href="#a"','href="#office"')
rect(24,192,848,512,'#23184d',.14)
wall(0,0,896,24);wall(0,0,24,728);wall(872,0,24,728);wall(0,704,128,24);wall(344,704,552,24)
art(128,704,216,24,330,685,303,34);rect(128,704,216,24,'#392454',.19)
save('office',896,728)
s=''
for(let y of [0,244])art(280,y,216,244,330,685,303,342)
rect(280,0,216,488,'#392454',.19)
art(0,208,280,216,0,690,392,302);rect(0,208,280,216,'#392454',.19)
wall(256,0,24,208);wall(256,424,24,64);wall(496,0,24,488);wall(0,184,256,24);wall(0,424,256,24)
save('office-hall',520,488)
