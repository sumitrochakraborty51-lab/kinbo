"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import Stars from "@/components/Stars";
import CartActions from "@/components/CartActions";

export default function ProductCard({ p }) {
  const {
    user,
    profile,
    wishlist,
    toggleWishlist,
  } = useApp();

  const router = useRouter();

  const saved = wishlist.includes(p.id);

  const discount =
    Number(p.old_price) > Number(p.price)
      ? Math.round(
          (1 - Number(p.price) / Number(p.old_price)) * 100
        )
      : 0;

  const canSave =
    !user || profile?.role === "customer";

  return (
    <div className="bg-white rounded-xl border border-slate-200 hover:shadow-md transition flex flex-col overflow-hidden">

      <Link href={`/product/${p.id}`} className="block">

        <div className="relative">

          {p.image_url ? (
            <img
              src={p.image_url}
              alt={p.name}
              className="h-44 w-full object-contain bg-slate-50"
            />
          ) : (
            <div className="h-44 bg-slate-100" />
          )}

          {discount > 0 && (
            <span className="absolute top-2 left-2 bg-teal-700 text-white text-xs font-bold px-2 py-1 rounded">
              -{discount}%
            </span>
          )}

        </div>

        <div className="p-3 space-y-1">

          <h3 className="text-sm font-medium line-clamp-2 min-h-[40px]">
            {p.name}
          </h3>

          <div className="text-lg font-bold text-teal-700">
            ৳{Number(p.price).toLocaleString("en-BD")}
          </div>

          {discount > 0 && (
            <div className="text-xs text-slate-500 line-through">
              ৳{p.old_price}
            </div>
          )}

          <Stars
            value={p.avg_rating}
            count={p.review_count}
          />

        </div>

      </Link>

      <div className="mt-auto p-3 pt-0">

        <div className="flex gap-2 items-start">

          <div className="flex-1 min-w-0">
            <CartActions product={p} compact />
          </div>

          {canSave && (
            <button
              type="button"
              aria-label="Wishlist"
              aria-pressed={saved}
              onClick={() =>
                user
                  ? toggleWishlist(p.id)
                  : router.push("/login")
              }
              className="border border-teal-600 text-teal-700 rounded-lg px-3 py-2.5"
            >
              {saved ? "♥" : "♡"}
            </button>
          )}

        </div>

      </div>

    </div>
  );
}