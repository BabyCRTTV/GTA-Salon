package com.babycrttv.gtasalon;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import android.view.*;
import java.io.*;
public class Studio extends Activity {
 WebView view; ValueCallback<Uri[]> chooser;
 byte[] pending;
 static final String HOME="https://babycrttv.github.io/GTA-Salon/";
 public void onCreate(Bundle saved){
  super.onCreate(saved);
  view=new WebView(this);
  view.setBackgroundColor(0xff211315);
  setContentView(view);
  view.setOnApplyWindowInsetsListener((v,w)->{v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);
  view.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
    String u=req.getUrl().toString();
    if(u.equals(HOME))return false;
    if(req.isForMainFrame()&&u.startsWith("https://"))external(req.getUrl());
    return true;
   }
  });
  view.setDownloadListener((u,a,b,c,d)->{if(u.startsWith(HOME))external(Uri.parse(u));});
  view.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null);
    chooser=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);
    return true;
   }
  });
  view.addJavascriptInterface(new Export(),"SalonFiles");
  view.loadUrl(HOME);
 }
 void external(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
 public class Export{
  @JavascriptInterface public void save(String name,String data){
   if(!name.matches("GTA-Salon-[0-9]+[.](json|png|webp|jpeg)"))return;
   runOnUiThread(()->{
    if(!HOME.equals(view.getUrl())||pending!=null)return;
    pending=android.util.Base64.decode(data,0);
    String type=name.endsWith("json")?"application/json":"image/"+name.substring(name.lastIndexOf('.')+1);
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,name),2);
   });
  }
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  Uri u=result==RESULT_OK&&data!=null?data.getData():null;
  if(code==1&&chooser!=null){chooser.onReceiveValue(u==null?null:new Uri[]{u});chooser=null;}
  if(code==2){if(u!=null&&pending!=null)try(OutputStream out=getContentResolver().openOutputStream(u)){out.write(pending);}catch(Exception e){Toast.makeText(this,"Export failed",Toast.LENGTH_LONG).show();}pending=null;}
 }
 public void onBackPressed(){view.evaluateJavascript("document.querySelector('dialog').open",r->{if("true".equals(r))view.evaluateJavascript("document.querySelector('dialog').close()",null);else finish();});}
}
