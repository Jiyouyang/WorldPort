(()=>{
const el=id=>document.getElementById(id),cv=el('scene'),ctx=cv.getContext('2d'),status=el('summary'),save=el('exportBuild'),picker=el('source')
let world,name,readWorld=false,angle=.72,tilt=.68,scale=1,dx=0,dy=0,grid,base,span,W,L,low,high,waiting=false
function color(n){
let key=n.replace(/_(concrete|wool|terracotta|stained_glass).*$/,'')
let a=colors.indexOf(key)
if(a>=0)return [0xf9f7e8,0xe48436,0xbc609d,0x66b4df,0xe8c94d,0x86bd45,0xf39eb4,0x676673,0xb4b3ad,0x32959b,0x8254ab,0x405daa,0x855f44,0x55834a,0xcc5440,0x343644][a]
for(let [re,c] of [[/water|lapis/,0x529bd3],[/grass|leaves|moss|cactus|vine/,0x81b25a],[/dirt|log|spruce/,0x906640],[/sand|birch|end_stone/,0xe6d7a7],[/plank|oak|wood|chest/,0xc69460],[/lava|redstone|brick(?!.*stone)/,0xc46548],[/gold|glow|torch/,0xffda69],[/glass|ice|sea_lantern|diamond/,0x97dada],[/obsidian|bedrock|deepslate|blackstone/,0x454652],[/iron|snow|quartz/,0xe8ebe6]])if(re.test(n))return c
return 0x979da1}
function surface(w){
let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
let chunks=[...w.chunks].map(([k,a])=>[...k.split(',').map(Number),a])
for(let [x,y,z] of chunks){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
W=(x1-x0+1)*16;L=(z1-z0+1)*16;ok(W*L<=4000000,'建筑范围过大')
grid=new Int16Array(W*L).fill(-32768);base=new Uint32Array(W*L)
let col=w.pal.map(color);low=Infinity;high=-Infinity
for(let [x,y,z,b] of chunks)for(let i=0;i<256;i++){
let j=((x-x0)*16+(i>>4))*L+(z-z0)*16+(i&15)
if(grid[j]>=y*16+15)continue
for(let h=15;h>=0;h--){let t=b[i*16+h];if(!t||!col[t])continue
grid[j]=y*16+h;base[j]=col[t];low=Math.min(low,grid[j]);high=Math.max(high,grid[j]);break}}
span=Math.max(W,L,high-low+1);reset()}
function reset(){dx=dy=0;scale=1;angle=.72;tilt=.68;el('magnify').value=100;draw()}
function draw(){if(waiting)return;waiting=true;requestAnimationFrame(()=>{waiting=false
let r=Math.min(2,devicePixelRatio||1),w=cv.width=cv.clientWidth*r,h=cv.height=cv.clientHeight*r
if(!grid){ctx.fillStyle='#444444';ctx.font=15*r+'px sans-serif';ctx.textAlign='center';ctx.fillText('选择建筑或世界开始预览',w/2,h/2);return}
let s=Math.sin(angle),c=Math.cos(angle),u=Math.sin(tilt),v=Math.cos(tilt),a=Math.min(w,h)*.71*scale/span
let step=Math.max(1,Math.floor(Math.sqrt(W*L/28000)/Math.sqrt(scale))),sx=s>0?step:-step,sz=c>0?step:-step
let A=c*a*sx,B=s*a*sx*u,C=-s*a*sz,D=c*a*sz*u
function face(X,Y,f,g,j,k,color,q){
ctx.fillStyle='rgb('+[(color>>16)*q|0,((color>>8)&255)*q|0,(color&255)*q|0]+')'
ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+f,Y+g);ctx.lineTo(X+f+j,Y+g+k);ctx.lineTo(X+j,Y+k);ctx.closePath();ctx.fill()}
for(let i=sx>0?0:W-1;i>=0&&i<W;i+=sx)for(let j=sz>0?0:L-1;j>=0&&j<L;j+=sz){
let m=i*L+j,t=grid[m];if(t===-32768)continue
let x=w/2+dx*r+((i-W/2)*c-(j-L/2)*s)*a,y=h/2+dy*r+(((i-W/2)*s+(j-L/2)*c)*u-(t-(low+high)/2)*v)*a
if(x< -a*step*2||x>w+a*step*2||y>h+a*step*2)continue
let near=(k)=>k===undefined||k===-32768?t-1:k,tx=near(grid[m+sx*L]),tz=near(j+sz<0||j+sz>=L?undefined:grid[m+sz]),co=base[m]
if(t>tx)face(x+A,y+B,C,D,0,(t-tx)*v*a+.4,co,.65)
if(t>tz)face(x+C,y+D,A,B,0,(t-tz)*v*a+.4,co,.81)
face(x,y,A*1.035,B*1.035,C*1.035,D*1.035,co,1)
}
})}
let fingers=new Map()
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
cv.onpointermove=e=>{let b=fingers.get(e.pointerId);if(!b)return;let x=e.clientX-b.clientX,y=e.clientY-b.clientY;fingers.set(e.pointerId,e)
if(fingers.size>1||e.shiftKey){dx+=x;dy+=y}else{angle+=x*.012;tilt=Math.max(.12,Math.min(1.54,tilt+y*.009))}draw()}
cv.onpointerup=cv.onpointercancel=e=>fingers.delete(e.pointerId)
el('magnify').oninput=e=>{scale=e.target.value/100;draw()};el('resetView').onclick=reset
onresize=draw
function choose(b){readWorld=b;picker.value='';picker.click()}
el('selectBuild').onclick=()=>choose(false);el('selectWorld').onclick=()=>choose(true)
picker.onchange=async()=>{let f=picker.files[0];if(!f)return;return loadFile(f,false)}
window.importBuilding=(f,auto)=>loadFile(f,auto)
async function loadFile(f,auto){
save.disabled=true;status.textContent='正在读取 '+f.name;world=null;grid=null;draw()
try{let header=new U(await f.slice(0,2).arrayBuffer());readWorld=header[0]===80&&header[1]===75;ok(f.size<=(readWorld?320:64)*1048576,readWorld?'预览文件最大 320 MiB':'建筑文件最大 64 MiB');let bytes=new U(await f.arrayBuffer())
name=f.name.trim().replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_').slice(0,60)||'World'
readWorld=bytes[0]===80&&bytes[1]===75
let w=readWorld?preview(bytes):structure(bytes,f.name);surface(w)
status.textContent=name+' · '+w.count.toLocaleString()+' 个方块'
if(!readWorld){world=w;save.disabled=false;if(auto)await save.onclick()}
}catch(e){status.textContent='读取失败 · '+e.message}}
save.onclick=async()=>{save.disabled=true;for(let id of ['leave','selectBuild','selectWorld'])el(id).disabled=true;status.textContent='正在生成世界…'
try{let bytes=build(world,name),file=name+'.mcworld'
if(window.AndroidPort||window.webkit?.messageHandlers?.save){
let post=async msg=>{if(window.AndroidPort){ok(AndroidPort.write(JSON.stringify(msg)),'保存失败')}else await send(msg)}
await post({begin:1,name:file})
for(let i=0;i<bytes.length;i+=24576)await post({data:btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))})
if(window.AndroidPort)AndroidPort.finishExport();else window.webkit.messageHandlers.save.postMessage({finish:1})
}else{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
status.textContent='已生成 '+file
}catch(e){if(window.webkit?.messageHandlers?.save)window.webkit.messageHandlers.save.postMessage({cancel:1});status.textContent=e.message}finally{save.disabled=false;for(let id of ['leave','selectBuild','selectWorld'])el(id).disabled=false}}
window.showLab=()=>{el('home').hidden=true;el('studio').hidden=false;scrollTo(0,0);draw()}
el('leave').onclick=()=>{if(window.AndroidPort)AndroidPort.leave();else{el('home').hidden=false;el('studio').hidden=true}}
if(!el('home')){el('studio').hidden=false;if(!window.AndroidPort)el('leave').hidden=true;draw()}
})()
