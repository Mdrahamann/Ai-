#!/usr/bin/env python3
"""Candidate paper bot (1H channel breakout, BTC/ETH, OKX). Alerts only; never places orders.
   python3 candidate_bot.py --once --dry-run     # one scan + track, print cards, no Telegram
   python3 candidate_bot.py                      # run continuously (Ctrl+C to stop)"""
import argparse, json, logging, os, sys, time
from logging.handlers import RotatingFileHandler
from candidate.live import Candidate

ROOT = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default=os.path.join(ROOT, "candidate", "config.json"))
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    path = a.config if os.path.exists(a.config) else os.path.join(ROOT, "candidate", "config.example.json")
    cfg = json.load(open(path))
    for k in ("db_path", "log_path"):
        cfg[k] = os.path.join(ROOT, cfg[k])
        os.makedirs(os.path.dirname(cfg[k]), exist_ok=True)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s",
                        handlers=[RotatingFileHandler(cfg["log_path"], maxBytes=2_000_000, backupCount=3)])
    bot = Candidate(cfg, dry=a.dry_run)
    if a.once:
        bot.scan(); bot.track()
        print("candidate scan ok:", ", ".join(cfg["insts"]))
        return 0
    last_scan = last_track = 0
    while True:
        try:
            now = time.time()
            boundary = now - now % 300
            if boundary > last_scan and now - boundary >= cfg["scan_offset_s"]:
                last_scan = boundary
                bot.scan()
            if now - last_track >= 60:
                last_track = now
                bot.track()
                bot.daily()
        except KeyboardInterrupt:
            return 0
        except Exception as e:
            logging.exception("loop error: %s", e)
            time.sleep(10)
        time.sleep(5)


if __name__ == "__main__":
    sys.exit(main())
