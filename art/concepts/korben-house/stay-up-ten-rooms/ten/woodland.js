const fs=require('fs')
let s='',i=0
function rect(x,y,w,h,c,o=1){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'}
function art(x,y,w,h,a,b,c,d){let id='c'+i++;s+='<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath><g clip-path="url(#'+id+')"><use xlink:href="#a" transform="translate('+x+' '+y+') scale('+w/c+' '+h/d+') translate('+-a+' '+-b+')"/></g>'}
function wall(x,y,w,h){rect(x,y,w,h,'#291f35');rect(x+3,y+3,w-6,h-6,'#624755');rect(x+4,y+4,w-8,h-11,'#956961');rect(x+5,y+5,w-10,3,'#d39a78')}
function floor(x,y,w,h){for(let j=0;j<h;j+=400){let k=Math.min(400,h-j);art(x,y+j,w,k,0,685,1254,k*1.4)}rect(x,y,w,h,'#392454',.19)}
function save(name,w,h){fs.writeFileSync(name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'"><defs><image id="a" width="1254" height="1254" xlink:href="data:image/png;base64,'+fs.readFileSync('atlas.png').toString('base64')+'"/><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#20112f" stop-opacity=".48"/><stop offset="1" stop-color="#251937" stop-opacity="0"/></linearGradient><radialGradient id="moon"><stop stop-color="#a7a0ff" stop-opacity=".48"/><stop offset="1" stop-color="#988aff" stop-opacity="0"/></radialGradient></defs>'+s+'</svg>')}
s+='<defs><image id="woodland" width="1024" height="1536" xlink:href="data:image/png;base64,'+fs.readFileSync('woodland-art.png').toString('base64')+'"/></defs>'
art(24,24,536,168,0,0,1024,442)
art(24,192,536,640,0,442,1024,1094)
s=s.replaceAll('href="#a"','href="#woodland"')
rect(24,192,536,640,'#211849',.18)
wall(0,0,584,24);wall(0,0,24,384);wall(0,600,24,256);wall(560,0,24,588);wall(560,804,24,52);wall(0,832,584,24)
save('woodland-bedroom',584,856)
s=''
art(0,24,312,216,320,690,438,302)
rect(0,24,312,216,'#392454',.19)
wall(0,0,288,24);wall(0,240,288,24)
save('east-link',312,264)
