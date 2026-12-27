import { useMemo, useState } from 'react';
import { ArrowDownUp, Download, FileText, Plus, Search, ShieldBan, ShieldCheck, Upload } from 'lucide-react';
import type { Channel, IpRecord, LogFilter, StatusBucket, TrafficLog } from '../types/traffic';
import {
  buildCsv,
  countLogBuckets,
  filterAndSortLogs,
  formatBytes,
  formatClock,
  formatNum,
  formatRelTime,
  statusLabelId,
} from '../utils/trafficLogic';
import { downloadCsvFile } from '../data/seedTraffic';
import { HttpStatusText, IosSegmented, Sheet } from './IosPrimitives';
import { AddLogSheet } from './DataSheets';

const BUCKET_TABS: { id: StatusBucket; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: '2xx', label: '2xx' },
  { id: '3xx', label: '3xx' },
  { id: '4xx', label: '4xx' },
  { id: '5xx', label: '5xx' },
];

export function LogsView({
  logs,
  ips,
  selectedLogId,
  onSelectLog,
  onToggleBlockIp,
  onAddLog,
  onOpenImport,
  onExportPdf,
  onToast,
}: {
  logs: TrafficLog[];
  ips: IpRecord[];
  selectedLogId: string | null;
  onSelectLog: (id: string | null) => void;
  onToggleBlockIp: (ip: string) => void;
  onAddLog: (log: TrafficLog) => void;
  onOpenImport: () => void;
  onExportPdf: () => void;
  onToast: (msg: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<LogFilter>({
    bucket: 'all',
    channel: 'all',
    query: '',
    sortBy: 'time',
    sortDir: 'desc',
  });

  const counts = useMemo(() => countLogBuckets(logs), [logs]);
  const rows = useMemo(() => filterAndSortLogs(logs, filter), [logs, filter]);
  const selectedLog = useMemo(
    () => logs.find((l) => l.id === selectedLogId) ?? null,
    [logs, selectedLogId]
  );

  const toggleSort = (col: LogFilter['sortBy']) => {
    setFilter((prev) => ({
      ...prev,
      sortBy: col,
      sortDir: prev.sortBy === col && prev.sortDir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const resetFilter = () => {
    setFilter({ bucket: 'all', channel: 'all', query: '', sortBy: 'time', sortDir: 'desc' });
  };

  const exportCsv = () => {
    const csv = buildCsv(
      ['ID', 'Waktu', 'Metode', 'Path', 'IP', 'Kota', 'Jalur', 'Status', 'Latensi (ms)', 'Ukuran (B)'],
      rows.map((l) => [
        l.id,
        formatClock(l.timestamp),
        l.method,
        l.path,
        l.ip,
        `${l.city}, ${l.country}`,
        l.channel.toUpperCase(),
        l.status,
        l.latencyMs,
        l.bytes,
      ])
    );
    downloadCsvFile('log-trafik.csv', csv);
    onToast(`Diekspor: ${rows.length} baris log-trafik.csv`);
  };

  const avgLatency = Math.round(
    rows.reduce((sum, l) => sum + l.latencyMs, 0) / Math.max(1, rows.length)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* 4 ringkasan angka log seperti layout Orders Corbel */}
      <section aria-label="Ringkasan log trafik" className="grid grid-cols-2 gap-4 max-sm:gap-3 xl:grid-cols-4">
        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Total log
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts.all)}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            {rows.length} sesuai filter
          </p>
        </div>

        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Sukses (2xx)
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts['2xx'])}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Respons normal
          </p>
        </div>

        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Peringatan (3xx/4xx)
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts['3xx'] + counts['4xx'])}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Redirect & akses ditolak
          </p>
        </div>

        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Error server (5xx)
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts['5xx'])}
          </p>
          <p className="tabular mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Rata-rata {avgLatency} ms
          </p>
        </div>
      </section>

      {/* Filter bar */}
      <div className="flex flex-col gap-3">
        <div className="ios-noscroll overflow-x-auto pb-0.5">
          <IosSegmented<StatusBucket>
            tabs
            label="Filter kode status"
            value={filter.bucket}
            onChange={(bucket) => setFilter((prev) => ({ ...prev, bucket }))}
            items={BUCKET_TABS}
            counts={counts}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter jalur">
            {(
              [
                ['all', 'Semua jalur'],
                ['web', 'Web'],
                ['api', 'API'],
              ] as ['all' | Channel, string][]
            ).map(([id, label]) => {
              const active = filter.channel === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter((prev) => ({ ...prev, channel: id }))}
                  className="rounded-[10px] border-0 px-3.5 py-2 text-[13px] font-semibold transition-colors"
                  style={{
                    background: active ? 'var(--text)' : 'var(--fill)',
                    color: active ? 'var(--bg)' : 'var(--text)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-[320px]">
            <span className="sr-only">Cari log trafik</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--muted)' }}
              aria-hidden="true"
            />
            <input
              className="ios-input pl-9"
              placeholder="Cari path, IP, metode, kota..."
              value={filter.query}
              onChange={(e) => setFilter((prev) => ({ ...prev, query: e.target.value }))}
            />
          </label>

          <button type="button" className="no-print ios-btn-secondary ios-btn-sm" onClick={onOpenImport}>
            <Upload size={15} aria-hidden="true" />
            Impor
          </button>

          <button type="button" className="no-print ios-btn-secondary ios-btn-sm" onClick={exportCsv}>
            <Download size={15} aria-hidden="true" />
            CSV
          </button>

          <button type="button" className="no-print ios-btn-secondary ios-btn-sm" onClick={onExportPdf}>
            <FileText size={15} aria-hidden="true" />
            PDF
          </button>

          <button type="button" className="no-print ios-btn ios-btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={15} aria-hidden="true" />
            Tambah Log
          </button>
        </div>
      </div>

      {/* Tabel penuh log trafik */}
      <section aria-label="Tabel log trafik" className="ios-group overflow-hidden">
        <div className="ios-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr
                className="text-left text-[12px]"
                style={{ color: 'var(--muted)', background: 'var(--surface-subtle)' }}
              >
                <th scope="col" className="whitespace-nowrap border-b px-5 py-3 font-semibold" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('time')}
                    className="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'time' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Waktu
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold" style={{ borderColor: 'var(--line)' }}>
                  Metode
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold" style={{ borderColor: 'var(--line)' }}>
                  Path
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-md:hidden" style={{ borderColor: 'var(--line)' }}>
                  Alamat IP
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-lg:hidden" style={{ borderColor: 'var(--line)' }}>
                  Jalur
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'status' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Status
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 text-right font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('latency')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'latency' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Latensi
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-5 py-3 text-right font-semibold max-lg:hidden" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('bytes')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'bytes' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Ukuran
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((log) => (
                <tr
                  key={log.id}
                  tabIndex={0}
                  onClick={() => onSelectLog(log.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLog(log.id);
                    }
                  }}
                  aria-label={`Log ${log.id}, ${log.method} ${log.path}, status ${log.status}`}
                  className="ios-tr cursor-pointer border-b last:border-b-0"
                  style={{ borderColor: 'var(--line)' }}
                >
                  <td className="whitespace-nowrap px-5 py-3">
                    <div className="font-mono-num text-[12.5px] font-medium">
                      {formatClock(log.timestamp)}
                    </div>
                    <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                      {formatRelTime(log.minutesAgo)}
                    </div>
                  </td>
                  <td className="font-mono-num whitespace-nowrap px-3 py-3 text-[12.5px] font-semibold">
                    {log.method}
                  </td>
                  <td className="max-w-[260px] px-3 py-3">
                    <div className="font-mono-num truncate text-[13px]">{log.path}</div>
                    <div className="text-[11.5px] md:hidden" style={{ color: 'var(--muted)' }}>
                      {log.ip} · {log.city}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 max-md:hidden">
                    <div className="font-mono-num text-[12.5px]">{log.ip}</div>
                    <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                      {log.city}, {log.country}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12.5px] font-medium max-lg:hidden" style={{ color: 'var(--muted)' }}>
                    {log.channel === 'api' ? 'API' : 'Web'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <HttpStatusText code={log.status} />
                    <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                      {statusLabelId(log.status)}
                    </div>
                  </td>
                  <td
                    className="font-mono-num whitespace-nowrap px-3 py-3 text-right text-[12.5px] max-sm:hidden"
                    style={{
                      color: log.latencyMs > 800 ? 'var(--text)' : 'var(--muted)',
                      fontWeight: log.latencyMs > 800 ? 700 : 400,
                    }}
                  >
                    {log.latencyMs} ms
                  </td>
                  <td
                    className="font-mono-num whitespace-nowrap px-5 py-3 text-right text-[12.5px] max-lg:hidden"
                    style={{ color: 'var(--muted)' }}
                  >
                    {formatBytes(log.bytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
              <p className="text-[15px] font-semibold">
                {logs.length === 0 ? 'Belum ada log trafik' : 'Tidak ada log yang cocok'}
              </p>
              <p className="max-w-sm text-[13.5px]" style={{ color: 'var(--muted)' }}>
                {logs.length === 0
                  ? 'Impor file CSV/JSON dari server atau tambahkan log pertama secara manual.'
                  : 'Coba ubah kode status, jalur, atau kata kunci pencarian.'}
              </p>
              <div className="no-print mt-2 flex flex-wrap justify-center gap-2">
                {logs.length === 0 ? (
                  <>
                    <button type="button" className="ios-btn ios-btn-sm" onClick={onOpenImport}>
                      <Upload size={14} aria-hidden="true" />
                      Impor CSV / JSON
                    </button>
                    <button type="button" className="ios-btn-secondary ios-btn-sm" onClick={() => setShowAdd(true)}>
                      <Plus size={14} aria-hidden="true" />
                      Tambah Log
                    </button>
                  </>
                ) : (
                  <button type="button" className="ios-btn-secondary ios-btn-sm" onClick={resetFilter}>
                    Reset filter
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <AddLogSheet open={showAdd} onClose={() => setShowAdd(false)} onAdd={onAddLog} />

      <LogDetailSheet
        log={selectedLog}
        ipRecord={selectedLog ? ips.find((i) => i.ip === selectedLog.ip) : undefined}
        onClose={() => onSelectLog(null)}
        onToggleBlockIp={onToggleBlockIp}
      />
    </div>
  );
}

export function LogDetailSheet({
  log,
  ipRecord,
  onClose,
  onToggleBlockIp,
}: {
  log: TrafficLog | null;
  ipRecord?: IpRecord;
  onClose: () => void;
  onToggleBlockIp: (ip: string) => void;
}) {
  const isBlocked = ipRecord?.status === 'diblokir';

  return (
    <Sheet
      open={!!log}
      onClose={onClose}
      title={log ? `Detail ${log.id}` : 'Detail Log'}
      footer={
        log && (
          <>
            <button type="button" className="ios-btn-secondary ios-btn-sm" onClick={onClose}>
              Tutup
            </button>
            <button
              type="button"
              onClick={() => onToggleBlockIp(log.ip)}
              className="ios-btn ios-btn-sm"
              style={{
                background: isBlocked ? 'var(--accent)' : 'var(--text)',
                color: isBlocked ? '#fff' : 'var(--bg)',
              }}
            >
              {isBlocked ? (
                <>
                  <ShieldCheck size={15} aria-hidden="true" />
                  Buka blokir IP
                </>
              ) : (
                <>
                  <ShieldBan size={15} aria-hidden="true" />
                  Blokir IP ini
                </>
              )}
            </button>
          </>
        )
      }
    >
      {log && (
        <div className="flex flex-col gap-5">
          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Ringkasan request
            </h2>
            <div className="ios-group-list">
              <div className="ios-row">
                <span>Status</span>
                <span className="flex items-center gap-2">
                  <HttpStatusText code={log.status} />
                  <span style={{ color: 'var(--muted)' }}>{statusLabelId(log.status)}</span>
                </span>
              </div>
              <div className="ios-row">
                <span>Metode</span>
                <span className="font-mono-num font-semibold">{log.method}</span>
              </div>
              <div className="ios-row">
                <span>Path</span>
                <span className="font-mono-num max-w-[230px] truncate text-[13px]" style={{ color: 'var(--muted)' }}>
                  {log.path}
                </span>
              </div>
              <div className="ios-row">
                <span>Jalur</span>
                <span style={{ color: 'var(--muted)' }}>{log.channel === 'api' ? 'API' : 'Web'}</span>
              </div>
              <div className="ios-row">
                <span>Waktu</span>
                <span className="font-mono-num text-[13px]" style={{ color: 'var(--muted)' }}>
                  {formatClock(log.timestamp)} · {formatRelTime(log.minutesAgo)}
                </span>
              </div>
              <div className="ios-row">
                <span>Latensi</span>
                <span className="font-mono-num text-[13px]" style={{ color: log.latencyMs > 800 ? 'var(--text)' : 'var(--muted)', fontWeight: log.latencyMs > 800 ? 700 : 400 }}>
                  {log.latencyMs} ms
                </span>
              </div>
              <div className="ios-row">
                <span>Ukuran respons</span>
                <span className="font-mono-num text-[13px]" style={{ color: 'var(--muted)' }}>
                  {formatBytes(log.bytes)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Sumber klien
            </h2>
            <div className="ios-group-list">
              <div className="ios-row">
                <span>Alamat IP</span>
                <span className="font-mono-num text-[13px] font-semibold">{log.ip}</span>
              </div>
              <div className="ios-row">
                <span>Lokasi</span>
                <span style={{ color: 'var(--muted)' }}>
                  {log.city}, {log.country}
                </span>
              </div>
              <div className="ios-row">
                <span>Status IP</span>
                <span
                  className="text-[13.5px] font-semibold"
                  style={{ color: isBlocked ? 'var(--text)' : 'var(--muted)' }}
                >
                  {isBlocked ? 'Diblokir' : 'Diizinkan'}
                </span>
              </div>
              <div className="ios-row">
                <span>Referer</span>
                <span className="font-mono-num max-w-[210px] truncate text-[12.5px]" style={{ color: 'var(--muted)' }}>
                  {log.referer}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              User Agent
            </h2>
            <div className="ios-group p-4">
              <p className="font-mono-num break-all text-[12.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                {log.userAgent}
              </p>
            </div>
          </div>

          {log.note && (
            <div>
              <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
                Catatan sistem
              </h2>
              <div className="ios-group p-4">
                <p className="text-[13.5px]">{log.note}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
