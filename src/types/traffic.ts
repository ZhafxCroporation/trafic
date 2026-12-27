export type ViewId = 'overview' | 'logs' | 'ips' | 'settings';
export type TrafficScope = 'all' | 'web' | 'api';
export type ThemeMode = 'system' | 'light' | 'dark';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
export type StatusBucket = 'all' | '2xx' | '3xx' | '4xx' | '5xx';
export type IpStatus = 'aktif' | 'mencurigakan' | 'diblokir';
export type IpKind = 'Pengguna' | 'Crawler' | 'Bot';
export type Channel = 'web' | 'api';

export interface TrafficLog {
  id: string;
  timestamp: string; // ISO string
  minutesAgo: number;
  method: HttpMethod;
  path: string;
  ip: string;
  city: string;
  country: string;
  channel: Channel;
  status: number;
  latencyMs: number;
  bytes: number;
  userAgent: string;
  referer: string;
  note?: string;
}

export interface IpRecord {
  ip: string;
  city: string;
  country: string;
  isp: string;
  asn: string;
  kind: IpKind;
  totalRequests: number;
  requestsPerMin: number;
  errorRate: number; // 0..1
  bandwidthKb: number;
  lastSeenMin: number;
  status: IpStatus;
  hourlyPattern: number[]; // 12 points for sparkline
  note: string;
  isCustom?: boolean;
}

export interface AppSettings {
  siteName: string;
  domain: string;
  timezone: string;
  retentionDays: number;
  autoRefresh: boolean;
  refreshSeconds: number;
  autoBlockThreshold: number;
  errorAlertPercent: number;
  theme: ThemeMode;
  notifySpike: boolean;
  notifyError: boolean;
  notifySuspicious: boolean;
  notifyDaily: boolean;
}

export interface TrafficKpi {
  activeRpm: number;
  activeRpmDelta: number;
  totalRequests: number;
  totalRequestsDelta: number;
  uniqueIps: number;
  uniqueIpsDelta: number;
  ipQuota: number;
  errorRate: number;
  errorRateDelta: number;
  healthScore: number;
  healthDelta: number;
  noteTitle: string;
  noteDesc: string;
}

export interface SourceSplitItem {
  label: string;
  value: number;
}

export interface LogFilter {
  bucket: StatusBucket;
  channel: 'all' | Channel;
  query: string;
  sortBy: 'time' | 'latency' | 'bytes' | 'status';
  sortDir: 'asc' | 'desc';
}

export interface IpFilter {
  status: 'all' | IpStatus;
  kind: 'all' | IpKind;
  query: string;
  sortBy: 'requests' | 'errorRate' | 'lastSeen' | 'rpm';
  sortDir: 'asc' | 'desc';
}
