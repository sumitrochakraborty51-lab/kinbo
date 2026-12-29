"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const STATUSES = [
  "Placed",
  "Confirmed",
  "Shipped",
  "Out for delivery",
  "Delivered",
  "Cancelled",
];

const NEXT = {
  Placed: "Confirmed",
  Confirmed: "Shipped",
  Shipped: "Out for delivery",
  "Out for delivery": "Delivered",
};

const BUTTONS = {
  Confirmed: "Confirm order",
  Shipped: "Mark as shipped",
  "Out for delivery": "Out for delivery",
  Delivered: "Mark as delivered",
};

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

export default function OrdersTab({ user, reload }) {
  const [orders, setOrders] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc(
      "kinbo_seller_orders"
    );

    if (error) {
      setError(error.message);
      setOrders([]);
      return;
    }

    setOrders(data || []);
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const action = async (order, next) => {
    if (busy) return;

    if (
      next === "Cancelled" &&
      !window.confirm("Cancel this order and return its stock?")
    ) {
      return;
    }

    if (
      next === "Paid" &&
      !window.confirm("Confirm that you received the cash?")
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const { error } =
        next === "Paid"
          ? await supabase.rpc("kinbo_seller_collect_cod", {
              p_order: order.id,
            })
          : await supabase.rpc("set_order_status", {
              p_order: order.id,
              p_status: next,
            });

      if (error) {
        setError(error.message);
        return;
      }

      await load();
      reload?.();
    } finally {
      setBusy(false);
    }
  };

  const filtered = (orders || []).filter((order) => {
    const text = [
      order.id,
      order.customer_name,
      ...order.lines.map((line) => line.name),
    ]
      .join(" ")
      .toLowerCase();

    const date = order.created_at.slice(0, 10);

    return (
      text.includes(query.toLowerCase()) &&
      (!status ||
        order.lines.some((line) => line.status === status)) &&
      (!from || date >= from) &&
      (!to || date <= to)
    );
  });

  if (!orders) {
    return <p>Loading orders…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-end">
        <input
          placeholder="Search orders, customers or products"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 min-w-[200px] border rounded-lg p-2"
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border rounded-lg p-2"
        >
          <option value="">All statuses</option>

          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <label className="text-sm space-y-1">
          <span className="block">From</span>

          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="border rounded-lg p-2"
          />
        </label>

        <label className="text-sm space-y-1">
          <span className="block">To</span>

          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="border rounded-lg p-2"
          />
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="bg-red-50 text-red-700 rounded-xl p-4"
        >
          {error}
        </p>
      )}

      <p className="text-sm text-slate-500">
        {filtered.length} matching orders
      </p>

      {filtered.length === 0 && (
        <div className="bg-white rounded-xl border p-6">
          No orders found.
        </div>
      )}

      {filtered.map((order) => {
        const active = order.lines.filter(
          (line) => line.status !== "Cancelled"
        );

        const states = [
          ...new Set(active.map((line) => line.status)),
        ];

        const current =
          active.length === 0
            ? "Cancelled"
            : states.length === 1
              ? states[0]
              : "Mixed";

        const next = NEXT[current];

        const legacy = !order.marketplace_seller_id;

        const value = order.lines.reduce(
          (sum, line) => sum + Number(line.price) * line.qty,
          0
        );

        const canCancel =
          current === "Placed" || current === "Confirmed";

        const canCollect =
          !legacy &&
          order.status === "Delivered" &&
          order.payment_method === "Cash on delivery" &&
          order.payment_status === "Unpaid";

        return (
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

              <span className="h-fit bg-teal-50 text-teal-800 rounded-full px-3 py-1 text-sm font-medium">
                {current}
              </span>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 text-sm space-y-1">
              <p className="font-semibold">
                {order.customer_name || "Customer"}
              </p>

              <p>{order.phone}</p>
              <p>{order.address}</p>

              {order.marketplace_cart_type === "family" && (
                <p className="text-teal-700">
                  Family cart order
                </p>
              )}
            </div>

            <div className="space-y-3">
              {order.lines.map((line) => (
                <div
                  key={line.id}
                  className="flex flex-wrap justify-between gap-2 text-sm"
                >
                  <div>
                    <p>{line.name} × {line.qty}</p>

                    <p className="text-xs text-slate-500">
                      {line.status}
                    </p>
                  </div>

                  <span className="font-semibold">
                    {money(Number(line.price) * line.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between font-semibold">
                <span>Your shop&apos;s order value</span>
                <span className="text-teal-700">
                  {money(value)}
                </span>
              </div>

              {legacy ? (
                <p className="text-sm text-slate-500">
                  Historical payment: {order.payment_method} ·{" "}
                  {order.payment_status}
                </p>
              ) : (
                <p className="text-sm">
                  Cash on delivery ·{" "}
                  <span
                    className={
                      order.payment_status === "Paid"
                        ? "text-green-700 font-medium"
                        : "text-slate-600"
                    }
                  >
                    {current === "Cancelled"
                      ? "Cancelled"
                      : order.payment_status === "Paid"
                        ? "Cash received"
                        : "Cash not received"}
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {next && (
                <button
                  disabled={busy}
                  onClick={() => action(order, next)}
                  className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-4 py-2 disabled:opacity-50"
                >
                  {BUTTONS[next]}
                </button>
              )}

              {canCancel && (
                <button
                  disabled={busy}
                  onClick={() => action(order, "Cancelled")}
                  className="border border-red-200 text-red-700 rounded-lg px-4 py-2 disabled:opacity-50"
                >
                  Cancel order
                </button>
              )}

              {canCollect && (
                <button
                  disabled={busy}
                  onClick={() => action(order, "Paid")}
                  className="bg-green-700 text-white rounded-lg px-4 py-2 disabled:opacity-50"
                >
                  Record cash received
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}