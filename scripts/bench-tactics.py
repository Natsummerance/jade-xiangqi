"""Compare a local release binary on a fixed set of 60 short mates."""
import argparse
import json
import os
from pathlib import Path
import socket
import statistics
import subprocess
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
EXE = "jade-xiangqi.exe" if os.name == "nt" else "jade-xiangqi"


def sample(rpc):
    path = ROOT / "web/src/data/journey.json"
    problems = json.loads(path.read_text(encoding="utf8"))
    for plies in (1, 3, 5):
        tasks = [p for p in problems if len(p[-1]) == plies][::18][:20]
        results = []
        for _book, _title, layout, solution in tasks:
            board = [
                None if c == "." else ("r" if c.isupper() else "b") + c.upper()
                for c in layout
            ]
            turn = board[solution[0][0]][0]
            rpc("start", config=dict(mode="pvp", variant="standard", board=board, turn=turn))
            f = rpc("forecast", ms=140, count=4)["forecast"]
            results.append((f["lines"][0]["mv"] == solution[0], f["depth"], f["nodes"], f["ms"]))
        hits, depths, nodes, elapsed = zip(*results)
        print(json.dumps(dict(plies=plies, cases=len(tasks), hits=sum(hits),
                              medianDepth=statistics.median(depths),
                              medianNodes=statistics.median(nodes),
                              medianMs=statistics.median(elapsed))), flush=True)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("binary", nargs="?", type=Path, default=ROOT / "target/release" / EXE)
    binary = cli.parse_args().binary.resolve(strict=True)
    with socket.socket() as reserve:
        reserve.bind(("127.0.0.1", 0))
        port = reserve.getsockname()[1]
    assert port not in (3210, 3211)
    env = dict(os.environ, JADE_PORT=str(port))
    env.pop("JADE_RESTORE", None)
    app = subprocess.Popen([str(binary)], cwd=ROOT, env=env, stdout=subprocess.PIPE)

    def rpc(action, **kw):
        data = json.dumps(dict(action=action, **kw)).encode()
        request = urllib.request.Request(f"http://127.0.0.1:{port}/api", data=data,
                                         headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(request, timeout=10) as response:
            return json.load(response)

    try:
        if f":{port}" not in app.stdout.readline().decode():
            raise RuntimeError("The temporary service did not start")
        sample(rpc)
    finally:
        app.terminate()
        app.wait(timeout=5)


if __name__ == "__main__":
    main()
