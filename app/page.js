"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/ProductCard";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("new");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("categories").select("*").order("id").then(({ data }) => setCategories(data || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    let q = supabase.from("products").select("*").order("created_at", { ascending: false });
    if (search) q = q.ilike("name", `%${search}%`);
    if (cat) {
      const ids = [Number(cat), ...categories.filter((c) => c.parent_id === Number(cat)).map((c) => c.id)];
      q = q.in("category_id", ids);
    }
    if (min) q = q.gte("price", min);
    if (max) q = q.lte("price", max);
    Promise.all([q, supabase.from("product_stats").select("*")]).then(([{ data }, { data: st }]) => {
      const m = {};
      (st || []).forEach((s) => (m[s.product_id] = s));
      let list = (data || []).map((p) => ({
        ...p,
        avg_rating: Number(m[p.id]?.avg_rating ?? 0),
        review_count: Number(m[p.id]?.review_count ?? 0),
      }));
      if (rating) list = list.filter((p) => p.avg_rating >= Number(rating));
      if (sort === "low") list.sort((a, b) => a.price - b.price);
      if (sort === "high") list.sort((a, b) => b.price - a.price);
      if (sort === "rating") list.sort((a, b) => b.avg_rating - a.avg_rating);
      setProducts(list);
      setLoading(false);
    });
  }, [search, cat, min, max, rating, sort, categories]);

  const tops = categories.filter((c) => !c.parent_id);

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <aside className="md:w-56 bg-white border rounded-xl p-4 h-fit space-y-3">
        <input className="border rounded p-2 w-full" placeholder="Search products"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="border rounded p-2 w-full" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {tops.map((t) => (
            <optgroup key={t.id} label={t.name}>
              <option value={t.id}>All {t.name}</option>
              {categories.filter((c) => c.parent_id === t.id).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <div className="flex gap-2">
          <input className="border rounded p-2 w-full" placeholder="Min" type="number" value={min} onChange={(e) => setMin(e.target.value)} />
          <input className="border rounded p-2 w-full" placeholder="Max" type="number" value={max} onChange={(e) => setMax(e.target.value)} />
        </div>
        <select className="border rounded p-2 w-full" value={rating} onChange={(e) => setRating(e.target.value)}>
          <option value="">Any rating</option>
          <option value="4">4★ and up</option>
          <option value="3">3★ and up</option>
        </select>
        <select className="border rounded p-2 w-full" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
      </aside>
      <section className="flex-1">
        <h1 className="text-2xl font-bold mb-4">Products</h1>
        {loading ? <p>Loading…</p> : products.length === 0 ? <p>No products found.</p> : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}