import { useId, useState, type KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { SourceSplitItem } from '../types/traffic';
import {
  DAYPARTS_ID,
  DAYPARTS_SHORT_ID,
  DAYS_ID,
  MONTHS_ID,
  computeAxisMax,
  fillPercentFromTop,
  formatCompact,
  formatNum,
} from '../utils/trafficLogic';
import { CURRENT_MONTH_INDEX, YEAR } from '../data/seedTraffic';

const GAUGE_TICKS = 31;
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125';
const TICK_COORDS = Array.from({ length: GAUGE_TICKS }, (_, i) => {
  const angle = Math.PI - (i / (GAUGE_TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 113 : 109;
  return {
    x1: 120 + r1 * Math.cos(angle),
    y1: 125 - r1 * Math.sin(angle),
    x2: 120 + r2 * Math.cos(angle),
    y2: 125 - r2 * Math.sin(angle),
  };
});

export function PerformanceGauge({
  score,
  hasData,
  title,
  desc,
  onReviewIps,
}: {
  score: number;
  hasData: boolean;
  title: string;
  desc: string;
  onReviewIps: () => void;
}) {
  const id = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, score));
  const lit = hasData ? Math.round((clamped / 100) * (GAUGE_TICKS - 1)) : -1;
  const knobAngle = Math.PI - (clamped / 100) * Math.PI;
  const kx = 120 + 90 * Math.cos(knobAngle);
  const ky = 125 - 90 * Math.sin(knobAngle);
  const arcLength = Math.PI * 90;

  return (
    <section
      aria-label="Skor performa trafik"
      className="ios-group flex h-full flex-col justify-between p-5"
    >
      <header className="mb-3 flex items-center justify-between">
        <h2>Performa trafik</h2>
        <span className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
          Skor 0–100
        </span>
      </header>

      <div className="relative mx-auto my-2 w-full max-w-[270px]">
        <svg
          viewBox="0 0 240 136"
          className="block h-auto w-full overflow-visible"
          role="img"
          aria-label={hasData ? `Skor kesehatan trafik ${clamped} dari 100` : 'Belum ada data skor trafik'}
        >
          <defs>
            <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="var(--text)" />
              <stop offset="1" stopColor="var(--accent)" />
            </linearGradient>
          </defs>
          <g>
            {TICK_COORDS.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={i <= lit ? 'var(--accent)' : 'var(--line)'}
                strokeWidth="2"
                strokeLinecap="round"
                style={{ transition: 'stroke 0.25s ease' }}
              />
            ))}
          </g>
          <path
            d={GAUGE_ARC}
            fill="none"
            stroke="var(--line)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {hasData && (
            <>
              <path
                d={GAUGE_ARC}
                fill="none"
                stroke={`url(#${id}-g)`}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={arcLength * (1 - clamped / 100)}
                style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
              <circle
                cx={kx}
                cy={ky}
                r="9.5"
                fill="var(--bg)"
                stroke="var(--accent)"
                strokeWidth="2.5"
              />
              <circle cx={kx} cy={ky} r="3.5" fill="var(--accent)" />
            </>
          )}
        </svg>

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="tabular text-[36px] font-bold leading-none tracking-[-0.03em]">
            {hasData ? clamped : '—'}
          </span>
          <span className="mt-1 text-[12px]" style={{ color: 'var(--muted)' }}>
            {hasData ? 'dari 100 poin' : 'belum ada data'}
          </span>
        </div>
      </div>

      <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--line)' }}>
        <p className="text-[14.5px] font-semibold">{title}</p>
        <p className="mt-1 text-[13px] leading-snug" style={{ color: 'var(--muted)' }}>
          {desc}
        </p>
        <button
          type="button"
          onClick={onReviewIps}
          className="no-print mt-3 inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-[13.5px] font-semibold transition-opacity hover:opacity-75"
          style={{ color: 'var(--accent)' }}
        >
          Kelola daftar IP
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export function VolumeBarChart({ series }: { series: number[] }) {
  const [selectedIdx, setSelectedIdx] = useState<number>(CURRENT_MONTH_INDEX);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const total = series.reduce((sum, v) => sum + v, 0);
  const max = total > 0 ? computeAxisMax(series) : 4;
  const avg = total / Math.max(1, series.length);

  const activeIdx = hoverIdx ?? selectedIdx;
  const activeVal = series[activeIdx] ?? 0;

  const onBarKeyDown = (idx: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = Math.min(11, idx + 1);
    else if (e.key === 'ArrowLeft') next = Math.max(0, idx - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 11;
    if (next >= 0) {
      e.preventDefault();
      setSelectedIdx(next);
      setHoverIdx(null);
      const container = e.currentTarget.parentElement;
      container?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
    }
  };

  return (
    <section aria-label="Volume trafik bulanan" className="ios-group flex h-full flex-col p-5">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2>Volume trafik</h2>
          <p className="tabular text-[12.5px]" style={{ color: 'var(--muted)' }}>
            {total > 0
              ? `${formatNum(total)} request tercatat sepanjang ${YEAR}`
              : `Belum ada log tercatat untuk ${YEAR}`}
          </p>
        </div>
        <span
          className="font-mono-num rounded-md border px-2.5 py-1 text-[12px] font-semibold"
          style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}
        >
          {YEAR}
        </span>
      </header>

      <div
        className="relative mb-2 flex h-[34px] items-center justify-between gap-2 rounded-[8px] border px-3 text-[12.5px]"
        style={{ borderColor: 'var(--line)', background: 'var(--surface-subtle)' }}
      >
        <span className="font-semibold">
          {MONTHS_ID[activeIdx]} {YEAR}
        </span>
        <span className="tabular font-semibold" style={{ color: activeVal > 0 ? 'var(--accent)' : 'var(--muted)' }}>
          {formatNum(activeVal)} req
        </span>
      </div>

      <div className="relative mt-auto flex flex-1 flex-col justify-end pt-2">
        <div className="relative h-[228px]">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((step) => {
              const val = max * (1 - step / 4);
              return (
                <div key={step} className="relative flex items-center">
                  <span
                    className="tabular absolute left-0 w-10 text-right text-[11px]"
                    style={{ color: 'var(--muted)' }}
                  >
                    {formatCompact(val)}
                  </span>
                  <span
                    className="ml-12 flex-1 border-t"
                    style={{ borderColor: 'var(--line)' }}
                  />
                </div>
              );
            })}
          </div>

          {total > 0 && (
            <div
              className="pointer-events-none absolute left-12 right-0 z-[5] border-t border-dashed"
              style={{
                top: `${fillPercentFromTop(avg, max)}%`,
                borderColor: 'var(--muted)',
              }}
              aria-hidden="true"
            >
              <span
                className="tabular absolute -top-[22px] left-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  background: 'var(--bg)',
                  borderColor: 'var(--line)',
                  color: 'var(--text)',
                }}
              >
                rata-rata {avg.toFixed(1).replace('.', ',')}
              </span>
            </div>
          )}

          <div
            role="group"
            aria-label={`Grafik volume trafik ${YEAR}`}
            className="absolute inset-y-0 left-12 right-0 z-[3] grid grid-cols-12"
            onPointerLeave={() => setHoverIdx(null)}
          >
            {MONTHS_ID.map((month, idx) => {
              const val = series[idx] ?? 0;
              const isActive = idx === activeIdx;
              return (
                <button
                  key={month}
                  type="button"
                  tabIndex={idx === selectedIdx ? 0 : -1}
                  aria-label={`${month} ${YEAR}: ${formatNum(val)} request`}
                  onPointerEnter={() => setHoverIdx(idx)}
                  onFocus={() => setHoverIdx(idx)}
                  onBlur={() => setHoverIdx(null)}
                  onClick={() => setSelectedIdx(idx)}
                  onKeyDown={onBarKeyDown(idx)}
                  className="group relative flex h-full items-end justify-center border-0 bg-transparent p-0 focus-visible:outline-offset-[-2px]"
                >
                  <span className="relative h-full w-[min(28px,66%)] overflow-hidden rounded-[6px]">
                    <span
                      className={`absolute inset-x-0 bottom-0 h-full rounded-[6px] transition-all duration-300 ease-out ${
                        isActive ? 'ios-lens' : 'ios-hatch'
                      }`}
                      style={{
                        transform: `translateY(${val > 0 ? fillPercentFromTop(val, max) : 100}%)`,
                      }}
                    />
                    {val === 0 && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                        style={{ background: isActive ? 'var(--accent)' : 'var(--line)' }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-12 pl-12">
          {MONTHS_ID.map((month, idx) => {
            const isActive = idx === activeIdx;
            return (
              <span
                key={month}
                className={`text-center text-[11.5px] transition-colors ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
                style={{ color: isActive ? 'var(--accent)' : 'var(--muted)' }}
              >
                {month}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function TrafficHeatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(0, ...grid.flat());
  const [active, setActive] = useState<{ r: number; c: number } | null>(null);

  const levelOf = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.max(1, Math.ceil((v / max) * 4)));

  return (
    <section aria-label="Trafik berdasarkan waktu" className="ios-group flex h-full flex-col p-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2>Trafik per waktu</h2>
          <p className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
            {active
              ? `${DAYS_ID[active.c]}, ${DAYPARTS_ID[active.r]} · ${formatNum(grid[active.r]?.[active.c] ?? 0)} req`
              : max > 0
                ? 'Distribusi log berdasarkan hari & jam'
                : 'Belum ada data distribusi waktu'}
          </p>
        </div>

        <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }} aria-hidden="true">
          <span className="mr-0.5">0</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="h-3.5 w-3.5 rounded-[4px] border"
              style={{ background: `var(--heat-${lvl})`, borderColor: 'var(--line)' }}
            />
          ))}
          <span className="tabular ml-0.5">{formatCompact(max)}</span>
        </div>
      </header>

      <div
        className="mt-auto grid grid-cols-[90px_repeat(7,minmax(0,1fr))] items-center gap-1.5 max-sm:grid-cols-[44px_repeat(7,minmax(0,1fr))] max-sm:gap-1"
        onPointerLeave={() => setActive(null)}
      >
        <span />
        {DAYS_ID.map((day) => (
          <span
            key={day}
            className="text-center text-[11.5px] font-medium"
            style={{ color: 'var(--muted)' }}
          >
            {day}
          </span>
        ))}

        {grid.map((row, r) => (
          <div key={DAYPARTS_ID[r]} className="contents">
            <span
              className="tabular whitespace-nowrap text-[11.5px]"
              style={{ color: 'var(--muted)' }}
            >
              <span className="max-sm:hidden">{DAYPARTS_ID[r]}</span>
              <span className="sm:hidden">{DAYPARTS_SHORT_ID[r]}</span>
            </span>
            {row.map((val, c) => {
              const isSelected = active?.r === r && active?.c === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  aria-label={`${DAYS_ID[c]} ${DAYPARTS_ID[r]}: ${formatNum(val)} request`}
                  onPointerEnter={() => setActive({ r, c })}
                  onFocus={() => setActive({ r, c })}
                  onClick={() => setActive({ r, c })}
                  className="h-9 rounded-[6px] border p-0 transition-transform duration-150 hover:scale-[1.04] max-sm:h-7"
                  style={{
                    background: `var(--heat-${levelOf(val)})`,
                    borderColor: isSelected ? 'var(--accent)' : 'var(--line)',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

const DONUT_COLORS = ['var(--accent)', 'var(--text)', '#52525b'];

export function SourceDonut({
  label,
  total,
  parts,
}: {
  label: string;
  total: number;
  parts: SourceSplitItem[];
}) {
  const [focusIdx, setFocusIdx] = useState<number>(-1);
  const activeIdx = focusIdx < 0 ? 0 : focusIdx;
  const activePart = parts[activeIdx] ?? parts[0];
  const r = 60;
  const circ = 2 * Math.PI * r;
  const gap = 0.018;

  let acc = 0;
  const segments =
    total > 0
      ? parts.map((p) => {
          const share = p.value / total;
          const seg = { start: acc, share };
          acc += share;
          return seg;
        })
      : [];

  return (
    <section aria-label={label} className="ios-group flex h-full flex-col p-5">
      <header className="mb-3">
        <h2>{label}</h2>
      </header>

      <div className="my-auto grid grid-cols-[minmax(0,1fr)_156px] items-center gap-4 max-sm:grid-cols-1">
        <div className="min-w-0">
          <div className="tabular text-[26px] font-bold leading-tight tracking-[-0.025em]">
            {formatNum(total)}
          </div>
          <div className="mt-1 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            {total > 0 ? 'total distribusi tercatat' : 'belum ada data'}
          </div>

          <ul className="m-0 mt-4 grid list-none gap-1 p-0">
            {parts.map((part, i) => {
              const isFocused = focusIdx === i;
              const dim = focusIdx >= 0 && !isFocused;
              return (
                <li key={part.label}>
                  <button
                    type="button"
                    aria-pressed={isFocused}
                    onPointerEnter={() => setFocusIdx(i)}
                    onPointerLeave={() => setFocusIdx(-1)}
                    onFocus={() => setFocusIdx(i)}
                    onBlur={() => setFocusIdx(-1)}
                    onClick={() => setFocusIdx((prev) => (prev === i ? -1 : i))}
                    className="flex w-full items-center gap-2.5 rounded-[8px] border border-transparent bg-transparent px-2 py-2 text-left transition-opacity"
                    style={{
                      opacity: dim ? 0.42 : 1,
                      borderColor: isFocused ? 'var(--line)' : 'transparent',
                      background: isFocused ? 'var(--surface-subtle)' : 'transparent',
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 flex-none rounded-[2px]"
                      style={{ background: DONUT_COLORS[i] ?? 'var(--muted)' }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px]">{part.label}</span>
                    <span className="tabular text-[13px] font-semibold">
                      {formatCompact(part.value)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mx-auto aspect-square w-[156px] max-sm:order-first">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={`Diagram donat ${label}`}>
            <circle cx="80" cy="80" r={r} fill="none" stroke="var(--line)" strokeWidth="20" />
            {segments.map((seg, i) => {
              if (seg.share <= 0) return null;
              const len = Math.max(0.01, seg.share - gap) * circ;
              const offset = -(seg.start + gap / 2) * circ;
              const dim = focusIdx >= 0 && focusIdx !== i;
              return (
                <circle
                  key={i}
                  cx="80"
                  cy="80"
                  r={r}
                  fill="none"
                  stroke={DONUT_COLORS[i] ?? 'var(--muted)'}
                  strokeWidth={focusIdx === i ? 23 : 20}
                  strokeDasharray={`${len} ${circ}`}
                  strokeDashoffset={offset}
                  className="cursor-pointer transition-all duration-200"
                  style={{ opacity: dim ? 0.3 : 1 }}
                  onPointerEnter={() => setFocusIdx(i)}
                  onPointerLeave={() => setFocusIdx(-1)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span className="tabular text-[26px] font-bold leading-none tracking-[-0.03em]">
              {total > 0 && activePart ? `${Math.round((activePart.value / total) * 100)}%` : '0%'}
            </span>
            <span
              className="mt-1 max-w-[92px] text-[11px] leading-tight"
              style={{ color: 'var(--muted)' }}
            >
              {total > 0 ? activePart?.label : 'Kosong'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
