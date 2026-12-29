"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import Link from "next/link";

import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

import Stars from "@/components/Stars";
import CartActions from "@/components/CartActions";

export default function ProductDetail() {
  const { id } = useParams();
  const router = useRouter();

  const {
    user,
    profile,
    wishlist,
    toggleWishlist,
  } = useApp();

  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [shop, setShop] = useState(null);

  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");

  const loadReviews = useCallback(async () => {
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("product_id", id)
      .order("created_at", { ascending: false });

    setReviews(data || []);
  }, [id]);

  useEffect(() => {
    let alive = true;

    setLoading(true);
    setError("");
    setProduct(null);
    setShop(null);
    setImages([]);
    setQty(1);
    setActive(0);

    supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .eq("active", true)
      .single()
      .then(async ({ data, error }) => {
        if (!alive) return;

        if (error || !data) {
          setError("This product is unavailable.");
          setLoading(false);
          return;
        }

        setProduct(data);
        setLoading(false);

        if (data.seller_id) {
          const result = await supabase
            .from("shops")
            .select("*")
            .eq("id", data.seller_id)
            .maybeSingle();

          if (alive) setShop(result.data);
        }
      });

    supabase
      .from("product_images")
      .select("*")
      .eq("product_id", id)
      .order("position")
      .then(({ data }) => {
        if (alive) {
          setImages((data || []).map((item) => item.url));
        }
      });

    loadReviews();

    return () => {
      alive = false;
    };
  }, [id, loadReviews]);

  if (loading) return <p>Loading product...</p>;

  if (error || !product) {
    return (
      <div className="text-center space-y-4 py-16">
        <h1 className="text-xl font-bold">
          Product unavailable
        </h1>

        <Link href="/" className="text-teal-700 underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  const gallery = images.length
    ? images
    : product.image_url
      ? [product.image_url]
      : [];

  const avg = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0)
      / reviews.length
    : 0;

  const saved = wishlist.includes(product.id);

  const discount =
    Number(product.old_price) > Number(product.price)
      ? Math.round(
          (1 - Number(product.price) / Number(product.old_price)) * 100
        )
      : 0;

  const canReview = profile?.role === "customer";

  const submitReview = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!user || !canReview) return;

    const { error } = await supabase
      .from("reviews")
      .insert({
        product_id: id,
        user_id: user.id,
        reviewer_name: profile.full_name || "Customer",
        rating,
        comment: comment.trim(),
      });

    if (error) {
      setMessage(
        error.code === "23505"
          ? "You already reviewed this product."
          : "Only eligible customers can review this product."
      );

      return;
    }

    setComment("");
    setMessage("Thanks for your review!");
    loadReviews();
  };

  return (
    <div className="space-y-6">

      <div className="grid md:grid-cols-2 gap-8 bg-white rounded-2xl border p-5">

        <div className="space-y-3">

          {gallery.length ? (
            <img
              src={gallery[active]}
              alt={product.name}
              className="w-full h-80 md:h-96 object-contain rounded-xl bg-slate-50"
            />
          ) : (
            <div className="h-80 bg-slate-100 rounded-xl" />
          )}

          {gallery.length > 1 && (
            <div className="flex gap-2 flex-wrap">

              {gallery.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  onClick={() => setActive(index)}
                  className={`rounded-lg border-2 ${
                    index === active
                      ? "border-teal-600"
                      : "border-transparent"
                  }`}
                >
                  <img
                    src={url}
                    alt={`Product image ${index + 1}`}
                    className="w-16 h-16 object-contain"
                  />
                </button>
              ))}

            </div>
          )}

        </div>


        <div className="space-y-4">

          <h1 className="text-3xl font-bold">
            {product.name}
          </h1>

          <Stars value={avg} count={reviews.length} />

          {shop && (
            <p className="text-sm">
              Sold by{" "}
              <Link
                href={`/shop/${shop.id}`}
                className="text-teal-700 font-semibold underline"
              >
                {shop.shop_name}
              </Link>
            </p>
          )}

          <div className="flex items-center gap-3">

            <span className="text-3xl font-bold text-teal-700">
              ৳{Number(product.price).toLocaleString("en-BD")}
            </span>

            {discount > 0 && (
              <>
                <span className="line-through text-slate-500">
                  ৳{product.old_price}
                </span>

                <span className="bg-teal-100 text-teal-800 text-sm rounded-lg px-2 py-1">
                  -{discount}%
                </span>
              </>
            )}

          </div>

          <p className="text-slate-700 whitespace-pre-wrap">
            {product.description}
          </p>

          <p className="text-sm text-slate-600">
            {product.stock > 0
              ? `${product.stock} in stock`
              : "Out of stock"}
          </p>

          <div className="inline-flex items-center border rounded-lg">

            <button
              type="button"
              disabled={qty <= 1}
              className="px-4 py-2 disabled:opacity-40"
              onClick={() => setQty(Math.max(1, qty - 1))}
            >
              −
            </button>

            <span className="px-3">{qty}</span>

            <button
              type="button"
              disabled={qty >= product.stock}
              className="px-4 py-2 disabled:opacity-40"
              onClick={() =>
                setQty(Math.min(product.stock, qty + 1))
              }
            >
              +
            </button>

          </div>

          <CartActions product={product} qty={qty} />

          <button
            type="button"
            onClick={() =>
              user
                ? toggleWishlist(product.id)
                : router.push("/login")
            }
            className="border border-teal-600 text-teal-700 rounded-lg px-4 py-2"
          >
            {saved ? "♥ Saved to wishlist" : "♡ Save to wishlist"}
          </button>

        </div>

      </div>


      <section className="space-y-4">

        <h2 className="text-2xl font-bold">
          Ratings &amp; reviews
        </h2>

        {canReview && (
          <form
            onSubmit={submitReview}
            className="bg-white rounded-xl border p-4 space-y-3 max-w-xl"
          >

            <b>Write a review</b>

            <select
              className="border rounded-lg p-2"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} ★
                </option>
              ))}
            </select>

            <textarea
              className="border rounded-lg p-3 w-full"
              placeholder="Your review"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />

            {message && (
              <p className="text-sm">{message}</p>
            )}

            <button className="bg-teal-700 text-white rounded-lg px-4 py-2">
              Submit review
            </button>

          </form>
        )}

        {reviews.length === 0 && (
          <p className="text-slate-500">
            No reviews yet.
          </p>
        )}

        {reviews.map((review) => (

          <div
            key={review.id}
            className="bg-white rounded-xl border p-4 space-y-2"
          >

            <Stars value={review.rating} />

            <p className="font-semibold">
              {review.reviewer_name}
            </p>

            <p className="text-slate-700">{review.comment}</p>

            {review.seller_reply && (

              <div className="border-l-4 border-teal-600 bg-teal-50 rounded-r-lg p-3">

                <p className="text-teal-800 text-sm font-semibold">
                  Seller reply
                </p>

                <p className="text-sm text-slate-700">
                  {review.seller_reply}
                </p>

              </div>

            )}

          </div>

        ))}

      </section>

    </div>
  );
}