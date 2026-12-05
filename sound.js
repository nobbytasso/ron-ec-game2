/*
 * 音のエンジン（BGMと効果音）。index.html が読み込む
 *
 * ・内蔵の BGM と効果音は Web Audio API で合成する（音声ファイルは不要）。シナリオから音声ファイルのパスを指定して BGM にすることもできる
 * ・window.Sound として公開する：config({ master, bgm, se }) / bgm(名前かパス) / se(名前, 引数) / toggleMute() / setMuted(true|false) / unlock()
 * ・ブラウザの自動再生制限のため、最初のクリックやキー操作までは音が出ない（その操作で自動的に unlock する）
 * ・曲データは下の SONGS。メロディは「音名:長さ」（長さは16分音符の数。1小節で合計16）、コードはコード名、ドラムは x / X / .
 * ・曲ごとに使える項目（なくてもよい）：
 *     compInst  伴奏の楽器 "epiano"（エレピ・既定）/ "pad"（ストリングス）
 *     loopFrom  この小節より前はイントロとして1回だけ鳴らし、そのあとはこの小節からくり返す
 *     arp       アルペジオ { oct: 足す半音, pattern: "012…" }。数字はコードの何番目の音か、"." は休み（16分音符ごと）
 *     introDrums イントロ中のドラム / fills { 小節: ドラム } その小節だけのドラム（フィル）/ crash [小節…] 頭でシンバル
 */
window.Sound = (() => {
  "use strict";

  // ---------------------------------------------------------------- song data
  const SONGS = {
    // talk scenes: sweet bossa-nova lounge in F major, AABA 32 bars, vibes lead with lots of space
    lounge: {
      bpm: 104,
      lead: "vibes",
      bassTone: 900,
      compLen: 4,
      chords: [
        "Fmaj7", "D7", "Gm7", "C7", "Am7", "D7", "Gm7", "C7",        // A
        "Fmaj7", "D7", "Gm7", "C7", "Gm7", "C7", "F6", "F7",         // A'
        "Bbmaj7", "C7", "Am7", "Dm7", "Gm7", "Am7", "Bbmaj7", "C7",  // B (bridge)
        "Fmaj7", "D7", "Gm7", "C7", "Am7", "D7", "Gm7", "C7"         // A''
      ],
      melody: [
        // A
        "r:2 c5:2 f5:2 a5:6 g5:2 r:2",
        "f#5:6 e5:2 d5:4 r:4",
        "r:2 d5:2 f5:2 bb5:6 a5:2 r:2",
        "g5:6 e5:2 c5:4 r:4",
        "r:2 e5:2 g5:2 c6:6 b5:2 r:2",
        "a5:6 f#5:2 d5:4 r:4",
        "r:2 f5:2 a5:2 g5:6 f5:2 r:2",
        "e5:6 c5:2 d5:4 r:4",
        // A'
        "r:2 c5:2 f5:2 a5:6 g5:2 r:2",
        "f#5:6 e5:2 d5:4 r:4",
        "r:2 d5:2 f5:2 bb5:6 a5:2 r:2",
        "g5:6 e5:2 c5:4 r:4",
        "r:2 bb4:2 d5:2 g5:6 f5:2 r:2",
        "e5:6 d5:2 c5:4 r:4",
        "f5:8 r:2 a4:2 c5:2 e5:2",
        "eb5:6 d5:2 c5:4 r:4",
        // B (bridge)
        "d5:4 f5:4 a5:6 r:2",
        "bb5:4 a5:4 g5:6 r:2",
        "e5:4 g5:4 b5:6 r:2",
        "c6:6 a5:2 f5:4 r:4",
        "r:2 f5:2 g5:2 a5:2 bb5:6 r:2",
        "r:2 g5:2 a5:2 b5:2 c6:6 r:2",
        "a5:6 f5:2 d5:4 r:4",
        "c5:6 d5:2 e5:4 r:4",
        // A''
        "r:2 c5:2 f5:2 a5:6 g5:2 r:2",
        "f#5:6 e5:2 d5:4 r:4",
        "r:2 d5:2 f5:2 bb5:6 a5:2 r:2",
        "g5:6 e5:2 c5:4 r:4",
        "r:2 c6:2 b5:2 a5:2 g5:6 r:2",
        "f#5:6 e5:2 d5:4 r:4",
        "r:2 f5:2 a5:2 g5:6 f5:2 r:2",
        "e5:6 d5:2 c5:2 r:2 a4:2 bb4:2"
      ],
      comp: [[0, 6, 10], [2, 8, 12]],
      bass: [[0, 0, 6], [6, 7, 2], [8, 7, 6], [14, 0, 2]],
      drums: {
        kick: "x.....x.x.....x.",
        rim:  "x.....x.....x.......x.....x.....",
        hat:  "x.x.x.x.x.x.x.x."
      }
    },

    // mahjong scene: driving 90s J-fusion in E minor, A-B-C 24 bars, sax lead over octave bass and backbeat
    match: {
      bpm: 132,
      lead: "sax",
      bassTone: 1600,
      compLen: 1.5,
      chords: [
        "Em7", "Cmaj7", "Am7", "B7", "Em7", "Cmaj7", "F#m7b5", "B7",   // A (minor hook)
        "Cmaj7", "D7", "Bm7", "Em7", "Am7", "D7", "G6", "G7",          // B (bright, G major)
        "Cmaj7", "B7", "Em7", "G7", "Cmaj7", "Am7", "F#m7b5", "B7"     // C (long tones, turnaround)
      ],
      melody: [
        // A
        "e5:2 f#5:2 g5:3 b5:3 a5:2 g5:3 r:1",
        "e5:2 f#5:2 g5:3 b5:3 c6:2 b5:2 r:2",
        "a5:2 g5:2 e5:3 c5:3 d5:2 e5:3 r:1",
        "d#5:2 d#5:2 f#5:3 a5:3 f#5:2 d#5:2 r:2",
        "e5:2 f#5:2 g5:3 b5:3 a5:2 f#5:3 r:1",
        "g5:2 b5:2 d6:3 c6:3 b5:2 g5:2 r:2",
        "a5:2 g5:2 f#5:3 e5:3 c5:2 e5:2 r:2",
        "d#5:3 f#5:3 a5:2 c6:2 b5:4 r:2",
        // B
        "b5:2 r:1 b5:1 c6:2 b5:2 g5:4 e5:2 r:2",
        "a5:2 r:1 a5:1 c6:2 a5:2 f#5:4 d5:2 r:2",
        "f#5:2 r:1 f#5:1 a5:2 f#5:2 d5:4 b4:2 r:2",
        "e5:3 g5:3 b5:2 d6:4 r:4",
        "c6:2 r:1 c6:1 d6:2 c6:2 a5:4 e5:2 r:2",
        "f#5:2 r:1 f#5:1 a5:2 c6:2 b5:4 a5:2 r:2",
        "b5:6 a5:2 g5:6 r:2",
        "r:2 d5:2 f5:2 g5:2 b5:3 a5:3 f5:2",
        // C
        "e5:6 g5:2 b5:6 r:2",
        "a5:6 f#5:2 d#5:6 r:2",
        "e5:6 g5:2 b5:6 r:2",
        "d6:4 b5:2 g5:2 a5:4 f5:2 r:2",
        "e5:6 g5:2 c6:4 b5:2 r:2",
        "c6:3 b5:3 a5:2 g5:4 e5:2 r:2",
        "a5:2 c6:2 a5:2 f#5:2 e5:2 f#5:2 a5:2 c6:2",
        "b5:3 c6:3 b5:2 a5:2 f#5:2 r:2 d#5:2"
      ],
      comp: [[0, 3, 6, 11], [2, 6, 10, 14]],
      bass: [[0, 0, 2], [3, 0, 1], [4, 12, 1], [6, 0, 2], [8, 0, 2], [10, 12, 1], [11, 0, 1], [14, 12, 2]],
      drums: {
        kick:  "X..x....x.x.....X..x....x.x...x.",
        snare: "....X.......X.......X.......X.x.",
        hat:   "XxxxXxxxXxxxXxxxXxxxXxxxXxxxXx..",
        open:  "..............................X."
      }
    },

    // mahjong board (07_ss2): fast JRPG-style battle theme in D minor (original). 2-bar intro, then A-B-C 20 bars loop
    // brass lead, 3-against-4 square arpeggio, string pad, galloping bass, crash at each section
    battle: {
      bpm: 168,
      lead: "brass",
      bassTone: 1800,
      compInst: "pad",
      compLen: 16,
      loopFrom: 2,
      chords: [
        "Bb", "A7",                                                    // intro (once)
        "Dm", "Bb", "Gm", "A7", "Dm", "F", "Gm", "A7",                 // A (heroic minor)
        "Bb", "C", "Am", "Dm", "Gm", "C", "F", "A7",                   // B (long tones, lifts to F major)
        "Bb", "C", "Gm", "A7"                                          // C (3-3-2 hits, run back to A)
      ],
      melody: [
        // intro
        "bb4:3 bb4:3 bb4:2 d5:3 d5:3 f5:2",
        "e5:3 e5:3 e5:2 g5:2 a5:2 c#6:2 e6:2",
        // A
        "d5:4 a5:6 g5:2 f5:2 e5:2",
        "f5:4 d5:4 bb4:4 c5:2 d5:2",
        "g5:4 bb5:6 a5:2 g5:2 f5:2",
        "e5:6 c#5:2 a4:4 r:2 a4:1 c#5:1",
        "d5:4 a5:6 g5:2 f5:2 a5:2",
        "c6:4 a5:4 f5:4 a5:2 c6:2",
        "d6:6 c6:2 bb5:4 a5:2 g5:2",
        "a5:8 e5:4 c#5:2 e5:2",
        // B
        "f5:6 d5:2 bb5:8",
        "g5:6 e5:2 c6:8",
        "c6:4 b5:2 a5:2 e5:4 c5:2 e5:2",
        "f5:6 e5:2 d5:4 a4:4",
        "bb5:6 a5:2 g5:4 d5:4",
        "e5:4 g5:4 c6:4 bb5:2 a5:2",
        "a5:6 g5:2 f5:4 c5:2 f5:2",
        "e5:4 g5:4 a5:4 c#6:4",
        // C
        "d6:3 d6:3 d6:2 c6:3 bb5:3 a5:2",
        "e6:3 e6:3 e6:2 d6:3 c6:3 bb5:2",
        "bb5:3 a5:3 g5:2 a5:3 bb5:3 c6:2",
        "a5:2 g5:2 f5:2 e5:2 c#5:2 e5:2 a4:2 c#5:2"
      ],
      comp: [[0]],
      arp: { oct: 12, pattern: "0120120120120120" },
      bass: [[0, 0, 1], [1, 0, 1], [2, 12, 2], [4, 0, 1], [5, 0, 1], [6, 12, 2],
             [8, 0, 1], [9, 0, 1], [10, 12, 2], [12, 0, 1], [13, 0, 1], [14, 7, 2]],
      introDrums: {
        kick:  "X..X..X.X..X..X.X...............",
        snare: "....................x.x.xxxXXXXX"
      },
      drums: {
        kick:  "X.....x.X.......X.....x.X.....x.",
        snare: "....X.......X.......X.......X...",
        hat:   "x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X."
      },
      fills: {
        9:  { kick: "X.....x.X.......", snare: "....X.......xxXX", hat: "x.X.x.X.x.X....." },
        17: { kick: "X.....x.X.......", snare: "....X.......xxXX", hat: "x.X.x.X.x.X....." },
        21: { kick: "X.....x.X...X...", snare: "....X...xxxxXXXX", hat: "x.X.x.X........." }
      },
      crash: [0, 2, 10, 18]
    }
  };

  // ---------------------------------------------------------------- notation
  const PITCH = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const CHORDS = {
    maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "7": [0, 4, 7, 10], m7b5: [0, 3, 6, 10],
    "6": [0, 4, 7, 9], m: [0, 3, 7], "": [0, 4, 7]
  };
  const BGM_FILE = /\.(mp3|ogg|m4a|aac|wav|flac)(\?|$)/i;
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  function accidental(a) { return a === "#" ? 1 : a === "b" ? -1 : 0; }

  function parseNote(name) {               // "c#5" -> MIDI number, or -1
    const m = /^([a-g])([#b]?)(\d)$/.exec(name);
    if (!m) return -1;
    return 12 * (+m[3] + 1) + PITCH[m[1]] + accidental(m[2]);
  }

  function parseChord(name) {              // "Am7" -> { root: pitch class, tones: [semitones] }
    const m = /^([A-G][#b]?)(.*)$/.exec(name);
    if (!m) { console.warn("コード名が読めません:", name); return { root: 0, tones: CHORDS[""] }; }
    const root = (PITCH[m[1][0].toLowerCase()] + accidental(m[1][1]) + 12) % 12;
    const tones = CHORDS[m[2]];
    if (!tones) console.warn("コードの種類が読めません（長三和音にします）:", name);
    return { root, tones: tones || CHORDS[""] };
  }

  // parse every song once: melody by bar and step, chord voicings, step length
  function compile(name, song) {
    const bars = song.melody.map((line, b) => {
      const at = {};
      let pos = 0;
      for (const tok of line.trim().split(/\s+/)) {
        const [n, l] = tok.split(":");
        const len = parseInt(l, 10);
        if (n !== "r") {
          const midi = parseNote(n);
          if (midi < 0) console.warn("音名が読めません:", name, "小節", b + 1, tok);
          else at[pos] = { midi, len };
        }
        pos += len;
      }
      if (pos !== 16) console.warn("メロディの長さの合計が16ではありません:", name, "小節", b + 1, pos);
      return at;
    });
    const chords = song.chords.map((c) => {
      const ch = parseChord(c);
      // each tone at the lowest pitch from MIDI 55 up
      // four-note chords leave out the root (it clashes with the 7th, and the bass plays it)
      const tones = ch.tones.length === 4 ? ch.tones.slice(1) : ch.tones;
      const voicing = tones.map((iv) => 55 + ((((ch.root + iv) % 12) - 7) % 12 + 12) % 12);
      return { root: ch.root, voicing };
    });
    return { song, bars, chords, dt: 60 / song.bpm / 4 };
  }

  const songs = {};
  Object.keys(SONGS).forEach((k) => { songs[k] = compile(k, SONGS[k]); });

  // ---------------------------------------------------------------- state
  const vol = { master: 0.8, bgm: 0.55, se: 0.7 };
  let ctx = null, master = null, bgmBus = null, seBus = null, reverb = null, noiseBuf = null;
  let unlocked = false, muted = false;
  let want = null;                         // the song we want to hear now
  let current = null;                      // the song actually playing
  let track = null;                        // sequencer state of the built-in song
  let audio = null;                        // <audio> of the file BGM

  // ---------------------------------------------------------------- audio graph helpers
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }

  function osc(type, freq, start, stop) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    o.start(start); o.stop(stop);
    return o;
  }

  function filter(type, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    return f;
  }

  function noise(t, len) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.start(t, Math.random() * 0.5); s.stop(t + len);
    return s;
  }

  // 0 -> peak (linear) -> 0.0001 (exponential)
  function pluck(p, t, peak, attack, end) {
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + attack);
    p.exponentialRampToValueAtTime(0.0001, end);
  }

  // level -> 0.0001 (exponential)
  function decay(p, t, level, len) {
    p.setValueAtTime(level, t);
    p.exponentialRampToValueAtTime(0.0001, t + len);
  }

  // node -> track.out, and optionally -> track.send (reverb) at the given level
  function route(tr, node, send) {
    node.connect(tr.out);
    if (send) { const g = gain(send); node.connect(g); g.connect(tr.send); }
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }

    master = gain(muted ? 0 : vol.master);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 6;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ctx.destination);

    bgmBus = gain(vol.bgm); bgmBus.connect(master);
    seBus = gain(vol.se); seBus.connect(master);

    // reverb with a hand-made impulse response (2 ch, 1.8 s)
    const len = Math.floor(ctx.sampleRate * 1.8);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    reverb = ctx.createConvolver(); reverb.buffer = ir;
    const rg = gain(0.9);
    reverb.connect(rg); rg.connect(bgmBus);

    // shared white noise (1 s)
    const rate = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, rate, rate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;
  }

  // ---------------------------------------------------------------- instruments: (track, time, ...)
  function epiano(tr, t, midi, dur) {
    const f = hz(midi), vel = 0.08, end = t + dur + 0.3;
    const car = osc("sine", f, t, end), mod = osc("sine", f, t, end);
    const depth = gain(0);
    depth.gain.setValueAtTime(f * 1.6, t);
    depth.gain.exponentialRampToValueAtTime(f * 0.1, t + 0.5);
    mod.connect(depth); depth.connect(car.frequency);
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(vel * 0.4, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    car.connect(g);
    route(tr, g, 0.5);
  }

  function bass(tr, t, midi, dur) {
    const f = hz(midi), hold = t + dur * 0.9, end = hold + 0.05;
    const saw = osc("sawtooth", f, t, end + 0.01), sub = osc("sine", f, t, end + 0.01);
    const sawG = gain(0.5);
    const lp = filter("lowpass", tr.song.bassTone, 4);
    lp.frequency.setValueAtTime(tr.song.bassTone, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.18);
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.17, t + 0.004);
    g.gain.setValueAtTime(0.17, hold);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    saw.connect(sawG); sawG.connect(lp); sub.connect(lp);
    lp.connect(g); g.connect(tr.out);
  }

  function vibes(tr, t, midi, dur) {
    const f = hz(midi), end = t + Math.max(dur, 0.3) + 0.9;
    const a = osc("sine", f, t, end), b = osc("sine", f * 4, t, end);
    const bg = gain(0.25);
    decay(bg.gain, t, 0.25, 0.15);         // the upper partial dies quickly
    const env = gain(0);
    pluck(env.gain, t, 0.22, 0.003, end);
    const trem = gain(1), lfo = osc("sine", 5.5, t, end), depth = gain(0.2);
    lfo.connect(depth); depth.connect(trem.gain);
    a.connect(env); b.connect(bg); bg.connect(env); env.connect(trem);
    route(tr, trem, 0.8);
  }

  function sax(tr, t, midi, dur) {
    const f = hz(midi), gate = dur * 0.92, end = t + gate + 0.06;
    const saw = osc("sawtooth", f, t, end + 0.01), sq = osc("square", f, t, end + 0.01);
    sq.detune.value = 7;
    const sqG = gain(0.4);
    const lp = filter("lowpass", 700, 2);
    lp.frequency.setValueAtTime(700, t);
    lp.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
    const lfo = osc("sine", 5.5, t, end + 0.01), depth = gain(0);
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + 0.15);
    depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.35);
    lfo.connect(depth); depth.connect(saw.frequency); depth.connect(sq.frequency);
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.02);
    g.gain.setValueAtTime(0.14, t + gate);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    saw.connect(lp); sq.connect(sqG); sqG.connect(lp);
    lp.connect(g);
    route(tr, g, 0.6);
  }

  // brass section: three detuned saws, the filter opens at each note, vibrato on long notes
  function brass(tr, t, midi, dur) {
    const f = hz(midi), gate = Math.max(dur * 0.9, 0.06), end = t + gate + 0.08;
    const lp = filter("lowpass", 500, 1.5);
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.exponentialRampToValueAtTime(3400, t + 0.05);
    lp.frequency.exponentialRampToValueAtTime(1900, t + 0.3);
    const lfo = osc("sine", 6, t, end + 0.01), depth = gain(0);
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + 0.25);
    depth.gain.linearRampToValueAtTime(f * 0.007, t + 0.5);
    lfo.connect(depth);
    [-9, 0, 9].forEach((cents) => {
      const o = osc("sawtooth", f, t, end + 0.01);
      o.detune.value = cents;
      depth.connect(o.frequency); o.connect(lp);
    });
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.02);
    g.gain.linearRampToValueAtTime(0.06, t + gate);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    lp.connect(g);
    route(tr, g, 0.5);
  }

  const LEADS = { vibes, sax, brass };

  // string pad: two detuned saws through a soft filter, slow attack
  function pad(tr, t, midi, dur) {
    const f = hz(midi), end = t + dur + 0.25;
    const lp = filter("lowpass", 1400, 0.7), g = gain(0);
    [-12, 12].forEach((cents) => {
      const o = osc("sawtooth", f, t, end + 0.01);
      o.detune.value = cents; o.connect(lp);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.02, t + 0.12);
    g.gain.setValueAtTime(0.02, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    lp.connect(g);
    route(tr, g, 0.7);
  }

  const COMPS = { epiano, pad };

  // arpeggio: short square plucks
  function arp(tr, t, midi) {
    const end = t + 0.16, lp = filter("lowpass", 3200, 1), g = gain(0);
    pluck(g.gain, t, 0.045, 0.003, end);
    osc("square", hz(midi), t, end + 0.01).connect(lp); lp.connect(g);
    route(tr, g, 0.35);
  }

  // noise burst through a filter into dest
  function noiseHit(dest, t, type, freq, q, level, len) {
    const f = filter(type, freq, q), g = gain(0);
    decay(g.gain, t, level, len);
    noise(t, len + 0.02).connect(f); f.connect(g); g.connect(dest);
  }

  function toneHit(dest, t, type, freq, level, len) {
    const g = gain(0);
    decay(g.gain, t, level, len);
    osc(type, freq, t, t + len + 0.02).connect(g); g.connect(dest);
  }

  const DRUMS = {
    kick(tr, t, v) {
      const o = osc("sine", 150, t, t + 0.25), g = gain(0);
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
      decay(g.gain, t, 0.42 * v, 0.22);
      o.connect(g); g.connect(tr.out);
    },
    snare(tr, t, v) {
      const mix = gain(1);
      noiseHit(mix, t, "bandpass", 1800, 0.8, 0.3 * v, 0.16);
      toneHit(mix, t, "triangle", 190, 0.2 * v, 0.08);
      route(tr, mix, 0.5);
    },
    rim(tr, t, v) {
      const mix = gain(1);
      noiseHit(mix, t, "bandpass", 2500, 3, 0.22 * v, 0.035);
      toneHit(mix, t, "triangle", 1700, 0.15 * v, 0.02);
      route(tr, mix, 0.5);
    },
    hat(tr, t, v) { noiseHit(tr.out, t, "highpass", 8000, null, 0.07 * v, 0.035); },
    open(tr, t, v) { noiseHit(tr.out, t, "highpass", 8000, null, 0.07 * v, 0.22); },
    crash(tr, t, v) {
      const src = ctx.createBufferSource();          // looped noise: longer than the 1 s buffer
      src.buffer = noiseBuf; src.loop = true; src.start(t); src.stop(t + 1.5);
      const hp = filter("highpass", 4500), g = gain(0);
      decay(g.gain, t, 0.11 * v, 1.4);
      src.connect(hp); hp.connect(g);
      route(tr, g, 0.4);
    }
  };

  // ---------------------------------------------------------------- sequencer
  function playStep(tr) {
    const P = tr.P, song = P.song, dt = P.dt, t = tr.time;
    // position in the song: bars before loopFrom are an intro played once, then the rest loops
    const total = P.chords.length * 16, loopAt = (song.loopFrom || 0) * 16;
    const pos = tr.step < total ? tr.step : loopAt + (tr.step - loopAt) % (total - loopAt);
    const bar = Math.floor(pos / 16), s = pos % 16, intro = pos < loopAt;
    const chord = P.chords[bar];

    const fill = song.fills && song.fills[bar];
    const kit = fill || (intro && song.introDrums) || song.drums;
    const ds = fill ? s : intro ? pos : pos - loopAt;
    for (const name of Object.keys(kit)) {
      const pat = kit[name], ch = pat[ds % pat.length];
      if (DRUMS[name] && (ch === "x" || ch === "X")) DRUMS[name](tr, t, ch === "X" ? 1.0 : 0.7);
    }
    if (s === 0 && song.crash && song.crash.includes(bar)) DRUMS.crash(tr, t, 1);
    for (const [st, iv, len] of song.bass) {
      if (st === s) bass(tr, t, 36 + chord.root + iv, len * dt);
    }
    if (song.comp[bar % song.comp.length].includes(s)) {
      const inst = COMPS[song.compInst] || epiano;
      chord.voicing.forEach((m) => inst(tr, t, m, song.compLen * dt));
    }
    if (song.arp) {
      const ch = song.arp.pattern[s % song.arp.pattern.length];
      if (/\d/.test(ch)) arp(tr, t, chord.voicing[+ch % chord.voicing.length] + (song.arp.oct || 0));
    }
    const note = P.bars[bar % P.bars.length][s];
    if (note) LEADS[song.lead](tr, t, note.midi, note.len * dt);
  }

  function pump(tr) {
    const now = ctx.currentTime;
    if (tr.time < now) tr.time = now + 0.05;   // fell behind: do not schedule notes in the past
    while (tr.time < now + 0.5) {
      playStep(tr);
      tr.step++; tr.time += tr.P.dt;
    }
  }

  function startSong(name) {
    const tr = { P: songs[name], song: SONGS[name], out: gain(1), send: gain(1), time: ctx.currentTime + 0.1, step: 0, timer: 0 };
    tr.out.connect(bgmBus); tr.send.connect(reverb);
    pump(tr);
    tr.timer = setInterval(() => pump(tr), 60);
    track = tr;
  }

  function stopSong(tr, fade) {
    clearInterval(tr.timer);
    const now = ctx.currentTime;
    [tr.out, tr.send].forEach((g) => {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0, now + fade);
    });
    setTimeout(() => { tr.out.disconnect(); tr.send.disconnect(); }, (fade + 2) * 1000);
  }

  // ---------------------------------------------------------------- file BGM (plain <audio>, not routed through Web Audio)
  const audioVolume = () => (muted ? 0 : vol.master * vol.bgm);

  function startFile(src) {
    const a = new Audio(src);
    a.loop = true; a.volume = audioVolume(); a.muted = muted;
    a.addEventListener("error", () => {
      console.warn("BGMを読み込めません:", src);
      if (audio === a) { audio = null; current = null; }
    });
    a.play().catch(() => {});
    audio = a;
  }

  function fadeOutFile(a) {
    const step = a.volume / 16;            // 16 steps of 50 ms = about 0.8 s
    let n = 0;
    const id = setInterval(() => {
      a.volume = Math.max(0, a.volume - step);
      if (++n >= 16) { clearInterval(id); a.pause(); }   // always stop, even if volume is read-only
    }, 50);
  }

  // ---------------------------------------------------------------- bgm switching
  function stopCurrent() {
    if (track) { stopSong(track, 0.8); track = null; }
    if (audio) { fadeOutFile(audio); audio = null; }
    current = null;
  }

  function switchTo(name) {
    if (name === current) return;
    stopCurrent();
    if (!name) return;
    if (songs[name]) {
      if (!ctx) return;
      startSong(name); current = name;
    } else if (BGM_FILE.test(name)) {
      startFile(name); current = name;
    } else {
      console.warn("BGMが見つかりません:", name);
    }
  }

  // ---------------------------------------------------------------- sound effects
  const SE = {
    cursor(t) {
      const g = gain(0);
      pluck(g.gain, t, 0.16, 0.004, t + 0.05);
      osc("triangle", 1568, t, t + 0.06).connect(g); g.connect(seBus);
    },
    decide(t) {
      [[1047, 0], [1568, 0.07]].forEach(([f, d]) => {
        const s = t + d, g = gain(0), hi = gain(0.3);
        pluck(g.gain, s, 0.16, 0.004, s + 0.3);
        osc("sine", f, s, s + 0.32).connect(g);
        osc("sine", f * 2, s, s + 0.32).connect(hi); hi.connect(g);
        g.connect(seBus);
      });
    },
    next(t) {
      const o = osc("sine", 520, t, t + 0.08), g = gain(0);
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(390, t + 0.05);
      pluck(g.gain, t, 0.2, 0.003, t + 0.07);
      o.connect(g); g.connect(seBus);
    },
    text(t, f) {
      const lp = filter("lowpass", 3000), g = gain(0);
      pluck(g.gain, t, 0.05, 0.002, t + 0.03);
      osc("square", f || 1175, t, t + 0.04).connect(lp); lp.connect(g); g.connect(seBus);
    }
  };

  // ---------------------------------------------------------------- public API
  function applyVolume() {
    if (ctx) {
      const now = ctx.currentTime;
      master.gain.setTargetAtTime(muted ? 0 : vol.master, now, 0.02);
      bgmBus.gain.setTargetAtTime(vol.bgm, now, 0.02);
      seBus.gain.setTargetAtTime(vol.se, now, 0.02);
    }
    if (audio) { audio.volume = audioVolume(); audio.muted = muted; }
  }

  function config(v) {
    ["master", "bgm", "se"].forEach((k) => {
      if (v && typeof v[k] === "number") vol[k] = Math.min(1, Math.max(0, v[k]));
    });
    applyVolume();
  }

  function bgm(name) {
    want = name || null;
    if (!unlocked) return;                 // remembered; starts at unlock()
    switchTo(want);
  }

  function se(name, arg) {
    if (!ctx || !SE[name]) return;
    SE[name](ctx.currentTime + 0.01, arg);
  }

  function setMuted(v) {
    muted = !!v;
    applyVolume();
    return muted;
  }

  function toggleMute() { return setMuted(!muted); }

  function unlock() {
    if (!unlocked) {
      unlocked = true;
      build();
      if (want) switchTo(want);
    }
    // "suspended" (backgrounded) or "interrupted" (iPhone/iPad: a call, another app, back from the home screen)
    if (ctx && ctx.state !== "running" && ctx.state !== "closed") ctx.resume().catch(() => {});
  }

  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach((type) => {
    window.addEventListener(type, () => unlock(), true);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (ctx) ctx.suspend().catch(() => {});
      if (audio) audio.pause();
    } else {
      if (ctx) ctx.resume().catch(() => {});
      if (audio) audio.play().catch(() => {});
    }
  });

  return { config, bgm, se, toggleMute, setMuted, unlock };
})();
