"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

const STEPS = [
  "Placed",
  "Confirmed",
  "Shipped",
  "Out for delivery",
  "Delivered",
];

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

export default function Orders() {
  const { user } = useApp();

  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;

    supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        setError(error?.message || "");
        setOrders(data || []);
      });
  }, [userId]);

  if (!user) {
    return <p>Please log in to view your orders.</p>;
  }

  if (!orders) {
    return <p>Loading your orders…</p>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold">My orders</h1>

      {error && (
        <p
          role="alert"
          className="bg-red-50 text-red-700 rounded-lg p-4"
        >
          {error}
        </p>
      )}

      {!error && orders.length === 0 && (
        <div className="bg-white border rounded-xl p-8 text-center">
          <h2 className="font-semibold">No orders yet</h2>

          <Link
            href="/"
            className="mt-4 inline-block bg-teal-700 text-white rounded-lg px-5 py-2"
          >
            Continue shopping
          </Link>
        </div>
      )}

      {orders.map((order) => {
        const current = STEPS.indexOf(order.status);

        const cancelled = order.status === "Cancelled";

        const legacy = !order.marketplace_seller_id;

        return (
          <article
            key={order.id}
            className="bg-white border rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <h2 className="font-bold">
                  {order.marketplace_shop_name || "Marketplace order"}
                </h2>

                <p className="text-sm text-slate-500">
                  #{order.id.slice(0, 8)} ·{" "}
                  {new Date(order.created_at).toLocaleDateString()}
                </p>
              </div>

              {order.marketplace_cart_type && (
                <span className="h-fit text-xs bg-slate-100 rounded-full px-3 py-1">
                  {order.marketplace_cart_type === "family"
                    ? "Family cart"
                    : "Personal cart"}
                </span>
              )}
            </div>

            {cancelled ? (
              <div className="bg-red-50 text-red-700 rounded-lg p-3 font-semibold">
                Order cancelled
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-semibold text-teal-700">
                  {order.status}
                </p>

                <div className="grid grid-cols-5 gap-1">
                  {STEPS.map((step, index) => (
                    <div
                      key={step}
                      className="text-center space-y-1"
                    >
                      <div
                        className={`h-2 rounded-full ${
                          index <= current
                            ? "bg-teal-700"
                            : "bg-slate-200"
                        }`}
                      />

                      <span
                        className={`text-[10px] sm:text-xs ${
                          index === current
                            ? "font-bold text-teal-700"
                            : "text-slate-500"
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              {(order.order_items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-3 text-sm"
                >
                  <div>
                    <p>
                      {item.name} × {item.qty}
                    </p>

                    {legacy && (
                      <p className="text-xs text-slate-500">
                        {item.status}
                      </p>
                    )}
                  </div>

                  <span className="font-semibold">
                    {money(Number(item.price) * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Delivery</span>

                <span>
                  {Number(order.shipping || 0) === 0
                    ? "Free"
                    : money(order.shipping)}
                </span>
              </div>

              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount</span>
                  <span>−{money(order.discount)}</span>
                </div>
              )}

              {Number(order.family_discount) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Previous discount</span>
                  <span>−{money(order.family_discount)}</span>
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2">
                <span>Payment</span>

                <span>{order.payment_method}</span>
              </div>

              {!cancelled && (
                <div className="flex justify-between">
                  <span>Payment status</span>

                  <span
                    className={
                      order.payment_status === "Paid"
                        ? "text-green-700 font-medium"
                        : "text-slate-600"
                    }
                  >
                    {order.payment_status === "Paid" && !legacy
                      ? "Cash received"
                      : order.payment_status}
                  </span>
                </div>
              )}
            </div>

            <div className="border-t pt-3 flex justify-between items-center font-bold">
              <span>
                {cancelled
                  ? "Cancelled order value"
                  : "Order total"}
              </span>

              <span className="text-xl text-teal-700">
                {money(order.total)}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}