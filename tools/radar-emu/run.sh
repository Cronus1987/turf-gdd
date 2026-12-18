#!/bin/sh
# Installs the debug APK on the emulator, scrolls Home to the radar and takes screenshots.
set -x
OUT=tools/radar-emu/shots; mkdir -p $OUT
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.turfgdd.app -c android.intent.category.LAUNCHER 1
sleep 30
adb exec-out screencap -p > $OUT/1-top.png
for i in 1 2 3 4 5 6 7 8 9 10; do adb shell input swipe 540 1900 540 500 250; sleep 1; done
sleep 25
adb exec-out screencap -p > $OUT/2-bottom.png
adb shell dumpsys gfxinfo com.turfgdd.app | head -40 > $OUT/gfxinfo.txt
adb logcat -d | grep -iE "chromium|cr_|webview|console|turf" | tail -300 > $OUT/logcat.txt
true
