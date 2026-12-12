#!/usr/bin/env python3
"""Precision Entry V2 live bot (alerts only, paper only). Usage:
   python3 bot.py --once --dry-run     # one scan, print alerts, no Telegram
   python3 bot.py                      # run continuously (Ctrl+C to stop)"""
import argparse, json, logging, os, sys, time
from logging.handlers import RotatingFileHandler
from pe2.live import Bot

ROOT = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default=os.path.join(ROOT, "config.json"))
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    path = a.config if os.path.exists(a.config) else os.path.join(ROOT, "config.example.json")
    cfg = json.load(open(path))
    chosen = os.path.join(ROOT, "reports", "chosen_configs.json")
    for k in ("db_path", "log_path"):
        cfg[k] = os.path.join(ROOT, cfg[k])
    os.makedirs(os.path.dirname(cfg["log_path"]), exist_ok=True)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s",
                        handlers=[RotatingFileHandler(cfg["log_path"], maxBytes=2_000_000, backupCount=3)])
    bot = Bot(cfg, dry=a.dry_run)
    if a.once:
        checked, total, errors = bot.scan()
        bot.track()
        print(f"checked {checked}/{total}" + (f"; errors: {errors[:3]}" if errors else ""))
        return 0 if checked else 2
    last_scan = 0
    while True:
        try:
            now = time.time()
            boundary = now - now % 300
            if boundary > last_scan and now - boundary >= cfg["scan_offset_s"]:
                last_scan = boundary
                bot.scan()
            bot.track()
        except KeyboardInterrupt:
            return 0
        except Exception as e:                                     # keep running; log and back off
            logging.exception("loop error: %s", e)
            time.sleep(10)
        time.sleep(15)


if __name__ == "__main__":
    sys.exit(main())
