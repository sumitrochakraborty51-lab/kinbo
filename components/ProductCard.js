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

  return (
    <div className="bg-white border rounded-xl p-4 flex flex-col gap-2">
      <Link href={`/product/${p.id}`}>
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} className="h-44 w-full object-cover rounded-lg" />
        ) : (
          <div className="h-44 bg-teal-50 rounded-lg" />
        )}
        <h3 className="font-semibold mt-2">{p.name}</h3>
      </Link>
      <Stars value={p.avg_rating} count={p.review_count} />
      <div className="font-bold">৳{p.price}</div>
      <div className="flex gap-2">
        <button
          disabled={p.stock < 1 || blocked}
          onClick={() => addToCart(p)}
          className="flex-1 bg-orange-700 text-white rounded-lg py-2 disabled:opacity-50"
        >
          {blocked ? "Sellers cannot buy" : p.stock < 1 ? "Out of stock" : "Add to cart"}
        </button>
        {!blocked && (
          <button
            aria-label="Wishlist"
            onClick={() => (user ? toggleWishlist(p.id) : router.push("/login"))}
            className="border border-teal-800 text-teal-800 rounded-lg px-3"
          >
            {saved ? "♥" : "♡"}
          </button>
        )}
      </div>
    </div>
  );
}