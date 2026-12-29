"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { money, box, inp } from "./helpers";

const STATUSES = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered", "Cancelled"];

export default function OrdersTab({ user, reload }) {
  const [orders, setOrders] = useState(null);
  const [q, setQ] = useState("");
  const [st, setSt] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");

  const load = () =>
    supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false })
      .then(({ data }) =>
        setOrders((data || [])
          .map((o) => ({ ...o, lines: o.order_items.filter((l) => l.seller_id === user.id) }))
          .filter((o) => o.lines.length)));
  useEffect(() => { load(); }, []);

  const change = async (id, status) => {
    const { error } = await supabase.rpc("set_order_status", { p_order: id, p_status: status });
    setMsg(error ? error.message : "");
    load(); reload();
  };

  const list = useMemo(() => (orders || []).filter((o) => {
    const text = `${o.id} ${o.customer_name || ""} ${o.lines.map((l) => l.name).join(" ")}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (st && !o.lines.some((l) => l.status === st)) return false;
    const d = o.created_at.slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }), [orders, q, st, from, to]);

  if (!orders) return <p>Loading…</p>;

  return (
    <div className="space-y-3">
      <div className={`${box} flex flex-wrap gap-2`}>
        <input className={`${inp} flex-1 min-w-[160px]`} placeholder="Search order ID, customer or product" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inp} value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="text-sm">From <input type="date" className={inp} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm">To <input type="date" className={inp} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      <p className="text-sm text-gray-600">{list.length} orders. Values below are only your shop's items.</p>
      {list.length === 0 && <p>No orders found.</p>}
      {list.map((o) => {
        const active = o.lines.filter((l) => l.status !== "Cancelled");
        const value = active.reduce((s, l) => s + l.price * l.qty, 0);
        const set = [...new Set(active.map((l) => l.status))];
        const current = active.length === 0 ? "Cancelled" : set.length === 1 ? set[0] : "";
        return (
          <div key={o.id} className={`${box} space-y-2`}>
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <b>#{o.id.slice(0, 8)} · {o.customer_name || "Customer"}</b>
              <span>{o.created_at.slice(0, 10)}</span>
            </div>
            <div className="text-sm text-gray-700">Deliver to: {o.phone} · {o.address}</div>
            <div className="text-sm text-gray-700">Payment: {o.payment_method} · {o.payment_status}</div>
            {o.lines.map((l) => (
              <div key={l.id} className="flex flex-wrap justify-between gap-2 text-sm">
                <span>{l.name} × {l.qty} @ {money(l.price)}</span>
                <span>{money(l.price * l.qty)} · {l.status}</span>
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
              <span className="font-bold">Your portion: {money(value)}</span>
              <select className={inp} value={current} disabled={current === "Cancelled"} onChange={(e) => change(o.id, e.target.value)}>
                {current === "" && <option value="" disabled>Mixed</option>}
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
}