import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDownUp, Download, FileText, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { IpFilter, IpKind, IpRecord, IpStatus, TrafficLog } from '../types/traffic';
import {
  buildCsv,
  countIpStatuses,
  filterAndSortIps,
  formatClock,
  formatNum,
  formatPct,
  formatRelTime,
  ipStatusLabel,
  isValidIpv4,
} from '../utils/trafficLogic';
import { downloadCsvFile } from '../data/seedTraffic';
import {
  HttpStatusText,
  IosSegmented,
  IosSwitch,
  IpStatusText,
  MiniSpark,
  Sheet,
} from './IosPrimitives';

const STATUS_TABS: { id: 'all' | IpStatus; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'mencurigakan', label: 'Mencurigakan' },
  { id: 'diblokir', label: 'Diblokir' },
];

export function IpsView({
  ips,
  logs,
  selectedIpAddress,
  onSelectIp,
  onToggleBlockIp,
  onAddIp,
  onDeleteIp,
  onOpenLog,
  onOpenImport,
  onExportPdf,
  onToast,
}: {
  ips: IpRecord[];
  logs: TrafficLog[];
  selectedIpAddress: string | null;
  onSelectIp: (ip: string | null) => void;
  onToggleBlockIp: (ip: string) => void;
  onAddIp: (record: IpRecord) => void;
  onDeleteIp: (ip: string) => void;
  onOpenLog: (id: string) => void;
  onOpenImport: () => void;
  onExportPdf: () => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<IpFilter>({
    status: 'all',
    kind: 'all',
    query: '',
    sortBy: 'requests',
    sortDir: 'desc',
  });
  const [showAdd, setShowAdd] = useState(false);

  const counts = useMemo(() => countIpStatuses(ips), [ips]);
  const rows = useMemo(() => filterAndSortIps(ips, filter), [ips, filter]);
  const selectedIp = useMemo(
    () => ips.find((item) => item.ip === selectedIpAddress) ?? null,
    [ips, selectedIpAddress]
  );

  const toggleSort = (col: IpFilter['sortBy']) => {
    setFilter((prev) => ({
      ...prev,
      sortBy: col,
      sortDir: prev.sortBy === col && prev.sortDir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const resetFilter = () => {
    setFilter({ status: 'all', kind: 'all', query: '', sortBy: 'requests', sortDir: 'desc' });
  };

  const exportCsv = () => {
    const csv = buildCsv(
      ['Alamat IP', 'Kota', 'Negara', 'ISP', 'ASN', 'Tipe', 'Total Request', 'Req/Mnt', 'Error Rate', 'Status'],
      rows.map((r) => [
        r.ip,
        r.city,
        r.country,
        r.isp,
        r.asn,
        r.kind,
        r.totalRequests,
        r.requestsPerMin,
        formatPct(r.errorRate, 1),
        ipStatusLabel(r.status),
      ])
    );
    downloadCsvFile('daftar-ip.csv', csv);
    onToast(`Diekspor: ${rows.length} baris daftar-ip.csv`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 4 ringkasan angka IP */}
      <section aria-label="Ringkasan alamat IP" className="grid grid-cols-2 gap-4 max-sm:gap-3 xl:grid-cols-4">
        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Total IP tercatat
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
            Aktif & aman
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts.aktif)}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Trafik normal
          </p>
        </div>

        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Mencurigakan
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts.mencurigakan)}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Perlu dipantau
          </p>
        </div>

        <div className="ios-group p-4 sm:p-5">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>
            Diblokir
          </p>
          <p className="tabular mt-1 text-[26px] font-bold tracking-[-0.025em]">
            {formatNum(counts.diblokir)}
          </p>
          <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Akses ditolak
          </p>
        </div>
      </section>

      {/* Filter & aksi */}
      <div className="flex flex-col gap-3">
        <div className="ios-noscroll overflow-x-auto pb-0.5">
          <IosSegmented<'all' | IpStatus>
            tabs
            label="Filter status IP"
            value={filter.status}
            onChange={(status) => setFilter((prev) => ({ ...prev, status }))}
            items={STATUS_TABS}
            counts={counts}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter tipe klien">
            {(['all', 'Pengguna', 'Crawler', 'Bot'] as ('all' | IpKind)[]).map((kind) => {
              const active = filter.kind === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter((prev) => ({ ...prev, kind }))}
                  className="rounded-[10px] border-0 px-3.5 py-2 text-[13px] font-semibold transition-colors"
                  style={{
                    background: active ? 'var(--text)' : 'var(--fill)',
                    color: active ? 'var(--bg)' : 'var(--text)',
                  }}
                >
                  {kind === 'all' ? 'Semua tipe' : kind}
                </button>
              );
            })}
          </div>

          <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-[300px]">
            <span className="sr-only">Cari alamat IP</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--muted)' }}
              aria-hidden="true"
            />
            <input
              className="ios-input pl-9"
              placeholder="Cari IP, negara, ISP, ASN..."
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
            <Plus size={16} aria-hidden="true" />
            Tambah IP
          </button>
        </div>
      </div>

      {/* Tabel IP penuh */}
      <section aria-label="Tabel daftar IP" className="ios-group overflow-hidden">
        <div className="ios-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr
                className="text-left text-[12px]"
                style={{ color: 'var(--muted)', background: 'var(--surface-subtle)' }}
              >
                <th scope="col" className="whitespace-nowrap border-b px-5 py-3 font-semibold" style={{ borderColor: 'var(--line)' }}>
                  Alamat IP
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-md:hidden" style={{ borderColor: 'var(--line)' }}>
                  Lokasi / ISP
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-lg:hidden" style={{ borderColor: 'var(--line)' }}>
                  Tipe
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('requests')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'requests' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Request
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 text-right font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('rpm')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'rpm' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Req/mnt
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 text-right font-semibold max-sm:hidden" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('errorRate')}
                    className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'errorRate' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Error
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-xl:hidden" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => toggleSort('lastSeen')}
                    className="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold"
                    style={{ color: filter.sortBy === 'lastSeen' ? 'var(--text)' : 'var(--muted)' }}
                  >
                    Terakhir aktif
                    <ArrowDownUp size={12} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-3 py-3 font-semibold max-md:hidden" style={{ borderColor: 'var(--line)' }}>
                  Status
                </th>
                <th scope="col" className="whitespace-nowrap border-b px-5 py-3 text-right font-semibold" style={{ borderColor: 'var(--line)' }}>
                  Blokir
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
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
                    <div className="text-[11.5px] md:hidden" style={{ color: 'var(--muted)' }}>
                      {item.city}, {item.country} · <IpStatusText status={item.status} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 max-md:hidden">
                    <div className="text-[13px] font-medium">
                      {item.city}, {item.country}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      {item.isp} · {item.asn}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[13px] max-lg:hidden" style={{ color: 'var(--muted)' }}>
                    {item.kind}
                  </td>
                  <td className="tabular whitespace-nowrap px-3 py-3 text-right font-semibold">
                    {formatNum(item.totalRequests)}
                  </td>
                  <td className="tabular whitespace-nowrap px-3 py-3 text-right max-sm:hidden" style={{ color: item.requestsPerMin > 120 ? 'var(--text)' : 'var(--muted)', fontWeight: item.requestsPerMin > 120 ? 700 : 400 }}>
                    {formatNum(item.requestsPerMin)}
                  </td>
                  <td className="tabular whitespace-nowrap px-3 py-3 text-right max-sm:hidden" style={{ color: item.errorRate >= 0.2 ? 'var(--text)' : 'var(--muted)', fontWeight: item.errorRate >= 0.2 ? 700 : 400 }}>
                    {formatPct(item.errorRate, 1)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12.5px] max-xl:hidden" style={{ color: 'var(--muted)' }}>
                    {formatRelTime(item.lastSeenMin)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 max-md:hidden">
                    <IpStatusText status={item.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="flex justify-end">
                      <IosSwitch
                        danger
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

          {rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
              <p className="text-[15px] font-semibold">
                {ips.length === 0 ? 'Daftar IP masih kosong' : 'Tidak ada alamat IP ditemukan'}
              </p>
              <p className="max-w-sm text-[13.5px]" style={{ color: 'var(--muted)' }}>
                {ips.length === 0
                  ? 'Tambahkan aturan IP baru atau impor daftar IP dari file CSV/JSON.'
                  : 'Coba ubah filter status, tipe klien, atau kata kunci pencarian.'}
              </p>
              <div className="no-print mt-2 flex flex-wrap justify-center gap-2">
                {ips.length === 0 ? (
                  <>
                    <button type="button" className="ios-btn ios-btn-sm" onClick={() => setShowAdd(true)}>
                      <Plus size={14} aria-hidden="true" />
                      Tambah IP
                    </button>
                    <button type="button" className="ios-btn-secondary ios-btn-sm" onClick={onOpenImport}>
                      <Upload size={14} aria-hidden="true" />
                      Impor CSV / JSON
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

      <AddIpSheet
        open={showAdd}
        existingIps={ips}
        onClose={() => setShowAdd(false)}
        onAdd={(record) => {
          onAddIp(record);
          setShowAdd(false);
        }}
      />

      <IpDetailSheet
        ip={selectedIp}
        relatedLogs={selectedIp ? logs.filter((l) => l.ip === selectedIp.ip) : []}
        onClose={() => onSelectIp(null)}
        onToggleBlockIp={onToggleBlockIp}
        onDeleteIp={(addr) => {
          onDeleteIp(addr);
          onSelectIp(null);
        }}
        onOpenLog={(logId) => {
          onSelectIp(null);
          onOpenLog(logId);
        }}
      />
    </div>
  );
}

function AddIpSheet({
  open,
  existingIps,
  onClose,
  onAdd,
}: {
  open: boolean;
  existingIps: IpRecord[];
  onClose: () => void;
  onAdd: (record: IpRecord) => void;
}) {
  const [ip, setIp] = useState('');
  const [city, setCity] = useState('Jakarta');
  const [isp, setIsp] = useState('Aturan Manual');
  const [kind, setKind] = useState<IpKind>('Bot');
  const [status, setStatus] = useState<IpStatus>('diblokir');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = ip.trim();
    if (!isValidIpv4(cleaned)) {
      setError('Masukkan alamat IPv4 yang valid (contoh: 203.0.113.45).');
      return;
    }
    if (existingIps.some((item) => item.ip === cleaned)) {
      setError('Alamat IP tersebut sudah ada di dalam daftar.');
      return;
    }

    onAdd({
      ip: cleaned,
      city: city.trim() || 'Tidak diketahui',
      country: 'ID',
      isp: isp.trim() || 'Aturan Manual',
      asn: 'MANUAL',
      kind,
      totalRequests: 0,
      requestsPerMin: 0,
      errorRate: 0,
      bandwidthKb: 0,
      lastSeenMin: 0,
      status,
      hourlyPattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      note: note.trim() || 'Ditambahkan secara manual melalui daftar IP.',
      isCustom: true,
    });

    setIp('');
    setNote('');
    setError(null);
  };

  return (
    <Sheet
      open={open}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Tambah aturan IP"
      footer={
        <>
          <button
            type="button"
            className="ios-btn-secondary ios-btn-sm"
            onClick={() => {
              setError(null);
              onClose();
            }}
          >
            Batal
          </button>
          <button type="submit" form="add-ip-form" className="ios-btn ios-btn-sm">
            Simpan aturan
          </button>
        </>
      }
    >
      <form id="add-ip-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Informasi IP
          </h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Alamat IP</span>
              <input
                className="font-mono-num"
                placeholder="203.0.113.45"
                value={ip}
                onChange={(e) => {
                  setIp(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={!!error}
                autoFocus
              />
            </label>
            <label className="ios-row">
              <span>Kota</span>
              <input
                placeholder="Jakarta"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>
            <label className="ios-row">
              <span>ISP / Label</span>
              <input
                placeholder="Nama jaringan"
                value={isp}
                onChange={(e) => setIsp(e.target.value)}
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-2 px-4 text-[13px] font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </div>

        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Klasifikasi & tindakan
          </h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Tipe klien</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as IpKind)}>
                <option value="Pengguna">Pengguna</option>
                <option value="Crawler">Crawler</option>
                <option value="Bot">Bot</option>
              </select>
            </label>
            <label className="ios-row">
              <span>Status awal</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as IpStatus)}>
                <option value="diblokir">Diblokir</option>
                <option value="mencurigakan">Mencurigakan</option>
                <option value="aktif">Aktif (Diizinkan)</option>
              </select>
            </label>
          </div>
        </div>

        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Catatan
          </h2>
          <div className="ios-group p-3.5">
            <textarea
              rows={3}
              className="w-full resize-none border-0 bg-transparent text-[14.5px] outline-none"
              placeholder="Alasan pemblokiran atau izin khusus..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </Sheet>
  );
}

export function IpDetailSheet({
  ip,
  relatedLogs,
  onClose,
  onToggleBlockIp,
  onDeleteIp,
  onOpenLog,
}: {
  ip: IpRecord | null;
  relatedLogs: TrafficLog[];
  onClose: () => void;
  onToggleBlockIp: (ip: string) => void;
  onDeleteIp: (ip: string) => void;
  onOpenLog: (id: string) => void;
}) {
  return (
    <Sheet
      open={!!ip}
      onClose={onClose}
      title={ip ? ip.ip : 'Detail IP'}
      footer={
        ip && (
          <button type="button" className="ios-btn ios-btn-sm" onClick={onClose}>
            Selesai
          </button>
        )
      }
    >
      {ip && (
        <div className="flex flex-col gap-5">
          <div className="ios-group flex items-center justify-between gap-4 p-4">
            <div>
              <div className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                Pola 12 jam terakhir
              </div>
              <div className="tabular mt-0.5 text-[24px] font-bold tracking-[-0.02em]">
                {formatNum(ip.totalRequests)}{' '}
                <span className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>
                  req
                </span>
              </div>
            </div>
            <MiniSpark values={ip.hourlyPattern} />
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Kontrol akses
            </h2>
            <div className="ios-group-list">
              <div className="ios-row">
                <span>Status saat ini</span>
                <IpStatusText status={ip.status} />
              </div>
              <div className="ios-row">
                <span>Blokir alamat IP ini</span>
                <IosSwitch
                  danger
                  checked={ip.status === 'diblokir'}
                  onChange={() => onToggleBlockIp(ip.ip)}
                  label={`Blokir IP ${ip.ip}`}
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Detail jaringan
            </h2>
            <div className="ios-group-list">
              <div className="ios-row">
                <span>Lokasi</span>
                <span style={{ color: 'var(--muted)' }}>
                  {ip.city}, {ip.country}
                </span>
              </div>
              <div className="ios-row">
                <span>ISP</span>
                <span style={{ color: 'var(--muted)' }}>{ip.isp}</span>
              </div>
              <div className="ios-row">
                <span>ASN</span>
                <span className="font-mono-num text-[13px]" style={{ color: 'var(--muted)' }}>
                  {ip.asn}
                </span>
              </div>
              <div className="ios-row">
                <span>Tipe klien</span>
                <span style={{ color: 'var(--muted)' }}>{ip.kind}</span>
              </div>
              <div className="ios-row">
                <span>Kecepatan</span>
                <span className="tabular" style={{ color: 'var(--muted)' }}>
                  {formatNum(ip.requestsPerMin)} req/mnt
                </span>
              </div>
              <div className="ios-row">
                <span>Rasio error</span>
                <span className="tabular" style={{ color: ip.errorRate >= 0.2 ? 'var(--text)' : 'var(--muted)', fontWeight: ip.errorRate >= 0.2 ? 700 : 400 }}>
                  {formatPct(ip.errorRate, 1)}
                </span>
              </div>
              <div className="ios-row">
                <span>Terakhir aktif</span>
                <span style={{ color: 'var(--muted)' }}>{formatRelTime(ip.lastSeenMin)}</span>
              </div>
            </div>
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Catatan
            </h2>
            <div className="ios-group p-4">
              <p className="text-[13.5px] leading-relaxed">{ip.note || 'Tidak ada catatan.'}</p>
            </div>
          </div>

          <div>
            <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
              Log terbaru ({relatedLogs.length})
            </h2>
            <div className="ios-group-list">
              {relatedLogs.length > 0 ? (
                relatedLogs.slice(0, 5).map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => onOpenLog(log.id)}
                    className="ios-row w-full border-0 bg-transparent text-left transition-opacity hover:opacity-75"
                  >
                    <span className="min-w-0 flex-1 pr-3">
                      <span className="font-mono-num block truncate text-[13px] font-medium">
                        {log.method} {log.path}
                      </span>
                      <span className="font-mono-num text-[11.5px]" style={{ color: 'var(--muted)' }}>
                        {formatClock(log.timestamp)} · {log.latencyMs} ms
                      </span>
                    </span>
                    <HttpStatusText code={log.status} />
                  </button>
                ))
              ) : (
                <div className="ios-row">
                  <span className="text-[13.5px]" style={{ color: 'var(--muted)' }}>
                    Belum ada log terbaru dari IP ini.
                  </span>
                </div>
              )}
            </div>
          </div>

          {ip.isCustom && (
            <button
              type="button"
              onClick={() => onDeleteIp(ip.ip)}
              className="ios-btn-plain flex items-center justify-center gap-2"
            >
              <Trash2 size={16} aria-hidden="true" />
              Hapus aturan IP
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
