
"""Original orchestral boss cue. Requires Python 3 and NumPy."""
from pathlib import Path
import json
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
BPM = 144
BEAT = 60 / BPM
DURATION = 64 * BEAT
N = round(DURATION * RATE)
TAU = 2 * np.pi
rng = np.random.default_rng(71421)
mix = np.zeros((N, 2), dtype=np.float32)

def add(start, signal, pan=0.0):
    pos = round(start * RATE) % N
    signal = np.asarray(signal, dtype=np.float32)
    stereo = np.column_stack((signal * np.sqrt((1-pan)/2),
                              signal * np.sqrt((1+pan)/2)))
    first = min(len(stereo), N-pos)
    mix[pos:pos+first] += stereo[:first]
    if first < len(stereo):
        mix[:len(stereo)-first] += stereo[first:]

def timeline(length):
    return np.arange(round(length * RATE), dtype=np.float64) / RATE

def hz(note):
    return 440 * 2 ** ((note-69)/12)

def envelope(t, duration, attack, release):
    return np.minimum(1, t/attack) * np.clip((duration-t)/release, 0, 1)

def strings(at, note, duration, amp, pan, short=False):
    t = timeline(duration)
    env = envelope(t, duration, .018 if short else .11, .065 if short else .19)
    if short:
        env *= np.exp(-t*3.2)
    sound = np.zeros_like(t)
    for detune, phase in ((-.006, .2), (0, 1.3), (.005, 2.2)):
        f = hz(note) * (1+detune)
        p = TAU*f*t + .35*np.sin(TAU*(5.1+detune*20)*t+phase)
        for k in range(1, 10):
            sound += np.sin(k*p+phase*k*.17) * (1/k**1.12) * (0.7+0.3*np.cos(k*.38))
    sound *= env * (0.88+.12*np.sin(TAU*4.7*t)) * amp / 4.4
    add(at, sound, pan)

def brass(at, note, duration, amp, pan):
    t = timeline(duration)
    env = envelope(t, duration, .035, .10)
    env *= .80 + .20*np.exp(-t*5)
    p = TAU*hz(note)*t + .18*np.sin(TAU*5.2*t)
    sound = np.zeros_like(t)
    for k in range(1, 15):
        weight = (1/k**.82) * np.exp(-k/15)
        sound += weight * np.sin(k*p + .10*np.sin(TAU*2.3*t)*k)
    add(at, np.tanh(sound*.85)*env*amp, pan)

def choir(at, note, duration, amp, pan):
    t = timeline(duration)
    env = envelope(t, duration, .22, .24)
    sound = np.zeros_like(t)
    for detune in (-.0035, .0035):
        p = TAU*hz(note)*(1+detune)*t + .45*np.sin(TAU*4.3*t)
        for k in range(1, 15):
            freq = hz(note)*k
            formant = .20 + .85*np.exp(-((freq-760)/330)**2) + .5*np.exp(-((freq-1250)/450)**2)
            sound += np.sin(k*p + k*.13) * formant / k**.85
    add(at, sound*env*amp/4.5, pan)

def drum(at, kind, amp, pan=0):
    dur = {'timp': .62, 'deep': .75, 'snare': .27, 'cymbal': 1.15}[kind]
    t = timeline(dur)
    noise = rng.standard_normal(len(t))
    high = np.diff(noise, prepend=0)
    if kind in ('timp', 'deep'):
        base = 82 if kind == 'timp' else 48
        p = TAU*(base*t + 13*(1-np.exp(-t*24))/24)
        sig = (np.sin(p)+.32*np.sin(p*1.51)+.16*np.sin(p*2.17))*np.exp(-t*(8 if kind=='timp' else 6))
        sig += .13*noise*np.exp(-t*85)
    elif kind == 'snare':
        sig = (.55*high+.40*np.sin(TAU*185*t))*np.exp(-t*19)
    else:
        sig = .24*high*np.exp(-t*4.7)
    sig *= np.minimum(1, t/.002) * np.clip((dur-t)/.025, 0, 1)
    add(at, sig*amp, pan)

def chime(at, note, pan):
    t = timeline(.42)
    p = TAU*hz(note)*t
    sig = (np.sin(p) + .42*np.sin(p*2.01)*np.exp(-t*5) +
           .22*np.sin(p*3.98)*np.exp(-t*9))
    sig *= np.exp(-t*8)*np.minimum(1,t/.003)
    add(at, sig*.105, pan)

# D minor. Each eight-bar phrase shares the same playable accent grid.
chords = [
    (38, 53, 57, 62, 65), (34, 53, 58, 62, 65),
    (31, 50, 55, 58, 62), (33, 52, 57, 61, 64),
    (38, 53, 57, 62, 69), (36, 52, 55, 60, 64),
    (34, 50, 58, 62, 65), (33, 52, 57, 61, 64),
    (31, 50, 55, 58, 62), (39, 55, 58, 63, 67),
    (34, 53, 58, 62, 65), (33, 52, 57, 61, 68),
    (38, 53, 57, 62, 65), (34, 53, 58, 62, 65),
    (33, 52, 57, 61, 64), (33, 52, 57, 61, 64)
]
melodies = [
    [(0,62,1.5),(1.5,65,.5),(2,69,1),(3,67,1)],
    [(0,65,1.5),(1.5,62,.5),(2,58,1),(3,62,1)],
    [(0,67,1),(1,65,1),(2,62,1.5),(3.5,65,.5)],
    [(0,64,1),(1,61,1),(2,69,1.5),(3.5,68,.5)],
]
chart_beats = [4, 6, 7.5, 10.5, 14, 17, 20, 23.5, 26, 30]
keys = ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','ArrowRight',
        'ArrowUp','ArrowLeft','ArrowDown','ArrowUp','ArrowRight']

for bar, chord in enumerate(chords):
    start = bar*4*BEAT
    root = chord[0]
    # Low strings, brass and choir establish the harmonic weight.
    for i, note in enumerate(chord[1:]):
        strings(start, note, 4*BEAT+.10, .11, -.7+i*.45)
    for i, note in enumerate(chord[1:3]):
        choir(start, note-12, 4*BEAT+.08, .045, -.35+i*.7)
    brass(start, root+12, 2*BEAT, .13, -.22)
    brass(start+2*BEAT, root+19, 1.7*BEAT, .10, .22)
    for step in range(8):
        at = start+step*BEAT/2
        interval = [0,7,12,7,0,7,15,7][step]
        strings(at, root+12+interval, .46*BEAT, .115, -.52 if step%2 else .52, True)
        if step in (0, 4, 6):
            drum(at, 'deep', .42 if step==0 else .24)
        if step in (2, 6):
            drum(at, 'snare', .20, .25)
    if bar % 4 == 0:
        drum(start, 'cymbal', .28, -.55)
    for beat, note, length in melodies[bar % 4]:
        if bar >= 4 and bar % 4 == 2:
            note += 12 if beat == 3.5 else 0
        brass(start+beat*BEAT, note, max(.12, length*BEAT-.025), .23, .12)
        strings(start+beat*BEAT, note, max(.12, length*BEAT-.025), .055, -.3)

for phrase in range(2):
    for i, beat in enumerate(chart_beats):
        at = (phrase*32+beat)*BEAT
        chord = chords[min(15, int((phrase*32+beat)//4))]
        chime(at, [74,77,81,76,74,77,79,72,76,73][i], .18 if i%2 else -.18)
        drum(at, 'timp', .19, -.15)
        brass(at, chord[1]+12, .19, .055, .25)

# Stereo early reflections. Circular delays keep the loop boundary continuous.
dry = mix.copy()
for delay, gain in ((.029,.16),(.047,.13),(.071,.12),(.103,.10),(.149,.08),
                    (.211,.07),(.283,.055),(.367,.04),(.479,.028),(.613,.018)):
    shift = round(delay*RATE)
    mix[:,0] += gain * np.roll(dry[:,1], shift)
    mix[:,1] += gain * np.roll(dry[:,0], shift)
peak = float(np.max(np.abs(mix)))
mix *= .89 / max(peak, 1e-9)
out = ROOT/'assets/audio/boss-orchestral.wav'
with wave.open(str(out), 'wb') as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(RATE)
    f.writeframes(np.rint(mix*32767).astype('<i2').tobytes())
score = {'bpm': BPM, 'phraseBeats': 32, 'durationSeconds': DURATION,
         'noteBeats': chart_beats, 'keys': keys}
(ROOT/'assets/audio/boss-score.json').write_text(json.dumps(score, indent=2)+'\n', encoding='utf-8')
print('Rendered', out, 'seconds', DURATION, 'peak', float(np.abs(mix).max()),
      'RMS', float(np.sqrt(np.mean(mix**2))))
