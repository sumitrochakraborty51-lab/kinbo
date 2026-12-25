"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";
import ProductCard from "@/components/ProductCard";

export default function Wishlist() {
  const { user, wishlist } = useApp();
  const [items, setItems] = useState(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("wishlist").select("products(*)").eq("user_id", user.id)
      .then(({ data }) => setItems((data || []).map((r) => r.products).filter(Boolean)));
  }, [user]);

  if (!user) return <p>Please <Link href="/login" className="underline">login</Link> to see your wishlist.</p>;
  if (!items) return <p>Loading…</p>;
  const shown = items.filter((p) => wishlist.includes(p.id));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My wishlist ({shown.length})</h1>
      {shown.length === 0 ? <p>No saved products yet.</p> : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {shown.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}