async function convert(file,target,zip,sink,progress){
zip.configure({useWebWorkers:false,useCompressionStream:false,chunkSize:262144,maxWorkers:4})
const check=(v,m)=>{if(!v)throw Error(m)},enc=s=>new TextEncoder().encode(s),str=(b,raw)=>new TextDecoder(raw?'latin1':'utf-8').decode(b)
check(file.size<=32*2**30,'输入超过 32 GiB')
let reader=new zip.ZipReader(new zip.BlobReader(file)),entries=await reader.getEntries()
let roots=entries.filter(e=>!e.filename.startsWith('__MACOSX/')&&/(^|\/)level\.dat$/.test(e.filename))
check(roots.length===1,'请选择只含一个世界的 ZIP')
const root=roots[0].filename.slice(0,-9),map=new Map()
let total=0,count=0
for(let e of entries){
let n=e.filename.slice(root.length)
if(!e.filename.startsWith(root)||!/^(level\.dat(_old)?|levelname\.txt|world_icon\.jpeg|db\/(CURRENT|MANIFEST-\d+|\d+\.(log|ldb|sst)))$/.test(n))continue
check(!map.has(n)&&!e.encrypted,'文件重名或 ZIP 有密码')
check((total+=e.uncompressedSize)<=64*2**30,'解压数据超过 64 GiB')
map.set(n,e)
}
async function small(n){
let e=map.get(n);check(e&&e.uncompressedSize<=8388608,'缺少或异常的 '+n)
return e.getData(new zip.Uint8ArrayWriter(),{checkSignature:true})
}
let d=await small('level.dat'),v=new DataView(d.buffer,d.byteOffset,d.length)
if(target==='netease')target='1.21.130'
if(/^1\.\d+\.\d+\.\d+$/.test(target))target=target.split('.').slice(0,3).join('.')
check(d.length>12&&v.getUint32(4,true)===d.length-8&&d[8]===10,'无法识别 level.dat')
function find(data,key){return str(data,true).indexOf(key)}
function version(tag){
let i=find(d,tag);if(i<0)return null;i+=tag.length
return d[i]===3&&i+17<=d.length&&v.getUint32(i+1,true)>=3?[5,9,13].map(j=>v.getUint32(i+j,true)):null}
let src=version('lastOpenedWithVersion'),min=version('MinimumCompatibleClientVersion')
if(target){
check(/^(1\.)?\d{1,3}\.\d{1,3}$/.test(target),'请输入 26.52 或 1.21.130 这样的版本号')
let t=target.split('.').map(Number);if(t.length===2)t.unshift(1)
check(src||min,'缺少版本信息')
for(let a of [src,min])if(a)for(let j=0;j<3;j++){check(a[j]<=t[j],'存档版本 '+a.join('.')+' 超过目标，无法降级');if(a[j]<t[j])break}
}
const out={},magic=b=>b[0]===128&&b[1]===29&&b[2]===48&&b[3]===1
let cur=await small('db/CURRENT'),key=magic(cur)?enc('MANIFEST').map((x,i)=>x^cur[i+4]):null
if(key)cur=cur.slice(4).map((x,i)=>x^key[i%8])
let manifest=str(cur).trim()
check(/^MANIFEST-\d+$/.test(manifest)&&map.has('db/'+manifest),'数据库清单错误')
let name=map.has('levelname.txt')?str(await small('levelname.txt')).trim().replace(/[^a-zA-Z0-9\u3400-\u9fff _-]/g,'_').slice(0,60):'World'
name=(name||'World')+'.mcworld'
const writer=new zip.ZipWriter(sink(name),{level:6,bufferedWrite:false})
for(let [n,e] of map){
progress(n)
zip.configure({chunkSize:e.uncompressedSize>64*e.compressedSize?4096:262144})
if(n.startsWith('level.dat')||n==='db/CURRENT'){
let b=n==='db/CURRENT'?cur:n==='level.dat'?d:await small(n)
if(n!=='db/CURRENT'){let k='\x01\x12\x00neteaseEncryptFlag',j=find(b,k);if(j>=0)b[j+k.length]=0}
await writer.add(n,new zip.Uint8ArrayReader(b));continue
}
let tail=new Uint8Array(8),len=0,encrypted=false,first=true,resolve,reject
let ready=new Promise((r,f)=>{resolve=r;reject=f})
let pipe=new TransformStream({
transform(chunk,c){
let b=chunk.slice()
if(first){first=false;encrypted=n.startsWith('db/')&&magic(b);if(encrypted){check(key,'未知数据库编码');b=b.subarray(4)}resolve()}
if(encrypted)for(let j=0;j<b.length;j++)b[j]^=key[(len+j)%8]
for(let j=Math.max(0,b.length-8);j<b.length;j++)tail[(len+j)%8]=b[j]
len+=b.length;check(len<=e.uncompressedSize,'数据长度异常');c.enqueue(b)
},flush(){resolve()}},undefined,{highWaterMark:1})
let reading=e.getData(pipe.writable,{checkSignature:true})
reading.catch(reject)
await ready
let size=e.uncompressedSize-(encrypted?4:0)
await Promise.all([reading,writer.add(n,{readable:pipe.readable,size})])
check(len===size,'长度错误 '+n)
if(/\.(ldb|sst)$/.test(n)){check([87,251,128,139,36,117,71,219].every((x,i)=>x===tail[(len+i)%8]),'数据库校验失败 '+n);count++}
if(n.endsWith('.log')&&len)count++
}
check(count,'数据库为空');await reader.close();await writer.close()
return {name,version:src?src.join('.'):'未知'}
}
