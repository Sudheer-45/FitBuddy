package in.fitbuddy.dailylog;
import android.app.*;
import android.content.*;
import org.json.*;
import java.util.*;

public final class Reminders extends BroadcastReceiver {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("routine",0);}
 static PendingIntent open(Context c){
  return PendingIntent.getActivity(c,1,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
 }
 static void channel(Context c,String key,String name,int level){
  c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(key,name,level));
 }
 static synchronized void replace(Context c,String input){
  try{
   JSONArray list=new JSONArray(input);
   TreeSet<String> times=new TreeSet<>();
   for(int i=0;i<list.length();i++){
    long t=list.getLong(i);
    if(t>System.currentTimeMillis())times.add(Long.toString(t));
   }
   prefs(c).edit().putStringSet("times",times).apply();
   schedule(c);
  }catch(JSONException ignored){}
 }
 static synchronized void schedule(Context c){
  AlarmManager manager=c.getSystemService(AlarmManager.class);
  PendingIntent alarm=PendingIntent.getBroadcast(c,2,new Intent(c,Reminders.class),PendingIntent.FLAG_IMMUTABLE);
  manager.cancel(alarm);
  long now=System.currentTimeMillis(),next=Long.MAX_VALUE;
  Set<String> future=new HashSet<>();
  boolean due=false;
  for(String value:prefs(c).getStringSet("times",Collections.emptySet())){
   long t=Long.parseLong(value);
   if(t<=now)due=true;
   else{future.add(value);next=Math.min(next,t);}
  }
  prefs(c).edit().putStringSet("times",future).apply();
  if(next!=Long.MAX_VALUE)manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,alarm);
  if(due){
   channel(c,"tasks","Task reminders",NotificationManager.IMPORTANCE_HIGH);
   c.getSystemService(NotificationManager.class).notify(42,new Notification.Builder(c,"tasks")
    .setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle("FitBuddy")
    .setContentText("You have tasks due. Open your to-do list.").setContentIntent(open(c)).setAutoCancel(true).build());
  }
 }
 public void onReceive(Context c,Intent intent){schedule(c);}
}
