import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsv,
  computeAxisMax,
  countIpStatuses,
  countLogBuckets,
  filterAndSortIps,
  filterAndSortLogs,
  isValidIpv4,
  mergeHeatmap,
  mergeMonthlySeries,
  statusBucketOf,
} from './trafficLogic';
import type { IpRecord, TrafficLog } from '../types/traffic';

const SAMPLE_LOGS: TrafficLog[] = [
  {
    id: 'l1',
    timestamp: '2026-12-27T10:20:00Z',
    minutesAgo: 2,
    method: 'GET',
    path: '/api/v1/produk',
    ip: '114.122.40.12',
    city: 'Jakarta',
    country: 'ID',
    channel: 'api',
    status: 200,
    latencyMs: 42,
    bytes: 4096,
    userAgent: 'Mozilla/5.0',
    referer: 'https://toko.id',
  },
  {
    id: 'l2',
    timestamp: '2026-12-27T10:15:00Z',
    minutesAgo: 7,
    method: 'POST',
    path: '/api/v1/checkout',
    ip: '185.220.101.4',
    city: 'Frankfurt',
    country: 'DE',
    channel: 'api',
    status: 502,
    latencyMs: 1240,
    bytes: 512,
    userAgent: 'curl/8.4.0',
    referer: '-',
  },
  {
    id: 'l3',
    timestamp: '2026-12-27T10:05:00Z',
    minutesAgo: 17,
    method: 'GET',
    path: '/admin/login',
    ip: '103.28.12.77',
    city: 'Surabaya',
    country: 'ID',
    channel: 'web',
    status: 403,
    latencyMs: 18,
    bytes: 1200,
    userAgent: 'BotScanner/1.2',
    referer: '-',
  },
];

const SAMPLE_IPS: IpRecord[] = [
  {
    ip: '114.122.40.12',
    city: 'Jakarta',
    country: 'ID',
    isp: 'Telkom',
    asn: 'AS7713',
    kind: 'Pengguna',
    totalRequests: 1420,
    requestsPerMin: 18,
    errorRate: 0.01,
    bandwidthKb: 8200,
    lastSeenMin: 2,
    status: 'aktif',
    hourlyPattern: [1, 2, 3],
    note: '',
  },
  {
    ip: '185.220.101.4',
    city: 'Frankfurt',
    country: 'DE',
    isp: 'Tor Exit',
    asn: 'AS205100',
    kind: 'Bot',
    totalRequests: 9800,
    requestsPerMin: 210,
    errorRate: 0.48,
    bandwidthKb: 1400,
    lastSeenMin: 1,
    status: 'diblokir',
    hourlyPattern: [8, 9, 10],
    note: 'Serangan brute force',
  },
];

test('isValidIpv4 validates proper IPv4 addresses only', () => {
  assert.equal(isValidIpv4('192.168.1.1'), true);
  assert.equal(isValidIpv4('114.122.40.12'), true);
  assert.equal(isValidIpv4('0.0.0.0'), true);
  assert.equal(isValidIpv4('255.255.255.255'), true);
  assert.equal(isValidIpv4('256.10.1.1'), false);
  assert.equal(isValidIpv4('192.168.1'), false);
  assert.equal(isValidIpv4('192.168.01.1'), false);
  assert.equal(isValidIpv4('abc.def.ghi.jkl'), false);
  assert.equal(isValidIpv4(''), false);
});

test('statusBucketOf maps HTTP codes accurately', () => {
  assert.equal(statusBucketOf(200), '2xx');
  assert.equal(statusBucketOf(304), '3xx');
  assert.equal(statusBucketOf(404), '4xx');
  assert.equal(statusBucketOf(503), '5xx');
});

test('filterAndSortLogs filters by bucket, channel, search and sorts by latency', () => {
  const apiOnly = filterAndSortLogs(SAMPLE_LOGS, {
    bucket: 'all',
    channel: 'api',
    query: '',
    sortBy: 'latency',
    sortDir: 'desc',
  });
  assert.equal(apiOnly.length, 2);
  assert.equal(apiOnly[0].id, 'l2');

  const searchCheckout = filterAndSortLogs(SAMPLE_LOGS, {
    bucket: '5xx',
    channel: 'all',
    query: 'checkout',
    sortBy: 'time',
    sortDir: 'desc',
  });
  assert.equal(searchCheckout.length, 1);
  assert.equal(searchCheckout[0].ip, '185.220.101.4');
});

test('countLogBuckets and countIpStatuses compute exact totals', () => {
  assert.deepEqual(countLogBuckets(SAMPLE_LOGS), {
    all: 3,
    '2xx': 1,
    '3xx': 0,
    '4xx': 1,
    '5xx': 1,
  });
  assert.deepEqual(countIpStatuses(SAMPLE_IPS), {
    all: 2,
    aktif: 1,
    mencurigakan: 0,
    diblokir: 1,
  });
});

test('filterAndSortIps filters by status and sorts by requests', () => {
  const blocked = filterAndSortIps(SAMPLE_IPS, {
    status: 'diblokir',
    kind: 'all',
    query: 'tor',
    sortBy: 'requests',
    sortDir: 'desc',
  });
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].ip, '185.220.101.4');
});

test('mergeMonthlySeries and mergeHeatmap combine web and api scopes', () => {
  assert.deepEqual(mergeMonthlySeries([10, 20], [5, 15], 'all'), [15, 35]);
  assert.deepEqual(mergeMonthlySeries([10, 20], [5, 15], 'web'), [10, 20]);
  assert.deepEqual(mergeHeatmap([[1, 2]], [[3, 4]], 'all'), [[4, 6]]);
});

test('computeAxisMax returns clean 4-step ceiling', () => {
  const max = computeAxisMax([42, 118, 175]);
  assert.equal(max % 4, 0);
  assert.ok(max >= 175 * 1.08);
});

test('buildCsv properly escapes commas and quotes', () => {
  const csv = buildCsv(['IP', 'Catatan'], [['1.1.1.1', 'Akses "cepat", aman']]);
  assert.equal(csv, 'IP,Catatan\n1.1.1.1,"Akses ""cepat"", aman"');
});

test('computeDashboardMetrics handles empty state with zeros and real logs accurately', async () => {
  const { computeDashboardMetrics } = await import('./trafficLogic');
  const empty = computeDashboardMetrics([], [], 'all');
  assert.equal(empty.totalRequests, 0);
  assert.equal(empty.uniqueIps, 0);
  assert.equal(empty.errorRate, 0);
  assert.equal(empty.healthScore, 0);

  const filled = computeDashboardMetrics(SAMPLE_LOGS, SAMPLE_IPS, 'all');
  assert.equal(filled.uniqueIps, 3);
  assert.equal(filled.blockedIps, 1);
  assert.ok(filled.avgLatencyMs > 0);
  assert.ok(filled.errorRate > 0);
  assert.ok(filled.healthScore >= 0 && filled.healthScore <= 100);
});

test('parseImportText parses CSV logs, CSV IPs, JSON, and rejects invalid input', async () => {
  const { parseImportText } = await import('./trafficLogic');
  const logCsv = [
    'timestamp,method,path,ip,city,country,channel,status,latencyMs,bytes',
    '# komentar diabaikan',
    '2026-12-27T10:30:00Z,GET,/api/ping,203.0.113.10,Jakarta,ID,api,200,32,512',
  ].join('\n');
  const r1 = parseImportText(logCsv);
  assert.equal(r1.error, undefined);
  assert.equal(r1.logs.length, 1);
  assert.equal(r1.logs[0].path, '/api/ping');

  const ipCsv = [
    'ip,city,country,isp,kind,totalRequests,errorRate,status',
    '203.0.113.20,Bandung,ID,ISP Test,Bot,50,0.4,diblokir',
  ].join('\n');
  const r2 = parseImportText(ipCsv);
  assert.equal(r2.error, undefined);
  assert.equal(r2.ips.length, 1);
  assert.equal(r2.ips[0].status, 'diblokir');

  const r3 = parseImportText('{bad json');
  assert.ok(r3.error);
});
