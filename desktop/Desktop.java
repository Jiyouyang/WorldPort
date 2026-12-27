import io.local.worldport.World;
import java.io.*;
import javax.swing.*;
import java.awt.*;
import java.nio.file.*;
public class Desktop {
 public static void main(String[] args)throws Exception{
 if(args.length==3){new World().run(new File(args[0]),new File(args[1]),args[2]);return;}
 SwingUtilities.invokeLater(Desktop::show);
 }
 static void show(){
 UIManager.put("Panel.background",Color.WHITE);UIManager.put("Label.foreground",Color.BLACK);UIManager.put("Button.background",Color.BLACK);UIManager.put("Button.foreground",Color.WHITE);JFrame f=new JFrame("方块搬家 · World Port");f.setDefaultCloseOperation(3);
 JPanel p=new JPanel(new GridLayout(0,1,6,6));p.setBorder(BorderFactory.createEmptyBorder(22,26,22,26));
 JLabel title=new JLabel("网易世界 ZIP  →  .mcworld");title.setFont(title.getFont().deriveFont(22f));p.setBackground(Color.WHITE);p.add(title);
 p.add(new JLabel("离线自动解码 · 仅保留世界数据与封面，移除附加包"));
 JComboBox<String> list=new JComboBox<>(new String[]{"最新稳定版（由游戏升级）","网易手游 3.10 · 基岩版 1.21.130","26.52","26.70"});list.setEditable(true);
 p.add(new JLabel("目标版本（可直接输入） · 仅检查版本，不降级"));p.add(list);
 JButton studio=new JButton("建筑转换与 3D 预览 · 离线窗口");studio.setBackground(Color.BLACK);studio.setForeground(Color.WHITE);studio.setOpaque(true);studio.setBorderPainted(false);p.add(studio);
 studio.addActionListener(e->{try(java.io.InputStream src=Desktop.class.getResourceAsStream("/lab.html")){
 Path temp=Files.createTempFile("WorldPort-", ".html");Files.copy(src,temp,StandardCopyOption.REPLACE_EXISTING);
 temp.toFile().deleteOnExit();java.awt.Desktop.getDesktop().browse(temp.toUri());
 }catch(Exception ex){JOptionPane.showMessageDialog(f,ex.toString());}});
 JButton go=new JButton("转换 ZIP / MCWORLD 存档");go.setBackground(Color.BLACK);go.setForeground(Color.WHITE);go.setOpaque(true);go.setBorderPainted(false);p.add(go);JLabel status=new JLabel("单个世界 · 输入 ≤ 32 GiB · 解压 ≤ 64 GiB");p.add(status);
 go.addActionListener(ev->{
 FileDialog open=new FileDialog(f,"选择网易存档 ZIP");open.setVisible(true);if(open.getFile()==null)return;
 File input=new File(open.getDirectory(),open.getFile());
 String v=list.getEditor().getItem().toString().trim();String t=v.equals(list.getItemAt(0))?"":v.equals(list.getItemAt(1))?"netease":v;
 go.setEnabled(false);list.setEnabled(false);status.setText("正在解码与校验…");
 new SwingWorker<File,Void>(){
 World w=new World();File tmp;
 protected File doInBackground()throws Exception{tmp=File.createTempFile("worldport",".tmp",input.getParentFile());w.run(input,tmp,t);return tmp;}
 protected void done(){
 try{get();String base=w.name+(t.isEmpty()?"":t.equals("netease")?"-网易-1.21.130":"-"+t);File dest=new File(input.getParentFile(),base+".mcworld");
 for(int i=2;dest.exists();i++)dest=new File(input.getParentFile(),base+" ("+i+").mcworld");
 Files.move(tmp.toPath(),dest.toPath());status.setText("转换完成 · 原版本 "+w.source);
 JOptionPane.showMessageDialog(f,"已保存到原 ZIP 所在目录\n"+dest);}
 catch(Exception e){status.setText("未完成");JOptionPane.showMessageDialog(f,e.getCause() instanceof java.util.zip.ZipException?"请选择完整 ZIP 存档。建筑文件请点「建筑转换与 3D 预览」。":(e.getCause()==null?e:e.getCause()).getMessage());}
 finally{if(tmp!=null)tmp.delete();go.setEnabled(true);list.setEnabled(true);}
 }
 }.execute();
 });f.setContentPane(p);f.setSize(490,410);f.setLocationRelativeTo(null);f.setVisible(true);
 }
}
