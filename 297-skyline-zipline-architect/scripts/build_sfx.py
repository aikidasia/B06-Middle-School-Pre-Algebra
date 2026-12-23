import os
import wave
import numpy as np

OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 44100


def save_wav(filename, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples) / SR:.2f}s)")


def make_cable_cut():
    # Metallic shears snip + crisp steel cable twang
    dur = 0.35
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(1)
    snip = rng.normal(0, 1, len(t)) * np.exp(-t * 55.0) * 0.5
    ring = (
        np.sin(2 * np.pi * 1480 * t) * np.exp(-t * 14.0) * 0.35
        + np.sin(2 * np.pi * 2220 * t) * np.exp(-t * 22.0) * 0.25
        + np.sin(2 * np.pi * 740 * t) * np.exp(-t * 10.0) * 0.20
    )
    save_wav("cable_cut.wav", (snip + ring) * 0.8)


def make_anchor_snap():
    # Violent steel cable snap + recoil thud + electric crackle
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(2)
    # Sharp whip snap
    freq_sweep = 950 * np.exp(-t * 12.0) + 90
    phase = 2 * np.pi * np.cumsum(freq_sweep) / SR
    whip = np.sin(phase) * np.exp(-t * 8.0) * 0.6
    # Low recoil thud
    thud = np.sin(2 * np.pi * (110 * np.exp(-t * 14.0) + 38) * t) * np.exp(-t * 9.0) * 0.55
    # Spark crackle burst
    crackle = rng.normal(0, 1, len(t)) * (np.sin(2 * np.pi * 45 * t) > 0.3) * np.exp(-t * 6.0) * 0.35
    save_wav("anchor_snap.wav", (whip + thud + crackle) * 0.85)


def make_slack_fail():
    # Heavy steel droop rattle + descending warning tone
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    tone1 = np.sin(2 * np.pi * 310 * t) * (t < 0.22) * np.exp(-t * 6.0) * 0.45
    t2 = np.maximum(0.0, t - 0.18)
    tone2 = np.sin(2 * np.pi * 220 * t2) * (t >= 0.18) * np.exp(-t2 * 7.0) * 0.5
    rng = np.random.default_rng(3)
    clatter = rng.normal(0, 1, len(t)) * np.exp(-t * 18.0) * 0.25
    save_wav("slack_fail.wav", (tone1 + tone2 + clatter) * 0.8)


def make_taut_lock():
    # Mechanical ratchet lock + clean crystalline chord
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    clank = np.sin(2 * np.pi * 520 * t) * np.exp(-t * 35.0) * 0.4
    chord = (
        np.sin(2 * np.pi * 523.25 * t) * 0.32
        + np.sin(2 * np.pi * 659.25 * t) * 0.26
        + np.sin(2 * np.pi * 783.99 * t) * 0.24
        + np.sin(2 * np.pi * 1046.5 * t) * 0.18
    ) * np.exp(-t * 5.2) * (1.0 - np.exp(-t * 90.0))
    save_wav("taut_lock.wav", (clank + chord) * 0.85)


def make_spark_zip():
    # Bright ascending electric energy spark zipping along a taut steel cable
    dur = 0.85
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = 420 + 1850 * (t / dur) ** 1.35
    phase = 2 * np.pi * np.cumsum(f) / SR
    carrier = np.sin(phase) * 0.42 + np.sin(phase * 2.0) * 0.18
    shimmer = np.sin(2 * np.pi * 28 * t) * 0.25 + 0.75
    env = np.sin(np.pi * (t / dur)) ** 0.65
    rng = np.random.default_rng(4)
    sizzle = rng.normal(0, 1, len(t)) * 0.12 * env
    save_wav("spark_zip.wav", (carrier * shimmer * env + sizzle) * 0.85)


def make_arc_zap():
    # High-voltage electrical arc zap when routing through power line
    dur = 0.50
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(5)
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.3 * np.sin(2 * np.pi * 360 * t)) * 0.35
    crack = rng.normal(0, 1, len(t)) * 0.45
    env = np.exp(-t * 5.5) * (0.65 + 0.35 * np.sin(2 * np.pi * 38 * t))
    save_wav("arc_zap.wav", (buzz + crack) * env * 0.85)


def make_ui_click():
    # Crisp blueprint tick
    dur = 0.08
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    tick = (np.sin(2 * np.pi * 1180 * t) * 0.5 + np.sin(2 * np.pi * 1760 * t) * 0.25) * np.exp(-t * 55.0)
    save_wav("ui_click.wav", tick * 0.75)


def make_district_clear():
    # Triumphant bright architectural arpeggio fanfare
    dur = 1.25
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    notes = [(0.0, 523.25), (0.12, 659.25), (0.24, 783.99), (0.36, 1046.50), (0.50, 1318.51)]
    sig = np.zeros_like(t)
    for start, freq in notes:
        mask = t >= start
        dt = np.maximum(0.0, t - start)
        env = np.exp(-dt * 3.8) * (1.0 - np.exp(-dt * 120.0))
        sig += mask * (np.sin(2 * np.pi * freq * dt) * 0.35 + np.sin(2 * np.pi * freq * 2 * dt) * 0.12) * env
    save_wav("district_clear.wav", sig * 0.8)


if __name__ == "__main__":
    make_cable_cut()
    make_anchor_snap()
    make_slack_fail()
    make_taut_lock()
    make_spark_zip()
    make_arc_zap()
    make_ui_click()
    make_district_clear()
    print("All SFX generated.")
