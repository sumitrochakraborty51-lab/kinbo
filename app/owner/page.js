"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";
import OrderManager from "@/components/OrderManager";

const box = "bg-white border rounded-xl p-3";
const inp = "border rounded p-2";
const btn = "bg-orange-700 text-white rounded-lg px-4 py-2";

function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => {
    const count = (table, f) => {
      let q = supabase.from(table).select("*", { count: "exact", head: true });
      if (f) q = f(q);
      return q.then(({ count: c }) => c || 0);
    };
    Promise.all([
      supabase.from("orders").select("total,status,created_at"),
      count("products"),
      count("profiles", (q) => q.eq("role", "customer")),
      count("profiles", (q) => q.eq("role", "seller").eq("approved", false)),
      count("family_cards", (q) => q.eq("status", "pending")),
      supabase.from("products").select("id,name,stock").lt("stock", 5).order("stock").limit(8),
    ]).then(([{ data: orders }, products, customers, pendingShops, pendingCards, { data: low }]) => {
      const live = (orders || []).filter((o) => o.status !== "Cancelled");
      const days = [...Array(7)].map((_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        return d.toISOString().slice(0, 10);
      });
      const sums = days.map((d) =>
        live.filter((o) => o.created_at.slice(0, 10) === d).reduce((a, o) => a + Number(o.total), 0));
      setS({
        revenue: live.reduce((a, o) => a + Number(o.total), 0),
        orders: (orders || []).length,
        newOrders: (orders || []).filter((o) => o.status === "Placed").length,
        products, customers, pendingShops, pendingCards, low: low || [], days, sums,
      });
    });
  }, []);
  if (!s) return <p>Loading…</p>;
  const mx = Math.max(...s.sums, 1);
  const cards = [
    ["Revenue", `৳${s.revenue}`], ["Orders", s.orders], ["New orders", s.newOrders],
    ["Products", s.products], ["Customers", s.customers],
    ["Shops waiting", s.pendingShops], ["Family cards waiting", s.pendingCards],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map(([l, v]) => (
          <div key={l} className={box}><div className="text-sm text-gray-600">{l}</div><div className="text-2xl font-bold text-orange-700">{v}</div></div>
        ))}
      </div>
      <div className={box}>
        <b>Sales, last 7 days (৳)</b>
        <div className="flex items-end gap-2 h-32 mt-3">
          {s.sums.map((v, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
              <div className="w-full bg-orange-700 rounded-t" style={{ height: `${(v / mx) * 100}%` }} title={`৳${v}`} />
              <span className="text-xs mt-1">{s.days[i].slice(5)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className={box}>
        <b>Low stock (under 5)</b>
        {s.low.length === 0 && <p className="text-sm text-gray-600">Nothing low.</p>}
        {s.low.map((p) => <div key={p.id} className="flex justify-between text-sm"><span>{p.name}</span><span>{p.stock} left</span></div>)}
      </div>
    </div>
  );
}

function Shops() {
  const [shops, setShops] = useState([]);
  const load = () => supabase.from("profiles").select("*").eq("role", "seller").then(({ data }) => setShops(data || []));
  useEffect(() => { load(); }, []);
  const toggle = async (s) => { await supabase.from("profiles").update({ approved: !s.approved }).eq("id", s.id); load(); };
  return (
    <div className="space-y-2">
      {shops.length === 0 && <p>No shops yet.</p>}
      {shops.map((s) => (
        <div key={s.id} className={`${box} flex items-center gap-3`}>
          <div className="flex-1"><b>{s.shop_name || "Shop"}</b><div className="text-sm text-gray-600">{s.full_name}</div></div>
          <span className={`text-sm ${s.approved ? "text-green-800" : "text-orange-800"}`}>{s.approved ? "Approved" : "Pending"}</span>
          <button onClick={() => toggle(s)} className={btn}>{s.approved ? "Suspend" : "Approve"}</button>
        </div>
      ))}
    </div>
  );
}

function Products() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState("");
  const load = () =>
    supabase.from("products").select("*, profiles(shop_name, full_name)")
      .order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const update = async (id, ch) => {
    const { error } = await supabase.from("products").update(ch).eq("id", id);
    setMsg(error ? error.message : "Saved.");
    load();
  };
  const del = async (id) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    setMsg(error ? error.message : "");
    load();
  };
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-600">All products from all shops. Edit price or stock, then click outside the box to save. {msg}</p>
      {list.map((p) => (
        <div key={p.id} className={`${box} flex flex-wrap items-center gap-3`}>
          {p.image_url ? <img src={p.image_url} alt="" className="w-12 h-12 object-cover rounded" /> : <div className="w-12 h-12 bg-gray-100 rounded" />}
          <div className="flex-1 min-w-[140px]"><b>{p.name}</b><div className="text-xs text-gray-600">{p.profiles?.shop_name || p.profiles?.full_name || "—"}</div></div>
          <label className="text-sm">৳<input type="number" min="0" className={`${inp} w-24 ml-1`} defaultValue={p.price}
            onBlur={(e) => Number(e.target.value) !== Number(p.price) && update(p.id, { price: Number(e.target.value) })} /></label>
          <label className="text-sm">Stock<input type="number" min="0" className={`${inp} w-20 ml-1`} defaultValue={p.stock}
            onBlur={(e) => Number(e.target.value) !== Number(p.stock) && update(p.id, { stock: Number(e.target.value) })} /></label>
          <button className="text-red-700 text-sm" onClick={() => del(p.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

function Users() {
  const [list, setList] = useState([]);
  useEffect(() => { supabase.from("profiles").select("*").order("role").then(({ data }) => setList(data || [])); }, []);
  return (
    <div className="space-y-2">
      {list.map((u) => (
        <div key={u.id} className={`${box} flex justify-between text-sm`}>
          <span><b>{u.full_name || "—"}</b>{u.shop_name ? ` · ${u.shop_name}` : ""}</span>
          <span className="text-gray-600">{u.role}</span>
        </div>
      ))}
    </div>
  );
}

function Categories() {
  const [cats, setCats] = useState([]);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => supabase.from("categories").select("*").order("id").then(({ data }) => setCats(data || []));
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("categories").insert({ name, parent_id: parent ? Number(parent) : null });
    setMsg(error ? error.message : ""); setName(""); load();
  };
  const del = async (id) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    setMsg(error ? error.message : ""); load();
  };
  const tops = cats.filter((c) => !c.parent_id);
  return (
    <div className="space-y-3">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input className={inp} placeholder="Category name" required value={name} onChange={(e) => setName(e.target.value)} />
        <select className={inp} value={parent} onChange={(e) => setParent(e.target.value)}>
          <option value="">Main category</option>
          {tops.map((t) => <option key={t.id} value={t.id}>Sub of {t.name}</option>)}
        </select>
        <button className={btn}>Add</button>
      </form>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {tops.map((t) => (
        <div key={t.id} className={box}>
          <div className="flex justify-between"><b>{t.name}</b><button className="text-red-700 text-sm" onClick={() => del(t.id)}>Delete</button></div>
          {cats.filter((c) => c.parent_id === t.id).map((c) => (
            <div key={c.id} className="flex justify-between pl-4 text-sm"><span>{c.name}</span><button className="text-red-700" onClick={() => del(c.id)}>Delete</button></div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Coupons() {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ code: "", percent: "", min_order: "0", expires_at: "" });
  const [msg, setMsg] = useState("");
  const load = () => supabase.from("coupons").select("*").then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("coupons").insert({
      code: f.code.trim().toUpperCase(), percent: Number(f.percent),
      min_order: Number(f.min_order) || 0, expires_at: f.expires_at || null,
    });
    setMsg(error ? error.message : "");
    if (!error) setF({ code: "", percent: "", min_order: "0", expires_at: "" });
    load();
  };
  const toggle = async (c) => { await supabase.from("coupons").update({ active: !c.active }).eq("code", c.code); load(); };
  const del = async (c) => { await supabase.from("coupons").delete().eq("code", c.code); load(); };
  return (
    <div className="space-y-3">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input className={`${inp} w-32`} placeholder="CODE" required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
        <input className={`${inp} w-24`} type="number" min="1" max="90" placeholder="% off" required value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} />
        <input className={`${inp} w-32`} type="number" min="0" placeholder="Min order" value={f.min_order} onChange={(e) => setF({ ...f, min_order: e.target.value })} />
        <input className={inp} type="date" value={f.expires_at} onChange={(e) => setF({ ...f, expires_at: e.target.value })} />
        <button className={btn}>Create</button>
      </form>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {list.map((c) => (
        <div key={c.code} className={`${box} flex flex-wrap items-center gap-3`}>
          <b className="w-28">{c.code}</b>
          <span>{c.percent}% off · min ৳{c.min_order} · {c.expires_at ? `until ${c.expires_at}` : "no expiry"}</span>
          <span className="flex-1" />
          <button className="text-green-800" onClick={() => toggle(c)}>{c.active ? "Disable" : "Enable"}</button>
          <button className="text-red-700" onClick={() => del(c)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

function FamilyCards() {
  const [list, setList] = useState([]);
  const load = () => supabase.from("family_cards").select("*").order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const set = async (c, status) => { await supabase.from("family_cards").update({ status }).eq("user_id", c.user_id); load(); };
  return (
    <div className="space-y-2">
      {list.length === 0 && <p>No applications yet.</p>}
      {list.map((c) => (
        <div key={c.user_id} className={`${box} flex flex-wrap items-center gap-3`}>
          <div className="flex-1 min-w-[160px]"><b>{c.full_name}</b><div className="text-sm text-gray-600">{c.members} members · {c.address}</div></div>
          <span className="text-sm">{c.status}</span>
          <button className={btn} onClick={() => set(c, "approved")}>Approve</button>
          <button className="border rounded-lg px-4 py-2" onClick={() => set(c, "rejected")}>Reject</button>
        </div>
      ))}
    </div>
  );
}

function Banners() {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ title: "", subtitle: "", link: "/", color: "#c2410c" });
  const load = () => supabase.from("banners").select("*").order("id").then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    await supabase.from("banners").insert({ ...f });
    setF({ title: "", subtitle: "", link: "/", color: "#c2410c" });
    load();
  };
  const toggle = async (b) => { await supabase.from("banners").update({ active: !b.active }).eq("id", b.id); load(); };
  const del = async (b) => { await supabase.from("banners").delete().eq("id", b.id); load(); };
  return (
    <div className="space-y-3">
      <form onSubmit={add} className="flex flex-wrap gap-2 items-center">
        <input className={inp} placeholder="Title" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <input className={inp} placeholder="Subtitle" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} />
        <input className={`${inp} w-28`} placeholder="Link" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        <input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} />
        <button className={btn}>Add banner</button>
      </form>
      <p className="text-sm text-gray-600">Use a dark colour so the white text stays readable.</p>
      {list.map((b) => (
        <div key={b.id} className={`${box} flex items-center gap-3`}>
          <span className="w-6 h-6 rounded" style={{ background: b.color }} />
          <div className="flex-1"><b>{b.title}</b><div className="text-sm text-gray-600">{b.subtitle}</div></div>
          <button className="text-green-800" onClick={() => toggle(b)}>{b.active ? "Hide" : "Show"}</button>
          <button className="text-red-700" onClick={() => del(b)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

const LABELS = {
  family_discount: "Family card discount (%)",
  bkash_number: "bKash number (customers send money here)",
  nagad_number: "Nagad number (customers send money here)",
  delivery_fee: "Delivery fee (৳)",
  free_delivery_over: "Free delivery over (৳)",
};

function Settings() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");
  useEffect(() => { supabase.from("site_settings").select("*").order("key").then(({ data }) => setRows(data || [])); }, []);
  const save = async () => {
    for (const r of rows) {
      if (["family_discount", "delivery_fee", "free_delivery_over"].includes(r.key) && (r.value === "" || isNaN(Number(r.value))))
        return setMsg(`${LABELS[r.key]} must be a number.`);
    }
    const { error } = await supabase.from("site_settings").upsert(rows);
    setMsg(error ? error.message : "Saved.");
  };
  return (
    <div className={`${box} space-y-3 max-w-lg`}>
      {rows.map((r) => (
        <label key={r.key} className="block text-sm">
          {LABELS[r.key] || r.key}
          <input className={`${inp} w-full mt-1`} value={r.value}
            onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, value: e.target.value } : x)))} />
        </label>
      ))}
      {msg && <p className="text-sm text-green-800">{msg}</p>}
      <button onClick={save} className={btn}>Save settings</button>
    </div>
  );
}

const TABS = [
  ["dash", "Dashboard"], ["shops", "Shops"], ["products", "Products"], ["orders", "Orders"],
  ["users", "Users"], ["categories", "Categories"], ["coupons", "Coupons"],
  ["family", "Family cards"], ["banners", "Banners"], ["settings", "Settings"],
];

export default function Owner() {
  const { user, profile } = useApp();
  const [tab, setTab] = useState("dash");
  if (!user) return <p>Please <Link href="/login" className="underline">login</Link>.</p>;
  if (!profile) return <p>Loading…</p>;
  if (profile.role !== "owner") return <p>This page is only for the platform owner.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Owner panel</h1>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 border ${tab === k ? "bg-orange-700 text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      {tab === "dash" && <Dashboard />}
      {tab === "shops" && <Shops />}
      {tab === "products" && <Products />}
      {tab === "orders" && <OrderManager owner />}
      {tab === "users" && <Users />}
      {tab === "categories" && <Categories />}
      {tab === "coupons" && <Coupons />}
      {tab === "family" && <FamilyCards />}
      {tab === "banners" && <Banners />}
      {tab === "settings" && <Settings />}
    </div>
  );
}