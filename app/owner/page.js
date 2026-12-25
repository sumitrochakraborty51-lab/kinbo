"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";
import OrderManager from "@/components/OrderManager";

function Shops() {
  const [shops, setShops] = useState([]);
  const load = () => supabase.from("profiles").select("*").eq("role", "seller").then(({ data }) => setShops(data || []));
  useEffect(() => { load(); }, []);
  const toggle = async (s) => {
    await supabase.from("profiles").update({ approved: !s.approved }).eq("id", s.id);
    load();
  };
  return (
    <div className="space-y-2">
      {shops.length === 0 && <p>No shops yet.</p>}
      {shops.map((s) => (
        <div key={s.id} className="bg-white border rounded-xl p-3 flex items-center gap-3">
          <div className="flex-1"><b>{s.shop_name || "Shop"}</b><div className="text-sm text-gray-600">{s.full_name}</div></div>
          <span className={`text-sm ${s.approved ? "text-teal-800" : "text-orange-800"}`}>{s.approved ? "Approved" : "Pending"}</span>
          <button onClick={() => toggle(s)} className="bg-orange-700 text-white rounded-lg px-3 py-1">
            {s.approved ? "Suspend" : "Approve"}
          </button>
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
    setMsg(error ? error.message : "");
    setName("");
    load();
  };
  const del = async (id) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    setMsg(error ? error.message : "");
    load();
  };
  const tops = cats.filter((c) => !c.parent_id);
  return (
    <div className="space-y-3">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input className="border rounded p-2" placeholder="Category name" required value={name} onChange={(e) => setName(e.target.value)} />
        <select className="border rounded p-2" value={parent} onChange={(e) => setParent(e.target.value)}>
          <option value="">Main category</option>
          {tops.map((t) => <option key={t.id} value={t.id}>Sub of {t.name}</option>)}
        </select>
        <button className="bg-orange-700 text-white rounded-lg px-4">Add</button>
      </form>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {tops.map((t) => (
        <div key={t.id} className="bg-white border rounded-xl p-3">
          <div className="flex justify-between"><b>{t.name}</b><button className="text-red-700 text-sm" onClick={() => del(t.id)}>Delete</button></div>
          {cats.filter((c) => c.parent_id === t.id).map((c) => (
            <div key={c.id} className="flex justify-between pl-4 text-sm">
              <span>{c.name}</span><button className="text-red-700" onClick={() => del(c.id)}>Delete</button>
            </div>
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
        <input className="border rounded p-2 w-32" placeholder="CODE" required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
        <input className="border rounded p-2 w-24" type="number" min="1" max="90" placeholder="% off" required value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} />
        <input className="border rounded p-2 w-32" type="number" min="0" placeholder="Min order" value={f.min_order} onChange={(e) => setF({ ...f, min_order: e.target.value })} />
        <input className="border rounded p-2" type="date" value={f.expires_at} onChange={(e) => setF({ ...f, expires_at: e.target.value })} />
        <button className="bg-orange-700 text-white rounded-lg px-4">Create</button>
      </form>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {list.map((c) => (
        <div key={c.code} className="bg-white border rounded-xl p-3 flex flex-wrap items-center gap-3">
          <b className="w-28">{c.code}</b>
          <span>{c.percent}% off · min ৳{c.min_order} · {c.expires_at ? `until ${c.expires_at}` : "no expiry"}</span>
          <span className="flex-1" />
          <button className="text-teal-800" onClick={() => toggle(c)}>{c.active ? "Disable" : "Enable"}</button>
          <button className="text-red-700" onClick={() => del(c)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default function Owner() {
  const { user, profile } = useApp();
  const [tab, setTab] = useState("shops");
  if (!user) return <p>Please <Link href="/login" className="underline">login</Link>.</p>;
  if (!profile) return <p>Loading…</p>;
  if (profile.role !== "owner") return <p>This page is only for the platform owner.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Owner panel</h1>
      <div className="flex flex-wrap gap-2">
        {[["shops", "Shops"], ["orders", "All orders"], ["categories", "Categories"], ["coupons", "Coupons"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 border ${tab === k ? "bg-teal-800 text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      {tab === "shops" && <Shops />}
      {tab === "orders" && <OrderManager />}
      {tab === "categories" && <Categories />}
      {tab === "coupons" && <Coupons />}
    </div>
  );
}