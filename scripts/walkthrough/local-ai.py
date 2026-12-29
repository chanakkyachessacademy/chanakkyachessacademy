"""Serve the Qwen walkthrough model locally using gpt4all 2.8.2."""
import argparse
import hashlib
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from gpt4all import GPT4All

MODEL = "qwen2.5-1.5b-instruct-q4_k_m.gguf"
DIGEST = "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"


class CompletionHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/v1/chat/completions":
            self.send_error(404)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 131072:
                self.send_error(413)
                return
            request = json.loads(self.rfile.read(length))
            turns = []
            for message in request["messages"]:
                role = message["role"]
                if role not in ("system", "user", "assistant"):
                    raise ValueError("Invalid role")
                content = message["content"].replace("<|im_start|>", "").replace("<|im_end|>", "")
                turns.append(f"<|im_start|>{role}\n{content}<|im_end|>\n")
            prompt = "".join(turns) + "<|im_start|>assistant\n"
            tokens = min(max(int(request.get("max_tokens", 600)), 1), 1500)
            answer = self.server.model.generate(prompt, max_tokens=tokens, temp=0, top_k=1)
            answer = answer.split("<|im_end|>", 1)[0].strip()
            body = json.dumps({"model": MODEL, "choices": [{"message": {"content": answer}}]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (KeyError, TypeError, ValueError):
            self.send_error(400, "Invalid test completion")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model_directory", type=Path)
    args = parser.parse_args()
    with (args.model_directory / MODEL).open("rb") as artifact:
        if hashlib.file_digest(artifact, "sha256").hexdigest() != DIGEST:
            raise SystemExit("Model checksum mismatch")
    model = GPT4All(MODEL, model_path=args.model_directory, allow_download=False, n_ctx=4096, n_threads=6)
    with HTTPServer(("127.0.0.1", 18081), CompletionHandler) as server:
        server.model = model
        server.serve_forever()
