const U=Uint8Array,enc=s=>new TextEncoder().encode(s),dec=b=>new TextDecoder().decode(b),dv=b=>new DataView(b.buffer,b.byteOffset,b.length)
function ok(x,s='文件损坏或不支持'){if(!x)throw Error(s)}
function cat(...a){let b=new U(a.reduce((n,x)=>n+x.length,0)),p=0;for(let x of a){b.set(x,p);p+=x.length}return b}
function nbt(b,l=true,p=0){
let v=dv(b),num=(n=4)=>{let i=p;p+=n;return n==1?v.getInt8(i):n==2?v.getInt16(i,l):v.getInt32(i,l)},str=()=>{let n=num(2)&65535;return dec(b.subarray(p,p+=n))}
function read(t){
if(t<=3&&t>0)return num(1<<(t-1))
if(t==8)return str()
if(t==4||t==5||t==6){p+=t==5?4:8;return 0}
if(t==10){let a=Object.create(null),k;while(k=num(1)){let s=str();a[s]=read(k)}return a}
let j=t==9?num(1):0,n=num();ok(n>=0&&n<=32000000)
if(t==7)return b.subarray(p,p+=n)
if(t==9||t==11)return Array.from({length:n},()=>read(t==9?j:3))
if(t==12){p+=n*8;return []}throw Error('NBT '+t)}
ok(num(1)==10);str();let a=read(10);return [a,p]}
let colors='white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black'.split(' ')
let old='air stone grass dirt cobblestone oak_planks oak_sapling bedrock water water lava lava sand gravel gold_ore iron_ore coal_ore oak_log oak_leaves sponge glass lapis_ore lapis_block dispenser sandstone noteblock red_bed golden_rail detector_rail sticky_piston web tallgrass deadbush piston piston glass white_wool air dandelion poppy brown_mushroom red_mushroom gold_block iron_block smooth_stone stone_block_slab brick_block tnt bookshelf mossy_cobblestone obsidian torch fire mob_spawner oak_stairs chest redstone_wire diamond_ore diamond_block crafting_table wheat farmland furnace furnace standing_sign wooden_door ladder rail stone_stairs wall_sign lever stone_pressure_plate iron_door wooden_pressure_plate redstone_ore redstone_ore redstone_torch redstone_torch stone_button snow_layer ice snow cactus clay reeds jukebox fence pumpkin netherrack soul_sand glowstone portal lit_pumpkin cake unpowered_repeater powered_repeater stained_glass trapdoor stone stonebrick brown_mushroom_block red_mushroom_block iron_bars glass_pane melon_block pumpkin_stem melon_stem vine fence_gate brick_stairs stone_brick_stairs mycelium waterlily nether_brick nether_brick_fence nether_brick_stairs nether_wart enchanting_table brewing_stand cauldron end_portal end_portal_frame end_stone dragon_egg redstone_lamp redstone_lamp oak_planks wooden_slab cocoa sandstone_stairs emerald_ore ender_chest tripwire_hook tripwire emerald_block spruce_stairs birch_stairs jungle_stairs command_block beacon cobblestone_wall flower_pot carrots potatoes wooden_button skull anvil trapped_chest light_weighted_pressure_plate heavy_weighted_pressure_plate unpowered_comparator powered_comparator daylight_detector redstone_block quartz_ore hopper quartz_block quartz_stairs activator_rail dropper stained_hardened_clay stained_glass_pane leaves2 log2 acacia_stairs dark_oak_stairs slime barrier iron_trapdoor prismarine sea_lantern hay_block carpet hardened_clay coal_block packed_ice double_plant'.split(' ')
function block(s,d=0){
s=String(s).split('[')[0].replace(/^minecraft:/,'')
if(/^(wool|stained_glass|stained_glass_pane|stained_hardened_clay|concrete|carpet)$/.test(s))s=colors[d&15]+'_'+s.replace('stained_hardened_clay','terracotta')
return ({grass:'grass_block',wood:'oak_wood',planks:'oak_planks',log:'oak_log',fence:'oak_fence',seaLantern:'sea_lantern',wooden_slab:'oak_slab',brick_block:'bricks',stonebrick:'stone_bricks',command_block:'orange_concrete',chain_command_block:'green_concrete',repeating_command_block:'purple_concrete',cave_air:'air',structure_void:'air',void_air:'air',deny:'bedrock',allow:'stone',border_block:'red_concrete'})[s]||s}
function bdx(data,put){
let b=unbr(data.slice(3)),v=dv(b),p=4,a=[],x=[0,0,0],s=()=>{let j=b.indexOf(0,p);ok(j>=0);let t=dec(b.subarray(p,j));p=j+1;return t},u=()=>v.getUint16((p+=2)-2)
s();while(p<b.length){let t=b[p++];if(t==88)break
if(t==1)a.push(s())
else if(t>=14&&t<=19)x[(t-14)>>1]+=t%2?-1:1
else if(t>=20&&t<=25)x[(t-20)>>1]+=t%2?v.getInt32((p+=4)-4):v.getInt16((p+=2)-2)
else if(t>=28&&t<=30)x[t-28]+=v.getInt8(p++)
else if([7,27,26,5,13].includes(t)){if(t!=26){let n=a[u()],d=t==13?s():u();put(...x,block(n,t==5?0:d))}
if(t==26||t==27){p+=4;s();s();s();p+=8}}
else if(t==9)continue
else throw Error('BDX '+t+' @'+p)}}
function structure(b,file){
let chunks=new Map(),pal=['air'],ids=new Map(),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],count=0
function put(x,y,z,n){
if(!n||n==='air'||n==='minecraft:air')return
ok([x,y,z].every(Number.isSafeInteger)&&y>=-64&&y<320,'超出世界高度范围')
let k=[x>>4,y>>4,z>>4].join(),c=chunks.get(k)
if(!c){ok(chunks.size<8000,'建筑过大');chunks.set(k,c=new Uint16Array(4096))}
if(!ids.has(n)){ids.set(n,pal.length);pal.push(n)}
c[(x&15)*256+(z&15)*16+(y&15)]=ids.get(n);count++
for(let i=0;i<3;i++){let q=i===0?x:i===1?y:z;bounds[i]=Math.min(bounds[i],q);bounds[i+3]=Math.max(bounds[i+3],q)}}
if(b[0]===31)b=fflate.gunzipSync(b)
if(b[0]===66)bdx(b,put)
else if(/json$/i.test(file)||b[0]===123){let j=JSON.parse(dec(b));for(let c of j.chunkedBlocks)for(let [i,d,x,y,z] of c.blocks)put(c.startX+x,y,c.startZ+z,block(j.namespaces[i],d))}
else if(b[1]===0&&b[2]===0&&b[3]===3&&b[4]===14){
let [j]=nbt(b),[w,h,l]=j.size,a=j.structure.block_indices[0],names=j.structure.palette.default.block_palette.map(q=>block(q.name));for(let i=0;i<a.length;i++)put(Math.floor(i/l/h),Math.floor(i/l)%h,i%l,names[a[i]])}
else{
let [j]=nbt(b,false);j=j.Schematic||j
let w=j.Width,h=j.Height,l=j.Length,a=j.Blocks,names=[],d=j.BlockData||a.Data,p=j.Palette||a.Palette
if(p)for(let k in p)names[p[k]]=block(k)
let pos=0,cache=[]
for(let i=0;i<w*h*l;i++){
let n;if(p){let r=0,t=0,q;do{ok(pos<d.length&&t<32);q=d[pos++];r|=(q&127)<<t;t+=7}while(q&128);n=names[r]}
else {if(!a[i])continue;let k=a[i]*256+j.Data[i];n=cache[k]||(cache[k]=block(old[a[i]]||'stone',j.Data[i]))}
if(n&&n!=='air')put(i%w,Math.floor(i/w/l),Math.floor(i/w)%l,n)
}}
ok(count,'未读到建筑方块');return {chunks,pal,bounds,count}}
const I=n=>[n,n>>8,n>>16,n>>24],S=n=>[n,n>>8],T=s=>{let b=enc(s);return cat(S(b.length),b)},tag=(t,k,b)=>cat([t],T(k),b),int=(k,n)=>tag(3,k,I(n)),txt=(k,s)=>tag(8,k,T(s)),root=(...t)=>cat([10,0,0],...t,[0])
function vr(n){let a=[];while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n);return a}
const crc=Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0x82f63b78:0);return x})
function log(data){let a=[],p=0
while(p<data.length){let b=data.subarray(p,p+32761),t=p?(p+b.length===data.length?4:3):(b.length===data.length?1:2)
let c=crc[255^t]^0xffffff
for(let j=0;j<b.length;j++)c=crc[(c^b[j])&255]^(c>>>8)
c=~c;a.push(cat(I(((c>>>15)|(c<<17))+0xa282ead8),S(b.length),[t],b));p+=b.length}
return cat(...a)}
function build({chunks,pal,bounds},name){
let [x,y,z,X,Y,Z]=bounds,rows=[],cols=new Set(),spawnX=(x+X)>>1,spawnZ=(z+Z)>>1
let put=(k,b)=>rows.push(cat([1],vr(k.length),k,vr(b.length),b))
chunks=new Map(chunks);pal=pal.slice()
if(y>=0){
ok(((X>>4)-(x>>4)+1)*((Z>>4)-(z>>4)+1)<=4096,"建筑跨度过大")
let grass=pal.push('grass_block')-1,dirt=pal.push('dirt')-1,bed=pal.push('bedrock')-1
for(let i=x>>4;i<=(X>>4);i++)for(let j=z>>4;j<=(Z>>4);j++){
let floor=new Uint16Array(4096)
for(let q=0;q<4096;q+=16){floor[q+12]=bed;floor[q+13]=floor[q+14]=dirt;floor[q+15]=grass}
chunks.set([i,-1,j].join(),floor)
}}
let heights=new Map()
for(let [key,c] of chunks){
let [i,j,k]=key.split(',').map(Number),id=i+','+k
if(!heights.has(id))heights.set(id,new Int16Array(256).fill(-64))
let h=heights.get(id)
for(let a=0;a<256;a++)for(let b=15;b>=0;b--)if(c[a*16+b]){let m=(a>>4)+(a%16)*16;h[m]=Math.max(h[m],j*16+b+1);break}
}
let tags=pal.map(n=>root(txt('name','minecraft:'+n),tag(10,'states',[0]),int('version',0x01155003)))
for(let [k,c] of chunks){
let [a,h,b]=k.split(',').map(Number),key=cat(I(a),I(b))
if(!cols.has(a+','+b)){cols.add(a+','+b);put(cat(key,[44]),[40]);put(cat(key,[54]),I(2))
let m=new U(512+5+23);m.set(new U(heights.get(a+","+b).buffer));m.set([0,1,0,0,0],512);m.fill(254,517);put(cat(key,[43]),m)}
let ids=[...new Set([0,...c])],bits=[1,2,3,4,5,6,8,16].find(q=>2**q>=ids.length),per=Math.floor(32/bits),words=new Uint32Array(Math.ceil(4096/per)),map=new Map(ids.map((v,i)=>[v,i]))
for(let i=0;i<4096;i++)words[Math.floor(i/per)]|=map.get(c[i])<<(i%per*bits)
put(cat(key,[47,h]),cat([9,1,h,bits*2],new U(words.buffer),I(ids.length),...ids.map(i=>tags[i])))}
let version=k=>tag(9,k,cat([3],I(5),I(1),I(21),I(130),I(0),I(0)))
let meta=root(txt('LevelName',name),int('StorageVersion',10),int('Generator',2),int('GameType',1),int('SpawnX',spawnX),int('SpawnY',Math.min(Y+4,319)),int('SpawnZ',spawnZ),int('Difficulty',0),tag(1,'commandsEnabled',[1]),tag(1,'hasBeenLoadedInCreative',[1]),tag(4,'RandomSeed',[42,0,0,0,0,0,0,0]),txt('FlatWorldLayers',JSON.stringify({biome_id:1,block_layers:[{block_name:'minecraft:bedrock',count:1},{block_name:'minecraft:dirt',count:62},{block_name:'minecraft:grass_block',count:1}],encoding_version:6,world_version:'version.post_1_18'})),version('lastOpenedWithVersion'),version('MinimumCompatibleClientVersion'))
let comparator=enc('leveldb.BytewiseComparator')
return fflate.zipSync({'level.dat':cat(I(10),I(meta.length),meta),'levelname.txt':enc(name),'db/CURRENT':enc('MANIFEST-000001\n'),'db/MANIFEST-000001':log(cat([1,comparator.length],comparator,[2,2,3,3,4,0])),'db/000002.log':log(cat(I(1),I(0),I(rows.length),...rows))},{level:4})}
function preview(bytes){
let size=0,files=fflate.unzipSync(bytes,{filter:e=>{
if(!/(^|\/)(level\.dat|db\/\d+\.(ldb|log|sst))$/.test(e.name))return false
ok((size+=e.originalSize)<320*1048576,'预览最大 320 MiB 解压数据');return true}})
let lv=Object.keys(files).find(n=>n.endsWith('level.dat'));ok(lv,'缺少 level.dat')
let meta=nbt(files[lv],true,8)[0],cx=meta.SpawnX>>4,cz=meta.SpawnZ>>4,latest=new Map()
function take(k,b,seq){if(k.length!==10||k[8]!==47)return
let v=dv(k),x=v.getInt32(0,true),z=v.getInt32(4,true),y=v.getInt8(9)
if(Math.abs(x-cx)>15||Math.abs(z-cz)>15)return
let id=[x,y,z].join();if(!latest.has(id)||latest.get(id).seq<seq)latest.set(id,{x,y,z,b,seq})}
function cursor(b,p=0){return {p,var(){let r=0,i=1,t;do{ok(this.p<b.length&&i<2**53);t=b[this.p++];r+=i*(t&127);i*=128}while(t&128);return r},get(n){ok(n<=b.length-this.p);return b.subarray(this.p,this.p+=n)}}}
function rows(b,fn){let end=b.length-4*(1+dv(b).getUint32(b.length-4,true)),c=cursor(b),k=[]
while(c.p<end){let a=c.var(),m=c.var(),l=c.var();k=cat(k.slice(0,a),c.get(m));fn(k,c.get(l))}}
for(let [path,d] of Object.entries(files)){
let v=dv(d)
if(/\.(ldb|sst)$/.test(path)){
function read(c){let i=c.var(),n=c.var(),b=d.subarray(i,i+n),t=d[i+n];ok([0,2,4].includes(t),'暂不支持此区块压缩格式');return t===4?fflate.inflateSync(b):t===2?fflate.unzlibSync(b):b}
let h=cursor(d,d.length-48);h.var();h.var()
rows(read(h),(_,a)=>rows(read(cursor(a)),(k,b)=>{if(k.length===18)take(k.subarray(0,10),k[10]?b:null,dv(k).getUint32(11,true))}))
}else if(path.endsWith('.log')){
let parts=[]
for(let p=0;p+7<=d.length;){if(32768-p%32768<7){p+=32768-p%32768;continue}
let l=v.getUint16(p+4,true),t=d[p+6];if(!t){p+=32768-p%32768;continue}
if(t===1||t===2)parts=[];parts.push(d.subarray(p+7,p+7+l));p+=7+l
if(t===1||t===4){let b=cat(...parts);if(b.length<12)continue
let c=cursor(b,12),n=dv(b).getUint32(8,true),seq=dv(b).getUint32(0,true)
for(let i=0;i<n;i++){let r=c.get(1)[0],k=c.get(c.var());take(k,r?c.get(c.var()):null,seq+i)}}}
}}
let chunks=new Map(),pal=['air'],names=new Map(),count=0
for(let [key,{b}] of latest){
if(!b||![8,9].includes(b[0])||!b[1])continue
let p=b[0]===9?3:2,bits=b[p++]>>1;if(bits>16)continue
let per=bits?Math.floor(32/bits):4096,v=dv(b),start=p;p+=bits?4*Math.ceil(4096/per):0
let len=bits?v.getUint32(p,true):1;if(bits)p+=4
ok(len<=65536);let ids=[]
for(let i=0;i<len;i++){let [tag,q]=nbt(b,true,p);p=q;let n=(tag.name||'air').replace('minecraft:','')
if(!names.has(n))names.set(n,/^(air|structure_void|barrier|light_block.*)$/.test(n)?0:pal.push(n)-1);ids.push(names.get(n))}
if(!ids.some(Boolean))continue
let a=new Uint16Array(4096);for(let i=0;i<4096;i++){a[i]=ids[bits?(v.getUint32(start+4*Math.floor(i/per),true)>>>((i%per)*bits))&((1<<bits)-1):0];if(a[i])count++}
chunks.set(key,a)}
ok(count,'出生点附近没有可预览的现代主世界区块')
return {chunks,pal,count}}
