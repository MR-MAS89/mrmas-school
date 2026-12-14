#!/usr/bin/env python3
# MR.MAS - Live competition offline server (Python 3, no extra packages)
# Works on Android (Termux), Linux, macOS and Windows. Same protocol as server.ps1.
# Data is saved in ./data/ops.jsonl  (delete the "data" folder to start fresh).
import http.server, json, os, re, socket, struct, subprocess, sys, threading, time, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(ROOT, "site")
DATA = os.path.join(ROOT, "data")
LOG = os.path.join(DATA, "ops.jsonl")
os.makedirs(DATA, exist_ok=True)
OPS = []
if os.path.exists(LOG):
    with open(LOG, encoding="utf-8") as f:
        OPS = [l.strip() for l in f if l.strip()]
LOCK = threading.Lock()
PORT = 0
TYPES = {".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
         ".ico": "image/x-icon", ".webp": "image/webp", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".txt": "text/plain; charset=utf-8"}

def now(): return int(time.time() * 1000)

def lan_ips():
    """Find this device's addresses on the local network (several methods, Android-friendly)."""
    found = []
    def add(ip, name=""):
        if ip and not ip.startswith("127.") and not ip.startswith("169.254.") and ip not in [x[0] for x in found]:
            found.append((ip, name))
    # 1) ip command (toybox on Android, iproute2 on Linux)
    for cmd in (["ip", "-4", "-o", "addr", "show"], ["/system/bin/ip", "-4", "-o", "addr", "show"]):
        try:
            out = subprocess.run(cmd, capture_output=True, text=True, timeout=3).stdout
            for m in re.finditer(r"^\d+:\s+(\S+)\s+inet\s+(\d+\.\d+\.\d+\.\d+)", out, re.M): add(m.group(2), m.group(1))
            if found: break
        except Exception: pass
    # 2) ifconfig
    if not found:
        try:
            out = subprocess.run(["ifconfig"], capture_output=True, text=True, timeout=3).stdout
            name = ""
            for line in out.splitlines():
                m = re.match(r"^(\S+?):?\s", line)
                if m and not line.startswith(" "): name = m.group(1)
                m = re.search(r"inet (?:addr:)?(\d+\.\d+\.\d+\.\d+)", line)
                if m: add(m.group(1), name)
        except Exception: pass
    # 3) ioctl per interface (Linux / Android)
    if not found:
        try:
            import fcntl
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            for _, name in socket.if_nameindex():
                try:
                    r = fcntl.ioctl(s.fileno(), 0x8915, struct.pack("256s", name[:15].encode()))
                    add(socket.inet_ntoa(r[20:24]), name)
                except Exception: pass
        except Exception: pass
    # 4) routing trick (works when a default route exists)
    for target in ("192.168.43.255", "10.255.255.255", "8.8.8.8"):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect((target, 9)); add(s.getsockname()[0], "route"); s.close()
        except Exception: pass
    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]: add(ip, "host")
    except Exception: pass
    # hotspot / Wi-Fi interfaces first, mobile data (rmnet/ccmni) last
    def rank(x):
        ip, n = x
        if re.match(r"(ap|swlan|wlan|softap|wl|eth|en)", n or ""): r = 0
        elif ip.startswith("192.168."): r = 1
        elif re.match(r"(rmnet|ccmni|pdp|v4-rmnet|tun|dummy)", n or ""): r = 9
        else: r = 5
        return (r, not ip.startswith("192.168."))
    return [ip for ip, _ in sorted(found, key=rank)]

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def send(self, body, typ="application/json; charset=utf-8", code=200):
        if isinstance(body, str): body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", typ); self.send_header("Content-Length", str(len(body))); self.send_header("Cache-Control", "no-store")
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); p = u.path
        if p == "/api/sync":
            q = urllib.parse.parse_qs(u.query)
            try: f = int((q.get("v") or ["0"])[0] or 0)
            except ValueError: f = 0
            with LOCK:
                n = len(OPS)
                if f > n: return self.send('{"reset":true,"from":%d,"v":%d,"now":%d,"ops":[]}' % (f, n, now()))
                body = '{"from":%d,"v":%d,"now":%d,"ops":[%s]}' % (f, n, now(), ",".join(OPS[f:n]))
            return self.send(body)
        if p == "/api/info":
            return self.send(json.dumps({"ips": lan_ips(), "port": PORT, "now": now(), "records": len(OPS)}))
        rel = urllib.parse.unquote(p).lstrip("/") or "index.html"
        full = os.path.realpath(os.path.join(WEB, rel))
        if not full.startswith(os.path.realpath(WEB)): return self.send("Forbidden", "text/plain", 403)
        if os.path.isdir(full): full = os.path.join(full, "index.html")
        if not os.path.isfile(full): return self.send("Not found", "text/plain; charset=utf-8", 404)
        with open(full, "rb") as fh: data = fh.read()
        self.send(data, TYPES.get(os.path.splitext(full)[1].lower(), "application/octet-stream"))
    def do_POST(self):
        if self.path.split("?")[0] != "/api/write": return self.send('{"error":"not found"}', code=404)
        try: n = int(self.headers.get("Content-Length", 0))
        except ValueError: n = 0
        if n <= 0 or n > 524288: return self.send('{"error":"bad request"}', code=400)
        body = self.rfile.read(n).decode("utf-8", "replace").strip()
        if len(body) < 2 or not body.startswith("[") or not body.endswith("]") or "\n" in body: return self.send('{"error":"bad request"}', code=400)
        t = now(); line = '{"t":%d,"o":%s}' % (t, body)
        with LOCK:
            OPS.append(line)
            with open(LOG, "a", encoding="utf-8") as fh: fh.write(line + "\n")
            v = len(OPS)
        self.send('{"v":%d,"now":%d}' % (v, t))

class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

def main():
    global PORT
    srv = None
    for p in ([int(sys.argv[1])] if len(sys.argv) > 1 else []) + [8080, 8090, 8181, 8888]:
        try: srv = Server(("0.0.0.0", p), Handler); PORT = p; break
        except OSError: pass
    if not srv: print("Could not open a port (8080/8090/8181/8888)."); return
    # Android/Termux: keep running with the screen off
    for cmd in (["termux-wake-lock"],):
        try: subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception: pass
    ips = lan_ips()
    print("\n  MR.MAS  -  Live competition (offline)")
    print("  " + "-" * 56)
    if ips:
        print("  Students: connect to the SAME Wi-Fi / hotspot, then open:")
        for ip in ips: print("     http://%s:%d" % (ip, PORT))
    else:
        print("  Address not found automatically. On a student's phone open the")
        print("  hotspot Wi-Fi details and use the 'Gateway/Router' address:")
        print("     http://<gateway>:%d" % PORT)
    print("\n  Teacher (this device):  http://localhost:%d" % PORT)
    print("  Saved data: %s  (%d records)" % (DATA, len(OPS)))
    print("  Keep this open during the competition. Press Ctrl+C to stop.")
    print("  " + "-" * 56 + "\n")
    for cmd in (["termux-open-url", "http://localhost:%d/" % PORT],):
        try: subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception: pass
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        try: subprocess.Popen(["termux-wake-unlock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception: pass

if __name__ == "__main__":
    main()
