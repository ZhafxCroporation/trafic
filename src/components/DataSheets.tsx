import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import type { Channel, HttpMethod, IpRecord, TrafficLog } from '../types/traffic';
import { isValidIpv4, parseImportText } from '../utils/trafficLogic';
import { CSV_TEMPLATE_IPS, CSV_TEMPLATE_LOGS, downloadCsvFile } from '../data/seedTraffic';
import { Sheet } from './IosPrimitives';

export function ImportDataSheet({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (logs: TrafficLog[], ips: IpRecord[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setText(content);
      setError(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = parseImportText(text);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.logs.length === 0 && res.ips.length === 0) {
      setError('Tidak ditemukan baris data valid untuk diimpor.');
      return;
    }
    onImport(res.logs, res.ips);
    setText('');
    setError(null);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Impor data CSV / JSON"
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
          <button type="submit" form="import-data-form" className="ios-btn ios-btn-sm">
            Impor sekarang
          </button>
        </>
      }
    >
      <form id="import-data-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="ios-group p-4">
          <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
            Pilih file <strong style={{ color: 'var(--text)' }}>.csv</strong> atau{' '}
            <strong style={{ color: 'var(--text)' }}>.json</strong> asli dari server atau log aksesmu, atau tempel langsung di kolom bawah.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,.txt"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              className="ios-btn-secondary ios-btn-sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} aria-hidden="true" />
              Pilih file
            </button>
            <button
              type="button"
              className="ios-btn-secondary ios-btn-sm"
              onClick={() => downloadCsvFile('template-log-trafik.csv', CSV_TEMPLATE_LOGS)}
            >
              <Download size={14} aria-hidden="true" />
              Template Log
            </button>
            <button
              type="button"
              className="ios-btn-secondary ios-btn-sm"
              onClick={() => downloadCsvFile('template-daftar-ip.csv', CSV_TEMPLATE_IPS)}
            >
              <Download size={14} aria-hidden="true" />
              Template IP
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="import-textarea"
            className="mb-2 block px-1 text-[13px] font-semibold uppercase tracking-[0.04em]"
            style={{ color: 'var(--muted)' }}
          >
            Isi CSV / JSON
          </label>
          <textarea
            id="import-textarea"
            rows={10}
            className="ios-input font-mono-num h-auto resize-y py-3 text-[12.5px] leading-relaxed"
            placeholder={'timestamp,method,path,ip,city,country,channel,status,latencyMs,bytes\n2026-12-27T10:30:00+07:00,GET,/api/v1/status,203.0.113.10,Jakarta,ID,api,200,45,1024'}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
          />
          {error && (
            <p role="alert" className="mt-2 px-1 text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
              {error}
            </p>
          )}
        </div>
      </form>
    </Sheet>
  );
}

export function AddLogSheet({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (log: TrafficLog) => void;
}) {
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [path, setPath] = useState('/');
  const [ip, setIp] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('ID');
  const [channel, setChannel] = useState<Channel>('web');
  const [status, setStatus] = useState('200');
  const [latencyMs, setLatencyMs] = useState('0');
  const [bytes, setBytes] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedIp = ip.trim();
    if (!isValidIpv4(cleanedIp)) {
      setError('Masukkan alamat IPv4 yang valid (contoh: 203.0.113.10).');
      return;
    }
    const statusCode = Number(status);
    if (!Number.isFinite(statusCode) || statusCode < 100 || statusCode > 599) {
      setError('Kode status HTTP harus antara 100 hingga 599.');
      return;
    }
    const now = new Date();
    onAdd({
      id: `LOG-${now.getTime().toString().slice(-5)}`,
      timestamp: now.toISOString(),
      minutesAgo: 0,
      method,
      path: path.trim() || '/',
      ip: cleanedIp,
      city: city.trim() || '-',
      country: country.trim().toUpperCase() || '-',
      channel,
      status: Math.round(statusCode),
      latencyMs: Math.max(0, Math.round(Number(latencyMs) || 0)),
      bytes: Math.max(0, Math.round(Number(bytes) || 0)),
      userAgent: '-',
      referer: '-',
      note: note.trim() || undefined,
    });
    setIp('');
    setPath('/');
    setNote('');
    setError(null);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Tambah log trafik"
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
          <button type="submit" form="add-log-form" className="ios-btn ios-btn-sm">
            Simpan log
          </button>
        </>
      }
    >
      <form id="add-log-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Detail request
          </h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Metode</span>
              <select value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)}>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </label>
            <label className="ios-row">
              <span>Path</span>
              <input
                className="font-mono-num"
                placeholder="/api/v1/status"
                value={path}
                onChange={(e) => setPath(e.target.value)}
              />
            </label>
            <label className="ios-row">
              <span>Jalur</span>
              <select value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
                <option value="web">Web</option>
                <option value="api">API</option>
              </select>
            </label>
            <label className="ios-row">
              <span>Status HTTP</span>
              <input
                type="number"
                className="font-mono-num"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </label>
            <label className="ios-row">
              <span>Latensi (ms)</span>
              <input
                type="number"
                className="font-mono-num"
                value={latencyMs}
                onChange={(e) => setLatencyMs(e.target.value)}
              />
            </label>
            <label className="ios-row">
              <span>Ukuran (Byte)</span>
              <input
                type="number"
                className="font-mono-num"
                value={bytes}
                onChange={(e) => setBytes(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Sumber IP
          </h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Alamat IP</span>
              <input
                className="font-mono-num"
                placeholder="203.0.113.10"
                value={ip}
                onChange={(e) => {
                  setIp(e.target.value);
                  if (error) setError(null);
                }}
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
              <span>Negara</span>
              <input
                placeholder="ID"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-2 px-4 text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
              {error}
            </p>
          )}
        </div>

        <div>
          <h2 className="mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--muted)' }}>
            Catatan (opsional)
          </h2>
          <div className="ios-group p-3.5">
            <textarea
              rows={2}
              className="w-full resize-none border-0 bg-transparent text-[14.5px] outline-none"
              placeholder="Catatan tambahan..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </Sheet>
  );
}
