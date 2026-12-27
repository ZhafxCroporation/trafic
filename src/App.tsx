import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  FileCode2,
  LayoutGrid,
  List,
  Moon,
  Network,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type {
  AppSettings,
  IpRecord,
  ThemeMode,
  TrafficLog,
  TrafficScope,
  ViewId,
} from './types/traffic';
import { DEFAULT_SETTINGS, SEED_IPS, SEED_LOGS } from './data/seedTraffic';
import { OverviewView } from './components/OverviewView';
import { LogDetailSheet, LogsView } from './components/LogsView';
import { IpDetailSheet, IpsView } from './components/IpsView';
import { SettingsView } from './components/SettingsView';
import { ImportDataSheet } from './components/DataSheets';

const STORAGE_KEYS = {
  ips: 'pantau-trafik-ips-v2',
  logs: 'pantau-trafik-logs-v2',
  settings: 'pantau-trafik-settings-v2',
} as const;

const NAV_ITEMS: { id: ViewId; label: string; shortLabel: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Ringkasan', shortLabel: 'Ringkasan', icon: LayoutGrid },
  { id: 'logs', label: 'Log Trafik', shortLabel: 'Log', icon: List },
  { id: 'ips', label: 'Daftar IP', shortLabel: 'IP', icon: Network },
  { id: 'settings', label: 'Pengaturan', shortLabel: 'Aturan', icon: Settings },
];

const VIEW_TITLE: Record<ViewId, string> = {
  overview: 'Ringkasan',
  logs: 'Log Trafik',
  ips: 'Daftar IP',
  settings: 'Pengaturan',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<ViewId>('overview');
  const [scope, setScope] = useState<TrafficScope>('all');
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [ips, setIps] = useState<IpRecord[]>(() =>
    loadFromStorage<IpRecord[]>(STORAGE_KEYS.ips, SEED_IPS)
  );
  const [logs, setLogs] = useState<TrafficLog[]>(() =>
    loadFromStorage<TrafficLog[]>(STORAGE_KEYS.logs, SEED_LOGS)
  );
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [selectedIpAddr, setSelectedIpAddr] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Terapkan tema ke <html> (default OLED hitam murni)
  useEffect(() => {
    const root = document.documentElement;
    const effective =
      settings.theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : settings.theme;
    root.setAttribute('data-theme', effective);
  }, [settings.theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ips, JSON.stringify(ips));
    } catch {
      // Abaikan jika penyimpanan dibatasi
    }
  }, [ips]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
    } catch {
      // Abaikan jika penyimpanan dibatasi
    }
  }, [logs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Abaikan jika penyimpanan dibatasi
    }
  }, [settings]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleExportPdf = useCallback(() => {
    showToast('Membuka dialog cetak / Simpan sebagai PDF...');
    window.setTimeout(() => {
      window.print();
    }, 120);
  }, [showToast]);

  const handleToggleBlockIp = useCallback(
    (ipAddress: string) => {
      let nextStatusLabel = '';
      setIps((prev) => {
        const exists = prev.some((item) => item.ip === ipAddress);
        if (!exists) {
          nextStatusLabel = 'diblokir';
          const logMatch = logs.find((l) => l.ip === ipAddress);
          return [
            {
              ip: ipAddress,
              city: logMatch?.city ?? '-',
              country: logMatch?.country ?? '-',
              isp: 'Aturan Manual',
              asn: 'MANUAL',
              kind: 'Bot',
              totalRequests: 0,
              requestsPerMin: 0,
              errorRate: 0,
              bandwidthKb: 0,
              lastSeenMin: 0,
              status: 'diblokir',
              hourlyPattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
              note: 'Diblokir langsung dari detail log trafik.',
              isCustom: true,
            },
            ...prev,
          ];
        }
        return prev.map((item) => {
          if (item.ip !== ipAddress) return item;
          const nextStatus = item.status === 'diblokir' ? 'aktif' : 'diblokir';
          nextStatusLabel = nextStatus === 'diblokir' ? 'diblokir' : 'dibuka kembali';
          return { ...item, status: nextStatus };
        });
      });
      window.setTimeout(() => {
        if (nextStatusLabel) showToast(`IP ${ipAddress} ${nextStatusLabel}`);
      }, 0);
    },
    [logs, showToast]
  );

  const handleAddIp = useCallback(
    (record: IpRecord) => {
      setIps((prev) => [record, ...prev]);
      showToast(`Aturan IP ${record.ip} ditambahkan`);
    },
    [showToast]
  );

  const handleAddLog = useCallback(
    (log: TrafficLog) => {
      setLogs((prev) => [log, ...prev]);
      showToast(`Log ${log.method} ${log.path} disimpan`);
    },
    [showToast]
  );

  const handleImportData = useCallback(
    (newLogs: TrafficLog[], newIps: IpRecord[]) => {
      if (newLogs.length > 0) {
        setLogs((prev) => [...newLogs, ...prev]);
      }
      if (newIps.length > 0) {
        setIps((prev) => {
          const map = new Map(prev.map((item) => [item.ip, item]));
          for (const item of newIps) {
            map.set(item.ip, item);
          }
          return Array.from(map.values());
        });
      }
      showToast(`Diimpor: ${newLogs.length} log, ${newIps.length} IP`);
    },
    [showToast]
  );

  const handleDeleteIp = useCallback(
    (ipAddress: string) => {
      setIps((prev) => prev.filter((item) => item.ip !== ipAddress));
      showToast(`Aturan IP ${ipAddress} dihapus`);
    },
    [showToast]
  );

  const handleSaveSettings = useCallback(
    (next: AppSettings) => {
      setSettings(next);
      showToast('Pengaturan tersimpan');
    },
    [showToast]
  );

  const handleResetAll = useCallback(() => {
    setIps([]);
    setLogs([]);
    setSettings(DEFAULT_SETTINGS);
    setSelectedLogId(null);
    setSelectedIpAddr(null);
    showToast('Semua data dikosongkan');
  }, [showToast]);

  const handleQuickThemeToggle = () => {
    const nextTheme: ThemeMode = settings.theme === 'light' ? 'dark' : 'light';
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
  };

  const navigate = (nextView: ViewId) => {
    setView(nextView);
    setSelectedLogId(null);
    setSelectedIpAddr(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const blockedCount = ips.filter((item) => item.status === 'diblokir').length;
  const isDarkUi = settings.theme !== 'light';

  const printedAt = new Intl.DateTimeFormat('id-ID', {
    timeZone: settings.timezone || 'Asia/Jakarta',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* Sidebar kiri OLED solid */}
      <aside
        className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:px-3.5 lg:py-6"
        style={{ borderRight: '1px solid var(--line)', background: 'var(--bg)' }}
      >
        <div>
          <div className="mb-7 flex items-center gap-2.5 px-2.5">
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-[10px] text-white"
              style={{ background: 'var(--accent)' }}
              aria-hidden="true"
            >
              <Activity size={19} strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[16px] font-bold tracking-[-0.02em]">
                {settings.siteName}
              </div>
              <div className="truncate text-[12px]" style={{ color: 'var(--muted)' }}>
                {settings.domain || 'Belum ada domain'}
              </div>
            </div>
          </div>

          <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="ios-nav-link"
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.3 : 1.9}
                    style={{ color: active ? 'var(--accent)' : 'var(--muted)' }}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.id === 'ips' && blockedCount > 0 && (
                    <span
                      className="tabular text-[12px] font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      {blockedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1 px-1">
          <a
            href="/pantau-trafik.html"
            download="pantau-trafik.html"
            className="ios-nav-link no-underline"
            style={{ color: 'var(--accent)' }}
          >
            <FileCode2 size={18} aria-hidden="true" />
            <span>Unduh HTML</span>
          </a>
          <button
            type="button"
            onClick={handleQuickThemeToggle}
            className="ios-nav-link"
            aria-label={isDarkUi ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
          >
            {isDarkUi ? (
              <Sun size={18} style={{ color: 'var(--muted)' }} aria-hidden="true" />
            ) : (
              <Moon size={18} style={{ color: 'var(--muted)' }} aria-hidden="true" />
            )}
            <span>{isDarkUi ? 'Mode terang' : 'Mode OLED'}</span>
          </button>
        </div>
      </aside>

      {/* Area konten utama */}
      <main className="ios-main-pad mx-auto w-full max-w-[1260px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-9">
        {/* Header khusus laporan PDF */}
        <div
          className="print-only mb-5 border-b pb-3"
          style={{ borderColor: '#d4d4d8' }}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="text-[24px] font-bold">{settings.siteName} — {VIEW_TITLE[view]}</h1>
            <span className="text-[12px] text-zinc-600">{printedAt}</span>
          </div>
          {settings.domain && (
            <p className="mt-0.5 text-[12px] text-zinc-600">Domain: {settings.domain}</p>
          )}
        </div>

        <header
          className={`no-print mb-6 flex flex-wrap items-center justify-between gap-3 ${
            view === 'settings' ? 'mx-auto w-full max-w-[640px]' : ''
          }`}
        >
          <div className="flex min-w-0 items-baseline gap-4">
            <h1>{VIEW_TITLE[view]}</h1>
            {view === 'overview' && (
              <span
                className="tabular hidden text-[14px] font-medium sm:inline"
                style={{ color: 'var(--muted)' }}
              >
                {logs.length} log · {ips.length} IP
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickThemeToggle}
            aria-label={isDarkUi ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
            className="grid h-10 w-10 place-items-center rounded-[12px] border lg:hidden"
            style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
          >
            {isDarkUi ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
        </header>

        <div key={view} className="anim-rise">
          {view === 'overview' && (
            <OverviewView
              scope={scope}
              onScopeChange={setScope}
              logs={logs}
              ips={ips}
              onNavigate={navigate}
              onSelectLog={(id) => setSelectedLogId(id)}
              onSelectIp={(ip) => setSelectedIpAddr(ip)}
              onToggleBlockIp={handleToggleBlockIp}
              onOpenImport={() => setShowImport(true)}
              onExportPdf={handleExportPdf}
              onToast={showToast}
            />
          )}

          {view === 'logs' && (
            <LogsView
              logs={logs}
              ips={ips}
              selectedLogId={selectedLogId}
              onSelectLog={setSelectedLogId}
              onToggleBlockIp={handleToggleBlockIp}
              onAddLog={handleAddLog}
              onOpenImport={() => setShowImport(true)}
              onExportPdf={handleExportPdf}
              onToast={showToast}
            />
          )}

          {view === 'ips' && (
            <IpsView
              ips={ips}
              logs={logs}
              selectedIpAddress={selectedIpAddr}
              onSelectIp={setSelectedIpAddr}
              onToggleBlockIp={handleToggleBlockIp}
              onAddIp={handleAddIp}
              onDeleteIp={handleDeleteIp}
              onOpenLog={(id) => {
                setView('logs');
                setSelectedLogId(id);
              }}
              onOpenImport={() => setShowImport(true)}
              onExportPdf={handleExportPdf}
              onToast={showToast}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              onSave={handleSaveSettings}
              onResetAll={handleResetAll}
            />
          )}
        </div>
      </main>

      <ImportDataSheet
        open={showImport}
        onClose={() => setShowImport(false)}
        onImport={handleImportData}
      />

      {view === 'overview' && (
        <>
          <LogDetailSheet
            log={logs.find((l) => l.id === selectedLogId) ?? null}
            ipRecord={
              selectedLogId
                ? ips.find((i) => i.ip === logs.find((l) => l.id === selectedLogId)?.ip)
                : undefined
            }
            onClose={() => setSelectedLogId(null)}
            onToggleBlockIp={handleToggleBlockIp}
          />
          <IpDetailSheet
            ip={ips.find((i) => i.ip === selectedIpAddr) ?? null}
            relatedLogs={selectedIpAddr ? logs.filter((l) => l.ip === selectedIpAddr) : []}
            onClose={() => setSelectedIpAddr(null)}
            onToggleBlockIp={handleToggleBlockIp}
            onDeleteIp={(addr) => {
              handleDeleteIp(addr);
              setSelectedIpAddr(null);
            }}
            onOpenLog={(id) => {
              setSelectedIpAddr(null);
              setSelectedLogId(id);
            }}
          />
        </>
      )}

      {/* Tab bar bawah OLED solid */}
      <nav
        aria-label="Navigasi bawah"
        className="no-print ios-tabbar fixed inset-x-0 bottom-0 z-40 flex items-center justify-around px-2 pt-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className="flex min-w-[64px] flex-col items-center gap-0.5 border-0 bg-transparent px-2 py-1 text-[11.5px]"
              style={{
                color: active ? 'var(--accent)' : 'var(--muted)',
                fontWeight: active ? 700 : 500,
              }}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print pointer-events-none fixed inset-x-4 bottom-[86px] z-50 flex justify-center lg:bottom-6"
        >
          <div className="ios-tip anim-rise inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[13.5px] font-semibold">
            <Check size={15} strokeWidth={2.6} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
