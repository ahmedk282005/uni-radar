#!/usr/bin/env python3
"""Tiny UI driver for the emulator (uiautomator dump + taps).
   ui.py dump                  list visible texts/hints with their positions
   ui.py tap "<text>"          tap the element whose text, hint or description contains <text>
   ui.py type "<text>" "<value>"  tap the field, then type value
"""
import os, re, subprocess, sys, time, xml.etree.ElementTree as ET

ADB = os.path.expanduser("~/Library/Android/sdk/platform-tools/adb")

# Always the emulator, never a phone that happens to be plugged in.
SERIAL = os.environ.get("LAB_SERIAL", "emulator-5554")

def adb(*args):
    return subprocess.run([ADB, "-s", SERIAL, *args], capture_output=True, text=True).stdout

def nodes():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    xml = adb("shell", "cat", "/sdcard/ui.xml")
    root = ET.fromstring(xml[xml.index("<"):])
    for n in root.iter("node"):
        label = n.get("text") or n.get("hint") or n.get("content-desc") or ""
        m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n.get("bounds", ""))
        if label and m:
            x1, y1, x2, y2 = map(int, m.groups())
            yield label, (x1 + x2) // 2, (y1 + y2) // 2, n.get("class", "")

def find(text):
    found = list(nodes())
    # An exact match wins over a partial one ("Allow" vs. "Allow Campus Radar to …").
    for label, x, y, cls in found:
        if label.strip().lower() == text.lower():
            return x, y
    for label, x, y, cls in found:
        if text.lower() in label.lower():
            return x, y
    sys.exit(f"not found: {text}")

cmd = sys.argv[1]
if cmd == "dump":
    for label, x, y, cls in nodes():
        print(f"{x:4},{y:4}  {cls.split('.')[-1]:14} {label}")
elif cmd == "tap":
    x, y = find(sys.argv[2]); adb("shell", "input", "tap", str(x), str(y))
elif cmd == "type":
    x, y = find(sys.argv[2]); adb("shell", "input", "tap", str(x), str(y)); time.sleep(1.5)
    adb("shell", "input", "text", sys.argv[3].replace(" ", "%s"))
