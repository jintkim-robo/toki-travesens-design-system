# No-voice stand-in for tts.py, for machines that can't reach the TTS service.
# Same outputs (durs.json + a{i}_{j}.wav): silent audio, each line held long enough to read its subtitle.
import json, subprocess

S = json.load(open('script.json', encoding='utf-8'))
T = []
for i, s in enumerate(S):
    row = []
    for j, l in enumerate(s['lines']):
        d = round(max(1.6, 0.16 * len(l.get('tts', l['sub'])) + 0.6), 2)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(d), f'a{i}_{j}.wav'], check=True)
        row.append(d)
    T.append(row)
json.dump(T, open('durs.json', 'w'))
print(T, sum(map(sum, T)))
