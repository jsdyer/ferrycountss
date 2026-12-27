"""Keep the original manual command, using Ferry Counts' one shared collector."""
from pathlib import Path
import runpy


if __name__ == "__main__":
    runpy.run_path(str(Path(__file__).resolve().parents[3] / "scripts/refresh_seabus.py"), run_name="__main__")
