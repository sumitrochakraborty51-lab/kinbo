"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const STATUSES = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered", "Cancelled"];
const PAY = ["Unpaid", "Pending verification", "Paid", "Failed", "Paid (demo)"];

export default function OrderManager({ owner = false }) {
  const [orders, setOrders] = useState(null);
  const [msg, setMsg] = useState("");

  const load = () =>
    supabase.from("orders").select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders(data || []));

  useEffect(() => { load(); }, []);

  const run = async (fn, args) => {
    const { error } = await supabase.rpc(fn, args);
    setMsg(error ? error.message : "");
    load();
  };

  if (!orders) return <p>Loading…</p>;
  if (orders.length === 0) return <p>No orders yet.</p>;

  return (
    <div className="space-y-3">
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {orders.map((o) => (
        <div key={o.id} className="bg-white border rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <b>#{o.id.slice(0, 8)} · {o.customer_name || "Customer"}</b>
            <span>{new Date(o.created_at).toLocaleDateString()}</span>
          </div>
          <div className="text-sm text-gray-700">{o.phone} · {o.address}</div>
          {o.order_items.map((i) => (
            <div key={i.id} className="flex justify-between text-sm">
              <span>{i.name} × {i.qty}</span><span>৳{i.price * i.qty}</span>
            </div>
          ))}
          <div className="text-sm text-gray-700">
            {o.payment_method} · {o.payment_status}{o.transaction_id ? ` · TrxID ${o.transaction_id}` : ""}
            {o.discount > 0 ? ` · coupon ${o.coupon_code} −৳${o.discount}` : ""}
            {o.family_discount > 0 ? ` · family card −৳${o.family_discount}` : ""}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Total ৳{o.total}</span>
            <div className="flex flex-wrap gap-2">
              {owner && (
                <select className="border rounded p-2" value={o.payment_status}
                  onChange={(e) => run("set_payment_status", { p_order: o.id, p_status: e.target.value })}>
                  {PAY.map((s) => <option key={s}>{s}</option>)}
                </select>
              )}
              <select className="border rounded p-2" value={o.status} disabled={o.status === "Cancelled"}
                onChange={(e) => run("set_order_status", { p_order: o.id, p_status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}