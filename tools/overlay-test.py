"""Exercita a janela real em um emulador Android descartável do CI."""
import os
import re
import subprocess
import time

serial = os.environ["ANDROID_SERIAL"]
if not serial.startswith("emulator-"):
    raise RuntimeError("Use um emulador de testes")
package = "br.com.pokegio.janela"


def adb(*args):
    return subprocess.check_output(["adb", "-s", serial, *map(str, args)], text=True, timeout=45).strip()


def shell(*args):
    return adb("shell", *args)


def window():
    dump = shell("dumpsys", "window", "windows")
    for entry in re.split(r"(?m)^\s*Window #\d+ ", dump):
        if package not in entry or "APPLICATION_OVERLAY" not in entry:
            continue
        match = re.search(r"\b(?:mFrame|frame)=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]", entry)
        if match:
            x, y, right, bottom = map(int, match.groups())
            if right > x and bottom > y:
                return x, y, right - x, bottom - y
    return None


def wait_for(label, condition, timeout=10):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        time.sleep(0.45)
        rect = window()
        if condition(rect):
            print(label, rect, flush=True)
            return rect
    raise AssertionError((label, rect))


def swipe(x, y, dx, dy):
    shell("input", "swipe", x, y, x + dx, y + dy, 480)


def title(rect, button):
    x, y, w, _ = rect
    shell("input", "tap", x + w - (22 + 44 * button) * 2, y + 40)


def run():
    shell("wm", "size", "720x1440")
    shell("wm", "density", 320)
    shell("settings", "put", "system", "accelerometer_rotation", 0)
    shell("settings", "put", "system", "user_rotation", 0)
    shell("wm", "dismiss-keyguard")
    print(adb("install", "-r", "dist/POKEGIO-Android.apk"))
    shell("appops", "set", package, "SYSTEM_ALERT_WINDOW", "allow")
    shell("am", "start", "-W", "-a", "android.settings.SETTINGS")
    shell("am", "start", "-W", "-n", package + "/.Main")
    initial = wait_for("Sobreposição inicial", lambda b: b and b[2] >= 400, 35)
    time.sleep(2)
    x, y, w, h = initial
    swipe(x + w - 38, y + h - 24, -76, -88)
    right = wait_for("Canto direito", lambda b: b and b[:2] == (x, y) and b[2] < w - 40 and b[3] < h - 45)
    x, y, w, h = right
    swipe(x + 38, y + h - 24, -50, 60)
    left = wait_for("Canto esquerdo", lambda b: b and b[0] < x - 20 and b[0] + b[2] == x + w and b[3] > h + 25)
    x, y, w, h = left
    swipe(x + w // 2, y + h - 24, 20, -80)
    regular = wait_for("Altura", lambda b: b and b[:3] == left[:3] and b[3] < h - 40)
    title(regular, 1)
    full = wait_for("Maximizada", lambda b: b and b[2] >= 700 and b[3] >= 1200)
    title(full, 2)
    icon = wait_for("Minimizada", lambda b: b and b[2:] == (108, 108))
    shell("input", "tap", icon[0] + 54, icon[1] + 54)
    wait_for("Reaberta em tela cheia", lambda b: b == full)
    title(full, 1)
    wait_for("Posição e tamanho restaurados", lambda b: b == regular)
    title(regular, 1)
    wait_for("Maximizada de novo", lambda b: b == full)
    shell("settings", "put", "system", "user_rotation", 1)
    wide = wait_for("Tela cheia em paisagem", lambda b: b and b[2] >= 1200 and b[3] >= 500, 20)
    title(wide, 1)
    wait_for("Janela em paisagem", lambda b: b and 395 <= b[2] < 700)
    shell("settings", "put", "system", "user_rotation", 0)
    wait_for("Retrato salvo", lambda b: b == regular, 20)
    title(regular, 0)
    wait_for("Janela fechada", lambda b: b is None)


try:
    run()
except Exception:
    print("\n".join(line for line in shell("dumpsys", "window", "windows").splitlines()
                    if package in line or "APPLICATION_OVERLAY" in line or "Frame=" in line or " frame=" in line)[-3200:])
    print(adb("logcat", "-d", "-s", "AndroidRuntime:E", "WindowManager:W", "ActivityManager:W")[-2200:])
    raise
