import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import type { IpStatus } from '../types/traffic';
import { fillPercentFromTop, ipStatusLabel, statusBucketOf } from '../utils/trafficLogic';

export function IosSegmented<T extends string>({
  items,
  value,
  onChange,
  label,
  fullWidth = false,
  small = false,
  counts,
  tabs = false,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  fullWidth?: boolean;
  small?: boolean;
  counts?: Partial<Record<T, number>>;
  tabs?: boolean;
}) {
  const activeIdx = Math.max(
    0,
    items.findIndex((item) => item.id === value)
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      (activeIdx + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
    const next = items[nextIdx];
    if (!next) return;
    onChange(next.id);
    const btn = e.currentTarget.querySelectorAll<HTMLButtonElement>('button')[nextIdx];
    btn?.focus();
  };

  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`ios-seg ${fullWidth ? 'w-full' : ''}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        const count = counts?.[item.id];
        return (
          <button
            key={item.id}
            type="button"
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? active : undefined}
            aria-pressed={tabs ? undefined : active}
            tabIndex={tabs && !active ? -1 : 0}
            onClick={() => onChange(item.id)}
            className={`ios-seg-btn ${small ? 'px-2.5 py-1 text-[12.5px] min-h-[26px]' : ''}`}
          >
            <span>{item.label}</span>
            {count !== undefined && (
              <span
                className="tabular text-[11.5px] font-semibold"
                style={{ color: 'var(--muted)' }}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function IosSwitch({
  checked,
  onChange,
  label,
  danger = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  danger?: boolean;
}) {
  return (
    <input
      type="checkbox"
      className={`ios-switch ${danger ? 'ios-switch-danger' : ''}`}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
    />
  );
}

export function DeltaBadge({
  value,
  points = false,
  invertGood = false,
}: {
  value: number;
  points?: boolean;
  invertGood?: boolean;
}) {
  const down = value < 0;
  const good = invertGood ? down : !down;
  const label = points
    ? `${Math.abs(value * 100).toFixed(1).replace('.', ',')} pt`
    : `${Math.abs(value * 100).toFixed(1).replace('.', ',')}%`;

  return (
    <span
      className="tabular inline-flex items-center gap-0.5 text-[12.5px] font-semibold whitespace-nowrap"
      style={{ color: good ? 'var(--text)' : 'var(--muted)' }}
    >
      {down ? (
        <ArrowDown size={13} strokeWidth={2.4} aria-hidden="true" />
      ) : (
        <ArrowUp size={13} strokeWidth={2.4} aria-hidden="true" />
      )}
      <span className="sr-only">{down ? 'turun ' : 'naik '}</span>
      {label}
    </span>
  );
}

export function HttpStatusText({ code }: { code: number }) {
  const bucket = statusBucketOf(code);
  const isError = bucket === '5xx';
  const isWarn = bucket === '4xx';
  const color = isError || isWarn ? 'var(--text)' : 'var(--muted)';

  return (
    <span
      className="font-mono-num inline-flex items-center justify-end gap-1.5 text-[13px]"
      style={{
        color,
        fontWeight: isError ? 700 : isWarn ? 600 : 500,
      }}
    >
      {isError && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: 'var(--text)' }}
          aria-hidden="true"
        />
      )}
      {isWarn && (
        <span
          className="h-1.5 w-1.5 rounded-full border-[1.5px]"
          style={{ borderColor: 'var(--text)' }}
          aria-hidden="true"
        />
      )}
      {code}
    </span>
  );
}

export function IpStatusText({ status }: { status: IpStatus }) {
  const isBlocked = status === 'diblokir';
  const isSuspicious = status === 'mencurigakan';
  const color = isBlocked || isSuspicious ? 'var(--text)' : 'var(--muted)';

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap"
      style={{
        color,
        fontWeight: isBlocked ? 700 : isSuspicious ? 600 : 500,
      }}
    >
      <span
        className="h-1.5 w-1.5 flex-none rounded-full"
        style={
          isBlocked
            ? { background: 'var(--text)' }
            : isSuspicious
              ? { border: '1.5px solid var(--text)' }
              : { background: 'var(--line)' }
        }
        aria-hidden="true"
      />
      {ipStatusLabel(status)}
    </span>
  );
}

export function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <span className="flex h-[40px] items-stretch gap-[5px]" aria-hidden="true">
      {values.map((v, idx) => (
        <span
          key={idx}
          className="relative w-[12px] overflow-hidden rounded-[4px]"
          style={{ background: 'var(--fill)' }}
        >
          <span
            className="absolute inset-x-0 bottom-0 rounded-[4px] transition-transform duration-300"
            style={{
              height: '100%',
              transform: `translateY(${fillPercentFromTop(v * 0.92, max)}%)`,
              background: idx === values.length - 1 ? 'var(--accent)' : 'var(--line)',
            }}
          />
        </span>
      ))}
    </span>
  );
}

export function MiniSpark({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, '');
  const lo = Math.min(...values);
  const hi = Math.max(...values, lo + 1);
  const pts = values.map((v, i) => {
    const x = 3 + (i / Math.max(1, values.length - 1)) * 74;
    const y = 34 - ((v - lo) / (hi - lo)) * 28;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const end = pts[pts.length - 1] ?? [77, 34];

  return (
    <svg viewBox="0 0 80 40" className="h-[40px] w-[80px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-grad`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L77 40 L3 40 Z`} fill={`url(#${id}-grad)`} />
      <path
        d={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={end[0]}
        cy={end[1]}
        r="3.2"
        fill="var(--accent)"
        stroke="var(--bg)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function MiniRing({ share }: { share: number }) {
  const clamped = Math.max(0, Math.min(1, share));
  const r = 17;
  const circ = 2 * Math.PI * r;
  return (
    <span className="relative block h-[46px] w-[46px] flex-none" aria-hidden="true">
      <svg viewBox="0 0 44 44" className="block h-full w-full -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--line)" strokeWidth="4.5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - clamped)}
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <span className="tabular absolute inset-0 grid place-items-center text-[11px] font-bold">
        {Math.round(clamped * 100)}%
      </span>
    </span>
  );
}

export function MiniEqualiser({ values }: { values: number[] }) {
  return (
    <span className="flex h-[40px] items-stretch gap-[3px]" aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={i}
          className="relative w-[5px] overflow-hidden rounded-[3px]"
          style={{ background: 'var(--fill)' }}
        >
          <span
            className="absolute inset-0 rounded-[3px] transition-transform duration-300"
            style={{
              transform: `translateY(${fillPercentFromTop(v, 1)}%)`,
              background: i === values.length - 1 ? 'var(--accent)' : 'var(--line)',
            }}
          />
        </span>
      ))}
    </span>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevActive =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = window.setTimeout(() => closeRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      prevActive?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Tutup panel detail"
        onClick={onClose}
        className="anim-fade absolute inset-0 border-0 bg-black/80"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-sheet relative flex h-full w-full max-w-[460px] flex-col overflow-hidden border-l sm:m-3 sm:h-[calc(100%-24px)] sm:rounded-[18px] sm:border"
        style={{ background: 'var(--bg)', borderColor: 'var(--line)', boxShadow: 'var(--shadow-pop)' }}
      >
        <div
          className="flex items-center justify-between gap-3 px-5 py-4"
          style={{ background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}
        >
          <h2 className="truncate text-[19px] font-bold tracking-[-0.02em]">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-9 w-9 flex-none place-items-center rounded-full border-0 transition-opacity hover:opacity-80"
            style={{ background: 'var(--fill)', color: 'var(--text)' }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="ios-scroll flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div
            className="flex items-center justify-end gap-2.5 px-5 py-3.5"
            style={{
              background: 'var(--surface)',
              borderTop: '1px solid var(--line)',
              paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
