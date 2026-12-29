"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

const STATUSES = [
  "Placed",
  "Confirmed",
  "Shipped",
  "Out for delivery",
  "Delivered",
  "Cancelled",
];

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

export default function OrderManager() {
  const { profile } = useApp();

  const [orders, setOrders] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile?.role !== "owner") return;

    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        setError(error?.message || "");
        setOrders(data || []);
      });
  }, [profile?.role]);

  if (profile?.role !== "owner") {
    return <p>This page is reserved for marketplace owners.</p>;
  }

  if (!orders) {
    return <p>Loading marketplace orders…</p>;
  }

  const filtered = orders.filter((order) => {
    const text = [
      order.id,
      order.customer_name,
      order.marketplace_shop_name,
      ...(order.order_items || []).map((item) => item.name),
    ]
      .join(" ")
      .toLowerCase();

    return (
      text.includes(query.toLowerCase()) &&
      (!status || order.status === status)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search order, shop, customer or product"
          className="flex-1 min-w-[200px] border rounded-lg p-3"
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border rounded-lg p-3"
        >
          <option value="">All statuses</option>

          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className="bg-red-50 text-red-700 rounded-lg p-4"
        >
          {error}
        </p>
      )}

      <p className="text-sm text-slate-500">
        {filtered.length} matching orders
      </p>

      {!error && filtered.length === 0 && (
        <p>No orders found.</p>
      )}

      {filtered.map((order) => (
        <article
          key={order.id}
          className="bg-white border rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <h3 className="font-bold">
                Order #{order.id.slice(0, 8)}
              </h3>

              <p className="text-sm text-slate-500">
                {new Date(order.created_at).toLocaleDateString()}
              </p>
            </div>

            <span
              className={`h-fit rounded-full px-3 py-1 text-sm font-medium ${
                order.status === "Cancelled"
                  ? "bg-red-50 text-red-700"
                  : "bg-teal-50 text-teal-800"
              }`}
            >
              {order.status}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-slate-500">Customer</p>

              <p className="font-medium">
                {order.customer_name || "Customer"}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Shop</p>

              <p className="font-medium">
                {order.marketplace_shop_name ||
                  "Historical marketplace order"}
              </p>
            </div>
          </div>

          {order.marketplace_cart_type === "family" && (
            <p className="text-sm text-teal-700">
              Family cart order
            </p>
          )}

          <div className="border-t pt-3 space-y-2">
            {(order.order_items || []).map((item) => (
              <div
                key={item.id}
                className="flex justify-between gap-3 text-sm"
              >
                <div>
                  <p>{item.name} × {item.qty}</p>

                  <p className="text-xs text-slate-500">
                    {item.status}
                  </p>
                </div>

                <span>
                  {money(Number(item.price) * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t pt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">
                Order value
              </p>

              <p className="text-xl font-bold text-teal-700">
                {money(order.total)}
              </p>
            </div>

            <span className="text-sm text-slate-600">
              {order.payment_method} · {order.payment_status}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}