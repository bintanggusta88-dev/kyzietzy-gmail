      <div className="space-y-4">
        <Card>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Notifikasi</h2>
          </div>
          <div className="mt-4">
            <Toggle
              id="notify-email"
              checked={notifyEmail}
              onChange={setNotifyEmail}
              label="Notifikasi email untuk hasil tinjauan"
              description="Kirim pemberitahuan ke email terdaftar ketika status setoran diperbarui oleh admin."
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Tampilan & aksesibilitas</h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Jumlah baris default per halaman" htmlFor="rows-per-page">
              <select
                id="rows-per-page"
                value={rowsPerPage}
                onChange={(event) => setRowsPerPage(Number(event.target.value))}
                className={fieldClass}
              >
                {pageSizeOptions.map((option) => (
                  <option key={option} value={option} className="bg-ink-900">
                    {option} baris
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-center">
              <Toggle
                id="reduce-motion"
                checked={reduceMotion}
                onChange={(checked) => {
                  setReduceMotion(checked);
                  applyMotionPreference(checked);
                }}
                label="Kurangi animasi"
                description="Matikan transisi dan gerakan latar untuk kenyamanan baca."
              />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Keamanan & status akun</h2>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Metode masuk</dt>
              <dd className="mt-1 text-sm text-white">Kode OTP email</dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Status akun</dt>
              <dd className="mt-1">
                <Badge tone={settings?.account_status === "suspended" ? "suspended" : "active"}>
                  {settings?.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
                </Badge>
              </dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Login terakhir</dt>
              <dd className="mt-1 text-xs text-white/60">
                {formatDateTime(settings?.last_sign_in_at)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/35">
            <Eye className="h-3.5 w-3.5 text-brand/70" aria-hidden="true" />
            Peran akun dikelola oleh administrator sistem dan tidak dapat diubah mandiri.
          </p>
        </Card>

        <div className="flex justify-end">
          <Button loading={saving} onClick={() => void handleSave()}>
            Simpan pengaturan
          </Button>
        </div>
      </div>
    </>
  );
}
      <div className="space-y-4">
        <Card>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Notifikasi</h2>
          </div>
          <div className="mt-4">
            <Toggle
              id="notify-email"
              checked={notifyEmail}
              onChange={setNotifyEmail}
              label="Notifikasi email untuk hasil tinjauan"
              description="Kirim pemberitahuan ke email terdaftar ketika status setoran diperbarui oleh admin."
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Tampilan & aksesibilitas</h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Jumlah baris default per halaman" htmlFor="rows-per-page">
              <select
                id="rows-per-page"
                value={rowsPerPage}
                onChange={(event) => setRowsPerPage(Number(event.target.value))}
                className={fieldClass}
              >
                {pageSizeOptions.map((option) => (
                  <option key={option} value={option} className="bg-ink-900">
                    {option} baris
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-center">
              <Toggle
                id="reduce-motion"
                checked={reduceMotion}
                onChange={(checked) => {
                  setReduceMotion(checked);
                  applyMotionPreference(checked);
                }}
                label="Kurangi animasi"
                description="Matikan transisi dan gerakan latar untuk kenyamanan baca."
              />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Keamanan & status akun</h2>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Metode masuk</dt>
              <dd className="mt-1 text-sm text-white">Kode OTP email</dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Status akun</dt>
              <dd className="mt-1">
                <Badge tone={settings?.account_status === "suspended" ? "suspended" : "active"}>
                  {settings?.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
                </Badge>
              </dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Login terakhir</dt>
              <dd className="mt-1 text-xs text-white/60">
                {formatDateTime(settings?.last_sign_in_at)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/35">
            <Eye className="h-3.5 w-3.5 text-brand/70" aria-hidden="true" />
            Peran akun dikelola oleh administrator sistem dan tidak dapat diubah mandiri.
          </p>
        </Card>

        <div className="flex justify-end">
          <Button loading={saving} onClick={() => void handleSave()}>
            Simpan pengaturan
          </Button>
        </div>
      </div>
    </>
  );
}
