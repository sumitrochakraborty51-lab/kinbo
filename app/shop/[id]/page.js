"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/ProductCard";
import Stars from "@/components/Stars";

export default function Shop() {
  const { id } = useParams();
  const [shop, setShop] = useState(undefined);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    supabase.from("shops").select("*").eq("id", id).maybeSingle().then(({ data }) => setShop(data));
    Promise.all([
      supabase.from("products").select("*").eq("seller_id", id).eq("active", true).order("created_at", { ascending: false }),
      supabase.from("product_stats").select("*"),
    ]).then(([{ data }, { data: st }]) => {
      const m = {};
      (st || []).forEach((s) => (m[s.product_id] = s));
      setProducts((data || []).map((p) => ({
        ...p, avg_rating: Number(m[p.id]?.avg_rating ?? 0), review_count: Number(m[p.id]?.review_count ?? 0),
      })));
    });
  }, [id]);

  if (shop === undefined) return <p>Loading…</p>;
  if (!shop) return <p>This shop is not available.</p>;

  const reviews = products.reduce((s, p) => s + p.review_count, 0);
  const avg = reviews ? products.reduce((s, p) => s + p.avg_rating * p.review_count, 0) / reviews : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl overflow-hidden">
        {shop.banner_url ? <img src={shop.banner_url} alt="" className="w-full h-40 object-cover" /> : <div className="h-40 bg-orange-700" />}
        <div className="p-4 flex flex-wrap items-center gap-4">
          {shop.logo_url ? <img src={shop.logo_url} alt="" className="w-20 h-20 rounded-full object-cover -mt-14 border-4 border-white" />
            : <div className="w-20 h-20 rounded-full bg-gray-200 -mt-14 border-4 border-white" />}
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{shop.shop_name}</h1>
            <Stars value={avg} count={reviews} />
            <p className="text-gray-700 mt-1">{shop.shop_description}</p>
          </div>
          <div className="text-sm text-gray-600">{products.length} products</div>
        </div>
      </div>
      {products.length === 0 ? <p>No products yet.</p> : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {products.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}