"""Cut whole-script narrator takes into 6 lines at the silences, score each line with earshot (AudioSet speech-synthesizer
vs male speech), keep the most human take per line, master it (HPF, light warmth, -16 LUFS) as TN1..TN6.mp3.
usage: python pickvo.py OUTDIR take1.mp3 take2.mp3 ..."""
import subprocess, sys, re, os, json
EAR = r"C:/Users/cross/studio/_tools/earshot/earshot_venv/Scripts/python.exe"
out, takes = sys.argv[1], sys.argv[2:]
os.makedirs(out, exist_ok=True); work = os.path.join(out, "work"); os.makedirs(work, exist_ok=True)

def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)

CH = [62, 45, 53, 49, 29, 26]   # characters per line: speech length is roughly proportional
def segments(f, want=6):
    import itertools
    r = subprocess.run(["ffmpeg", "-i", f, "-af", "silencedetect=n=-38dB:d=0.18", "-f", "null", "-"], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r)]; en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    T = dur(f); gaps = [(s, e) for s, e in zip(st, en) if s > .3 and e < T - .2]
    if len(gaps) < want - 1: return None, None
    speech = T - sum(e - s for s, e in gaps); tot = sum(CH); best = None
    for combo in itertools.combinations(range(len(gaps)), want - 1):
        edges = [0.0] + [(gaps[i][0] + gaps[i][1])/2 for i in combo] + [T]
        inner = [g for j, g in enumerate(gaps) if j not in combo]
        cost = 0
        for k in range(want):
            seglen = edges[k + 1] - edges[k] - sum(min(e, edges[k + 1]) - max(s, edges[k]) for s, e in inner if s < edges[k + 1] and e > edges[k])
            cost += ((seglen - speech*CH[k]/tot)/(speech*CH[k]/tot))**2
        cost -= .15*sum(gaps[i][1] - gaps[i][0] for i in combo)   # prefer the longer pauses as line breaks
        if best is None or cost < best[0]: best = (cost, edges)
    e = best[1]; return [(e[i], e[i + 1]) for i in range(want)], None

def score(f):
    r = subprocess.run([EAR, "-m", "earshot", "describe", f], capture_output=True, text=True).stdout
    line = next((l for l in r.splitlines() if l.startswith("audioset:")), "")
    syn = re.search(r"Speech synthesizer ([\d.]+)", line); male = re.search(r"Male speech, man speaking ([\d.]+)", line); nar = re.search(r"Narration, monologue ([\d.]+)", line)
    s = float(syn.group(1)) if syn else 0.0; m = float(male.group(1)) if male else 0.0; n = float(nar.group(1)) if nar else 0.0
    return s, m, n, line

ROOM = ("[0]aresample=44100,asplit=2[d][w];[w]aecho=0.8:0.5:23|37|53:0.22|0.15|0.09,lowpass=f=5000[r];[d][r]amix=inputs=2:weights=1 0.35:normalize=0,"
        "highpass=f=80,equalizer=f=180:t=q:w=1.2:g=2.5,equalizer=f=3500:t=q:w=1:g=-1.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120[v];"
        "[1]highpass=f=120,lowpass=f=6000[n];[v][n]amix=inputs=2:duration=first:normalize=0")
def room(src, dst):   # a small treated room, a mic, faint room noise: how a real voice-over is recorded
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-f", "lavfi", "-i", "anoisesrc=c=pink:a=0.0025:d=20", "-filter_complex", ROOM, dst])
res = {}
for t in takes:
    name = os.path.splitext(os.path.basename(t))[0]; segs, gaps = segments(t)
    if not segs: print(name, "could not split into 6"); continue
    res[name] = []
    for i, (a, b) in enumerate(segs):
        f = os.path.join(work, f"{name}_L{i+1}.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t, "-ss", f"{max(0, a - .05):.3f}", "-to", f"{b:.3f}", "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse", f + ".dry.wav"])
        room(f + ".dry.wav", f)
        s, m, n, line = score(f); res[name].append({"f": f, "syn": s, "male": m, "nar": n, "len": round(dur(f), 2)})
        print(f"{name} L{i+1} {dur(f):.2f}s  synth {s:.2f}  male {m:.2f}  narr {n:.2f}")
best = []
for i in range(6):
    cands = [(v[i]["syn"] - .5*v[i]["male"] - .3*v[i]["nar"], k, v[i]) for k, v in res.items() if len(v) > i]
    cands.sort(key=lambda c: c[0]); sc, k, v = cands[0]; best.append((k, v))
    dst = os.path.join(out, f"TN{i+1}.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v["f"], "-af", "afade=t=in:d=0.02,loudnorm=I=-16:TP=-1.5:LRA=9,apad=pad_dur=0.15", "-ar", "44100", "-ac", "1", "-b:a", "128k", dst])
    print(f"TN{i+1} <- {k} (synth {v['syn']:.2f}, male {v['male']:.2f}, {v['len']}s)")
json.dump({"best": [(k, v) for k, v in best], "all": res}, open(os.path.join(out, "pick.json"), "w"), indent=1)
