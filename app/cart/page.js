"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/lib/AppContext";

function CartWorkspace() {
  const params = useSearchParams();

  const isFamily = params.get("type") === "family";

  const app = useApp();

  const {
    user,
    profile,
    family,
    familyLoading,
  } = app;

  const items = isFamily
    ? app.familyCart
    : app.cart;

  const total = isFamily
    ? app.familyTotal
    : app.total;

  const loading = isFamily
    ? app.familyCartLoading
    : app.cartLoading;

  const busy = isFamily
    ? app.familyCartBusy
    : app.cartBusy;

  const error = isFamily
    ? app.familyCartError
    : app.cartError;

  const changeQty = isFamily
    ? app.setFamilyQty
    : app.setQty;

  const remove = isFamily
    ? app.removeFamilyItem
    : app.removeItem;

  const refresh = isFamily
    ? app.refreshFamilyCart
    : app.refreshPersonalCart;

  const money = (value) =>
    `৳${Number(value || 0).toLocaleString("en-BD")}`;

  const unavailable = items.some(
    (item) => item.active === false || item.qty > item.stock
  );

  if (!user || profile?.role !== "customer") {
    return <p>Customer access required.</p>;
  }

  if (isFamily && familyLoading) {
    return <p>Loading family...</p>;
  }

  if (isFamily && !family) {
    return (
      <div className="text-center py-16 space-y-4">

        <h1 className="text-2xl font-bold">
          You do not belong to a family
        </h1>

        <Link
          href="/family"
          className="inline-block bg-teal-700 text-white rounded-lg px-5 py-3"
        >
          Create or join a family
        </Link>

      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">

      <div className="flex flex-wrap justify-between items-center gap-3">

        <h1 className="text-2xl font-bold">
          {isFamily ? "Family cart" : "Personal cart"}
        </h1>

        <button
          className="border rounded-lg px-4 py-2 text-sm"
          disabled={busy}
          onClick={() => refresh()}
        >
          Refresh
        </button>

      </div>


      {family && (
        <div className="flex flex-wrap gap-2">

          <Link
            href="/cart"
            className={`rounded-lg px-4 py-2 ${
              !isFamily
                ? "bg-teal-700 text-white"
                : "bg-white border"
            }`}
          >
            Personal cart
          </Link>

          <Link
            href="/cart?type=family"
            className={`rounded-lg px-4 py-2 ${
              isFamily
                ? "bg-teal-700 text-white"
                : "bg-white border"
            }`}
          >
            Family cart
          </Link>

        </div>
      )}


      {isFamily && family && (

        <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">

          <h2 className="font-semibold text-teal-800">
            {family.name}
          </h2>

          <p className="text-sm text-teal-700 mt-1">
            All family members can edit this cart.
          </p>

          <p className="text-sm mt-2">
            Delivery address: {family.address}
          </p>

          <Link
            href="/family"
            className="text-sm underline text-teal-700 inline-block mt-2"
          >
            Manage family
          </Link>

        </div>

      )}

      {error && (
        <p className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">
          {error}
        </p>
      )}

      {loading && <p>Loading cart...</p>}

      {!loading && items.length === 0 && (

        <div className="bg-white border rounded-2xl p-10 text-center space-y-4">

          <h2 className="text-xl font-bold">
            Your {isFamily ? "family" : "personal"} cart is empty
          </h2>

          <Link
            href="/"
            className="inline-block bg-teal-700 text-white rounded-lg px-5 py-2.5"
          >
            Continue shopping
          </Link>

        </div>

      )}

      {items.map((item) => (

        <div
          key={item.id}
          className="bg-white border rounded-xl p-4 flex flex-wrap items-center gap-4"
        >

          <Link href={`/product/${item.id}`}>

            {item.image_url ? (
              <img
                src={item.image_url}
                alt={item.name}
                className="w-20 h-20 object-contain rounded-lg bg-slate-50"
              />
            ) : (
              <div className="w-20 h-20 bg-slate-100 rounded-lg" />
            )}

          </Link>

          <div className="flex-1 min-w-[140px]">

            <Link
              href={`/product/${item.id}`}
              className="font-semibold hover:text-teal-700"
            >
              {item.name}
            </Link>

            <p className="text-sm text-slate-500">
              {money(item.price)} each
            </p>

            {isFamily && item.added_by_name && (
              <p className="text-xs text-slate-500 mt-1">
                Added by {item.added_by_name}
              </p>
            )}

            {(item.active === false || item.qty > item.stock) && (
              <p className="text-red-600 text-xs mt-1">
                Unavailable quantity. Update or remove this product.
              </p>
            )}

          </div>

          <div className="flex items-center border rounded-lg">

            <button
              className="px-3 py-2 disabled:opacity-40"
              disabled={busy || item.qty <= 1}
              onClick={() => changeQty(item.id, item.qty - 1)}
            >
              −
            </button>

            <span className="px-3">{item.qty}</span>

            <button
              className="px-3 py-2 disabled:opacity-40"
              disabled={
                busy ||
                item.active === false ||
                item.qty >= item.stock
              }
              onClick={() => changeQty(item.id, item.qty + 1)}
            >
              +
            </button>

          </div>

          <div className="font-bold text-teal-700">
            {money(item.price * item.qty)}
          </div>

          <button
            disabled={busy}
            className="text-red-600 text-sm disabled:opacity-50"
            onClick={() => remove(item.id)}
          >
            Remove
          </button>

        </div>

      ))}


      {items.length > 0 && (

        <div className="bg-white border rounded-xl p-5 space-y-4">

          <div className="flex justify-between items-center font-bold text-xl">

            <span>Subtotal</span>

            <span className="text-teal-700">
              {money(total)}
            </span>

          </div>

          <p className="text-sm text-slate-500">
            Payment method: Cash on delivery
          </p>

          {unavailable ? (

            <p className="text-red-600 text-sm">
              Update unavailable products before checkout.
            </p>

          ) : (

            <Link
              href={isFamily ? "/checkout?type=family" : "/checkout"}
              className="block text-center bg-teal-700 hover:bg-teal-800 text-white rounded-xl py-3 font-semibold"
            >
              Checkout {isFamily ? "family cart" : "personal cart"}
            </Link>

          )}

        </div>

      )}

    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<p>Loading cart...</p>}>
      <CartWorkspace />
    </Suspense>
  );
}