"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";

export default function CartActions({
  product,
  qty = 1,
  compact = false,
}) {
  const router = useRouter();

  const {
    user,
    profile,
    family,
    addToCart,
    addToFamilyCart,
    cartBusy,
    familyCartBusy,
    cartError,
    familyCartError,
  } = useApp();

  const [result, setResult] = useState(null);

  const outOfStock =
    Number(product.stock) < 1 ||
    product.active === false;

  const busy = cartBusy || familyCartBusy;

  const add = async (type) => {
    if (!user) {
      router.push("/login");
      return;
    }

    if (profile?.role !== "customer") return;

    const ok = type === "family"
      ? await addToFamilyCart(product, qty)
      : await addToCart(product, qty);

    setResult({ type, ok });
  };

  if (user && profile?.role !== "customer") {
    return null;
  }

  return (
    <div className="space-y-2">

      <div className={`grid gap-2 ${
        !compact && family ? "sm:grid-cols-2" : ""
      }`}>

        <button
          type="button"
          disabled={busy || outOfStock}
          onClick={() => add("personal")}
          className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-3 py-2.5 text-sm font-medium disabled:opacity-50"
        >
          {outOfStock
            ? "Out of stock"
            : !user
              ? "Login to buy"
              : family
                ? "Add to personal cart"
                : "Add to cart"}
        </button>

        {user && family && (
          <button
            type="button"
            disabled={busy || outOfStock}
            onClick={() => add("family")}
            className="border border-teal-600 text-teal-700 hover:bg-teal-50 rounded-lg px-3 py-2.5 text-sm font-medium disabled:opacity-50"
          >
            Add to family cart
          </button>
        )}

      </div>

      {result?.ok && (
        <p className="text-xs text-teal-700">
          Added to {result.type} cart.
        </p>
      )}

      {result && !result.ok && (
        <p className="text-xs text-red-600">
          {(result.type === "family"
            ? familyCartError
            : cartError) || "Could not add product."}
        </p>
      )}

    </div>
  );
}