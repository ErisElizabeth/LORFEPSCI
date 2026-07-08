from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qsl, urlencode, urlsplit
from urllib.request import Request, urlopen
import argparse


TAP_SYNC = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
        self.end_headers()

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path == "/tap":
            self.proxy_tap(parsed.query)
            return
        super().do_GET()

    def proxy_tap(self, query_string):
        params = dict(parse_qsl(query_string, keep_blank_values=True))
        params.setdefault("request", "doQuery")
        params.setdefault("lang", "ADQL")
        params.setdefault("format", "json")
        url = f"{TAP_SYNC}?{urlencode(params)}"
        request = Request(url, headers={"Accept": "application/json", "User-Agent": "LORFEPSCI/1.0"})
        try:
            with urlopen(request, timeout=30) as response:
                payload = response.read()
                content_type = response.headers.get("Content-Type", "application/json")
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except HTTPError as error:
            payload = error.read() or str(error).encode("utf-8")
            self.send_response(error.code)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except URLError as error:
            payload = f"TAP PROXY TRANSPORT FAILURE: {error}".encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8880)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.bind, args.port), Handler)
    print(f"Serving LORFEPSCI on http://{args.bind}:{args.port}/")
    server.serve_forever()


if __name__ == "__main__":
    main()
