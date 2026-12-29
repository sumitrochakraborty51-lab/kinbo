"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

function Checkout() {
  const router = useRouter();
  const params = useSearchParams();

  const type =
    params.get("type") === "family" ? "family" : "personal";

  const {
    user,
    refreshPersonalCart,
    refreshFamilyCart,
  } = useApp();

  const userId = user?.id;

  const [quote, setQuote] = useState(null);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError("");
    setQuote(null);

    const { data, error } = await supabase.rpc(
      "kinbo_cod_quote",
      { p_cart: type }
    );

    if (error) {
      setError(error.message);
    } else {
      setQuote(data);
    }

    setLoading(false);
  }, [userId, type]);

  useEffect(() => {
    load();
  }, [load]);

  const placeOrder = async (e) => {
    e.preventDefault();

    if (busy || !quote?.groups?.length) return;

    setBusy(true);
    setError("");

    const { error } = await supabase.rpc(
      "kinbo_checkout_cod",
      {
        p_cart: type,
        p_expected: quote.snapshot,
        p_expected_total: quote.total,
        p_address:
          type === "family" ? quote.address : address.trim(),
        p_phone: phone.trim(),
      }
    );

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    try {
      if (type === "family") {
        await refreshFamilyCart(true);
      } else {
        await refreshPersonalCart(true);
      }
    } finally {
      router.replace("/orders");
    }
  };

  const cartLink =
    type === "family" ? "/cart?type=family" : "/cart";

  if (!user) {
    return <p>Please log in to continue.</p>;
  }

  if (loading) {
    return <p>Preparing checkout…</p>;
  }

  if (!quote) {
    return (
      <div className="bg-white border rounded-xl p-6 space-y-4">
        <h1 className="text-xl font-bold">Checkout</h1>

        <p className="text-red-700">{error}</p>

        <div className="flex flex-wrap gap-3">
          <Link
            href={cartLink}
            className="border rounded-lg px-4 py-2"
          >
            Back to cart
          </Link>

          <button
            onClick={load}
            className="bg-teal-700 text-white rounded-lg px-4 py-2"
          >
            Refresh checkout
          </button>
        </div>
      </div>
    );
  }

  if (!quote.groups.length) {
    return (
      <div className="bg-white border rounded-xl p-8 text-center">
        <h1 className="text-xl font-bold">Your cart is empty</h1>

        <Link
          href="/"
          className="inline-block mt-4 text-teal-700 underline"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href={cartLink}
        className="text-sm text-teal-700 hover:underline"
      >
        ← Back to cart
      </Link>

      <h1 className="text-2xl font-bold">
        {type === "family" ? "Family checkout" : "Checkout"}
      </h1>

      <form
        onSubmit={placeOrder}
        className="grid lg:grid-cols-3 gap-5 items-start"
      >
        <div className="lg:col-span-2 space-y-5">
          <section className="bg-white border rounded-xl p-5 space-y-4">
            <h2 className="text-lg font-bold">
              Delivery details
            </h2>

            <label className="block space-y-2">
              <span className="text-sm font-medium">
                Phone number
              </span>

              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full border rounded-lg p-3"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium">
                {type === "family"
                  ? "Family delivery address"
                  : "Delivery address"}
              </span>

              <textarea
                required
                rows={3}
                value={
                  type === "family"
                    ? quote.address || ""
                    : address
                }
                readOnly={type === "family"}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full delivery address"
                className={`w-full border rounded-lg p-3 ${
                  type === "family" ? "bg-slate-50" : ""
                }`}
              />
            </label>
          </section>

          <section className="bg-white border rounded-xl p-5 space-y-3">
            <h2 className="text-lg font-bold">Payment method</h2>

            <div className="flex items-center gap-3 border border-teal-600 bg-teal-50 rounded-xl p-4">
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full border-[6px] border-teal-700 bg-white"
              />

              <div>
                <p className="font-semibold text-teal-800">
                  Cash on delivery
                </p>

                <p className="text-sm text-slate-600">
                  Pay each seller when their order is delivered.
                </p>
              </div>
            </div>
          </section>

          {quote.groups.map((group) => (
            <section
              key={group.seller_id}
              className="bg-white border rounded-xl p-5 space-y-3"
            >
              <h2 className="font-bold">
                {group.shop_name}
              </h2>

              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-4 text-sm"
                >
                  <span>
                    {item.name} × {item.qty}
                  </span>

                  <span className="font-medium whitespace-nowrap">
                    {money(Number(item.price) * item.qty)}
                  </span>
                </div>
              ))}

              <div className="flex justify-between border-t pt-3 font-semibold">
                <span>Order total</span>
                <span>{money(group.total)}</span>
              </div>
            </section>
          ))}
        </div>

        <aside className="bg-white border rounded-xl p-5 space-y-4 lg:sticky lg:top-4">
          <h2 className="text-lg font-bold">Order summary</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Orders</span>
              <span>{quote.groups.length}</span>
            </div>

            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{money(quote.total)}</span>
            </div>

            <div className="flex justify-between">
              <span>Delivery</span>
              <span>Free</span>
            </div>
          </div>

          <div className="border-t pt-4 flex justify-between items-center font-bold">
            <span>Total</span>
            <span className="text-2xl text-teal-700">
              {money(quote.total)}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-red-50 text-red-700 rounded-lg p-3 text-sm"
            >
              {error}
            </div>
          )}

          <button
            disabled={busy}
            type="submit"
            className="w-full bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold rounded-lg py-3"
          >
            {busy ? "Placing orders…" : "Place order"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={load}
            className="w-full text-sm text-teal-700 hover:underline"
          >
            Refresh checkout
          </button>
        </aside>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Preparing checkout…</p>}>
      <Checkout />
    </Suspense>
  );
}