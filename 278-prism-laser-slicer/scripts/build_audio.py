import os
import wave
import numpy as np

SR = 44100
OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)

def save_wav(filename, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples)/SR:.2f}s)")

def env_ad(n, attack_s, decay_s):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack_s, 1e-4), 0.0, 1.0)
    d = np.exp(-np.maximum(t - attack_s, 0.0) / max(decay_s, 1e-4))
    return a * d

# 1. laser_slice.wav: crisp energetic sweep + crystalline shimmer
def make_laser_slice():
    dur = 0.65
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Sweeping laser carrier
    freq = 280.0 + 1850.0 * np.exp(-t * 4.8) + 420.0 * np.sin(2 * np.pi * 18 * t) * np.exp(-t * 5)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    laser = 0.45 * np.sin(phase) + 0.22 * np.sin(2 * phase)
    # Filtered white noise crackle
    rng = np.random.default_rng(42)
    noise = rng.standard_normal(n)
    # Simple moving-average bandpass feel
    noise = np.convolve(noise, np.array([0.25, 0.5, 0.25]), mode="same")
    burst = noise * 0.25 * np.exp(-t * 9.0)
    # Glass harmonic ping at slice moment
    ping = (
        0.28 * np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 5.2)
        + 0.20 * np.sin(2 * np.pi * 1975.5 * t) * np.exp(-t * 6.0)
        + 0.14 * np.sin(2 * np.pi * 2637.0 * t) * np.exp(-t * 7.5)
    )
    sig = (laser * env_ad(n, 0.015, 0.22) + burst + ping) * 0.78
    save_wav("laser_slice.wav", sig)

# 2. crystal_open.wav: shimmering crystalline chord as halves part
def make_crystal_open():
    dur = 0.75
    n = int(SR * dur)
    t = np.arange(n) / SR
    freqs = [523.25, 659.25, 783.99, 1046.5, 1567.98]
    sig = np.zeros(n)
    for idx, f in enumerate(freqs):
        delay = idx * 0.032
        mask = t >= delay
        tt = np.maximum(t - delay, 0.0)
        sig += mask * (0.18 * np.sin(2 * np.pi * f * tt) + 0.06 * np.sin(2 * np.pi * f * 2.0 * tt)) * np.exp(-tt * 4.2)
    save_wav("crystal_open.wav", sig * 0.8)

# 3. predict_select.wav: crisp glassy UI tap
def make_predict_select():
    dur = 0.14
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = (0.45 * np.sin(2 * np.pi * 920 * t) + 0.25 * np.sin(2 * np.pi * 1380 * t)) * env_ad(n, 0.004, 0.038)
    save_wav("predict_select.wav", sig)

# 4. preset_snap.wav: sleek optical servo snap
def make_preset_snap():
    dur = 0.18
    n = int(SR * dur)
    t = np.arange(n) / SR
    freq = 360.0 + 480.0 * (1.0 - np.exp(-t * 28.0))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (0.4 * np.sin(phase) + 0.2 * np.sin(2 * phase)) * env_ad(n, 0.005, 0.05)
    save_wav("preset_snap.wav", sig)

# 5. align_lock.wav: harmonic crystal resonance lock chime
def make_align_lock():
    dur = 0.38
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = (
        0.35 * np.sin(2 * np.pi * 880.0 * t)
        + 0.28 * np.sin(2 * np.pi * 1320.0 * t)
        + 0.18 * np.sin(2 * np.pi * 1760.0 * t)
    ) * env_ad(n, 0.008, 0.13)
    save_wav("align_lock.wav", sig)

# 6. success_chime.wav: bright triumphant crystal arpeggio
def make_success_chime():
    dur = 0.72
    n = int(SR * dur)
    t = np.arange(n) / SR
    notes = [587.33, 739.99, 880.0, 1174.66]  # D major 7th sparkle
    sig = np.zeros(n)
    for i, f in enumerate(notes):
        start = i * 0.075
        mask = t >= start
        tt = np.maximum(t - start, 0.0)
        sig += mask * (0.28 * np.sin(2 * np.pi * f * tt) + 0.10 * np.sin(2 * np.pi * f * 2 * tt)) * np.exp(-tt * 4.5)
    save_wav("success_chime.wav", sig * 0.85)

# 7. miss_buzz.wav: soft muted crystalline thud
def make_miss_buzz():
    dur = 0.36
    n = int(SR * dur)
    t = np.arange(n) / SR
    freq = 210.0 * np.exp(-t * 2.2) + 85.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (0.45 * np.sin(phase) + 0.18 * np.sin(1.48 * phase)) * env_ad(n, 0.008, 0.12)
    save_wav("miss_buzz.wav", sig)

# 8. timer_tick.wav: crisp studio clock tick
def make_timer_tick():
    dur = 0.09
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = 0.5 * np.sin(2 * np.pi * 1480 * t) * env_ad(n, 0.002, 0.018)
    save_wav("timer_tick.wav", sig)

if __name__ == "__main__":
    make_laser_slice()
    make_crystal_open()
    make_predict_select()
    make_preset_snap()
    make_align_lock()
    make_success_chime()
    make_miss_buzz()
    make_timer_tick()
