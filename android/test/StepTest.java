package in.fitbuddy.dailylog;
public class StepTest {
 public static void main(String[] args){
  StepDelta steps=new StepDelta();
  long total=0;
  for(long n:new long[]{4560,4560,4562,4573,0,2,2})total+=steps.sample(n);
  if(total!=15)throw new AssertionError("Unexpected total "+total);
  System.out.println("PASS: device baseline, duplicates, batching and reset");
 }
}
