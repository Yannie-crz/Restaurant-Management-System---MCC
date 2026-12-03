"""
TableOS Local Launcher
Double-click this file (or start.bat) to start both the Django backend
and Vite frontend on localhost and open the app in your browser.
"""

import shutil
import socket
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"

BACKEND_HOST = "127.0.0.1"
BACKEND_PORT = 8000
FRONTEND_HOST = "127.0.0.1"
FRONTEND_PORT = 5173
APP_URL = f"http://localhost:{FRONTEND_PORT}"


def is_port_open(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex((host, port)) == 0


def terminate_process_tree(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if sys.platform == "win32":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    else:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def wait_for_server(host: str, port: int, timeout: float = 25.0) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if is_port_open(host, port):
            return True
        time.sleep(0.4)
    return False


def main() -> int:
    print("=" * 52)
    print("  TableOS — Restaurant Management System Launcher")
    print("=" * 52)

    venv_python = BACKEND_DIR / "venv" / "Scripts" / "python.exe"
    python_exe = str(venv_python) if venv_python.exists() else sys.executable

    npm_exe = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm_exe:
        print("\n[ERROR] Could not find 'npm'. Please install Node.js and try again.")
        input("\nPress Enter to close...")
        return 1

    processes: list[tuple[str, subprocess.Popen]] = []

    try:
        if is_port_open(BACKEND_HOST, BACKEND_PORT):
            print(f"[INFO] Backend already running on http://localhost:{BACKEND_PORT}")
        else:
            print(f"[1/2] Starting Django backend on http://localhost:{BACKEND_PORT}...")
            backend_proc = subprocess.Popen(
                [python_exe, "manage.py", "runserver", f"{BACKEND_HOST}:{BACKEND_PORT}"],
                cwd=str(BACKEND_DIR),
            )
            processes.append(("Backend", backend_proc))

        if is_port_open(FRONTEND_HOST, FRONTEND_PORT):
            print(f"[INFO] Frontend already running on {APP_URL}")
        else:
            print(f"[2/2] Starting Vite frontend on {APP_URL}...")
            frontend_proc = subprocess.Popen(
                [npm_exe, "run", "dev", "--", "--port", str(FRONTEND_PORT)],
                cwd=str(FRONTEND_DIR),
            )
            processes.append(("Frontend", frontend_proc))

        print("\nWaiting for servers to be ready...")
        if wait_for_server(FRONTEND_HOST, FRONTEND_PORT):
            print(f"\nTableOS is running at {APP_URL}")
            print("Opening in your default browser...")
            webbrowser.open(APP_URL)
        else:
            print(f"\n[WARN] Frontend did not respond on port {FRONTEND_PORT} in time.")
            print(f"Try opening {APP_URL} manually once it finishes starting.")

        print("\nKeep this window open while using TableOS.")
        print("Press Ctrl+C or close this window to stop the servers.\n")

        if not processes:
            input("Both servers were already running. Press Enter to close...")
            return 0

        while True:
            for name, proc in processes:
                code = proc.poll()
                if code is not None:
                    print(f"\n[ERROR] {name} exited unexpectedly (code {code}).")
                    return code
            time.sleep(0.5)

    except KeyboardInterrupt:
        print("\nStopping TableOS servers...")
        return 0
    finally:
        for name, proc in processes:
            terminate_process_tree(proc)
        if processes:
            print("All servers stopped.")


if __name__ == "__main__":
    exit_code = main()
    if exit_code != 0:
        input("\nPress Enter to close...")
    sys.exit(exit_code)
