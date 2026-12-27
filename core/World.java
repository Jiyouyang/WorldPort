package io.local.worldport;
import java.io.*;
import java.util.*;
import java.util.zip.*;
import static java.nio.charset.StandardCharsets.UTF_8;
public class World {
 public String name,source;
 public int files;
 static void check(boolean ok,String msg)throws IOException{if(!ok)throw new IOException(msg);}
 static void copy(InputStream in,OutputStream out,long limit)throws IOException{
 byte[] b=new byte[65536];int n;
 while((n=in.read(b))!=-1){check((limit-=n)>=0,"文件过大，请检查存档");out.write(b,0,n);}
 }
 static byte[] read(ZipFile z,String n)throws IOException{
 ZipEntry e=z.getEntry(n);check(e!=null,"缺少 "+n);
 ByteArrayOutputStream out=new ByteArrayOutputStream();
 try(InputStream in=z.getInputStream(e)){copy(in,out,8388608);}
 return out.toByteArray();
 }
 static int find(byte[] d,byte[] b){
 outer:for(int i=0;i<=d.length-b.length;i++){
 for(int j=0;j<b.length;j++)if(d[i+j]!=b[j])continue outer;
 return i+b.length;}return -1;
 }
 static int num(byte[] d,int i){return (d[i]&255)|((d[i+1]&255)<<8)|((d[i+2]&255)<<16)|(d[i+3]<<24);}
 static int[] version(byte[] d,String tag){
 int i=find(d,tag.getBytes(UTF_8));
 if(i<0||i+17>d.length||d[i]!=3||num(d,i+1)<3)return null;
 return new int[]{num(d,i+5),num(d,i+9),num(d,i+13)};
 }
 static int[] parse(String s)throws IOException{
 check(s.matches("[0-9]{1,3}([.][0-9]{1,3}){1,3}"),"请输入版本号，例如 26.52 或 1.21.130");
 if(!s.startsWith("1."))s="1."+s;
 String[] a=s.split("[.]");check(a.length>=3,"请填写完整版本号");
 return new int[]{1,Integer.parseInt(a[1]),Integer.parseInt(a[2])};
 }
 static String label(int[] v){return (v[1]>=26?"":v[0]+".")+v[1]+"."+v[2];}
 static byte[] magic={(byte)128,29,48,1};
 static boolean encrypted(byte[] b){return b.length>=4&&b[0]==magic[0]&&b[1]==29&&b[2]==48&&b[3]==1;}
 static byte[] fix(byte[] d)throws IOException{
 check(d.length>12&&num(d,4)==d.length-8&&d[8]==10,"level.dat 格式无法识别");
 int i=find(d,("\001\022\000neteaseEncryptFlag").getBytes(UTF_8));if(i>0&&i<d.length)d[i]=0;return d;
 }
 public void run(File input,File output,String target)throws Exception{
 check(input.length()<=(32L<<30),"输入文件超过 32 GiB");
 if("netease".equals(target))target="1.21.130";
 try(ZipFile z=new ZipFile(input)){
 String root=null;Set<String> seen=new HashSet<>();
 for(Enumeration<? extends ZipEntry> it=z.entries();it.hasMoreElements();){
 String n=it.nextElement().getName();if(n.startsWith("__MACOSX/"))continue;
 check(seen.add(n),"压缩包内存在重名文件");
 if(n.equals("level.dat")||n.endsWith("/level.dat")){
 check(root==null,"请选择只包含一个世界的 ZIP");root=n.substring(0,n.length()-9);}
 }
 check(root!=null,"未找到 level.dat，请选择基岩版世界 ZIP");
 byte[] level=fix(read(z,root+"level.dat"));
 int[] v=version(level,"lastOpenedWithVersion"),min=version(level,"MinimumCompatibleClientVersion");
 source=v==null?"未知":label(v);
 if(!target.isEmpty()){
 int[] t=parse(target);check(v!=null||min!=null,"缺少版本信息，无法检查目标版本");
 for(int[] a:new int[][]{v,min})if(a!=null)for(int i=0;i<3;i++){
 check(a[i]<=t[i],"存档版本 "+label(a)+" 高于目标 "+label(t)+"，无法安全降级");if(a[i]<t[i])break;}
 }
 name=seen.contains(root+"levelname.txt")?new String(read(z,root+"levelname.txt"),UTF_8).trim():"World";
 name=name.replaceAll("[^\\p{L}\\p{N} _.-]","_");if(name.isEmpty())name="World";if(name.length()>60)name=name.substring(0,60);
 byte[] cur=read(z,root+"db/CURRENT"),key=new byte[8];
 if(encrypted(cur)){
 check(cur.length>=14,"CURRENT 损坏");
 for(int i=0;i<8;i++)key[i]=(byte)(cur[4+i]^"MANIFEST".charAt(i));
 cur=Arrays.copyOfRange(cur,4,cur.length);for(int i=0;i<cur.length;i++)cur[i]^=key[i%8];
 }
 String manifest=new String(cur,UTF_8).trim();
 check(manifest.matches("MANIFEST-[0-9]+")&&seen.contains(root+"db/"+manifest),"无法识别数据库编码或缺少清单");
 long remaining=64L<<30;
 try(ZipOutputStream out=new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(output)))){
 for(Enumeration<? extends ZipEntry> it=z.entries();it.hasMoreElements();){
 ZipEntry e=it.nextElement();String path=e.getName();if(!path.startsWith(root))continue;
 String n=path.substring(root.length());
 if(!n.matches("level[.]dat(_old)?|levelname[.]txt|world_icon[.]jpeg|db/(CURRENT|MANIFEST-[0-9]+|[0-9]+[.](ldb|log|sst))"))continue;
 check(e.getSize()>=0&&(remaining-=e.getSize())>=0,"解压数据超过 64 GiB");
 out.putNextEntry(new ZipEntry(n));
 if(n.startsWith("level.dat"))out.write(n.equals("level.dat")?level:fix(read(z,path)));
 else if(n.equals("db/CURRENT"))out.write(cur);
 else try(CheckedInputStream in=new CheckedInputStream(z.getInputStream(e),new CRC32())){
 byte[] b=new byte[65536],tail=new byte[8];int l;long count=0;
 boolean table=n.endsWith(".ldb")||n.endsWith(".sst");
 BufferedInputStream buf=new BufferedInputStream(in);buf.mark(8);byte[] first=new byte[4];int got=buf.read(first);boolean enc=n.startsWith("db/")&&got==4&&encrypted(first);if(!enc)buf.reset();
 while((l=buf.read(b))!=-1){
 if(enc)for(int j=0;j<l;j++)b[j]^=key[(int)(count+j)&7];
 if(table)for(int j=Math.max(0,l-8);j<l;j++)tail[(int)(count+j)&7]=b[j];
 check(count+l<=e.getSize(),"文件长度异常");count+=l;out.write(b,0,l);}
 check(in.getChecksum().getValue()==e.getCrc(),"ZIP 数据损坏 "+n);
 if(table){long m=0;for(int i=0;i<8;i++)m=m<<8|(tail[(int)(count+i)&7]&255L);
 check(m==0x57fb808b247547dbL,"数据表校验失败 "+n);files++;}
 if(n.endsWith(".log")&&count>0)files++;
 }
 out.closeEntry();
 }
 check(files>0,"数据库为空");
 }
 }
 }
}
