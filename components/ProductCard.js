"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import Stars from "@/components/Stars";

export default function ProductCard({ p }) {
  const { addToCart, profile, user, wishlist, toggleWishlist } = useApp();
  const router = useRouter();
  const blocked = profile?.role === "seller";
  const saved = wishlist.includes(p.id);
  const off = p.old_price && Number(p.old_price) > Number(p.price)
    ? Math.round((1 - Number(p.price) / Number(p.old_price)) * 100) : 0;

  return (
    <div className="bg-white rounded-lg border hover:shadow-md transition flex flex-col">
      <Link href={`/product/${p.id}`} className="block">
        <div className="relative">
          {p.image_url ? (
            <img src={p.image_url} alt={p.name} className="h-44 w-full object-cover rounded-t-lg" />
          ) : (
            <div className="h-44 bg-gray-100 rounded-t-lg" />
          )}
          {off > 0 && (
            <span className="absolute top-2 left-2 bg-orange-700 text-white text-xs font-bold px-2 py-1 rounded">-{off}%</span>
          )}
        </div>
        <div className="p-3 space-y-1">
          <h3 className="text-sm line-clamp-2 h-10">{p.name}</h3>
          <div className="text-lg font-bold text-orange-700">৳{p.price}</div>
          {off > 0 && <div className="text-xs text-gray-500 line-through">৳{p.old_price}</div>}
          <Stars value={p.avg_rating} count={p.review_count} />
        </div>
      </Link>
      <div className="flex gap-2 p-3 pt-0 mt-auto">
        <button
          disabled={p.stock < 1 || blocked}
          onClick={() => addToCart(p)}
          className="flex-1 bg-orange-700 text-white rounded-lg py-2 text-sm disabled:opacity-50"
        >
          {blocked ? "Sellers cannot buy" : p.stock < 1 ? "Out of stock" : "Add to cart"}
        </button>
        {!blocked && (
          <button
            aria-label="Wishlist"
            onClick={() => (user ? toggleWishlist(p.id) : router.push("/login"))}
            className="border border-orange-700 text-orange-700 rounded-lg px-3"
          >
            {saved ? "♥" : "♡"}
          </button>
        )}
      </div>
    </div>
  );
}