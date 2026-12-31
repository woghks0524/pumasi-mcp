"""네 시험이 함께 쓰는 부분"""
import subprocess, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True


def run(name, *files, out):
    """스크립트를 실제로 돌리고 (끝난 번호, 출력, 오류, 쓴 글)을 돌려준다"""
    with tempfile.TemporaryDirectory() as d:
        to = Path(d) / out
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / f"{name}.py"), *[str(ROOT / "sample" / f) for f in files], str(to)], capture_output=True, text=True, encoding="utf-8")
        return r.returncode, r.stdout, r.stderr, to.read_bytes().decode("utf-8") if to.exists() else ""
