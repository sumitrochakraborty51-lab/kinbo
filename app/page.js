"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/ProductCard";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";

function Hero() {
  const [banners, setBanners] = useState([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    supabase.from("banners").select("*").eq("active", true).order("id")
      .then(({ data }) => setBanners(data || []));
  }, []);
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 4000);
    return () => clearInterval(t);
  }, [banners]);

  const list = banners.length
    ? banners
    : [{ id: 0, title: "Welcome to Kinbo", subtitle: "Shop from many trusted shops.", link: "/", color: "#0f766e" }];
  const b = list[i % list.length];

  return (
    <Link href={b.link || "/"} className="block rounded-xl text-white p-8 md:p-12" style={{ background: b.color || "#0f766e" }}>
      <h2 className="text-3xl md:text-4xl font-extrabold">{b.title}</h2>
      <p className="mt-2 text-lg">{b.subtitle}</p>
      <div className="flex gap-2 mt-6">
        {list.map((x, n) => (
          <span key={x.id} className={`h-2 rounded-full ${n === i % list.length ? "w-8 bg-white" : "w-2 bg-white/50"}`} />
        ))}
      </div>
    </Link>
  );
}

function Home() {
  const { user } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") || "";
  const [products, setProducts] = useState([]);
  const [flash, setFlash] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("new");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("categories").select("*").order("id").then(({ data }) => setCategories(data || []));
    supabase.from("products").select("*").eq("active", true).not("old_price", "is", null).gt("stock", 0).limit(30)
      .then(({ data }) => {
        const list = (data || []).filter((p) => Number(p.old_price) > Number(p.price));
        list.sort((a, b) => b.old_price / b.price - a.old_price / a.price);
        setFlash(list.slice(0, 6));
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    let query = supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (q) query = query.ilike("name", `%${q}%`);
    if (cat) {
      const ids = [Number(cat), ...categories.filter((c) => c.parent_id === Number(cat)).map((c) => c.id)];
      query = query.in("category_id", ids);
    }
    if (min) query = query.gte("price", min);
    if (max) query = query.lte("price", max);
    Promise.all([query, supabase.from("product_stats").select("*")]).then(([{ data }, { data: st }]) => {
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
  }, [q, cat, min, max, rating, sort, categories]);

  const tops = categories.filter((c) => !c.parent_id);
  const browsing = !!user && !q && !cat && !min && !max && !rating;
  const pickCat = (id) => {
    setCat(String(id));
    setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  return (
    <div className="space-y-6">
      {!user && (
      <form
      key={q}
      onSubmit={(e) => {
      e.preventDefault();
      const term = String(
        new FormData(e.currentTarget).get("q") || ""
      ).trim();

      router.push(
        term ? `/?q=${encodeURIComponent(term)}` : "/"
      );
      }}
      className="flex gap-2 bg-white border rounded-xl p-3"
      >
    <input
      name="q"
      defaultValue={q}
      placeholder="Search products..."
      aria-label="Search products"
      className="min-w-0 flex-1 rounded-lg border p-3"
    />

    <button
      type="submit"
      className="bg-teal-700 text-white rounded-lg px-5"
    >
      Search
    </button>
  </form>
)}
      {browsing && <Hero />}

      {browsing && tops.length > 0 && (
        <section className="bg-white rounded-xl p-4">
          <h2 className="text-lg font-bold mb-3">Categories</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {tops.map((t) => (
              <button key={t.id} onClick={() => pickCat(t.id)} className="flex flex-col items-center gap-2 min-w-[84px]">
                <span className="w-16 h-16 rounded-full bg-teal-100 text-teal-700 text-2xl font-bold flex items-center justify-center">
                  {t.name[0]}
                </span>
                <span className="text-sm text-center">{t.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {browsing && flash.length > 0 && (
        <section className="bg-white rounded-xl p-4">
          <h2 className="text-lg font-bold mb-3 text-teal-700">⚡ Flash deals</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {flash.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      <section id="products" className="space-y-3">
        <div className="bg-white rounded-xl p-3 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold mr-auto">
            {q ? `Results for "${q}"` : "Just for you"}
          </h2>
          <select className="border rounded p-2" value={cat} onChange={(e) => setCat(e.target.value)}>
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
          <input className="border rounded p-2 w-24" type="number" placeholder="Min ৳" value={min} onChange={(e) => setMin(e.target.value)} />
          <input className="border rounded p-2 w-24" type="number" placeholder="Max ৳" value={max} onChange={(e) => setMax(e.target.value)} />
          <select className="border rounded p-2" value={rating} onChange={(e) => setRating(e.target.value)}>
            <option value="">Any rating</option>
            <option value="4">4★ and up</option>
            <option value="3">3★ and up</option>
          </select>
          <select className="border rounded p-2" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>
        {loading ? <p>Loading…</p> : products.length === 0 ? <p>No products found.</p> : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Home />
    </Suspense>
  );
}