package br.com.reprogen.curral.tablet;
import android.app.*;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;

public class MainActivity extends Activity {
 static final String ROOT="https://reprogenagenda-rgb.github.io/reprogen-curral/";
 WebView web;
 ValueCallback<Uri[]> picker;
 boolean trusted(Uri uri){
  return "https".equals(uri.getScheme()) && Uri.parse(ROOT).getAuthority().equals(uri.getAuthority()) && uri.getPath()!=null && uri.getPath().startsWith(Uri.parse(ROOT).getPath());
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  setContentView(web);
  web.setOnApplyWindowInsetsListener((v,i)->{
    v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
    return i.consumeSystemWindowInsets();
  });
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(picker!=null)picker.onReceiveValue(null);
    picker=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"),1);}
    catch(ActivityNotFoundException e){picker=null;cb.onReceiveValue(null);}
    return true;
   }
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return !trusted(req.getUrl());}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
    if(r.isForMainFrame()&&!isFinishing())new AlertDialog.Builder(MainActivity.this).setTitle("Curral Campo")
      .setMessage("Conecte o tablet à internet para abrir o aplicativo pela primeira vez ou tente novamente.")
      .setPositiveButton("Tentar novamente",(d,w)->web.loadUrl(ROOT)).setNegativeButton("Fechar",(d,w)->finish()).show();
   }
  });
  web.setDownloadListener((url,ua,cd,mime,size)->Toast.makeText(this,"Use a Central no navegador para exportar.",Toast.LENGTH_LONG).show());
  if(state==null||web.restoreState(state)==null)web.loadUrl(ROOT);
 }
 @Override protected void onActivityResult(int req,int result,Intent data){
  super.onActivityResult(req,result,data);
  if(req==1&&picker!=null){picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));picker=null;}
 }
 @Override public void onBackPressed(){
  if(web.canGoBack())web.goBack();else moveTaskToBack(true);
 }
 @Override public void onSaveInstanceState(Bundle out){web.saveState(out);super.onSaveInstanceState(out);}
}
