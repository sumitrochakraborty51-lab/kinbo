"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";
import Stars from "@/components/Stars";

export default function ProductDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { addToCart, user, profile, wishlist, toggleWishlist } = useApp();
  const [p, setP] = useState(null);
  const [imgs, setImgs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [active, setActive] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [shop, setShop] = useState(null);

  const loadReviews = () =>
    supabase.from("reviews").select("*").eq("product_id", id)
      .order("created_at", { ascending: false }).then(({ data }) => setReviews(data || []));

  useEffect(() => {
    supabase.from("products").select("*").eq("id", id).single().then(({ data }) => {
      setP(data);
      if (data?.seller_id) {
        supabase.from("shops").select("*").eq("id", data.seller_id).maybeSingle()
          .then(({ data: s }) => setShop(s));
      }
    });
    supabase.from("product_images").select("*").eq("product_id", id).order("position")
      .then(({ data }) => setImgs((data || []).map((i) => i.url)));
    loadReviews();
  }, [id]);

  if (!p) return <p>Loading…</p>;

  const blocked = profile?.role === "seller";
  const gallery = imgs.length ? imgs : p.image_url ? [p.image_url] : [];
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const saved = wishlist.includes(p.id);

  const submitReview = async (e) => {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.from("reviews").insert({
      product_id: id, user_id: user.id,
      reviewer_name: profile?.full_name || "Customer", rating, comment,
    });
    if (error)
      return setMsg(
        error.code === "23505"
          ? "You already reviewed this product."
          : "Only customers who bought this product can review it."
      );
    setComment("");
    setMsg("Thanks for your review!");
    loadReviews();
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-8 bg-white rounded-xl p-5">
        <div className="space-y-3">
          {gallery.length ? (
            <img src={gallery[active]} alt={p.name} className="w-full rounded-xl object-cover max-h-[460px]" />
          ) : (
            <div className="h-80 bg-gray-100 rounded-xl" />
          )}
          {gallery.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {gallery.map((u, i) => (
                <img key={u} src={u} alt="" onClick={() => setActive(i)}
                  className={`w-16 h-16 object-cover rounded cursor-pointer border-2 ${i === active ? "border-orange-700" : "border-transparent"}`} />
              ))}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">{p.name}</h1>
          <Stars value={avg} count={reviews.length} />
          {shop && (
            <div className="text-sm">
              Sold by <Link href={`/shop/${shop.id}`} className="text-orange-700 underline font-medium">{shop.shop_name}</Link>
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-orange-700">৳{p.price}</span>
            {p.old_price > p.price && (
              <>
                <span className="line-through text-gray-500">৳{p.old_price}</span>
                <span className="bg-orange-700 text-white text-sm font-bold px-2 py-1 rounded">
                  -{Math.round((1 - p.price / p.old_price) * 100)}%
                </span>
              </>
            )}
          </div>
          <p className="text-gray-700">{p.description}</p>
          <p className="text-sm">{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</p>
          {blocked && <p className="text-sm text-orange-800">Shop owner accounts cannot buy. Use a customer account.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center border rounded">
              <button className="px-3 py-2" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span className="px-3">{qty}</span>
              <button className="px-3 py-2" onClick={() => setQty(Math.min(p.stock, qty + 1))}>+</button>
            </div>
            <button
              disabled={p.stock < 1 || blocked}
              onClick={() => { addToCart(p, qty); setAdded(true); }}
              className="bg-orange-700 text-white rounded-lg px-6 py-2 disabled:opacity-50"
            >
              Add to cart
            </button>
            {!blocked && (
              <button
                onClick={() => (user ? toggleWishlist(p.id) : router.push("/login"))}
                className="border border-orange-700 text-orange-700 rounded-lg px-4 py-2"
              >
                {saved ? "♥ Saved" : "♡ Save to wishlist"}
              </button>
            )}
          </div>
          {added && <p className="text-green-800">Added. <Link href="/cart" className="underline">Go to cart</Link></p>}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Ratings &amp; reviews</h2>
        {user && !blocked && (
          <form onSubmit={submitReview} className="bg-white rounded-xl p-4 space-y-3 max-w-xl">
            <b>Write a review</b>
            <select className="border rounded p-2" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
            <textarea className="border rounded p-2 w-full" placeholder="Your review" value={comment} onChange={(e) => setComment(e.target.value)} />
            {msg && <p className="text-sm text-green-800">{msg}</p>}
            <button className="bg-orange-700 text-white rounded-lg px-4 py-2">Submit review</button>
          </form>
        )}
        {reviews.length === 0 && <p className="text-gray-600">No reviews yet.</p>}
        {reviews.map((r) => (
          <div key={r.id} className="bg-white rounded-xl p-4 space-y-1">
            <Stars value={r.rating} />
            <div className="font-semibold">{r.reviewer_name}</div>
            <p className="text-gray-700">{r.comment}</p>
            {r.seller_reply && (
              <div className="mt-2 border-l-4 border-orange-700 bg-orange-50 p-2 rounded text-sm">
                <div className="font-semibold text-orange-800">Seller reply</div>
                <p className="text-gray-700">{r.seller_reply}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}