#!/bin/sh
set -x
OUT=tools/radar-emu/shots; rm -rf $OUT; mkdir -p $OUT
adb install -r app/build/outputs/apk/debug/app-debug.apk
for v in cardframe bgframe; do
  adb shell am start -S -n com.turfgdd.app/.RadarTestActivity --es v $v
  sleep 25
  adb exec-out screencap -p > $OUT/test-$v.png
done
adb shell am start -S -n com.turfgdd.app/.MainActivity
sleep 30
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do adb shell input swipe 540 1900 540 500 250; sleep 1; done
sleep 40
adb exec-out screencap -p > $OUT/app-bottom.png
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml $OUT/ui.xml
B=$(grep -o 'content-desc="Full screen"[^>]*bounds="[^"]*"' $OUT/ui.xml | grep -o 'bounds="[^"]*"' | grep -o '[0-9]\+' | tr '\n' ' ')
set -- $B
if [ -n "$4" ]; then adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 25; adb exec-out screencap -p > $OUT/app-full.png; fi
true
