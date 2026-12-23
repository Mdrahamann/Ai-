"""Trade statistics with correlation-aware uncertainty (UK-day cluster bootstrap) and overlap counts."""
import random
from collections import defaultdict
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

UK = ZoneInfo("Europe/London")


def day(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).astimezone(UK).strftime("%Y-%m-%d")


def stats(trades, seed=11, n_boot=2000):
    """trades: list of dicts with r (net R), t_in, t_out (ms). Sorted by entry time."""
    tr = sorted([t for t in trades if t.get("r") is not None], key=lambda t: t["t_in"])
    R = [t["r"] for t in tr]
    out = dict(n=len(R))
    if not R:
        return out
    wins, losses = [x for x in R if x > 0], [x for x in R if x <= 0]
    eq = pk = dd = 0.0; cl = mcl = 0
    for x in R:
        eq += x; pk = max(pk, eq); dd = max(dd, pk - eq)
        cl = cl + 1 if x <= 0 else 0; mcl = max(mcl, cl)
    out.update(win=100 * len(wins) / len(R), avg_win=sum(wins) / len(wins) if wins else None,
               avg_loss=sum(losses) / len(losses) if losses else None, exp=sum(R) / len(R), total=sum(R),
               pf=sum(wins) / -sum(losses) if losses and sum(losses) < 0 else None, maxdd=dd, max_consec_loss=mcl)
    # overlap: how many positions were open at the same time
    ev = sorted([(t["t_in"], 1) for t in tr] + [(t["t_out"], -1) for t in tr if t.get("t_out")])
    cur = mx = 0
    for _, d in ev:
        cur += d; mx = max(mx, cur)
    out["max_concurrent"] = mx
    by_day = defaultdict(list)
    for t in tr:
        by_day[day(t["t_in"])].append(t["r"])
    out["days"] = len(by_day)
    rnd = random.Random(seed)
    if len(R) >= 10:
        iid = sorted(sum(rnd.choice(R) for _ in R) / len(R) for _ in range(n_boot))
        out["ci_iid"] = (iid[int(.025 * n_boot)], iid[int(.975 * n_boot)])
    if len(by_day) >= 5:
        days = list(by_day.values()); cl_ = []
        for _ in range(n_boot):
            s = [rnd.choice(days) for _ in days]
            flat = [x for d in s for x in d]
            cl_.append(sum(flat) / len(flat))
        cl_.sort()
        out["ci_day"] = (cl_[int(.025 * n_boot)], cl_[int(.975 * n_boot)])
    return out


def fmt_row(name, s):
    f = lambda x, p=2: "–" if x is None else f"{x:.{p}f}"
    ci = lambda k: f"[{f(s[k][0])}, {f(s[k][1])}]" if s.get(k) else "n too small"
    if not s.get("n"):
        return f"| {name} | 0 |" + " – |" * 10
    return (f"| {name} | {s['n']} | {f(s['win'], 1)}% | {f(s['avg_win'])} | {f(s['avg_loss'])} | {f(s['exp'], 3)} | {f(s['pf'])} | "
            f"{f(s['maxdd'], 1)} | {s['max_consec_loss']} | {ci('ci_iid')} | {ci('ci_day')} ({s['days']} days, max {s['max_concurrent']} open) |")


HEAD = ("| Group | Trades | Win % | Avg net win R | Avg net loss R | Net exp R/trade | PF | Max DD R | Max consec. losses | 95% CI (trades i.i.d.) | "
        "95% CI (UK-day clusters) |\n|---|---|---|---|---|---|---|---|---|---|---|")
