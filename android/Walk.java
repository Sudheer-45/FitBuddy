package in.fitbuddy.dailylog;
import android.app.*;
import android.content.*;
import android.hardware.*;
import android.os.*;
import java.time.LocalDate;

public final class Walk extends Service implements SensorEventListener {
 static volatile boolean active;
 private final StepDelta counter=new StepDelta();
 private SensorManager sensors;
 private String owner;
 private SharedPreferences store;
 public IBinder onBind(Intent i){return null;}
 public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null||"stop".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
  if(active)return START_NOT_STICKY;
  store=Reminders.prefs(this);
  owner=intent.getStringExtra("owner");
  if(owner==null||!owner.equals(store.getString("owner",""))){stopSelf();return START_NOT_STICKY;}
  sensors=getSystemService(SensorManager.class);
  Sensor sensor=sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
  Reminders.channel(this,"walk","Walking session",NotificationManager.IMPORTANCE_LOW);
  PendingIntent stop=PendingIntent.getService(this,3,new Intent(this,Walk.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE);
  try{
   startForeground(41,new Notification.Builder(this,"walk").setSmallIcon(android.R.drawable.ic_menu_compass)
    .setContentTitle("FitBuddy walk").setContentText("Counting steps. Stop and save in FitBuddy.")
    .setOngoing(true).setContentIntent(Reminders.open(this)).addAction(new Notification.Action.Builder(null,"Stop",stop).build()).build());
   active=sensor!=null&&sensors.registerListener(this,sensor,SensorManager.SENSOR_DELAY_NORMAL);
  }catch(SecurityException ignored){active=false;}
  if(!active)stopSelf();
  return START_NOT_STICKY;
 }
 public void onSensorChanged(SensorEvent e){
  String day=LocalDate.now().toString();
  if(!active||!owner.equals(store.getString("owner",""))||!day.equals(store.getString(owner+"day",""))){stopSelf();return;}
  long delta=counter.sample((long)e.values[0]);
  if(delta>0)store.edit().putLong(owner+"count",store.getLong(owner+"count",0)+delta).apply();
 }
 public void onAccuracyChanged(Sensor s,int accuracy){}
 public void onDestroy(){
  active=false;
  if(sensors!=null)sensors.unregisterListener(this);
  stopForeground(STOP_FOREGROUND_REMOVE);
  super.onDestroy();
 }
}
