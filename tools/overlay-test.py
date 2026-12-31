"""Exercita a janela real em um emulador Android descartável do CI."""
from pathlib import Path
import base64
import hashlib
import os
import secrets
import shutil
import tempfile
import re
import subprocess
import time
import xml.etree.ElementTree as ET

serial = os.environ["ANDROID_SERIAL"]
if not serial.startswith("emulator-"):
    raise RuntimeError("Use um emulador de testes")
package = "br.com.pokegio.berries"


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
        time.sleep(0.75)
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


def check_alpha(low, high):
    time.sleep(.6)
    for line in shell("dumpsys", "input").splitlines():
        if package in line and "alpha=" in line:
            found = re.search(r"\balpha=([0-9.]+)", line)
            if found and low <= float(found.group(1)) <= high:
                print("Opacidade da janela", found.group(1), flush=True)
                return
    raise AssertionError(("Opacidade fora do intervalo", low, high))


def check_public_upgrade():
    # Use exclusivamente o emulador descartável. Só a instalação inicial usa adb.
    global package
    original, package = package, "br.com.pokegio.app"
    source = "https://github.com/rodezin12/POKEGIO/releases/download/native-v2.0.1/POKEGIO-Android.apk"
    expected = "b166a12c932f8d96e039df6536b9d1496b6c5a7a3919b1b8430b8a573978ca65"
    try:
        with tempfile.TemporaryDirectory() as temp:
            apk = Path(temp) / "POKEGIO-2.0.1.apk"
            subprocess.run(["curl", "-fsSL", "--retry", "3", "--max-time", "60", source, "-o", apk], check=True)
            assert hashlib.sha256(apk.read_bytes()).hexdigest() == expected
            assert "package:" + package not in shell("pm", "list", "packages").splitlines()
            print(adb("install", apk))
        assert "versionName=2.0.1" in shell("dumpsys", "package", package)
        shell("appops", "set", package, "SYSTEM_ALERT_WINDOW", "allow")
        shell("appops", "set", package, "REQUEST_INSTALL_PACKAGES", "allow")
        adb("logcat", "-c")
        shell("am", "start", "-W", "-n", package + "/br.com.pokegio.berries.Main")
        wait_for("APK público 2.0.1 aberto com permissão de instalação", lambda b: b and b[2] > 400, 30)
        time.sleep(22)
        title(window(), 0)
        wait_for("APK público 2.0.1 fechado pelo X", lambda b: b is None)
        for _ in range(35):
            time.sleep(1)
            info = shell("dumpsys", "package", package)
            match = re.search(r"versionName=(\d+\.\d+\.\d+)", info)
            if match and tuple(map(int, match[1].split("."))) >= (2, 0, 5):
                print("Atualização automática confirmada sem toque no instalador: 2.0.1 →", match[1], flush=True)
                return
        print(adb("logcat", "-d", "-s", "PokegioUpdate")[-1500:])
        print("\n".join(line for line in adb("logcat", "-d").splitlines()
                        if package in line and any(key in line for key in ("install", "frozen", "freeze", "died")))[-1700:])
        print(shell("appops", "get", package, "REQUEST_INSTALL_PACKAGES"))
        raise AssertionError("O APK público não mudou de versão ao fechar")
    finally:
        package = original


def check_update(dest, probe):
    # Três builds locais com a mesma chave. Cada versão de teste contém a próxima.
    # O emulador usa o PackageInstaller real. Não consulta o canal público.
    app = probe + ".update"
    script = dest / "tools/android.sh"
    script.write_text(script.read_text().replace("br.com.pokegio.app", app))
    updater = dest / "android/Updater.java"
    updater.write_text(updater.read_text().replace("br.com.pokegio.app", app))
    env = dict(os.environ, STORE_PASSWORD=secrets.token_hex(24))
    key = dest / "test.p12"
    subprocess.run(["keytool", "-genkeypair", "-alias", "pokegio", "-keystore", key,
                    "-storepass:env", "STORE_PASSWORD", "-keyalg", "RSA", "-dname", "CN=Test"],
                   check=True, env=env)
    env["ANDROID_KEYSTORE_B64"] = base64.b64encode(key.read_bytes()).decode()
    version = dest / "native/VERSION"
    target = version.read_text().strip()
    apk = dest / "dist/POKEGIO-Android.apk"
    subprocess.run(["bash", script], cwd=dest, check=True, env=env)
    template = updater.read_text()
    for before in ("0.0.2", "0.0.1"):
        candidate = apk.read_bytes()
        (dest / "work/assets/test.apk").write_bytes(candidate)
        manifest = (f"protocol=1\\nversion={version.read_text().strip()}\\napk.size={len(candidate)}"
                    f"\\napk.sha256={hashlib.sha256(candidate).hexdigest()}\\n")
        code = template.replace("fetch(CHANNEL,8192)", f'"{manifest}".getBytes("UTF-8")')
        code = code.replace('fetch(RELEASES+version+"/POKEGIO-Android.apk",size)',
                            'new byte[size];try(InputStream input=c.getAssets().open("test.apk"))'
                            '{new DataInputStream(input).readFully(data);}')
        if before == "0.0.2":
            # Simule um Android que sempre exige confirmação na segunda atualização.
            code = code.replace("SessionParams.USER_ACTION_NOT_REQUIRED", "SessionParams.USER_ACTION_REQUIRED")
            code = code.replace("if(p.getLong(\"code\",0)>current(c)&&apk(c).isFile())",
                                "download(c);if(p.getLong(\"code\",0)>current(c)&&apk(c).isFile())")
        updater.write_text(code)
        version.write_text(before + "\n")
        subprocess.run(["bash", script], cwd=dest, check=True, env=env)
    print(adb("install", apk))
    shell("appops", "set", app, "SYSTEM_ALERT_WINDOW", "allow")
    shell("appops", "set", app, "REQUEST_INSTALL_PACKAGES", "allow")
    shell("am", "start", "-W", "-n", app + "/" + probe + ".Main")

    def confirm(package_name, label):
        for _ in range(8):
            time.sleep(.7)
            shell("uiautomator", "dump", "/sdcard/update.xml")
            root = ET.fromstring(shell("cat", "/sdcard/update.xml"))
            for node in root.iter("node"):
                if (node.get("package") == package_name and node.get("resource-id", "").endswith(":id/button1")
                        and node.get("enabled") == "true" and node.get("text", "").lower() == label):
                    x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
                    shell("input", "tap", (x + right) // 2, (y + bottom) // 2)
                    print("Confirmado", package_name, label, flush=True)
                    return
        print(adb("logcat", "-d", "-s", "PokegioUpdate")[-1400:])
        raise AssertionError([(n.get("package"), n.get("resource-id"), n.get("text")) for n in root.iter("node")][-15:])

    rect = wait_for("Aplicativo de teste aberto", lambda b: b and b[2] > 400, 30)
    time.sleep(4)
    title(rect, 0)
    wait_for("Atualização automática local sem tocar no instalador",
             lambda _: "versionName=0.0.2" in shell("dumpsys", "package", app), 30)
    shell("am", "start", "-W", "-n", app + "/" + probe + ".Main")
    confirm("com.android.packageinstaller", "update")
    wait_for("APK instalado pelo Android sem notificações: " + target,
             lambda _: "versionName=" + target in shell("dumpsys", "package", app), 30)


def install_probe():
    # A cópia isolada usa o mesmo código do app. Só o emulador recebe a subclasse
    # que provoca falhas. O APK de distribuição e seu manifesto ficam intactos.
    probe = package + ".teste"
    with tempfile.TemporaryDirectory() as temp:
        dest = Path(temp)
        for path in ("work/assets", "work/res"):
            shutil.copytree(path, dest / path)
        (dest / "android").mkdir()
        (dest / "tools").mkdir()
        (dest / "dist").mkdir()
        shutil.copytree("native", dest / "native")
        shutil.copy("dist/POKEGIO.html", dest / "dist")
        for name in ("android/AndroidManifest.xml", "android/Main.java", "android/PanelSize.java", "android/BerryPlan.java", "android/BerryAlarm.java", "android/Updater.java", "tools/BerryPlanTest.java",
                     "tools/PanelSizeTest.java", "tools/OverlayProbe.java", "tools/AlarmProbe.java", "tools/android.sh"):
            code = Path(name).read_text().replace(package, probe)
            code = code.replace(package.replace(".", "/"), probe.replace(".", "/"))
            code = code.replace(".Main$Overlay", ".OverlayProbe").replace("Overlay.class", "OverlayProbe.class")
            code = code.replace("android/Main.java ", "android/Main.java tools/OverlayProbe.java tools/AlarmProbe.java ")
            if name == "android/AndroidManifest.xml":
                code = code.replace("</application>", '<activity android:name=".AlarmProbe" android:exported="true"/></application>')
            (dest / name).write_text(code)
        subprocess.run(["bash", "tools/android.sh"], cwd=dest, check=True)
        print(adb("install", dest / "dist/POKEGIO-Android.apk"))
        check_update(dest, probe)
    shell("appops", "set", probe, "SYSTEM_ALERT_WINDOW", "allow")
    return probe


def check_alarms(probe):
    # No emulador, uma WebView real agenda ambos os avisos e encerra a atividade.
    shell("pm", "grant", probe, "android.permission.POST_NOTIFICATIONS")
    shell("appops", "set", probe, "SCHEDULE_EXACT_ALARM", "allow")
    adb("logcat", "-c")
    shell("am", "start", "-W", "-n", probe + "/.AlarmProbe")
    for _ in range(50):
        if "Agenda salva" in adb("logcat", "-d", "-s", "AlarmProbe:I"):
            break
        time.sleep(.6)
    else:
        raise AssertionError("A WebView não salvou os alarmes")
    time.sleep(.8)
    shell("am", "kill", probe)
    shell("input", "keyevent", "KEYCODE_SLEEP")
    try:
        for _ in range(30):
            data = shell("dumpsys", "notification", "--noredact")
            if "Hora de regar" in data and "Hora de colher" in data and "Colha o mais rápido" in data:
                print("Regas e colheitas entregues pelo Android com atividade fechada e tela apagada", flush=True)
                break
            time.sleep(1)
        else:
            raise AssertionError("Notificações Android não encontradas após fechar")
    finally:
        shell("input", "keyevent", "KEYCODE_WAKEUP")
        shell("wm", "dismiss-keyguard")
        shell("am", "force-stop", probe)


def check_keyboard(logs):
    def tap(label):
        pattern = re.compile(label + r" (\d+) (\d+)")
        wait_for(label, lambda _: pattern.search(logs()), 25)
        x, y = pattern.search(logs()).groups()
        shell("input", "tap", x, y)

    for name in ("message", "email", "janela-message", "janela-email", "direto-message", "direto-email"):
        tap("Campo " + name)
        if name.startswith("janela-"):
            tap("Teclado " + name)
        wait_for("Teclado Android em " + name, lambda _: "Pronto " + name in logs()
                 and "mInputShown=true" in shell("dumpsys", "input_method"), 20)
        shell("input", "keyevent", "KEYCODE_MOVE_END")
        shell("input", "text", "teste")
        tap("Pronto " + name)
        wait_for("Foco devolvido após " + name, lambda _: "Edição confirmada " + name in logs()
                 and "mInputShown=true" not in shell("dumpsys", "input_method"), 15)


def check_recovery():
    global package
    package = install_probe()
    check_alarms(package)
    print("Preferência original de teclado virtual com teclado físico:",
          shell("settings", "get", "secure", "show_ime_with_hard_keyboard"), flush=True)
    adb("logcat", "-c")
    def logs():
        return adb("logcat", "-d", "-s", "OverlayProbe:I")

    failures = []
    for number, event in enumerate(("Janela removida antes de minimizar",
                                    "Renderizador encerrado com o guia minimizado",
                                    "Atualização recusada uma vez"), 1):
        try:
            shell("am", "start", "-W", "-n", package + "/.Main")
            original = wait_for("Guia de teste", lambda b: b and b[2] >= 400, 30)
            time.sleep(5)
            pid = shell("pidof", package)
            if number == 1:
                check_keyboard(logs)
            title(original, 2)
            time.sleep(1)
            assert event in logs(), ("Falha não simulada", event, logs())
            print(event, flush=True)
            icon = wait_for("Ícone preservado", lambda b: b and b[2:] == (108, 108))
            shell("input", "tap", icon[0] + 54, icon[1] + 54)
            wait_for("Janela recuperada", lambda b: b == original)
            wait_for("Conteúdo do guia ativo", lambda b: b == original and f"Guia ativo {number}" in logs(), 20)
            assert pid and shell("pidof", package) == pid, "Processo reiniciado"
            title(original, 0)
            wait_for("Fechar após recuperação", lambda b: b is None)
        except (AssertionError, subprocess.CalledProcessError) as error:
            print(event, error, flush=True)
            failures.append(event)
        finally:
            shell("am", "force-stop", package)
    assert not failures, failures


def run():
    print(shell("wm", "size"), shell("wm", "density"))
    for key in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        shell("settings", "put", "global", key, 0)
    # O launcher do Pixel normalmente bloqueia a orientação em retrato.
    shell("wm", "fixed-to-user-rotation", "enabled")
    shell("wm", "set-ignore-orientation-request", "true")
    shell("wm", "user-rotation", "lock", 0)
    shell("wm", "dismiss-keyguard")
    print(adb("install", "-r", "dist/POKEGIO-Android.apk"))
    shell("appops", "set", package, "SYSTEM_ALERT_WINDOW", "allow")
    # A tela de permissões do sistema pode ocultar sobreposições.
    shell("input", "keyevent", "KEYCODE_HOME")
    time.sleep(3)
    shell("am", "start", "-W", "-n", package + "/.Main")
    initial = wait_for("Sobreposição inicial", lambda b: b and b[2] >= 400, 35)
    time.sleep(6)
    x, y, w, h = initial
    title(initial, 3)
    time.sleep(.5)
    swipe(x + w - 145, y + 124, -(w - 265) // 2, 0)
    check_alpha(.40, .85)
    title(initial, 2)
    bubble = wait_for("Ícone opaco", lambda b: b and b[2:] == (108, 108))
    check_alpha(.99, 1)
    shell("input", "tap", bubble[0] + 54, bubble[1] + 54)
    wait_for("Reaberta com transparência", lambda b: b == initial)
    check_alpha(.40, .85)
    title(initial, 3)
    time.sleep(.5)
    shell("input", "tap", x + w - 60, y + 124)
    check_alpha(.99, 1)
    title(initial, 3)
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
    shell("wm", "user-rotation", "lock", 1)
    wide = wait_for("Tela cheia em paisagem", lambda b: b and b[2] >= 1200 and b[3] >= 500, 20)
    time.sleep(1)
    title(wide, 1)
    landscape = wait_for("Janela em paisagem", lambda b: b and b[0] > 600 and 395 <= b[2] < 700)
    x, y, w, h = landscape
    swipe(x + 38, y + h - 24, -90, -39)
    changed = wait_for("Ajuste em paisagem", lambda b: b and b[2] > w + 55 and b[3] < h)
    shell("wm", "user-rotation", "lock", 0)
    wait_for("Retrato salvo", lambda b: b == regular, 20)
    shell("wm", "user-rotation", "lock", 1)
    wait_for("Paisagem salva", lambda b: b == changed, 20)
    shell("wm", "user-rotation", "lock", 0)
    wait_for("Retrato restaurado", lambda b: b == regular, 20)
    time.sleep(1)
    pid = shell("pidof", package)
    for cycle in range(3):
        title(regular, 2)
        icon = wait_for(f"Minimização {cycle + 1}", lambda b: b and b[2:] == (108, 108))
        if cycle == 1:
            shell("wm", "user-rotation", "lock", 1)
            wait_for("Ícone em paisagem", lambda b: b and b[0] > 720 and b[2:] == (108, 108), 20)
            shell("wm", "user-rotation", "lock", 0)
            wait_for("Ícone de volta ao retrato", lambda b: b == icon, 20)
        shell("input", "tap", icon[0] + 54, icon[1] + 54)
        wait_for(f"Restauração {cycle + 1}", lambda b: b == regular)
        assert pid and shell("pidof", package) == pid, "Processo reiniciado"
    title(regular, 0)
    wait_for("Janela fechada", lambda b: b is None)


try:
    run()
    check_public_upgrade()
    check_recovery()
except Exception:
    for entry in re.split(r"(?m)^\s*Window #\d+ ", shell("dumpsys", "window", "windows")):
        if package in entry and "APPLICATION_OVERLAY" in entry:
            print(entry[:3800])
    print("\n".join(line for line in shell("dumpsys", "input").splitlines()
                    if package in line or "FocusedWindow" in line or "touchableRegion=" in line)[:3700])
    print("\n".join(line for line in adb("logcat", "-d").splitlines()
                    if package in line or "AndroidRuntime: FATAL" in line or "InputDispatcher" in line)[-2300:])
    raise
