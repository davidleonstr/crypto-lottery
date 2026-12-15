"""Starts Flask (port 5000) and Vite (port 5173) together:  python dev.py"""
import os, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
venv_py = ROOT / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
py = str(venv_py if venv_py.exists() else sys.executable)
npm = shutil.which("npm") or sys.exit("npm not found. Install Node.js 18+.")

procs = [
    subprocess.Popen([py, "-m", "flask", "--app", "wsgi", "run", "--debug", "--port", "5000"], cwd=ROOT / "backend"),
    subprocess.Popen([npm, "run", "dev"], cwd=ROOT / "frontend"),
]
print("\nSite: http://localhost:5173   API: http://127.0.0.1:5000   (Ctrl+C to stop)\n")
try:
    for p in procs:
        p.wait()
except KeyboardInterrupt:
    pass
finally:
    for p in procs:
        if p.poll() is None:
            p.terminate()
