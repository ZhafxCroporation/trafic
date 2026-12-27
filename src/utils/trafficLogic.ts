import type {
  Channel,
  IpFilter,
  IpRecord,
  IpStatus,
  LogFilter,
  StatusBucket,
  TrafficLog,
  TrafficScope,
} from '../types/traffic';

export const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

export const DAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export const DAYPARTS_ID = [
  '00:00 – 08:00',
  '08:00 – 12:00',
  '12:00 – 16:00',
  '16:00 – 24:00',
] as const;

export const DAYPARTS_SHORT_ID = ['00–08', '08–12', '12–16', '16–24'] as const;

export function formatNum(n: number): string {
  return Math.round(n).toLocaleString('id-ID');
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace('.', ',')} rb`;
  return String(Math.round(n));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

export function formatPct(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits).replace('.', ',')}%`;
}

export function formatRelTime(minutes: number): string {
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${Math.round(minutes)} mnt lalu`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} jam lalu`;
  const days = Math.round(minutes / 1440);
  return days === 1 ? 'kemarin' : `${days} hari lalu`;
}

export function formatClock(iso: string, timeZone = 'Asia/Jakarta'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    const parts = new Intl.DateTimeFormat('id-ID', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
    return `${get('hour')}:${get('minute')}:${get('second')}`;
  } catch {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
}

export function statusBucketOf(code: number): Exclude<StatusBucket, 'all'> {
  if (code >= 500) return '5xx';
  if (code >= 400) return '4xx';
  if (code >= 300) return '3xx';
  return '2xx';
}

export function statusLabelId(code: number): string {
  const map: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    301: 'Moved',
    302: 'Found',
    304: 'Not Modified',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    429: 'Too Many Req',
    500: 'Server Error',
    502: 'Bad Gateway',
    503: 'Unavailable',
    504: 'Timeout',
  };
  return map[code] ?? 'Response';
}

export function ipStatusLabel(status: IpStatus): string {
  if (status === 'aktif') return 'Aktif';
  if (status === 'mencurigakan') return 'Mencurigakan';
  return 'Diblokir';
}

/** Validate standard IPv4 address (0-255 octets). */
export function isValidIpv4(ip: string): boolean {
  const trimmed = ip.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

export function computeAxisMax(values: number[]): number {
  const peak = Math.max(1, ...values) * 1.08;
  const steps = [10, 20, 40, 50, 100, 150, 200, 250, 300, 400, 500];
  const step = steps.find((s) => s * 4 >= peak) ?? Math.ceil(peak / 4 / 100) * 100;
  return step * 4;
}

export function filterAndSortLogs(logs: TrafficLog[], filter: LogFilter): TrafficLog[] {
  const q = filter.query.trim().toLowerCase();
  const filtered = logs.filter((log) => {
    if (filter.bucket !== 'all' && statusBucketOf(log.status) !== filter.bucket) {
      return false;
    }
    if (filter.channel !== 'all' && log.channel !== filter.channel) {
      return false;
    }
    if (q) {
      const hay = `${log.path} ${log.ip} ${log.method} ${log.city} ${log.country} ${log.status} ${log.userAgent}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = filter.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case 'latency':
        return (a.latencyMs - b.latencyMs) * dir;
      case 'bytes':
        return (a.bytes - b.bytes) * dir;
      case 'status':
        return (a.status - b.status) * dir;
      case 'time':
      default:
        // Newer logs have smaller minutesAgo, so desc = newest first
        return (a.minutesAgo - b.minutesAgo) * (filter.sortDir === 'desc' ? 1 : -1);
    }
  });
}

export function countLogBuckets(logs: TrafficLog[]): Record<StatusBucket, number> {
  const counts: Record<StatusBucket, number> = {
    all: logs.length,
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0,
  };
  for (const log of logs) {
    counts[statusBucketOf(log.status)] += 1;
  }
  return counts;
}

export function filterAndSortIps(ips: IpRecord[], filter: IpFilter): IpRecord[] {
  const q = filter.query.trim().toLowerCase();
  const filtered = ips.filter((item) => {
    if (filter.status !== 'all' && item.status !== filter.status) return false;
    if (filter.kind !== 'all' && item.kind !== filter.kind) return false;
    if (q) {
      const hay = `${item.ip} ${item.city} ${item.country} ${item.isp} ${item.asn} ${item.kind} ${item.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = filter.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case 'errorRate':
        return (a.errorRate - b.errorRate) * dir;
      case 'rpm':
        return (a.requestsPerMin - b.requestsPerMin) * dir;
      case 'lastSeen':
        return (a.lastSeenMin - b.lastSeenMin) * (filter.sortDir === 'desc' ? 1 : -1);
      case 'requests':
      default:
        return (a.totalRequests - b.totalRequests) * dir;
    }
  });
}

export function countIpStatuses(ips: IpRecord[]): Record<'all' | IpStatus, number> {
  const counts: Record<'all' | IpStatus, number> = {
    all: ips.length,
    aktif: 0,
    mencurigakan: 0,
    diblokir: 0,
  };
  for (const item of ips) {
    counts[item.status] += 1;
  }
  return counts;
}

export function mergeMonthlySeries(
  web: number[],
  api: number[],
  scope: TrafficScope
): number[] {
  if (scope === 'web') return web.slice();
  if (scope === 'api') return api.slice();
  return web.map((v, i) => +(v + (api[i] ?? 0)).toFixed(1));
}

export function mergeHeatmap(
  web: number[][],
  api: number[][],
  scope: TrafficScope
): number[][] {
  if (scope === 'web') return web.map((r) => r.slice());
  if (scope === 'api') return api.map((r) => r.slice());
  return web.map((row, r) => row.map((v, c) => v + (api[r]?.[c] ?? 0)));
}

export function csvEscape(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsv(headers: string[], rows: (string | number)[][]): string {
  return [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');
}

export function channelLabel(channel: Channel | TrafficScope): string {
  if (channel === 'web') return 'Web';
  if (channel === 'api') return 'API';
  return 'Semua';
}

export function fillPercentFromTop(value: number, max: number): number {
  if (max <= 0) return 100;
  return (1 - Math.min(1, Math.max(0, value) / max)) * 100;
}

export interface ComputedDashboard {
  totalRequests: number;
  uniqueIps: number;
  errorRate: number;
  avgLatencyMs: number;
  healthScore: number;
  blockedIps: number;
  suspiciousIps: number;
  monthlySeries: number[]; // exact request count per month (0..11)
  heatmap: number[][]; // 4 dayparts x 7 days (Mon..Sun)
  splitTotal: number;
  splitParts: { label: string; value: number }[];
  last3Months: number[];
  sparkline: number[];
  eqSeries: number[];
  noteTitle: string;
  noteDesc: string;
}

export function computeDashboardMetrics(
  logs: TrafficLog[],
  ips: IpRecord[],
  scope: TrafficScope
): ComputedDashboard {
  const scopedLogs = logs.filter((l) => scope === 'all' || l.channel === scope);
  const logReqCount = scopedLogs.length;
  const ipReqSum = ips.reduce((s, item) => s + (item.totalRequests || 0), 0);
  const totalRequests = scope === 'all' ? Math.max(logReqCount, ipReqSum) : logReqCount;

  const ipSet = new Set<string>();
  for (const l of scopedLogs) ipSet.add(l.ip);
  if (scope === 'all') {
    for (const i of ips) ipSet.add(i.ip);
  }
  const uniqueIps = ipSet.size;

  const errorCount = scopedLogs.filter((l) => l.status >= 400).length;
  const errorRate =
    logReqCount > 0
      ? errorCount / logReqCount
      : scope === 'all' && ips.length > 0
        ? ips.reduce((s, i) => s + i.errorRate, 0) / ips.length
        : 0;

  const avgLatencyMs =
    logReqCount > 0
      ? Math.round(scopedLogs.reduce((s, l) => s + l.latencyMs, 0) / logReqCount)
      : 0;

  const hasAnyData = logReqCount > 0 || (scope === 'all' && ips.length > 0);
  const healthScore = hasAnyData
    ? Math.round(Math.max(0, Math.min(100, 100 - errorRate * 80 - Math.max(0, avgLatencyMs - 200) / 40)))
    : 0;

  const blockedIps = ips.filter((i) => i.status === 'diblokir').length;
  const suspiciousIps = ips.filter((i) => i.status === 'mencurigakan').length;

  const monthlySeries = Array.from({ length: 12 }, () => 0);
  const heatmap = Array.from({ length: 4 }, () => Array.from({ length: 7 }, () => 0));

  for (const log of scopedLogs) {
    const d = new Date(log.timestamp);
    if (!Number.isNaN(d.getTime())) {
      monthlySeries[d.getMonth()] = (monthlySeries[d.getMonth()] ?? 0) + 1;
      const dayIdx = (d.getDay() + 6) % 7; // Mon=0..Sun=6
      const hr = d.getHours();
      const partIdx = hr < 8 ? 0 : hr < 12 ? 1 : hr < 16 ? 2 : 3;
      const row = heatmap[partIdx];
      if (row) row[dayIdx] = (row[dayIdx] ?? 0) + 1;
    }
  }

  const webLogs = logs.filter((l) => l.channel === 'web').length;
  const apiLogs = logs.filter((l) => l.channel === 'api').length;
  const botIps = ips.filter((i) => i.kind !== 'Pengguna').reduce((s, i) => s + Math.max(0, i.totalRequests), 0);

  const splitParts =
    scope === 'all'
      ? [
          { label: 'Web', value: webLogs },
          { label: 'API', value: apiLogs },
          { label: 'Bot & Crawler', value: botIps },
        ]
      : scope === 'web'
        ? [
            { label: 'Sukses (2xx/3xx)', value: scopedLogs.filter((l) => l.status < 400).length },
            { label: 'Peringatan (4xx)', value: scopedLogs.filter((l) => l.status >= 400 && l.status < 500).length },
            { label: 'Error (5xx)', value: scopedLogs.filter((l) => l.status >= 500).length },
          ]
        : [
            { label: 'Sukses (2xx/3xx)', value: scopedLogs.filter((l) => l.status < 400).length },
            { label: 'Peringatan (4xx)', value: scopedLogs.filter((l) => l.status >= 400 && l.status < 500).length },
            { label: 'Error (5xx)', value: scopedLogs.filter((l) => l.status >= 500).length },
          ];
  const splitTotal = splitParts.reduce((s, p) => s + p.value, 0);

  const curMonth = new Date().getMonth();
  const last3Months = [
    monthlySeries[(curMonth + 10) % 12] ?? 0,
    monthlySeries[(curMonth + 11) % 12] ?? 0,
    monthlySeries[curMonth] ?? 0,
  ];
  const sparkline = monthlySeries.slice(-8);
  const maxEq = Math.max(1, ...monthlySeries.slice(-10));
  const eqSeries = monthlySeries.slice(-10).map((v) => v / maxEq);

  let noteTitle = 'Belum ada data trafik';
  let noteDesc = 'Impor file CSV/JSON atau tambahkan log dan IP secara manual untuk mulai memantau.';
  if (hasAnyData) {
    if (errorRate >= 0.1 || blockedIps > 0) {
      noteTitle = blockedIps > 0 ? `${blockedIps} IP sedang diblokir` : 'Rasio error perlu ditinjau';
      noteDesc = `Latensi rata-rata ${avgLatencyMs} ms dari ${formatNum(logReqCount)} log yang tercatat.`;
    } else {
      noteTitle = 'Trafik dalam kondisi stabil';
      noteDesc = `Latensi rata-rata ${avgLatencyMs} ms dari ${formatNum(logReqCount)} log yang tercatat.`;
    }
  }

  return {
    totalRequests,
    uniqueIps,
    errorRate,
    avgLatencyMs,
    healthScore,
    blockedIps,
    suspiciousIps,
    monthlySeries,
    heatmap,
    splitTotal,
    splitParts,
    last3Months,
    sparkline,
    eqSeries,
    noteTitle,
    noteDesc,
  };
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export interface ImportResult {
  logs: TrafficLog[];
  ips: IpRecord[];
  error?: string;
}

const VALID_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']);

export function parseImportText(raw: string): ImportResult {
  const text = raw.trim();
  if (!text) return { logs: [], ips: [], error: 'Teks impor masih kosong.' };

  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) {
        const logs: TrafficLog[] = [];
        const ips: IpRecord[] = [];
        parsed.forEach((item, idx) => {
          if (!item || typeof item !== 'object') return;
          const obj = item as Record<string, unknown>;
          if ('path' in obj || 'status' in obj) {
            const ts = typeof obj.timestamp === 'string' && obj.timestamp ? obj.timestamp : new Date().toISOString();
            const d = new Date(ts);
            const mins = Number.isNaN(d.getTime()) ? 0 : Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
            const rawMethod = String(obj.method ?? 'GET').toUpperCase();
            logs.push({
              id: String(obj.id ?? `LOG-${Date.now().toString().slice(-4)}-${idx}`),
              timestamp: ts,
              minutesAgo: mins,
              method: (VALID_METHODS.has(rawMethod) ? rawMethod : 'GET') as TrafficLog['method'],
              path: String(obj.path ?? '/'),
              ip: String(obj.ip ?? '0.0.0.0'),
              city: String(obj.city ?? '-'),
              country: String(obj.country ?? '-'),
              channel: obj.channel === 'api' ? 'api' : 'web',
              status: Number(obj.status ?? 200) || 200,
              latencyMs: Math.max(0, Number(obj.latencyMs ?? 0) || 0),
              bytes: Math.max(0, Number(obj.bytes ?? 0) || 0),
              userAgent: String(obj.userAgent ?? '-'),
              referer: String(obj.referer ?? '-'),
              note: typeof obj.note === 'string' ? obj.note : undefined,
            });
          } else if ('ip' in obj) {
            const st = obj.status === 'diblokir' || obj.status === 'mencurigakan' ? obj.status : 'aktif';
            const kind = obj.kind === 'Bot' || obj.kind === 'Crawler' ? obj.kind : 'Pengguna';
            ips.push({
              ip: String(obj.ip),
              city: String(obj.city ?? '-'),
              country: String(obj.country ?? '-'),
              isp: String(obj.isp ?? '-'),
              asn: String(obj.asn ?? '-'),
              kind,
              totalRequests: Math.max(0, Number(obj.totalRequests ?? 0) || 0),
              requestsPerMin: Math.max(0, Number(obj.requestsPerMin ?? 0) || 0),
              errorRate: Math.max(0, Math.min(1, Number(obj.errorRate ?? 0) || 0)),
              bandwidthKb: Math.max(0, Number(obj.bandwidthKb ?? 0) || 0),
              lastSeenMin: Math.max(0, Number(obj.lastSeenMin ?? 0) || 0),
              status: st,
              hourlyPattern: Array.isArray(obj.hourlyPattern) ? obj.hourlyPattern.map(Number) : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
              note: String(obj.note ?? ''),
              isCustom: true,
            });
          }
        });
        return { logs, ips };
      }
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const logs = Array.isArray(obj.logs) ? parseImportText(JSON.stringify(obj.logs)).logs : [];
        const ips = Array.isArray(obj.ips) ? parseImportText(JSON.stringify(obj.ips)).ips : [];
        return { logs, ips };
      }
      return { logs: [], ips: [], error: 'Format JSON tidak dikenali.' };
    } catch {
      return { logs: [], ips: [], error: 'Format JSON tidak valid. Periksa tanda kurung dan koma.' };
    }
  }

  // CSV parser
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  if (lines.length < 2) {
    return { logs: [], ips: [], error: 'CSV harus memiliki baris header dan minimal 1 baris data.' };
  }

  const headers = parseCsvLine(lines[0] ?? '').map((h) => h.toLowerCase());
  const isLogCsv =
    headers.includes('path') ||
    headers.includes('method') ||
    headers.includes('latencyms') ||
    headers.includes('latency');
  const isIpCsv = !isLogCsv && headers.includes('ip');

  if (!isLogCsv && !isIpCsv) {
    return { logs: [], ips: [], error: 'Header CSV tidak dikenali. Gunakan kolom log (path,status,ip) atau IP (ip,status).' };
  }

  const get = (row: string[], key: string) => {
    const idx = headers.indexOf(key);
    return idx >= 0 ? (row[idx] ?? '') : '';
  };

  if (isLogCsv) {
    const logs: TrafficLog[] = [];
    for (let i = 1; i < lines.length; i++) {
      const row = parseCsvLine(lines[i] ?? '');
      const ip = get(row, 'ip');
      const path = get(row, 'path');
      if (!ip && !path) continue;
      const ts = get(row, 'timestamp') || new Date().toISOString();
      const d = new Date(ts);
      const mins = Number.isNaN(d.getTime()) ? 0 : Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
      const rawMethod = (get(row, 'method') || 'GET').toUpperCase();
      logs.push({
        id: get(row, 'id') || `LOG-${Date.now().toString().slice(-4)}-${i}`,
        timestamp: Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString(),
        minutesAgo: mins,
        method: (VALID_METHODS.has(rawMethod) ? rawMethod : 'GET') as TrafficLog['method'],
        path: path || '/',
        ip: ip || '0.0.0.0',
        city: get(row, 'city') || '-',
        country: get(row, 'country') || '-',
        channel: get(row, 'channel').toLowerCase() === 'api' ? 'api' : 'web',
        status: Number(get(row, 'status')) || 200,
        latencyMs: Math.max(0, Number(get(row, 'latencyms') || get(row, 'latency')) || 0),
        bytes: Math.max(0, Number(get(row, 'bytes')) || 0),
        userAgent: get(row, 'useragent') || '-',
        referer: get(row, 'referer') || '-',
        note: get(row, 'note') || undefined,
      });
    }
    return { logs, ips: [] };
  }

  const ips: IpRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i] ?? '');
    const ip = get(row, 'ip');
    if (!ip) continue;
    const rawStatus = get(row, 'status').toLowerCase();
    const status: IpStatus =
      rawStatus === 'diblokir' || rawStatus === 'mencurigakan' ? rawStatus : 'aktif';
    const rawKind = get(row, 'kind');
    const kind: IpRecord['kind'] =
      rawKind === 'Bot' || rawKind === 'Crawler' ? rawKind : 'Pengguna';
    ips.push({
      ip,
      city: get(row, 'city') || '-',
      country: get(row, 'country') || '-',
      isp: get(row, 'isp') || '-',
      asn: get(row, 'asn') || '-',
      kind,
      totalRequests: Math.max(0, Number(get(row, 'totalrequests')) || 0),
      requestsPerMin: Math.max(0, Number(get(row, 'requestspermin')) || 0),
      errorRate: Math.max(0, Math.min(1, Number(get(row, 'errorrate')) || 0)),
      bandwidthKb: Math.max(0, Number(get(row, 'bandwidthkb')) || 0),
      lastSeenMin: 0,
      status,
      hourlyPattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      note: get(row, 'note') || '',
      isCustom: true,
    });
  }
  return { logs: [], ips };
}
