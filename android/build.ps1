$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$jdk=if($env:JAVA_HOME){$env:JAVA_HOME}else{'C:\Program Files\Java\jdk-17'}
$sdk=if($env:ANDROID_HOME){$env:ANDROID_HOME}else{"$env:USERPROFILE\AppData\Local\Android\Sdk"}
$bt="$sdk\build-tools\34.0.0"
$jar="$sdk\platforms\android-34\android.jar"
$java="$jdk\bin\java.exe"
function Check-BuildStep { if ($LASTEXITCODE -ne 0) { throw "Build failed with code $LASTEXITCODE" } }
node build.mjs
Check-BuildStep
$d="work\apk-$([Guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Force -Path "$d\classes","$d\assets","$d\res\drawable","$d\dex","outputs" | Out-Null
foreach($f in 'app.js','app.css','index.html','manifest.webmanifest','cloud.json','mark.svg','apple-touch-icon.png','icon-192.png','icon-512.png','maskable-512.png'){
 Copy-Item "dist\$f" "$d\assets"
}
Copy-Item public\icon-192.png "$d\res\drawable\mark.png"
& "$bt\aapt2.exe" compile --dir "$d\res" -o "$d\resources.zip"
Check-BuildStep
& "$bt\aapt2.exe" link -I $jar --manifest android\AndroidManifest.xml -A "$d\assets" -o "$d\base.apk" "$d\resources.zip"
Check-BuildStep
$sources=(Get-ChildItem android\*.java).FullName
& "$jdk\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar;$bt\core-lambda-stubs.jar" -d "$d\classes" $sources
Check-BuildStep
& "$jdk\bin\jar.exe" cf "$d\classes.jar" -C "$d\classes" .
Check-BuildStep
& $java -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --lib $jar --min-api 29 --output "$d\dex" "$d\classes.jar"
Check-BuildStep
& "$jdk\bin\jar.exe" uf "$d\base.apk" -C "$d\dex" classes.dex
Check-BuildStep
& "$bt\zipalign.exe" -f 4 "$d\base.apk" "$d\aligned.apk"
Check-BuildStep
$key="work\preview.jks"
if(!(Test-Path $key)){
 & "$jdk\bin\keytool.exe" -genkeypair -keystore $key -storepass android -keypass android -alias preview -dname "CN=FitBuddy Local Preview" -keyalg RSA -keysize 2048 -validity 3650
 Check-BuildStep
}
$apk='outputs\FitBuddy-6.4-preview.apk'
& $java -jar "$bt\lib\apksigner.jar" sign --ks $key --ks-pass pass:android --out $apk "$d\aligned.apk"
Check-BuildStep
& $java -jar "$bt\lib\apksigner.jar" verify --verbose $apk
Check-BuildStep
& "$bt\aapt.exe" dump badging $apk | Select-String 'package:|sdkVersion|launchable-activity|targetSdkVersion'
Check-BuildStep
