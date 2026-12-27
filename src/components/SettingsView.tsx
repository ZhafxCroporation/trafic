import { useEffect, useState } from 'react';
import type { AppSettings, ThemeMode } from '../types/traffic';
import { TIMEZONES } from '../data/seedTraffic';
import { IosSegmented, IosSwitch } from './IosPrimitives';

type SettingsTab = 'umum' | 'tampilan' | 'notifikasi' | 'aturan';

export function SettingsView({
  settings,
  onSave,
  onResetAll,
}: {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onResetAll: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>('umum');
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [savedLabel, setSavedLabel] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onSave({
      ...draft,
      siteName: draft.siteName.trim() || settings.siteName,
      domain: draft.domain.trim() || settings.domain,
      autoBlockThreshold: Math.max(20, Number(draft.autoBlockThreshold) || 150),
      errorAlertPercent: Math.max(1, Math.min(50, Number(draft.errorAlertPercent) || 5)),
    });
    setSavedLabel(true);
    window.setTimeout(() => setSavedLabel(false), 1500);
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
      {/* Segmented control persis ui-ios.html */}
      <IosSegmented<SettingsTab>
        tabs
        fullWidth
        label="Kategori pengaturan"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'umum', label: 'Umum' },
          { id: 'tampilan', label: 'Tampilan' },
          { id: 'notifikasi', label: 'Notifikasi' },
          { id: 'aturan', label: 'Aturan' },
        ]}
      />

      {tab === 'umum' && (
        <>
          <section>
            <h2 className="mb-2 ml-4">Profil monitor</h2>
            <div className="ios-group-list">
              <label className="ios-row">
                <span>Nama dasbor</span>
                <input
                  value={draft.siteName}
                  placeholder="Pantau Trafik"
                  onChange={(e) => update('siteName', e.target.value)}
                />
              </label>
              <label className="ios-row">
                <span>Domain target</span>
                <input
                  className="font-mono-num"
                  value={draft.domain}
                  placeholder="app.nusantara.id"
                  onChange={(e) => update('domain', e.target.value)}
                />
              </label>
              <label className="ios-row">
                <span>Zona waktu</span>
                <select
                  value={draft.timezone}
                  onChange={(e) => update('timezone', e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-2 ml-4">Pembaruan & data</h2>
            <div className="ios-group-list">
              <label className="ios-row">
                <span>Simulasi trafik langsung</span>
                <IosSwitch
                  checked={draft.autoRefresh}
                  onChange={(v) => update('autoRefresh', v)}
                  label="Simulasi trafik langsung"
                />
              </label>
              <label className="ios-row">
                <span>Interval pembaruan</span>
                <select
                  value={draft.refreshSeconds}
                  onChange={(e) => update('refreshSeconds', Number(e.target.value))}
                >
                  <option value={2}>Setiap 2 detik</option>
                  <option value={4}>Setiap 4 detik</option>
                  <option value={10}>Setiap 10 detik</option>
                </select>
              </label>
              <label className="ios-row">
                <span>Retensi log</span>
                <select
                  value={draft.retentionDays}
                  onChange={(e) => update('retentionDays', Number(e.target.value))}
                >
                  <option value={7}>7 hari</option>
                  <option value={30}>30 hari</option>
                  <option value={90}>90 hari</option>
                </select>
              </label>
            </div>
          </section>
        </>
      )}

      {tab === 'tampilan' && (
        <section>
          <h2 className="mb-2 ml-4">Tema aplikasi</h2>
          <div className="ios-group p-4">
            <p className="mb-3 text-[13.5px]" style={{ color: 'var(--muted)' }}>
              Pilih mode warna antarmuka. Mode Otomatis mengikuti pengaturan sistem perangkatmu.
            </p>
            <IosSegmented<ThemeMode>
              fullWidth
              label="Mode tema"
              value={draft.theme}
              onChange={(mode) => {
                update('theme', mode);
                onSave({ ...draft, theme: mode });
              }}
              items={[
                { id: 'dark', label: 'OLED' },
                { id: 'light', label: 'Terang' },
                { id: 'system', label: 'Otomatis' },
              ]}
            />
          </div>
        </section>
      )}

      {tab === 'notifikasi' && (
        <section>
          <h2 className="mb-2 ml-4">Preferensi peringatan</h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Lonjakan trafik</span>
              <IosSwitch
                checked={draft.notifySpike}
                onChange={(v) => update('notifySpike', v)}
                label="Notifikasi lonjakan trafik"
              />
            </label>
            <label className="ios-row">
              <span>Rasio error 5xx tinggi</span>
              <IosSwitch
                checked={draft.notifyError}
                onChange={(v) => update('notifyError', v)}
                label="Notifikasi rasio error 5xx tinggi"
              />
            </label>
            <label className="ios-row">
              <span>IP mencurigakan baru</span>
              <IosSwitch
                checked={draft.notifySuspicious}
                onChange={(v) => update('notifySuspicious', v)}
                label="Notifikasi IP mencurigakan baru"
              />
            </label>
            <label className="ios-row">
              <span>Ringkasan harian</span>
              <IosSwitch
                checked={draft.notifyDaily}
                onChange={(v) => update('notifyDaily', v)}
                label="Ringkasan harian"
              />
            </label>
          </div>
        </section>
      )}

      {tab === 'aturan' && (
        <section>
          <h2 className="mb-2 ml-4">Ambang keamanan</h2>
          <div className="ios-group-list">
            <label className="ios-row">
              <span>Batas blokir otomatis (req/mnt)</span>
              <input
                type="number"
                min={20}
                max={2000}
                className="font-mono-num"
                value={draft.autoBlockThreshold}
                onChange={(e) => update('autoBlockThreshold', Number(e.target.value))}
              />
            </label>
            <label className="ios-row">
              <span>Batas peringatan error (%)</span>
              <input
                type="number"
                min={1}
                max={50}
                className="font-mono-num"
                value={draft.errorAlertPercent}
                onChange={(e) => update('errorAlertPercent', Number(e.target.value))}
              />
            </label>
          </div>
          <p className="mt-2 px-4 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            Aturan ini menentukan ambang sorotan tebal pada tabel alamat IP dan log trafik.
          </p>
        </section>
      )}

      <div className="pt-1 flex flex-col gap-2">
        <button type="button" className="ios-btn w-full min-h-[50px]" onClick={handleSave}>
          {savedLabel ? 'Tersimpan' : 'Simpan'}
        </button>
        <a
          href="/pantau-trafik.html"
          download="pantau-trafik.html"
          className="ios-btn-secondary w-full min-h-[46px] no-underline"
        >
          Unduh HTML lengkap (siap pindah ke Claude)
        </a>
        <button type="button" className="ios-btn-plain mt-1" onClick={onResetAll}>
          Kosongkan semua data
        </button>
      </div>
    </div>
  );
}
