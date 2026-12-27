import type { AppSettings, IpRecord, TrafficLog } from '../types/traffic';

export const YEAR = new Date().getFullYear();
export const CURRENT_MONTH_INDEX = new Date().getMonth();

export const DEFAULT_SETTINGS: AppSettings = {
  siteName: 'Pantau Trafik',
  domain: '',
  timezone: 'Asia/Jakarta',
  retentionDays: 30,
  autoRefresh: false,
  refreshSeconds: 4,
  autoBlockThreshold: 150,
  errorAlertPercent: 5,
  theme: 'dark',
  notifySpike: true,
  notifyError: true,
  notifySuspicious: true,
  notifyDaily: false,
};

// Semua data dummy dihapus — aplikasi dimulai bersih & siap menerima data asli.
export const SEED_IPS: IpRecord[] = [];
export const SEED_LOGS: TrafficLog[] = [];

export const TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'WIB — Jakarta (UTC+7)' },
  { value: 'Asia/Makassar', label: 'WITA — Makassar (UTC+8)' },
  { value: 'Asia/Jayapura', label: 'WIT — Jayapura (UTC+9)' },
  { value: 'Asia/Singapore', label: 'SGT — Singapura (UTC+8)' },
  { value: 'UTC', label: 'UTC (Universal)' },
];

export const CSV_TEMPLATE_LOGS = [
  'timestamp,method,path,ip,city,country,channel,status,latencyMs,bytes,userAgent,referer,note',
  '# Contoh format baris (hapus baris # ini sebelum impor):',
  '# 2026-12-27T10:30:00+07:00,GET,/api/v1/status,203.0.113.10,Jakarta,ID,api,200,45,1024,Mozilla/5.0,-,',
].join('\n');

export const CSV_TEMPLATE_IPS = [
  'ip,city,country,isp,asn,kind,totalRequests,requestsPerMin,errorRate,status,note',
  '# Contoh format baris (hapus baris # ini sebelum impor):',
  '# 203.0.113.10,Jakarta,ID,Nama ISP,AS0000,Pengguna,120,4,0.01,aktif,',
].join('\n');

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8;'): void {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Abaikan jika browser sandbox memblokir unduhan otomatis
  }
}

export function downloadCsvFile(filename: string, csv: string): void {
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
}
