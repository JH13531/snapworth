#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Snapworth 本地静态服务（发布包用，只依赖 Python 标准库）。

比 `python -m http.server` 多两件事：

1. SPA 回退 —— /accounts、/compare 这类前端路由直接访问或刷新时返回
   index.html；缺失的静态资源仍然 404，不会被 HTML 顶替。
2. 缓存分区 —— /assets/ 下带内容 hash 的文件长缓存，其余（index.html、
   sw.js、manifest）不缓存。否则 Service Worker 会一直拿旧的 index.html，
   改完代码部署好之后看起来像「没更新」。

用法：
    python serve_dist.py            # 127.0.0.1:5174，目录 dist
    python serve_dist.py 8080       # 换端口
    python serve_dist.py --dir build --host 0.0.0.0
"""

import argparse
import os
import posixpath
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

DEFAULT_PORT = 5174
DEFAULT_DIR = "dist"
DEFAULT_HOST = "127.0.0.1"

# 只有带内容 hash 的目录才值得长缓存，其余一律要求重新验证
IMMUTABLE_PREFIX = "/assets/"


class SpaHandler(SimpleHTTPRequestHandler):
    """SimpleHTTPRequestHandler + SPA 回退 + 缓存头。"""

    # 补齐 Windows 注册表里常常缺失的 MIME 映射
    extensions_map = dict(SimpleHTTPRequestHandler.extensions_map)
    extensions_map.update({
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".webmanifest": "application/manifest+json",
        ".wasm": "application/wasm",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
    })

    def log_message(self, fmt, *args):
        # 默认实现每次请求打一行，双击启动的窗口会被刷屏读不了。
        # 只保留 4xx/5xx，方便排查缺失资源。
        status = args[1] if len(args) > 1 else ""
        if isinstance(status, str) and status[:1] in ("4", "5"):
            SimpleHTTPRequestHandler.log_message(self, fmt, *args)

    def _request_path(self):
        try:
            return unquote(urlsplit(self.path).path)
        except Exception:
            return "/"

    def _looks_like_route(self, path):
        """末段不带扩展名、且不在 /assets/ 下，才当作前端路由。

        /assets/index-abcd.js 缺失时必须 404：若回退成 HTML，浏览器会把
        `<!doctype html>` 当 JS 解析，报一个和真正原因毫无关系的语法错误。
        """
        if path.startswith(IMMUTABLE_PREFIX):
            return False
        last = posixpath.basename(path.rstrip("/"))
        return "." not in last

    def translate_path(self, path):
        full = SimpleHTTPRequestHandler.translate_path(self, path)
        if os.path.isfile(full) or os.path.isdir(full):
            return full
        if self._looks_like_route(self._request_path()):
            return os.path.join(self.directory, "index.html")
        return full

    def end_headers(self):
        if self._request_path().startswith(IMMUTABLE_PREFIX):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            # index.html / sw.js 必须每次回源校验，否则 PWA 更新永远推不到
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        SimpleHTTPRequestHandler.end_headers(self)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Snapworth 本地静态服务（带 SPA 回退）",
    )
    parser.add_argument("port", nargs="?", type=int, default=DEFAULT_PORT)
    parser.add_argument("--dir", default=DEFAULT_DIR, help="静态文件目录")
    parser.add_argument("--host", default=DEFAULT_HOST, help="监听地址")
    args = parser.parse_args(argv)

    root = os.path.abspath(args.dir)
    index = os.path.join(root, "index.html")
    if not os.path.isfile(index):
        print("[错误] 未找到 %s" % index, flush=True)
        print("       请先运行 npm run build 生成 dist 目录。", flush=True)
        return 1

    try:
        httpd = ThreadingHTTPServer(
            (args.host, args.port), partial(SpaHandler, directory=root)
        )
    except OSError as exc:
        # 端口被占用是这里最常见的失败：通常已经开着一个，直接访问即可
        print("[错误] 无法监听 %s:%d —— %s" % (args.host, args.port, exc), flush=True)
        print("       端口可能已被占用，先关掉原来的服务窗口再试。", flush=True)
        return 1

    print("Snapworth 已启动： http://localhost:%d/" % args.port, flush=True)
    print("静态目录： %s" % root, flush=True)
    print("按 Ctrl+C 或关闭本窗口即停止服务。", flush=True)
    print("", flush=True)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("", flush=True)
        print("已停止。", flush=True)
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
