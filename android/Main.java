package in.fitbuddy.dailylog;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.time.LocalDate;
import java.util.*;

public final class Main extends Activity {
 static final String ROOT="https://appassets.androidplatform.net/";
 WebView web;
 SharedPreferences prefs;
 volatile String owner="";
 ValueCallback<Uri[]> picker;
 byte[] export;
 private boolean granted(String name){return checkSelfPermission(name)==PackageManager.PERMISSION_GRANTED;}
 private void message(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 public void onCreate(Bundle state){
  super.onCreate(state);
  prefs=Reminders.prefs(this);
  web=new WebView(this);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(!req.isForMainFrame()&&url.startsWith("https://ynhnislfyucomfmwklib.supabase.co/"))return null;
    if(url.startsWith(ROOT)){
     String f=url.substring(ROOT.length());
     if(f.matches("index[.]html|app[.](js|css)|cloud[.]json|mark[.]svg|manifest[.]webmanifest|[a-z0-9-]+[.]png")){
      String type=f.endsWith(".html")?"text/html":f.endsWith(".js")?"application/javascript":f.endsWith(".css")?"text/css":f.endsWith(".svg")?"image/svg+xml":f.endsWith(".png")?"image/png":"application/json";
      try{
       Map<String,String> headers=new HashMap<>();
       headers.put("Content-Security-Policy","default-src 'self'; connect-src 'self' blob: https://ynhnislfyucomfmwklib.supabase.co; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'");
       return new WebResourceResponse(type,"UTF-8",200,"OK",headers,getAssets().open(f));
      }catch(IOException ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),null);
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(picker!=null)picker.onReceiveValue(null);
    picker=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"),10);
    return true;
   }
  });
  web.addJavascriptInterface(new Bridge(),"FitBuddyPhone");
  setContentView(web);
  web.loadUrl(ROOT+"index.html");
 }
 public void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(request==10&&picker!=null){
   picker.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
   picker=null;
  }
  if(request==11&&export!=null){
   if(uri!=null)try(OutputStream out=getContentResolver().openOutputStream(uri)){out.write(export);}
   catch(Exception e){message("Could not export the file.");}
   export=null;
  }
 }
 void begin(){
  if(owner.isEmpty()||Walk.active)return;
  if(!granted(android.Manifest.permission.ACTIVITY_RECOGNITION)){
   requestPermissions(new String[]{android.Manifest.permission.ACTIVITY_RECOGNITION},7);return;
  }
  if(getSystemService(SensorManager.class).getDefaultSensor(Sensor.TYPE_STEP_COUNTER)==null){
   message("No hardware step counter. Enter your daily total instead.");return;
  }
  if(prefs.getLong(owner+"count",0)>0){message("Save the previous walk first.");return;}
  prefs.edit().putString(owner+"day",LocalDate.now().toString()).apply();
  startForegroundService(new Intent(this,Walk.class).putExtra("owner",owner));
 }
 public void onRequestPermissionsResult(int request,String[] names,int[] results){
  super.onRequestPermissionsResult(request,names,results);
  if(results.length==0||results[0]!=PackageManager.PERMISSION_GRANTED){message("Permission denied. Manual tracking still works.");return;}
  if(request==7)begin();
  if(request==8)message("Notifications allowed. Scheduled tasks will alert on this device.");
 }
 public final class Bridge {
  @JavascriptInterface public void bind(String id){
   if(!id.matches("[a-f0-9]{64}"))return;
   owner=id;
   if(!id.equals(prefs.getString("owner",""))){
    stopService(new Intent(Main.this,Walk.class));
    Reminders.replace(Main.this,"[]");
    getSystemService(NotificationManager.class).cancel(42);
    prefs.edit().putString("owner",id).apply();
   }
  }
  @JavascriptInterface public void logout(){
   owner="";
   stopService(new Intent(Main.this,Walk.class));
   prefs.edit().remove("owner").apply();
   Reminders.replace(Main.this,"[]");
   getSystemService(NotificationManager.class).cancel(42);
  }
  @JavascriptInterface public void walk(){runOnUiThread(()->begin());}
  @JavascriptInterface public void stop(){stopService(new Intent(Main.this,Walk.class));}
  @JavascriptInterface public String status(){
   if(owner.isEmpty())return "";
   return (Walk.active?"1":"0")+"|"+prefs.getString(owner+"day","")+"|"+prefs.getLong(owner+"count",0);
  }
  @JavascriptInterface public void clear(){if(!Walk.active&&!owner.isEmpty())prefs.edit().remove(owner+"count").remove(owner+"day").apply();}
  @JavascriptInterface public void tasks(String times){if(!owner.isEmpty())Reminders.replace(Main.this,times);}
  @JavascriptInterface public void notifications(){runOnUiThread(()->{
   if(Build.VERSION.SDK_INT>=33&&!granted(android.Manifest.permission.POST_NOTIFICATIONS)){
    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},8);
   }else message(getSystemService(NotificationManager.class).areNotificationsEnabled()?"Notifications enabled":"Enable notifications in Android settings.");
  });}
  @JavascriptInterface public void download(String name,String encoded){
   if(!name.matches("[a-zA-Z0-9_. -]+[.](json|ics|csv|txt|pdf)"))return;
   runOnUiThread(()->{
    if(export!=null)return;
    export=android.util.Base64.decode(encoded,android.util.Base64.DEFAULT);
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
     .setType(name.endsWith(".json")?"application/json":name.endsWith(".ics")?"text/calendar":"application/octet-stream").putExtra(Intent.EXTRA_TITLE,name),11);
   });
  }
 }
 public void onDestroy(){web.removeJavascriptInterface("FitBuddyPhone");web.destroy();super.onDestroy();}
}
