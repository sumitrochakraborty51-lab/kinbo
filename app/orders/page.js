"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

const STEPS = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered"];

export default function Orders() {
  const { user } = useApp();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("orders").select("*, order_items(*)").eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders(data || []));
  }, [user]);

  if (!user) return <p>Please <Link href="/login" className="underline">login</Link> to see your orders.</p>;
  if (!orders) return <p>Loading…</p>;
  if (orders.length === 0) return <p>No orders yet.</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">My orders</h1>
      {orders.map((o) => {
        const step = STEPS.indexOf(o.status);
        const cancelled = o.status === "Cancelled";
        return (
          <div key={o.id} className="bg-white rounded-xl p-4 space-y-3">
            <div className="flex justify-between text-sm">
              <b>#{o.id.slice(0, 8)}</b>
              <span>{new Date(o.created_at).toLocaleDateString()}</span>
            </div>
            {cancelled ? (
              <div className="text-red-700 font-semibold">Order cancelled</div>
            ) : (
              <div className="flex gap-1">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex-1 text-center text-xs">
                    <div className={`h-2 rounded ${i <= step ? "bg-orange-700" : "bg-gray-200"}`} />
                    <span className={i === step ? "font-bold" : ""}>{s}</span>
                  </div>
                ))}
              </div>
            )}
            {o.order_items.map((i) => (
              <div key={i.id} className="flex justify-between text-sm">
                <span>{i.name} × {i.qty}</span><span>৳{i.price * i.qty}</span>
              </div>
            ))}
            <div className="text-sm space-y-1 border-t pt-2">
              {o.discount > 0 && <div className="flex justify-between text-green-800"><span>Coupon {o.coupon_code}</span><span>−৳{o.discount}</span></div>}
              {o.family_discount > 0 && <div className="flex justify-between text-green-800"><span>Family card</span><span>−৳{o.family_discount}</span></div>}
              <div className="flex justify-between"><span>Delivery</span><span>{Number(o.shipping) === 0 ? "Free" : `৳${o.shipping}`}</span></div>
              <div className="flex justify-between"><span>Payment</span><span>{o.payment_method} · {o.payment_status}</span></div>
              {o.transaction_id && <div className="flex justify-between"><span>TrxID</span><span>{o.transaction_id}</span></div>}
            </div>
            <div className="flex justify-between font-bold">
              <span>Total</span><span className="text-orange-700">৳{o.total}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}