package io.local.worldport;
import java.io.*;
public class Limits {
 static class Source extends InputStream {
 long n;Source(long size){n=size;}
 public int read(){throw new AssertionError();}
 public int read(byte[] b,int off,int len){if(n==0)return -1;int l=(int)Math.min(n,len);n-=l;return l;}
 }
 public static void main(String[] args)throws Exception{
 for(long lim:new long[]{32L<<30,64L<<30}){
 World.copy(new Source(lim),OutputStream.nullOutputStream(),lim);
 try{World.copy(new Source(lim+1),OutputStream.nullOutputStream(),lim);throw new AssertionError();}
 catch(IOException ok){System.out.println(lim+" simulated boundary passed");}
 }}
}
