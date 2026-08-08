import React, { useState, useEffect, useCallback } from "react";
import { Check, Plus, X, Flame, CalendarDays, BarChart3, Settings as SettingsIcon, Sun, Moon } from "lucide-react";

const STORAGE_KEY = "trackyourday-habits";
const THEME_KEY = "trackyourday-theme";

const BASE = {
  ink: "#1B2A4A",
  inkSoft: "#2E4066",
  ember: "#C1443C",
  sage: "#5C8567",
  flame: "#E8A33D",
};

const THEME_COLORS = {
  light: {
    paper: "#F6F1E7",
    paperLine: "#D9D0BC",
    rule: "#B8C4D9",
    graphite: "#3D3D3D",
    muted: "#8A8272",
    sageSoft: "#E4ECE3",
    cardBg: "#FFFFFF",
  },
  dark: {
    paper: "#141B2B",
    paperLine: "#232D45",
    rule: "#3A4A6B",
    graphite: "#E8E6DE",
    muted: "#8892A6",
    sageSoft: "#1F2E27",
    cardBg: "#1B2333",
  },
};

// JS Date.getDay(): 0 = Sunday ... 6 = Saturday
const DAILY_QUOTES = {
  0: "Rest, reflect, and reset.",
  1: "Start where you are. Keep going.",
  2: "Small progress is still progress.",
  3: "Consistency beats motivation.",
  4: "One task at a time.",
  5: "You are closer than yesterday.",
  6: "Make today count.",
};

function todaysQuote() {
  return DAILY_QUOTES[new Date().getDay()];
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "light" ? saved : "light";
  } catch (e) {
    return "light";
  }
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function dateLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function dayShortLabel(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, { weekday: "narrow" });
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function lastNDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().split("T")[0]);
  }
  return out;
}

function calcStreak(completedDates) {
  const set = new Set(completedDates);
  let streak = 0;
  let cursor = new Date();
  if (!set.has(todayStr())) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = cursor.toISOString().split("T")[0];
    if (set.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

const SEED_HABITS = [
  { id: "seed-1", name: "Read for 20 minutes", completedDates: [] },
  { id: "seed-2", name: "Review lecture notes", completedDates: [] },
  { id: "seed-3", name: "No phone before bed", completedDates: [] },
];

function loadHabits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : SEED_HABITS;
  } catch (e) {
    return SEED_HABITS;
  }
}

function ProgressRing({ pct, size = 74, flame }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(246,241,231,0.18)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={flame}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#F6F1E7" }} className="text-sm font-bold">
          {pct}%
        </span>
      </div>
    </div>
  );
}

function ConsistencyChart({ habits, colors }) {
  const days = lastNDays(14);
  const bars = days.map((d) => {
    const total = habits.length;
    const done = habits.filter((h) => h.completedDates.includes(d)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { date: d, pct };
  });
  const maxBarHeight = 64;

  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height: maxBarHeight + 20 }}>
        {bars.map((b) => (
          <div key={b.date} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full rounded-t-sm"
              style={{
                height: Math.max(3, (b.pct / 100) * maxBarHeight),
                background: b.pct >= 100 ? colors.sage : b.pct > 0 ? colors.rule : colors.paperLine,
                transition: "height 0.3s ease",
              }}
              title={`${b.date}: ${b.pct}%`}
            />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", color: colors.muted, fontSize: 9 }}>
              {dayShortLabel(b.date)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [habits, setHabits] = useState(loadHabits);
  const [theme, setTheme] = useState(loadTheme);
  const [view, setView] = useState("today");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [justChecked, setJustChecked] = useState(null);

  const COLORS = { ...BASE, ...THEME_COLORS[theme] };

  const persist = useCallback((next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setError("");
    } catch (e) {
      setError("Couldn't save — your device storage may be full or blocked.");
    }
  }, []);

  const updateHabits = (updater) => {
    setHabits((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      persist(next);
      return next;
    });
  };

  const changeTheme = (next) => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      /* ignore */
    }
  };

  const addHabit = () => {
    const name = draft.trim();
    if (!name) return;
    updateHabits((prev) => [...prev, { id: `h-${Date.now()}`, name, completedDates: [] }]);
    setDraft("");
  };

  const toggleToday = (id) => {
    const t = todayStr();
    setJustChecked(id);
    setTimeout(() => setJustChecked(null), 350);
    updateHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const has = h.completedDates.includes(t);
        return {
          ...h,
          completedDates: has ? h.completedDates.filter((d) => d !== t) : [...h.completedDates, t],
        };
      })
    );
  };

  const removeHabit = (id) => {
    updateHabits((prev) => prev.filter((h) => h.id !== id));
  };

  const t = todayStr();
  const doneToday = habits.filter((h) => h.completedDates.includes(t)).length;
  const totalHabits = habits.length;
  const completionPct = totalHabits ? Math.round((doneToday / totalHabits) * 100) : 0;
  const longestStreak = habits.reduce((max, h) => Math.max(max, calcStreak(h.completedDates)), 0);
  const week = lastNDays(7);

  return (
    <div className="min-h-screen w-full flex items-center justify-center py-8 px-4" style={{ background: COLORS.ink }}>
      <div
        className="w-full max-w-sm rounded-[2rem] overflow-hidden shadow-2xl flex flex-col"
        style={{ background: COLORS.paper, minHeight: "720px", border: `1px solid ${COLORS.inkSoft}` }}
      >
        {/* Hero header */}
        <div
          className="px-6 pt-7 pb-6 flex flex-col gap-4"
          style={{ background: `linear-gradient(160deg, ${COLORS.ink} 0%, ${COLORS.inkSoft} 100%)` }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Trackyourday"
                className="rounded-xl shadow-md"
                style={{ width: 40, height: 40 }}
                onError={(e) => { e.target.style.display = "none"; }}
              />
              <div>
                <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.rule }} className="text-[11px] uppercase tracking-wide">
                  {greeting()}
                </p>
                <h1
                  style={{ fontFamily: "'Fraunces', serif", color: "#F6F1E7", fontWeight: 700 }}
                  className="text-xl leading-tight"
                >
                  Trackyourday
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full" style={{ background: "rgba(246,241,231,0.12)" }}>
              <Flame size={14} color={COLORS.flame} />
              <span style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.flame }} className="text-xs font-bold">
                {longestStreak}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "rgba(246,241,231,0.08)" }}>
            <div>
              <p style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.rule }} className="text-xs mb-0.5">
                {dateLabel()}
              </p>
              <p style={{ fontFamily: "'Inter', sans-serif", color: "#F6F1E7" }} className="text-sm font-medium">
                {totalHabits > 0 ? `${doneToday} of ${totalHabits} done today` : "No habits yet"}
              </p>
            </div>
            <ProgressRing pct={completionPct} flame={COLORS.flame} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ borderBottom: `1px solid ${COLORS.paperLine}` }}>
          {[
            { key: "today", label: "Today", icon: CalendarDays },
            { key: "stats", label: "Stats", icon: BarChart3 },
            { key: "settings", label: "Settings", icon: SettingsIcon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className="flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors"
              style={{
                fontFamily: "'Inter', sans-serif",
                color: view === key ? COLORS.graphite : COLORS.muted,
                borderBottom: view === key ? `2px solid ${COLORS.ember}` : "2px solid transparent",
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 relative overflow-y-auto" style={{ background: COLORS.paper }}>
          {view === "today" ? (
            <div className="px-5 py-5 flex flex-col gap-1">
              {habits.length === 0 && (
                <div className="flex flex-col items-center text-center py-10 gap-3">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: COLORS.sageSoft }}>
                    <Check size={28} color={COLORS.sage} />
                  </div>
                  <p style={{ fontFamily: "'Fraunces', serif", color: COLORS.graphite }} className="text-base font-semibold">
                    Your day starts blank
                  </p>
                  <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-sm max-w-[220px]">
                    Add your first habit or task below — small, repeatable wins build the streak.
                  </p>
                </div>
              )}

              {totalHabits > 0 && (
                <div className="mb-2 text-xs" style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.muted }}>
                  {doneToday}/{totalHabits} done · {completionPct}%
                </div>
              )}

              {habits.map((h) => {
                const done = h.completedDates.includes(t);
                const streak = calcStreak(h.completedDates);
                const bouncing = justChecked === h.id;
                return (
                  <div key={h.id} className="group flex items-center gap-3 py-2" style={{ minHeight: "38px" }}>
                    <button
                      onClick={() => toggleToday(h.id)}
                      className="flex items-center justify-center shrink-0"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        border: `2px solid ${done ? COLORS.sage : COLORS.rule}`,
                        background: done ? COLORS.sage : "transparent",
                        transform: bouncing ? "scale(1.18)" : "scale(1)",
                        transition: "transform 0.2s ease, background 0.2s ease, border-color 0.2s ease",
                      }}
                      aria-label={done ? `Mark ${h.name} not done` : `Mark ${h.name} done`}
                    >
                      {done && <Check size={15} color={COLORS.paper} strokeWidth={3} />}
                    </button>
                    <span
                      className="flex-1 text-sm"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        color: done ? COLORS.muted : COLORS.graphite,
                        textDecoration: done ? "line-through" : "none",
                        fontWeight: 500,
                        transition: "color 0.2s ease",
                      }}
                    >
                      {h.name}
                    </span>
                    {streak > 0 && (
                      <span
                        className="flex items-center gap-0.5 text-xs shrink-0 px-1.5 py-0.5 rounded-full"
                        style={{ fontFamily: "'JetBrains Mono', monospace", color: "#B8792E", background: theme === "dark" ? "#3A2E1A" : "#FCEFDA" }}
                      >
                        <Flame size={10} color="#E8A33D" />
                        {streak}
                      </span>
                    )}
                    <button
                      onClick={() => removeHabit(h.id)}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label={`Delete ${h.name}`}
                    >
                      <X size={14} color={COLORS.ember} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : view === "stats" ? (
            <div className="px-5 py-5 flex flex-col gap-5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Habits", value: totalHabits },
                  { label: "Today", value: `${completionPct}%` },
                  { label: "Best streak", value: `${longestStreak}d` },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl p-3 flex flex-col items-center gap-1 shadow-sm" style={{ background: COLORS.sageSoft }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.graphite }} className="text-lg font-bold">
                      {s.value}
                    </span>
                    <span style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-[10px] uppercase tracking-wide">
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <h3 style={{ fontFamily: "'Fraunces', serif", color: COLORS.graphite }} className="text-sm font-semibold mb-2">
                  Last 7 days
                </h3>
                {habits.length === 0 && (
                  <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-sm">
                    Add habits to see your week.
                  </p>
                )}
                <div className="flex flex-col gap-2">
                  {habits.map((h) => (
                    <div key={h.id} className="flex items-center gap-2">
                      <span
                        className="text-xs w-24 truncate"
                        style={{ fontFamily: "'Inter', sans-serif", color: COLORS.graphite }}
                        title={h.name}
                      >
                        {h.name}
                      </span>
                      <div className="flex gap-1">
                        {week.map((d) => {
                          const done = h.completedDates.includes(d);
                          return (
                            <div
                              key={d}
                              style={{ width: 16, height: 16, borderRadius: 4, background: done ? COLORS.sage : COLORS.paperLine }}
                              title={d}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {totalHabits > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 style={{ fontFamily: "'Fraunces', serif", color: COLORS.graphite }} className="text-sm font-semibold">
                      Weekly history
                    </h3>
                    {(() => {
                      const totalPossible = week.length * totalHabits;
                      const totalDone = week.reduce(
                        (sum, d) => sum + habits.filter((h) => h.completedDates.includes(d)).length,
                        0
                      );
                      const weekPct = totalPossible ? Math.round((totalDone / totalPossible) * 100) : 0;
                      return (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.sage, background: COLORS.sageSoft }}
                        >
                          {weekPct}% this week
                        </span>
                      );
                    })()}
                  </div>
                  <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${COLORS.paperLine}` }}>
                    {week.map((d, i) => {
                      const done = habits.filter((h) => h.completedDates.includes(d)).length;
                      const dayLabel = new Date(d + "T00:00:00")
                        .toLocaleDateString(undefined, { weekday: "short" })
                        .toUpperCase();
                      return (
                        <div
                          key={d}
                          className="flex items-center justify-between px-3 py-2"
                          style={{
                            background: i % 2 === 0 ? COLORS.cardBg : "transparent",
                          }}
                        >
                          <span
                            style={{ fontFamily: "'JetBrains Mono', monospace", color: COLORS.graphite }}
                            className="text-xs font-semibold"
                          >
                            {dayLabel}
                          </span>
                          <span
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              color: done === totalHabits ? COLORS.sage : COLORS.muted,
                            }}
                            className="text-xs"
                          >
                            {done}/{totalHabits}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="px-5 py-5 flex flex-col gap-6">
              <div>
                <h3 style={{ fontFamily: "'Fraunces', serif", color: COLORS.graphite }} className="text-base font-semibold mb-1">
                  Appearance
                </h3>
                <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-sm mb-3">
                  Choose how Trackyourday looks on your device.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => changeTheme("light")}
                    className="rounded-2xl p-4 flex flex-col items-center gap-2"
                    style={{
                      background: COLORS.cardBg,
                      border: `2px solid ${theme === "light" ? COLORS.ember : COLORS.paperLine}`,
                    }}
                  >
                    <div
                      className="w-full h-14 rounded-lg flex items-center justify-center"
                      style={{ background: "#F6F1E7", border: "1px solid #D9D0BC" }}
                    >
                      <Sun size={20} color="#1B2A4A" />
                    </div>
                    <span style={{ fontFamily: "'Inter', sans-serif", color: COLORS.graphite }} className="text-sm font-medium">
                      Light
                    </span>
                  </button>

                  <button
                    onClick={() => changeTheme("dark")}
                    className="rounded-2xl p-4 flex flex-col items-center gap-2"
                    style={{
                      background: COLORS.cardBg,
                      border: `2px solid ${theme === "dark" ? COLORS.ember : COLORS.paperLine}`,
                    }}
                  >
                    <div
                      className="w-full h-14 rounded-lg flex items-center justify-center"
                      style={{ background: "#141B2B", border: "1px solid #232D45" }}
                    >
                      <Moon size={20} color="#F6F1E7" />
                    </div>
                    <span style={{ fontFamily: "'Inter', sans-serif", color: COLORS.graphite }} className="text-sm font-medium">
                      Dark
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <h3 style={{ fontFamily: "'Fraunces', serif", color: COLORS.graphite }} className="text-base font-semibold mb-1">
                  Consistency
                </h3>
                <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-sm mb-3">
                  Your overall completion rate over the last 14 days.
                </p>
                <div className="rounded-2xl p-4" style={{ background: COLORS.cardBg, border: `1px solid ${COLORS.paperLine}` }}>
                  {totalHabits === 0 ? (
                    <p style={{ fontFamily: "'Inter', sans-serif", color: COLORS.muted }} className="text-sm text-center py-4">
                      Add habits to start tracking consistency.
                    </p>
                  ) : (
                    <ConsistencyChart habits={habits} colors={COLORS} />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Daily quote */}
        <div
          className="px-5 py-2.5"
          style={{ background: COLORS.sageSoft, borderTop: `1px solid ${COLORS.paperLine}` }}
        >
          <p
            style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic", color: COLORS.graphite }}
            className="text-xs text-center"
          >
            "{todaysQuote()}"
          </p>
        </div>

        <div className="p-3 flex items-center gap-2" style={{ background: COLORS.paper, borderTop: `1px solid ${COLORS.paperLine}` }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHabit()}
            placeholder="Add a habit or task…"
            className="flex-1 px-3 py-2 rounded-lg text-sm outline-none"
            style={{ fontFamily: "'Inter', sans-serif", background: COLORS.cardBg, border: `1px solid ${COLORS.paperLine}`, color: COLORS.graphite }}
          />
          <button
            onClick={addHabit}
            className="shrink-0 flex items-center justify-center rounded-lg"
            style={{ width: 38, height: 38, background: COLORS.ink }}
            aria-label="Add habit"
          >
            <Plus size={18} color="#F6F1E7" />
          </button>
        </div>
        {error && (
          <p className="px-4 pb-3 text-xs" style={{ color: COLORS.ember, fontFamily: "'Inter', sans-serif" }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}



      
    
     
             
                       
         
                          

  
