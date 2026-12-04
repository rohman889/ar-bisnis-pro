'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type Membership = { organization_id: string; role: string; branch_id: string | null };
type Organization = { id: string; name: string; business_type: string | null; phone: string | null; address: string | null };
type Branch = { id: string; name: string; is_active: boolean };

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [orgName, setOrgName] = useState('');
  const [businessType, setBusinessType] = useState('Kuliner / Restoran');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [branchName, setBranchName] = useState('Cabang Utama');
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingWorkspace(true);
    setMessage('');
    const { data: memberRows, error: memberError } = await supabase
      .from('memberships')
      .select('organization_id, role, branch_id')
      .eq('user_id', session.user.id);
    if (memberError) {
      setMessage('Gagal membaca keanggotaan: ' + memberError.message);
      setLoadingWorkspace(false);
      return;
    }
    const list = (memberRows || []) as Membership[];
    setMemberships(list);
    if (list.length === 0) {
      setOrganization(null);
      setBranches([]);
      setLoadingWorkspace(false);
      return;
    }
    const orgId = list[0].organization_id;
    const [{ data: org, error: orgError }, { data: branchRows, error: branchError }] = await Promise.all([
      supabase.from('organizations').select('id,name,business_type,phone,address').eq('id', orgId).single(),
      supabase.from('branches').select('id,name,is_active').eq('organization_id', orgId).order('name')
    ]);
    if (orgError) setMessage('Gagal membaca organisasi: ' + orgError.message);
    else setOrganization(org as Organization);
    if (branchError) setMessage('Gagal membaca cabang: ' + branchError.message);
    else setBranches((branchRows || []) as Branch[]);
    setLoadingWorkspace(false);
  }, [session]);

  useEffect(() => { if (session) void loadWorkspace(); else { setMemberships([]); setOrganization(null); setBranches([]); } }, [session, loadWorkspace]);

  async function authenticate(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === 'signup' && !result.data.session) setMessage('Pendaftaran berhasil. Silakan konfirmasi email, lalu masuk.');
    else setMessage('Berhasil. Memuat akun…');
  }

  async function createOrganization(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const { data, error } = await supabase.rpc('create_my_organization', {
      p_name: orgName.trim(),
      p_business_type: businessType,
      p_phone: phone.trim(),
      p_address: address.trim(),
      p_branch_name: branchName.trim()
    });
    setBusy(false);
    if (error) { setMessage('Gagal membuat organisasi: ' + error.message); return; }
    setMessage('Organisasi berhasil dibuat.');
    await loadWorkspace();
  }

  async function logout() {
    await supabase?.auth.signOut();
    setMessage('');
  }

  if (!authReady) return <main className="auth-wrap"><section className="auth-card">Memuat AR BISNIS PRO…</section></main>;

  if (!isSupabaseConfigured) return (
    <main className="auth-wrap"><section className="auth-card">
      <img src="/LOGO-AR-BISNIS-PRO-TRANSPARAN-BARU.png" alt="Logo AR" style={{ width: 112, height: 112, objectFit: "contain", display: "block", margin: "0 auto 16px" }} /><h1>AR BISNIS PRO</h1>
      <p>Konfigurasi Supabase belum diisi.</p>
      <p className="hint">Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada .env.local atau Environment Variables Vercel. Gunakan hanya project AR-BISNIS-PRO.</p>
    </section></main>
  );

  if (!session) return (
    <main className="auth-wrap"><section className="auth-card">
      <img src="/LOGO-AR-BISNIS-PRO-TRANSPARAN-BARU.png" alt="Logo AR" style={{ width: 112, height: 112, objectFit: "contain", display: "block", margin: "0 auto 16px" }} /><h1>AR BISNIS PRO</h1><p>Platform manajemen usaha multi-cabang.</p>
      <form onSubmit={authenticate}>
        {mode === 'signup' && <label>Nama lengkap<input value={fullName} onChange={e => setFullName(e.target.value)} required /></label>}
        <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} value={password} onChange={e => setPassword(e.target.value)} required /></label>
        <button className="primary" disabled={busy}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar akun Owner'}</button>
      </form>
      <button className="textbtn" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>
        {mode === 'login' ? 'Belum punya akun? Daftar Owner' : 'Sudah punya akun? Masuk'}
      </button>
      {message && <p className="notice">{message}</p>}
      <small className="hint">Setelah mendaftar dan masuk, Anda dapat membuat organisasi serta cabang pertama.</small>
    </section></main>
  );

  if (loadingWorkspace) return <main className="auth-wrap"><section className="auth-card">Memuat data organisasi…</section></main>;

  if (!organization) return (
    <main className="auth-wrap"><section className="auth-card">
      <img src="/LOGO-AR-BISNIS-PRO-TRANSPARAN-BARU.png" alt="Logo AR" style={{ width: 112, height: 112, objectFit: "contain", display: "block", margin: "0 auto 16px" }} /><h1>Buat usaha pertama</h1>
      <p>Akun {session.user.email} sudah masuk. Lengkapi data usaha untuk membuat organisasi dan cabang utama.</p>
      <form onSubmit={createOrganization}>
        <label>Nama usaha<input value={orgName} onChange={e => setOrgName(e.target.value)} required /></label>
        <label>Jenis usaha<select value={businessType} onChange={e => setBusinessType(e.target.value)}><option>Kuliner / Restoran</option><option>Perdagangan</option><option>Jasa</option><option>Manufaktur</option><option>Lainnya</option></select></label>
        <label>Nomor telepon<input value={phone} onChange={e => setPhone(e.target.value)} /></label>
        <label>Alamat usaha<input value={address} onChange={e => setAddress(e.target.value)} /></label>
        <label>Nama cabang pertama<input value={branchName} onChange={e => setBranchName(e.target.value)} required /></label>
        <button className="primary" disabled={busy}>{busy ? 'Membuat…' : 'Buat organisasi'}</button>
      </form>
      {message && <p className="notice">{message}</p>}
      <button className="textbtn" onClick={logout}>Keluar</button>
    </section></main>
  );

  const roleLabel = memberships[0]?.role || 'anggota';
  return (
    <main className="layout">
      <aside>
        <div className="logo"><img src="/LOGO-AR-BISNIS-PRO-TRANSPARAN-BARU.png" alt="Logo AR" style={{ width: 48, height: 48, objectFit: "contain" }} /><span><strong>AR BISNIS PRO</strong><small>Manajemen Usaha</small></span></div>
        <nav><button className="active">Organisasi</button><button disabled>Transaksi (tahap berikutnya)</button><button disabled>Penggajian</button><button disabled>Supplier</button><button disabled>Laporan</button><button disabled>Pengaturan</button></nav>
        <div className="sidefoot"><small>{session.user.email}</small><button onClick={logout}>Keluar</button></div>
      </aside>
      <section className="main">
        <header><div><small className="kicker">RUANG KERJA USAHA</small><h1>{organization.name}</h1><p>Fondasi organisasi dan cabang AR BISNIS PRO telah terhubung.</p></div><span className="status">● Supabase terhubung</span></header>
        {message && <p className="notice">{message}</p>}
        <div className="cards">
          <article><small>Peran akun</small><b>{roleLabel.toUpperCase()}</b></article>
          <article><small>Jumlah cabang</small><b>{branches.length}</b></article>
          <article><small>Status organisasi</small><b className="green">Aktif</b></article>
        </div>
        <section className="panel"><h2>Daftar cabang</h2><p>Cabang yang terdaftar pada organisasi ini.</p>
          {branches.length ? <div className="tablebox"><table><thead><tr><th>Nama cabang</th><th>Status</th></tr></thead><tbody>{branches.map(b => <tr key={b.id}><td>{b.name}</td><td className={b.is_active ? 'green' : 'red'}>{b.is_active ? 'Aktif' : 'Nonaktif'}</td></tr>)}</tbody></table></div> : <div className="empty">Belum ada cabang.</div>}
        </section>
        <p className="hint">Tahap ini menyelesaikan autentikasi, pembuatan organisasi pertama, dan pembacaan cabang. Modul transaksi dan pengelolaan Admin/Kasir akan ditambahkan setelah pengujian fondasi ini.</p>
        <footer>AR BISNIS PRO • Database terpisah dari RM BEBEK RIZKY</footer>
      </section>
    </main>
  );
}
