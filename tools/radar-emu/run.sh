#!/bin/sh
set -x
OUT=tools/radar-emu/shots; rm -rf $OUT; mkdir -p $OUT
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell dumpsys package com.google.android.webview | grep versionName | head -2 > $OUT/webview-version.txt
for v in plain soft compose card cardhw; do
  adb shell am start -S -n com.turfgdd.app/.RadarTestActivity --es v $v
  sleep 25
  adb exec-out screencap -p > $OUT/test-$v.png
done
adb shell monkey -p com.turfgdd.app -c android.intent.category.LAUNCHER 1
sleep 30
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do adb shell input swipe 540 1900 540 500 250; sleep 1; done
sleep 25
adb exec-out screencap -p > $OUT/app-bottom.png
true
