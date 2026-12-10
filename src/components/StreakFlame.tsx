"use client";

import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { nextStageInfo, SPRITE_H, SPRITE_W, stageIndexForDay, STAGES, type StreakState } from "../lib/streak-shared";

type Mood = "idle" | "sleepy" | "happy" | "jump" | "charge" | "pop" | "out" | "ignite";
type Particle = { id: number; kind: "star" | "heart" | "ring" | "smoke"; dx: number; dy: number; rot: number; size: number; delay: number; color: string };
type EyeMode = "open" | "closed" | "happy";

const SLEEP_AFTER_MS = 60_000; // tidak ada aktivitas selama ini -> api mengantuk
const STAR_COLORS = ["#ffd36b", "#fff6d8", "#ffb072", "#a9dcff"];
const CLICK_LINES = ["Hehe, geli!", "Siap bantu cek stok!", "Tetap nyala ya 🔥", "Yuk lanjut kerja!", "Wuss! ✨"];

/** Sprite api + kelopak mata (SVG) untuk ekspresi tidur / senang / kedip. */
function Sprite({ stage, eyes }: { stage: number; eyes: EyeMode }) {
  const s = STAGES[stage];
  const r = s.eyes.size;
  const gid = `sf-skin-${s.id}`;
  return (
    <div className="sf-sprite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={s.img} alt="" width={SPRITE_W} height={SPRITE_H} draggable={false} />
      {eyes !== "open" && (
        <svg viewBox={`0 0 ${SPRITE_W} ${SPRITE_H}`} aria-hidden="true">
          <defs>
            <radialGradient id={gid}>
              <stop offset=".68" stopColor={s.skin} stopOpacity="1" />
              <stop offset="1" stopColor={s.skin} stopOpacity="0" />
            </radialGradient>
          </defs>
          {[s.eyes.l, s.eyes.r].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r * 1.7} fill={`url(#${gid})`} />
              <path
                d={eyes === "closed"
                  ? `M${cx - r * 0.85} ${cy - r * 0.15} Q${cx} ${cy + r * 0.85} ${cx + r * 0.85} ${cy - r * 0.15}`
                  : `M${cx - r * 0.85} ${cy + r * 0.4} Q${cx} ${cy - r * 0.9} ${cx + r * 0.85} ${cy + r * 0.4}`}
                fill="none" stroke={s.ink} strokeWidth={r * 0.3} strokeLinecap="round"
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export default function StreakFlame() {
  const [view, setView] = useState({ stage: 0, count: 0, best: 0 });
  const [mood, setMoodState] = useState<Mood>("idle");
  const [blink, setBlink] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [parts, setParts] = useState<Particle[]>([]);
  const [flashKey, setFlashKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [demo, setDemo] = useState(false);

  const moodRef = useRef<Mood>("idle");
  const busy = useRef(false);
  const alive = useRef(false);
  const started = useRef(false);
  const timers = useRef<number[]>([]);
  const lastActive = useRef(Date.now());
  const pid = useRef(0);
  const demoDay = useRef(0);

  const setM = useCallback((m: Mood) => { moodRef.current = m; setMoodState(m); }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(() => { if (alive.current) fn(); }, ms);
    timers.current.push(t);
  }, []);
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };

  const say = useCallback((text: string, ms = 3200) => {
    setBubble(text);
    later(() => setBubble((b) => (b === text ? null : b)), ms);
  }, [later]);

  const emit = useCallback((kind: Particle["kind"], n: number) => {
    const made: Particle[] = Array.from({ length: n }, (_, i) => {
      const angle = kind === "heart" ? rand(-2.4, -0.7) : (Math.PI * 2 * i) / n + rand(-0.3, 0.3);
      const dist = kind === "ring" ? 0 : kind === "smoke" ? rand(10, 30) : rand(46, 104);
      return {
        id: ++pid.current, kind,
        dx: Math.cos(angle) * dist + (kind === "smoke" ? rand(-14, 14) : 0),
        dy: kind === "smoke" ? rand(-96, -60) : Math.sin(angle) * dist - 16,
        rot: rand(-160, 160), size: kind === "star" ? rand(11, 21) : kind === "heart" ? rand(12, 18) : kind === "smoke" ? rand(16, 28) : 44,
        delay: kind === "smoke" ? i * 0.12 : rand(0, 0.15),
        color: kind === "heart" ? "#ff7a93" : STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      };
    });
    setParts((p) => [...p, ...made]);
    const ids = new Set(made.map((m) => m.id));
    later(() => setParts((p) => p.filter((x) => !ids.has(x.id))), 1700);
  }, [later]);

  const settle = useCallback((ms: number) => later(() => { busy.current = false; setM("idle"); }, ms), [later, setM]);

  const happy = useCallback((ms = 2400) => {
    busy.current = true; setM("happy"); emit("heart", 4); emit("star", 6); settle(ms);
  }, [emit, setM, settle]);

  /** Memainkan peristiwa streak (nyala pertama, bertambah, evolusi, padam, atau sapaan biasa). */
  const play = useCallback((st: StreakState, fresh: boolean) => {
    const cur = st.count, prev = st.previousCount;
    if (st.event === "started") {
      busy.current = true; setView({ stage: 0, count: cur, best: st.best });
      setM("ignite"); setFlashKey((k) => k + 1); emit("star", 8); say("Api pertamamu menyala! 🔥");
      later(() => happy(2200), 1000);
    } else if (st.event === "relit") {
      busy.current = true; setView({ stage: stageIndexForDay(prev), count: prev, best: st.best });
      setM("out"); emit("smoke", 4); say(`Apimu padam di Day ${prev}… 😢`, 3000);
      later(() => { setView({ stage: 0, count: 1, best: st.best }); setM("ignite"); setFlashKey((k) => k + 1); emit("star", 8); say("Dinyalakan lagi dari Day 1 🔥", 3400); }, 2400);
      later(() => happy(2000), 3400);
    } else if (st.event === "continued") {
      busy.current = true;
      const evolved = st.stage !== st.previousStage;
      setView({ stage: st.previousStage, count: prev, best: st.best });
      if (!evolved) {
        later(() => {
          setView((v) => ({ ...v, count: cur })); setM("happy"); emit("star", 6); emit("heart", 3);
          say(fresh ? `Selamat datang kembali! Day ${cur} 🔥` : `Day ${cur}! Streak bertambah 🔥`); settle(2600);
        }, 700);
      } else {
        later(() => { setM("charge"); say("Apimu merasakan sesuatu…", 1800); }, 700);
        later(() => {
          setFlashKey((k) => k + 1); setView({ stage: st.stage, count: cur, best: st.best }); setM("pop");
          emit("ring", 1); emit("star", 12); say(`Evolusi! ${STAGES[st.stage].label} ✨`, 4400);
        }, 1900);
        later(() => happy(2400), 2700);
      }
    } else {
      setView({ stage: st.stage, count: cur, best: st.best });
      if (fresh) { say("Selamat datang kembali! 🔥"); happy(2400); }
    }
  }, [emit, happy, later, say, setM, settle]);

  // Check-in ke server sekali per kunjungan dan mainkan hasilnya.
  useEffect(() => {
    alive.current = true;
    setDemo(new URLSearchParams(window.location.search).get("streak") === "demo");
    STAGES.forEach((s) => { const i = new Image(); i.src = s.img; });
    if (!started.current) {
      started.current = true;
      let fresh = false;
      try { if (sessionStorage.getItem("gs-login-fresh") === "1") { sessionStorage.removeItem("gs-login-fresh"); fresh = true; } } catch {}
      fetch("/api/streak", { method: "POST", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("streak"))))
        .then((d: { streak: StreakState }) => { if (!alive.current) return; demoDay.current = d.streak.count; setReady(true); play(d.streak, fresh); })
        .catch(() => { if (alive.current) setFailed(true); });
    }
    return () => { alive.current = false; clearTimers(); };
  }, [play]);

  // Idle: kedip berkala; tidak aktif 60 detik -> mengantuk; aktivitas -> bangun.
  useEffect(() => {
    const wake = () => {
      busy.current = true; setM("jump"); emit("star", 4); say("Hoaam… aku bangun! 😴", 2400); settle(850);
    };
    const poke = () => { lastActive.current = Date.now(); if (moodRef.current === "sleepy") wake(); };
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    const sleepCheck = window.setInterval(() => {
      if (!busy.current && moodRef.current === "idle" && Date.now() - lastActive.current > SLEEP_AFTER_MS) setM("sleepy");
    }, 4000);
    const blinker = window.setInterval(() => {
      if (moodRef.current === "idle") { setBlink(true); window.setTimeout(() => setBlink(false), 150); }
    }, 4300);
    return () => { evs.forEach((e) => window.removeEventListener(e, poke)); window.clearInterval(sleepCheck); window.clearInterval(blinker); };
  }, [emit, say, setM, settle]);

  const onClick = () => {
    lastActive.current = Date.now();
    if (busy.current && moodRef.current !== "sleepy") return;
    const wasSleepy = moodRef.current === "sleepy";
    busy.current = true; setM("jump"); emit("star", 8);
    say(wasSleepy ? "Hoaam… aku bangun! 😴" : CLICK_LINES[Math.floor(Math.random() * CLICK_LINES.length)], 2200);
    settle(850);
  };

  // ---- Panel pratinjau (buka dashboard dengan ?streak=demo): tidak menulis ke database ----
  const demoState = (count: number, previousCount: number, event: StreakState["event"]): StreakState => ({
    count, best: Math.max(count, view.best), stage: stageIndexForDay(count), previousCount, previousStage: stageIndexForDay(previousCount),
    event, status: "lit", today: "", lastDate: null,
  });
  const reset = () => { clearTimers(); busy.current = false; setParts([]); setBubble(null); };
  const demoSet = (d: number) => { reset(); demoDay.current = d; setView({ stage: stageIndexForDay(d), count: d, best: Math.max(view.best, d) }); setM("idle"); };
  const demoNext = () => { reset(); const d = demoDay.current + 1; demoDay.current = d; play(demoState(d, d - 1, "continued"), false); };
  const demoEvolve = () => {
    reset();
    const next = STAGES.find((s) => s.from > demoDay.current);
    if (!next) { demoSet(1); return; }
    demoDay.current = next.from;
    setView({ stage: stageIndexForDay(next.from - 1), count: next.from - 1, best: view.best });
    later(() => play(demoState(next.from, next.from - 1, "continued"), false), 60);
  };
  const demoOut = () => { reset(); const d = Math.max(2, demoDay.current); demoDay.current = 1; play(demoState(1, d, "relit"), false); };

  if (failed) {
    return (
      <div className="sf-wrap">
        <section className="sf-card sf-failed" data-mood="sleepy" data-stage="1" style={{ "--glow": STAGES[0].glow } as CSSProperties}>
          <div className="sf-stage" aria-hidden="true">
            <span className="sf-glow" /><span className="sf-shadow" />
            <span className="sf-float"><span className="sf-squash"><Sprite stage={0} eyes="closed" /></span></span>
            <span className="sf-zs"><i>z</i><i>z</i><i>Z</i></span>
          </div>
          <div className="sf-info">
            <div className="sf-name">Streak belum aktif</div>
            <div className="sf-next">Jalankan <code>npx prisma migrate deploy</code> lalu <code>npx prisma generate</code>, kemudian restart server.</div>
          </div>
        </section>
      </div>
    );
  }
  if (!ready) return <div className="sf-wrap" aria-hidden="true"><div className="sf-card sf-skeleton" /></div>;

  const stage = STAGES[view.stage];
  const eyes: EyeMode = mood === "happy" || mood === "pop" ? "happy" : mood === "sleepy" || mood === "out" || blink ? "closed" : "open";
  const next = nextStageInfo(view.count);

  return (
    <div className="sf-wrap">
      <section className="sf-card" data-mood={mood} data-stage={stage.id} style={{ "--glow": stage.glow } as CSSProperties} aria-label={`Streak login ${view.count} hari`}>
        <div className="sf-bubble" role="status" aria-live="polite" data-show={bubble ? "1" : "0"}>{bubble}</div>

        <button type="button" className="sf-stage" onClick={onClick} aria-label={`Api streak Day ${view.count}, ${stage.label}. Klik untuk bermain`}>
          <span className="sf-glow" />
          <span className="sf-shadow" />
          <span className="sf-float"><span className="sf-squash"><Sprite stage={view.stage} eyes={eyes} /></span></span>
          <span className="sf-zs" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>
          {parts.map((p) => (
            <i key={p.id} className={`sf-p ${p.kind}`} style={{ "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--rot": `${p.rot}deg`, "--sz": `${p.size}px`, "--dl": `${p.delay}s`, "--c": p.color } as CSSProperties}>
              {p.kind === "star" ? "✦" : p.kind === "heart" ? "♥" : ""}
            </i>
          ))}
          {flashKey > 0 && <span key={flashKey} className="sf-flash" />}
        </button>

        <div className="sf-info">
          <div className="sf-day"><span>DAY</span><strong key={view.count} className="sf-count">{view.count}</strong></div>
          <div className="sf-name">{stage.label}</div>
          <div className="sf-bar" aria-hidden="true"><i style={{ width: `${(next ? next.progress : 1) * 100}%` }} /></div>
          <div className="sf-next">{next ? `${next.daysLeft} hari lagi → ${next.stage.label}` : "Evolusi tertinggi tercapai ✨"}</div>
          <div className="sf-best">Rekor terbaik: {view.best} hari</div>
        </div>
      </section>

      {demo && (
        <div className="sf-demo" aria-label="Pratinjau streak">
          <small>Pratinjau (tidak menyimpan)</small>
          {[1, 7, 30, 100, 365, 1000].map((d) => <button key={d} type="button" onClick={() => demoSet(d)}>Day {d}</button>)}
          <button type="button" onClick={demoNext}>+1 hari</button>
          <button type="button" onClick={demoEvolve}>Evolusi ▶</button>
          <button type="button" onClick={demoOut}>Padam</button>
          <button type="button" onClick={() => { reset(); setM("sleepy"); }}>Mengantuk</button>
          <button type="button" onClick={() => { reset(); happy(2400); }}>Senang</button>
          <button type="button" onClick={() => { reset(); setM("idle"); }}>Normal</button>
        </div>
      )}
    </div>
  );
}
