// Data layer: Supabase when configured, otherwise demo mode (this browser only).
(function () {
  const cfg = window.SH_CONFIG || {};
  const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
  const KEY = 'sh-demo-orders';
  let sb = null;
  if (!DEMO) {
    if (!window.supabase) { console.error('Supabase library missing'); }
    else sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  const STATUSES = [
    { id: 'new', label: 'New' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'paid', label: 'Paid' },
    { id: 'ready', label: 'Ready / sent' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' }
  ];

  const makeRef = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let r = ''; for (let i = 0; i < 5; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return 'SH-' + r;
  };

  const demoRead = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const demoWrite = (rows) => localStorage.setItem(KEY, JSON.stringify(rows));

  async function createOrder(o) {
    const row = {
      ref: makeRef(),
      customer_name: o.customer_name.trim(),
      phone: o.phone.trim(),
      email: (o.email || '').trim() || null,
      fulfilment: o.fulfilment,
      address: o.fulfilment === 'delivery' ? (o.address || '').trim() : null,
      notes: (o.notes || '').trim() || null,
      items: o.items,
      item_count: o.items.length,
      status: 'new'
    };
    if (DEMO) {
      const rows = demoRead();
      rows.unshift({ ...row, id: 'demo-' + Date.now(), created_at: new Date().toISOString() });
      demoWrite(rows);
      return row.ref;
    }
    // Customers can insert but not read orders (row level security), so no .select() here.
    const { error } = await sb.from('orders').insert(row);
    if (error) throw error;
    return row.ref;
  }

  async function listOrders() {
    if (DEMO) return demoRead();
    const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    return data;
  }

  async function updateStatus(id, status) {
    if (DEMO) {
      const rows = demoRead(); const r = rows.find((x) => x.id === id);
      if (r) { r.status = status; demoWrite(rows); }
      return;
    }
    const { error } = await sb.from('orders').update({ status }).eq('id', id);
    if (error) throw error;
  }

  // onChange(kind, row) — kind is 'insert' or 'update'
  function subscribe(onChange) {
    if (DEMO) {
      let known = new Set(demoRead().map((r) => r.id));
      window.addEventListener('storage', (e) => {
        if (e.key !== KEY) return;
        demoRead().forEach((r) => { onChange(known.has(r.id) ? 'update' : 'insert', r); known.add(r.id); });
      });
      return;
    }
    sb.channel('orders-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (p) => {
        onChange(p.eventType === 'INSERT' ? 'insert' : 'update', p.new);
      })
      .subscribe();
  }

  async function getSession() {
    if (DEMO) return { demo: true };
    const { data } = await sb.auth.getSession();
    return data.session;
  }
  async function signIn(email, password) {
    if (DEMO) return { demo: true };
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.session;
  }
  async function signOut() { if (!DEMO) await sb.auth.signOut(); }

  window.SHData = { DEMO, STATUSES, createOrder, listOrders, updateStatus, subscribe, getSession, signIn, signOut };
})();
