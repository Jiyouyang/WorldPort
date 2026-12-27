package io.local.worldport;
import android.app.*;
import android.provider.DocumentsContract;
import android.database.Cursor;
import android.content.*;
import android.os.*;
import android.net.Uri;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;
import java.io.*;
public class Main extends Activity{
 LinearLayout box; TextView status; Button lab,go; EditText custom; RadioGroup group;
 String filename; File input,result; String target; World world;
 int dp(int i){return Math.round(i*getResources().getDisplayMetrics().density);}
 TextView line(String s,int size,int color,int top){
 TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);t.setPadding(0,dp(top),0,dp(6));box.addView(t);return t;}
 GradientDrawable bg(int color){GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(14));return g;}
 public void onCreate(Bundle b){
 super.onCreate(b);
 ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(0xfff5f5f5);box=new LinearLayout(this);box.setOrientation(1);box.setPadding(dp(24),dp(48),dp(24),dp(56));scroll.addView(box);setContentView(scroll);
 line("WORLD PORT   /   基岩版",13,0xff111111,4).setTypeface(null,1);
 line("方块搬家",32,0xff111111,2).setTypeface(null,1);
 line("建筑文件请使用下方 3D 入口",16,0xff505050,0);
 lab=new Button(this);lab.setText("建筑转换与 3D 预览");lab.setTextColor(0xff111111);lab.setBackgroundDrawable(bg(0xffe9e9e9));box.addView(lab,-1,dp(52));lab.setOnClickListener(v->openLab());
 line("导出目标",17,0xff111111,20).setTypeface(null,1);
 group=new RadioGroup(this);group.setBackgroundDrawable(bg(0xffffffff));box.addView(group);
 String[] items={"最新稳定版（由游戏升级）","基岩版 26.52","自定义版本","网易手游 3.10 · 基岩版 1.21.130"};
 for(int i=0;i<4;i++){RadioButton r=new RadioButton(this);r.setButtonTintList(android.content.res.ColorStateList.valueOf(0xff111111));r.setId(101+i);r.setText(items[i]);r.setTextSize(16);r.setTextColor(0xff111111);group.addView(r,-1,dp(52));}
 group.check(101);custom=new EditText(this);custom.setHint("例如 26.70 或 1.21.130");custom.setSingleLine();custom.setVisibility(8);box.addView(custom);
 group.setOnCheckedChangeListener((g,id)->custom.setVisibility(id==103?0:8));
 line("指定目标会检查内核版本，不降级。导出标准 .mcworld，保留世界和封面，移除附加包。",14,0xff505050,8);
 status=line("等待选择单个世界的 ZIP 文件",15,0xff111111,18);
 go=new Button(this);go.setText("转换 ZIP / MCWORLD 存档");go.setTextColor(-1);go.setTextSize(17);go.setBackgroundDrawable(bg(0xff111111));box.addView(go,-1,dp(56));
 line("ZIP 或 MCWORLD 最大 32 GiB，解压数据最大 64 GiB。请预留缓存与导出空间。保存时选择可写子文件夹。",13,0xff505050,18);
 input=new File(getCacheDir(),"input.zip");result=new File(getCacheDir(),"output.mcworld");
 if(b!=null){target=b.getString("version","");filename=b.getString("filename");}
 go.setOnClickListener(v->{
 int id=group.getCheckedRadioButtonId();target=id==104?"netease":id==101?"":id==102?"26.52":custom.getText().toString().trim();
 try{if(id==103)World.parse(target);
 startActivityForResult(new Intent("android.intent.action.OPEN_DOCUMENT").addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);}
 catch(Exception e){finishTask(e.getMessage());}});
 }
 protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);b.putString("version",target);b.putString("filename",filename);}
 void finishTask(String s){status.setText(s);lab.setEnabled(true);go.setEnabled(true);custom.setEnabled(true);for(int i=0;i<4;i++)group.getChildAt(i).setEnabled(true);}
 protected void onActivityResult(int request,int code,Intent data){
 super.onActivityResult(request,code,data);
 if(request==3){if(chooser!=null)chooser.onReceiveValue(code==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);chooser=null;return;}
 if(code!=RESULT_OK||data==null||data.getData()==null){result.delete();finishTask("已取消，可重新选择");return;}
 Uri uri=data.getData();lab.setEnabled(false);go.setEnabled(false);custom.setEnabled(false);for(int i=0;i<4;i++)group.getChildAt(i).setEnabled(false);
 status.setText(request==1?"正在读取、解码并检查世界…":"正在保存…");
 new Thread(()->{
 try{
 if(request==1){
 try(InputStream in=getContentResolver().openInputStream(uri);OutputStream out=new FileOutputStream(input)){World.copy(in,out,32L<<30);}
 world=new World();world.run(input,result,target);input.delete();filename=world.name+("netease".equals(target)?"-网易-1.21.130":"")+".mcworld";
 runOnUiThread(()->{status.setText(world.name+" · 原版本 "+world.source+"\n检查通过，请选择保存位置");
 try{startActivityForResult(new Intent("android.intent.action.OPEN_DOCUMENT_TREE").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION),2);}
 catch(Exception e){finishTask("无法打开系统保存窗口");}});
 }else{
 String actual=save(uri);
 result.delete();runOnUiThread(()->finishTask("已保存："+actual+(world==null?"":"\n原版本 "+world.source+" · "+world.files+" 个数据文件")));
 }
 }catch(Exception e){result.delete();String msg=e instanceof java.util.zip.ZipException?"请选择完整 ZIP 存档。建筑文件请点上方「建筑转换与 3D 预览」。":String.valueOf(e.getMessage());runOnUiThread(()->finishTask("转换或保存失败 · "+msg));}
 finally{input.delete();}
 }).start();
 }

 String display(Uri u){
 try(Cursor c=getContentResolver().query(u,new String[]{"_display_name"},null,null,null)){
 if(c!=null&&c.moveToFirst()&&!c.isNull(0))return c.getString(0);}
 return "";
 }
 String save(Uri tree)throws Exception{
 World.check(filename!=null&&result.length()>0,"缓存已失效，请重新转换");
 ContentResolver cr=getContentResolver();
 Uri parent=DocumentsContract.buildDocumentUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
 Uri file=DocumentsContract.createDocument(cr,parent,"application/x-mcworld",filename);
 World.check(file!=null,"无法创建文件，请选其他文件夹");
 boolean ok=false;
 try{
 String actual=display(file);
 if(!actual.endsWith(".mcworld")){
 Uri renamed=DocumentsContract.renameDocument(cr,file,filename);
 if(renamed!=null)file=renamed;
 actual=display(file);}
 World.check(actual.endsWith(".mcworld"),"文件管理器未保留 .mcworld，请选择本机其他目录");
 try(InputStream in=new FileInputStream(result);OutputStream out=cr.openOutputStream(file,"w")){
 World.check(out!=null,"无法写入此文件夹");World.copy(in,out,66L<<30);}
 actual=display(file);World.check(actual.endsWith(".mcworld"),"保存后文件后缀不正确");
 ok=true;return actual;
 }finally{if(!ok)try{DocumentsContract.deleteDocument(cr,file);}catch(Exception ignored){}}
 }
 android.webkit.ValueCallback<Uri[]> chooser;
 android.app.Dialog dialog;
 android.webkit.WebView web;
 FileOutputStream stream;
 void openLab(){
 dialog=new android.app.Dialog(this,android.R.style.Theme_Light_NoTitleBar);
 web=new android.webkit.WebView(this);
 web.getSettings().setJavaScriptEnabled(true);
 web.getSettings().setAllowFileAccess(false);
 web.getSettings().setAllowContentAccess(true);
 web.getSettings().setBlockNetworkLoads(true);
 web.addJavascriptInterface(new Bridge(),"AndroidPort");
 web.setWebViewClient(new android.webkit.WebViewClient(){
 public boolean shouldOverrideUrlLoading(android.webkit.WebView w,android.webkit.WebResourceRequest r){return true;}
 });
 web.setWebChromeClient(new android.webkit.WebChromeClient(){
 public boolean onShowFileChooser(android.webkit.WebView w,android.webkit.ValueCallback<Uri[]> cb,FileChooserParams p){
 if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
 try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),3);return true;}
 catch(Exception e){chooser=null;return false;}}
 });
 dialog.setContentView(web);dialog.setOnDismissListener(d->{try{if(stream!=null)stream.close();}catch(Exception ignored){}web.destroy();});
 dialog.show();web.loadUrl("file:///android_asset/lab.html");
 }
 public class Bridge{
 @android.webkit.JavascriptInterface public boolean write(String msg){
 try{
 org.json.JSONObject o=new org.json.JSONObject(msg);
 if(o.has("begin")){
 if(stream!=null)stream.close();
 filename=new File(o.getString("name")).getName();
 if(!filename.endsWith(".mcworld"))return false;
 stream=new FileOutputStream(result);
 }else stream.write(android.util.Base64.decode(o.getString("data"),0));
 return true;
 }catch(Exception e){return false;}}
 @android.webkit.JavascriptInterface public void leave(){runOnUiThread(()->dialog.dismiss());}
 @android.webkit.JavascriptInterface public void finishExport(){
 try{stream.close();stream=null;}catch(Exception e){return;}
 runOnUiThread(()->{dialog.dismiss();world=null;status.setText("请选择导出文件夹");
 try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION),2);}
 catch(Exception e){finishTask("无法打开目录选择器");}});
 }
 }

}