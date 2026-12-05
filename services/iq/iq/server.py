import json
import os
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlparse

from .service import IQService, MAX_ARTIFACT_BYTES, MAX_TEXT_LENGTH


def make_handler(service, admin_token):
    class Handler(BaseHTTPRequestHandler):
        def _json(self, status, value):
            encoded = json.dumps(value).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(encoded)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(encoded)

        def _bytes(self, status, media_type, filename, data):
            self.send_response(status)
            self.send_header("Content-Type", media_type)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{quote(filename)}")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(data)

        def _body(self):
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                raise ValueError("Invalid content length")
            if length < 1 or length > MAX_ARTIFACT_BYTES * 2:
                raise ValueError("Request body must be between 1 and 4000000 bytes")
            raw = self.rfile.read(length)
            if len(raw) != length:
                raise ValueError("Incomplete request body")
            try:
                body = json.loads(raw)
            except (UnicodeDecodeError, json.JSONDecodeError) as error:
                raise ValueError("Request body must be valid JSON") from error
            if not isinstance(body, dict):
                raise ValueError("Request body must be a JSON object")
            return body

        def _company_id(self, path):
            parts = path.strip("/").split("/")
            if len(parts) < 2 or parts[0] != "companies":
                return None
            return parts[1]

        def _authorized(self, company_id):
            header = self.headers.get("Authorization", "")
            scheme, _, token = header.partition(" ")
            return scheme.lower() == "bearer" and service.authenticate(company_id, token)

        def do_GET(self):
            parsed = urlparse(self.path)
            company_id = self._company_id(parsed.path)
            if not company_id:
                self._json(404, {"error": "Not found"})
                return
            if not self._authorized(company_id):
                self._json(401, {"error": "Unauthorized"})
                return
            parts = parsed.path.strip("/").split("/")
            try:
                if len(parts) == 3 and parts[2] == "profile":
                    self._json(200, service.company(company_id))
                elif len(parts) == 4 and parts[2:] == ["assistant", "context"]:
                    query = parse_qs(parsed.query).get("query", [""])[0]
                    self._json(200, service.assistant_context(company_id, query))
                elif len(parts) == 3 and parts[2] == "artifacts":
                    self._json(200, {"artifacts": service.artifacts(company_id)})
                elif len(parts) == 4 and parts[2] == "artifacts":
                    filename, media_type, data = service.artifact(company_id, int(parts[3]))
                    self._bytes(200, media_type, filename, data)
                else:
                    self._json(404, {"error": "Not found"})
            except KeyError as error:
                self._json(404, {"error": str(error)})
            except ValueError:
                self._json(404, {"error": "Not found"})

        def do_POST(self):
            parsed = urlparse(self.path)
            if parsed.path == "/companies":
                scheme, _, token = self.headers.get("Authorization", "").partition(" ")
                if not admin_token or scheme.lower() != "bearer" or not secrets.compare_digest(token, admin_token):
                    self._json(401, {"error": "Unauthorized"})
                    return
                try:
                    body = self._body()
                    result = service.create_company(body.get("name"), body.get("profile"))
                    self._json(201, result)
                except ValueError as error:
                    self._json(400, {"error": str(error)})
                return

            company_id = self._company_id(parsed.path)
            if not company_id:
                self._json(404, {"error": "Not found"})
                return
            if not self._authorized(company_id):
                self._json(401, {"error": "Unauthorized"})
                return
            parts = parsed.path.strip("/").split("/")
            try:
                body = self._body()
                if len(parts) == 3 and parts[2] == "knowledge":
                    service.add_knowledge(company_id, body.get("title"), body.get("content"))
                elif len(parts) == 3 and parts[2] == "staff":
                    service.add_staff(company_id, body.get("name"), body.get("role"), body.get("details"))
                elif len(parts) == 3 and parts[2] == "artifacts":
                    service.add_artifact(
                        company_id, body.get("filename"), body.get("media_type"), body.get("data")
                    )
                elif len(parts) == 3 and parts[2] == "profile":
                    service.update_profile(company_id, body.get("profile"))
                else:
                    self._json(404, {"error": "Not found"})
                    return
                self._json(201, {"ok": True})
            except KeyError as error:
                self._json(404, {"error": str(error)})
            except ValueError as error:
                self._json(400, {"error": str(error)})

        def log_message(self, format, *args):
            return

    return Handler


def main():
    database = os.environ.get("IQ_DATABASE", "iq.sqlite3")
    admin_token = os.environ.get("IQ_ADMIN_TOKEN", "")
    if not admin_token:
        raise SystemExit("Set IQ_ADMIN_TOKEN before starting iQ")
    service = IQService(database)
    server = ThreadingHTTPServer(
        (os.environ.get("IQ_HOST", "127.0.0.1"), int(os.environ.get("IQ_PORT", "8080"))),
        make_handler(service, admin_token),
    )
    print(f"iQ listening on http://{server.server_address[0]}:{server.server_address[1]}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
