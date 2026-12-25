package in.fitbuddy.dailylog;
final class StepDelta {
 private long previous=-1;
 long sample(long value){
  if(value<0)return 0;
  long added=previous<0||value<previous?0:value-previous;
  previous=value;
  return added;
 }
}
