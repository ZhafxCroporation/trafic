import { ArrowRight, Download, FileText, Upload } from 'lucide-react';
import type { IpRecord, TrafficLog, TrafficScope, ViewId } from '../types/traffic';
import {
  buildCsv,
  channelLabel,
  computeDashboardMetrics,
  formatBytes,
  formatClock,
  formatNum,
  formatPct,
  formatRelTime,
} from '../utils/trafficLogic';
import { YEAR, downloadCsvFile } from '../data/seedTraffic';
import {
  HttpStatusText,
  IosSegmented,
  IosSwitch,
  IpStatusText,
  MiniBars,
  MiniEqualiser,
  MiniRing,
  MiniSpark,
} from './IosPrimitives';
import { PerformanceGauge, SourceDonut, TrafficHeatmap, VolumeBarChart } from './TrafficCharts';

export function OverviewView({
  scope,
  onScopeChange,
  logs,
  ips,
  onNavigate,
  onSelectLog,
  onSelectIp,
  onToggleBlockIp,
  onOpenImport,
  onExportPdf,
  onToast,
}: {
  scope: TrafficScope;
  onScopeChange: (scope: TrafficScope) => void;
  logs: TrafficLog[];
  ips: IpRecord[];
  onNavigate: (view: ViewId) => void;
  onSelectLog: (id: string) => void;
  onSelectIp: (ip: string) => void;
  onToggleBlockIp: (ip: string) => void;
  onOpenImport: () => void;
  onExportPdf: () => void;
  onToast: (msg: string) => void;
}) {
  const m = computeDashboardMetrics(logs, ips, scope);
  const recentLogs = logs
    .filter((l) => scope === 'all' || l.channel === scope)
    .slice(0, 6);
  const topIps = [...ips].sort((a, b) => b.totalRequests - a.totalRequests).slice(0, 5);
  const hasData = logs.length > 0 || ips.length > 0;

  const handleExportCsv = () => {
    const csv = buildCsv(
      ['Metrik', 'Nilai', 'Cakupan', 'Tahun'],
      [
        ['Total request', m.totalRequests, channelLabel(scope), YEAR],
        ['IP unik', m.uniqueIps, channelLabel(scope), YEAR],
        ['Rasio error', formatPct(m.errorRate, 1), channelLabel(scope), YEAR],
        ['Latensi rata-rata (ms)', m.avgLatencyMs, channelLabel(scope), YEAR],
        ['Skor performa', hasData ? `${m.healthScore}/100` : '-', channelLabel(scope), YEAR],
        ['IP diblokir', m.blockedIps, channelLabel(scope), YEAR],
      ]
    );
    const filename = `ringkasan-trafik-${scope}-${YEAR}.csv`;
    downloadCsvFile(filename, csv);
    onToast(`Diekspor: ${filename}`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="max-sm:w-full max-sm:[&>.ios-seg]:flex max-sm:[&>.ios-seg]:w-full">
          <IosSegmented<TrafficScope>
            tabs
            label="Cakupan trafik"
            value={scope}
            onChange={onScopeChange}
            items={[
              { id: 'all', label: 'Semua' },
              { id: 'web', label: 'Web' },
              { id: 'api', label: 'API' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          <button
            type="button"
            className="ios-btn-secondary ios-btn-sm max-sm:flex-1"
            onClick={onOpenImport}
          >
            <Upload size={15} aria-hidden="true" />
            Impor
          </button>
          <button
            type="button"
            className="ios-btn-secondary ios-btn-sm max-sm:flex-1"
            onClick={handleExportCsv}
          >
            <Download size={15} aria-hidden="true" />
            CSV
          </button>
          <button
            type="button"
            className="ios-btn ios-btn-sm max-sm:flex-1"
            onClick={onExportPdf}
          >
            <FileText size={15} aria-hidden="true" />
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* Bento Grid 12 kolom */}
      <div className="grid grid-cols-12 gap-4">
        {/* Row 1: 4 KPI cards */}
        <section
          aria-label="Angka utama trafik"
          className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-3 lg:grid-cols-4"
        >
          <article className="ios-group flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
              Total request
            </h2>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular truncate text-[26px] font-bold leading-tight tracking-[-0.025em]">
                  {formatNum(m.totalRequests)}
                </p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--muted)' }}>
                  {logs.length} log tercatat
                </p>
              </div>
              <div className="max-sm:hidden">
                <MiniBars values={m.last3Months} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="no-print inline-flex items-center justify-between border-0 border-t bg-transparent px-0 pb-0 pt-2.5 text-left text-[12.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ borderColor: 'var(--line)', color: 'var(--accent)' }}
            >
              Lihat log
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </article>

          <article className="ios-group flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
              Latensi rata-rata
            </h2>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular truncate text-[26px] font-bold leading-tight tracking-[-0.025em]">
                  {m.avgLatencyMs} ms
                </p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--muted)' }}>
                  {logs.length > 0 ? 'dari semua log' : 'belum ada data'}
                </p>
              </div>
              <div className="max-sm:hidden">
                <MiniSpark values={m.sparkline} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="no-print inline-flex items-center justify-between border-0 border-t bg-transparent px-0 pb-0 pt-2.5 text-left text-[12.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ borderColor: 'var(--line)', color: 'var(--accent)' }}
            >
              Rincian latensi
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </article>

          <article className="ios-group flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
              IP unik
            </h2>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular truncate text-[26px] font-bold leading-tight tracking-[-0.025em]">
                  {formatNum(m.uniqueIps)}
                </p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--muted)' }}>
                  {m.blockedIps} diblokir
                </p>
              </div>
              <div className="max-sm:hidden">
                <MiniRing share={m.uniqueIps > 0 ? (m.uniqueIps - m.blockedIps) / m.uniqueIps : 0} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ips')}
              className="no-print inline-flex items-center justify-between border-0 border-t bg-transparent px-0 pb-0 pt-2.5 text-left text-[12.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ borderColor: 'var(--line)', color: 'var(--accent)' }}
            >
              Daftar IP
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </article>

          <article className="ios-group flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
              Rasio error
            </h2>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular truncate text-[26px] font-bold leading-tight tracking-[-0.025em]">
                  {formatPct(m.errorRate, 1)}
                </p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--muted)' }}>
                  4xx / 5xx
                </p>
              </div>
              <div className="max-sm:hidden">
                <MiniEqualiser values={m.eqSeries} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="no-print inline-flex items-center justify-between border-0 border-t bg-transparent px-0 pb-0 pt-2.5 text-left text-[12.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ borderColor: 'var(--line)', color: 'var(--accent)' }}
            >
              Cek log error
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </article>
        </section>

        {/* Row 2: Gauge (4) + Volume Bar Chart (8) */}
        <div className="col-span-12 lg:col-span-4">
          <PerformanceGauge
            score={m.healthScore}
            hasData={hasData}
            title={m.noteTitle}
            desc={m.noteDesc}
            onReviewIps={() => onNavigate('ips')}
          />
        </div>
        <div className="col-span-12 lg:col-span-8">
          <VolumeBarChart series={m.monthlySeries} />
        </div>

        {/* Row 3: Heatmap (7) + Donut (5) */}
        <div className="col-span-12 lg:col-span-7">
          <TrafficHeatmap grid={m.heatmap} />
        </div>
        <div className="col-span-12 lg:col-span-5">
          <SourceDonut
            label={scope === 'all' ? 'Sumber trafik' : `Distribusi ${channelLabel(scope)}`}
            total={m.splitTotal}
            parts={m.splitParts}
          />
        </div>

        {/* Row 4: Tabel Log Trafik Terbaru */}
        <section aria-label="Log trafik terbaru" className="ios-group col-span-12 overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-5 py-4"
            style={{ borderBottom: '1px solid var(--line)' }}
          >
            <div>
              <h2>Log trafik terbaru</h2>
              <p className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                {recentLogs.length > 0
                  ? 'Klik baris untuk melihat detail header dan status request'
                  : 'Belum ada data log yang dicatat atau diimpor'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="no-print inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[13.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ color: 'var(--accent)' }}
            >
              Semua log ({logs.length})
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {recentLogs.length > 0 ? (
            <div className="ios-scroll overflow-x-auto">
              <table className="w-full border-collapse text-[13.5px]">
                <thead>
                  <tr
                    className="text-left text-[12px]"
                    style={{ color: 'var(--muted)', background: 'var(--surface-subtle)' }}
                  >
                    <th scope="col" className="whitespace-nowrap border-b px-5 py-2.5 font-semibold" style={{ borderColor: 'var(--line)' }}>Waktu</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--line)' }}>Metode</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--line)' }}>Path</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold max-md:hidden" style={{ borderColor: 'var(--line)' }}>Alamat IP</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>Status</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 text-right font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>Latensi</th>
                    <th scope="col" className="whitespace-nowrap border-b px-5 py-2.5 text-right font-semibold max-lg:hidden" style={{ borderColor: 'var(--line)' }}>Ukuran</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log) => (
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
                      className="ios-tr cursor-pointer border-b last:border-b-0"
                      style={{ borderColor: 'var(--line)' }}
                    >
                      <td className="font-mono-num whitespace-nowrap px-5 py-3 text-[12.5px]" style={{ color: 'var(--muted)' }}>
                        {formatClock(log.timestamp)}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3 py-3 text-[12.5px] font-semibold">
                        {log.method}
                      </td>
                      <td className="font-mono-num max-w-[260px] truncate px-3 py-3 text-[13px]">
                        {log.path}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3 py-3 text-[12.5px] max-md:hidden" style={{ color: 'var(--muted)' }}>
                        {log.ip}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <HttpStatusText code={log.status} />
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3 py-3 text-right text-[12.5px] max-sm:hidden" style={{ color: log.latencyMs > 800 ? 'var(--text)' : 'var(--muted)', fontWeight: log.latencyMs > 800 ? 700 : 400 }}>
                        {log.latencyMs} ms
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-5 py-3 text-right text-[12.5px] max-lg:hidden" style={{ color: 'var(--muted)' }}>
                        {formatBytes(log.bytes)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-[14.5px] font-semibold">Belum ada log trafik</p>
              <p className="max-w-md text-[13px]" style={{ color: 'var(--muted)' }}>
                Impor file CSV/JSON log server atau tambahkan log pertama secara manual di halaman Log Trafik.
              </p>
              <div className="no-print mt-2 flex gap-2">
                <button type="button" className="ios-btn ios-btn-sm" onClick={onOpenImport}>
                  <Upload size={14} aria-hidden="true" />
                  Impor CSV / JSON
                </button>
                <button type="button" className="ios-btn-secondary ios-btn-sm" onClick={() => onNavigate('logs')}>
                  Buka Log Trafik
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Row 5: Tabel Alamat IP Teratas */}
        <section aria-label="Alamat IP teratas" className="ios-group col-span-12 overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-5 py-4"
            style={{ borderBottom: '1px solid var(--line)' }}
          >
            <div>
              <h2>Alamat IP teratas</h2>
              <p className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                {topIps.length > 0
                  ? 'Gunakan sakelar untuk memblokir atau membuka akses IP seketika'
                  : 'Belum ada aturan atau alamat IP yang tersimpan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ips')}
              className="no-print inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[13.5px] font-semibold transition-opacity hover:opacity-75"
              style={{ color: 'var(--accent)' }}
            >
              Semua IP ({ips.length})
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {topIps.length > 0 ? (
            <div className="ios-scroll overflow-x-auto">
              <table className="w-full border-collapse text-[13.5px]">
                <thead>
                  <tr
                    className="text-left text-[12px]"
                    style={{ color: 'var(--muted)', background: 'var(--surface-subtle)' }}
                  >
                    <th scope="col" className="whitespace-nowrap border-b px-5 py-2.5 font-semibold" style={{ borderColor: 'var(--line)' }}>Alamat IP</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold max-md:hidden" style={{ borderColor: 'var(--line)' }}>Lokasi / ISP</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>Request</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 text-right font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>Error</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold max-lg:hidden" style={{ borderColor: 'var(--line)' }}>Terakhir aktif</th>
                    <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>Status</th>
                    <th scope="col" className="no-print whitespace-nowrap border-b px-5 py-2.5 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>Blokir</th>
                  </tr>
                </thead>
                <tbody>
                  {topIps.map((item) => (
                    <tr
                      key={item.ip}
                      className="ios-tr border-b last:border-b-0"
                      style={{ borderColor: 'var(--line)' }}
                    >
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectIp(item.ip)}
                          className="font-mono-num border-0 bg-transparent p-0 text-left text-[13px] font-semibold hover:underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          {item.ip}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 max-md:hidden">
                        <div className="text-[13px] font-medium">
                          {item.city}, {item.country}
                        </div>
                        <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                          {item.isp} · {item.asn}
                        </div>
                      </td>
                      <td className="tabular whitespace-nowrap px-3 py-3 text-right font-semibold">
                        {formatNum(item.totalRequests)}
                      </td>
                      <td className="tabular whitespace-nowrap px-3 py-3 text-right max-sm:hidden" style={{ color: item.errorRate >= 0.2 ? 'var(--text)' : 'var(--muted)', fontWeight: item.errorRate >= 0.2 ? 700 : 400 }}>
                        {formatPct(item.errorRate, 1)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[12.5px] max-lg:hidden" style={{ color: 'var(--muted)' }}>
                        {formatRelTime(item.lastSeenMin)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 max-sm:hidden">
                        <IpStatusText status={item.status} />
                      </td>
                      <td className="no-print whitespace-nowrap px-5 py-3 text-right">
                        <div className="flex justify-end">
                          <IosSwitch
                            checked={item.status === 'diblokir'}
                            onChange={() => onToggleBlockIp(item.ip)}
                            label={`Blokir IP ${item.ip}`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-[14.5px] font-semibold">Daftar IP masih kosong</p>
              <p className="max-w-md text-[13px]" style={{ color: 'var(--muted)' }}>
                Tambahkan alamat IP untuk dipantau atau diblokir dari menu Daftar IP.
              </p>
              <button type="button" className="no-print ios-btn-secondary ios-btn-sm mt-2" onClick={() => onNavigate('ips')}>
                Buka Daftar IP
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
