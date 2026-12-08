#!/usr/bin/env python3
"""医考通 Pro 内置 AI 通道（仅 stdlib）
- 强制固定模型、限制 max_tokens 与输入长度、按 IP 限流
- 网关 Key 只存在服务端环境变量，绝不下发到客户端
"""
import json, os, time, threading, urllib.request, urllib.error
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

GATEWAY = os.environ.get("YKT_GATEWAY", "http://127.0.0.1:3065/v1/chat/completions")
KEY = os.environ.get("YKT_KEY", "")
MODEL = os.environ.get("YKT_MODEL", "deepseek-v4.1-flash")
MAX_TOKENS = int(os.environ.get("YKT_MAX_TOKENS", "900"))
MAX_CHARS = int(os.environ.get("YKT_MAX_CHARS", "6000"))
PER_HOUR = int(os.environ.get("YKT_PER_HOUR", "40"))
PORT = int(os.environ.get("YKT_PORT", "8898"))

_lock = threading.Lock()
_hits = {}


def allow(ip):
    now = time.time()
    with _lock:
        q = _hits.setdefault(ip, deque())
        while q and now - q[0] > 3600:
            q.popleft()
        if len(q) >= PER_HOUR:
            return False
        q.append(now)
        if len(_hits) > 5000:
            for k in list(_hits)[:2000]:
                if not _hits[k]:
                    del _hits[k]
        return True


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "ykt-ai/1.0"

    def log_message(self, fmt, *args):
        print("%s %s" % (self.address_string(), fmt % args), flush=True)

    def _send(self, code, obj, ctype="application/json; charset=utf-8"):
        body = obj if isinstance(obj, bytes) else json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_OPTIONS(self):
        self._send(204, b"")

    def do_GET(self):
        if self.path.rstrip("/") in ("/health", ""):
            return self._send(200, {"ok": True, "model": MODEL})
        self._send(404, {"error": "not found"})

    def do_POST(self):
        if not self.path.startswith("/v1/chat/completions"):
            return self._send(404, {"error": {"message": "not found"}})
        ip = self.headers.get("X-Real-IP") or self.headers.get("X-Forwarded-For", "").split(",")[0].strip() or self.client_address[0]
        if not allow(ip):
            return self._send(429, {"error": {"message": "请求过于频繁，请稍后再试（每小时 40 次）", "code": "rate_limited"}})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > 32768:
                return self._send(400, {"error": {"message": "请求体过大或为空"}})
            payload = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self._send(400, {"error": {"message": "请求体必须是 JSON 对象"}})

        msgs = payload.get("messages") or []
        if not isinstance(msgs, list) or not msgs:
            return self._send(400, {"error": {"message": "messages 不能为空"}})
        total = 0
        clean = []
        for m in msgs[-6:]:
            if not isinstance(m, dict):
                continue
            c = str(m.get("content") or "")
            total += len(c)
            clean.append({"role": m.get("role") if m.get("role") in ("system", "user", "assistant") else "user", "content": c[:4000]})
        if total > MAX_CHARS:
            return self._send(413, {"error": {"message": "提问内容过长，请精简后重试"}})

        body = json.dumps({
            "model": MODEL,
            "messages": clean,
            "temperature": 0.3,
            "max_tokens": MAX_TOKENS,
            "stream": False,
        }, ensure_ascii=False).encode()

        req = urllib.request.Request(GATEWAY, data=body, method="POST")
        req.add_header("Content-Type", "application/json")
        req.add_header("Authorization", "Bearer " + KEY)
        try:
            with urllib.request.urlopen(req, timeout=110) as r:
                data = r.read()
                return self._send(r.status, data)
        except urllib.error.HTTPError as e:
            data = e.read()
            try:
                obj = json.loads(data)
                msg = obj.get("error", {}).get("message") if isinstance(obj.get("error"), dict) else str(obj.get("error"))
            except Exception:
                msg = "上游返回 %s" % e.code
            return self._send(502, {"error": {"message": "AI 上游暂不可用：%s" % (msg or e.code)}})
        except Exception as e:
            return self._send(504, {"error": {"message": "AI 通道超时或不可达：%s" % type(e).__name__}})


if __name__ == "__main__":
    if not KEY:
        raise SystemExit("缺少 YKT_KEY")
    print("ykt-ai listening on 127.0.0.1:%d model=%s" % (PORT, MODEL), flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
