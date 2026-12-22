const fs=require('fs')
let s='',i=0
function rect(x,y,w,h,c,o=1){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'}
function art(x,y,w,h,a,b,c,d){let id='c'+i++;s+='<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath><g clip-path="url(#'+id+')"><use xlink:href="#a" transform="translate('+x+' '+y+') scale('+w/c+' '+h/d+') translate('+-a+' '+-b+')"/></g>'}
function wall(x,y,w,h){rect(x,y,w,h,'#291f35');rect(x+3,y+3,w-6,h-6,'#624755');rect(x+4,y+4,w-8,h-11,'#956961');rect(x+5,y+5,w-10,3,'#d39a78')}
function floor(x,y,w,h){for(let j=0;j<h;j+=400){let k=Math.min(400,h-j);art(x,y+j,w,k,0,685,1254,k*1.4)}rect(x,y,w,h,'#392454',.19)}
function save(name,w,h){fs.writeFileSync(name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'"><defs><image id="a" width="1254" height="1254" xlink:href="data:image/png;base64,'+fs.readFileSync('atlas.png').toString('base64')+'"/><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#20112f" stop-opacity=".48"/><stop offset="1" stop-color="#251937" stop-opacity="0"/></linearGradient><radialGradient id="moon"><stop stop-color="#a7a0ff" stop-opacity=".48"/><stop offset="1" stop-color="#988aff" stop-opacity="0"/></radialGradient></defs>'+s+'</svg>')}
s+='<defs><image id="parents" width="1536" height="1024" xlink:href="data:image/png;base64,'+fs.readFileSync('parents-art.png').toString('base64')+'"/></defs>'
art(24,24,816,168,0,0,1536,343)
art(24,192,1056,564,0,343,1536,681)
s=s.replaceAll('href="#a"','href="#parents"')
rect(24,192,1056,564,'#312048',.17)
wall(0,0,864,24);wall(0,0,24,780);wall(0,756,1104,24);wall(1080,0,24,780);wall(840,0,24,192)
art(864,0,216,192,330,690,303,269)
rect(864,0,216,192,'#392454',.19)
save('parents-bedroom',1104,780)
s=''
art(24,0,216,256,330,690,303,359)
rect(24,0,216,256,'#392454',.19)
wall(0,0,24,256);wall(240,0,24,256)
save('parents-hall',264,256)
