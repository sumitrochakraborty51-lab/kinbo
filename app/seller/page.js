"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";
import Overview from "@/components/seller/Overview";
import ProductsTab from "@/components/seller/ProductsTab";
import OrdersTab from "@/components/seller/OrdersTab";
import InventoryTab from "@/components/seller/InventoryTab";
import AnalyticsTab from "@/components/seller/AnalyticsTab";
import ReviewsTab from "@/components/seller/ReviewsTab";
import ShopTab from "@/components/seller/ShopTab";

const TABS = [
  ["overview", "Overview"], ["products", "Products"], ["orders", "Orders"], ["inventory", "Inventory"],
  ["analytics", "Analytics"], ["reviews", "Reviews"], ["shop", "Shop profile"],
];

export default function Seller() {
  const { user, profile } = useApp();
  const [tab, setTab] = useState("overview");
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);

  const reload = useCallback(() => {
    if (!user) return;
    supabase.from("products").select("*").eq("seller_id", user.id)
      .order("created_at", { ascending: false }).then(({ data }) => setProducts(data || []));
    supabase.from("order_items").select("*, orders(created_at, status, customer_name)")
      .eq("seller_id", user.id).then(({ data }) => setItems(data || []));
  }, [user]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    supabase.from("categories").select("*").order("id").then(({ data }) => setCategories(data || []));
  }, []);

  if (!user) return <p>Please <Link href="/login" className="underline">login</Link>.</p>;
  if (!profile) return <p>Loading…</p>;
  if (!["seller", "owner"].includes(profile.role)) return <p>Only shop owners can use this page.</p>;

  const approved = profile.approved;
  const current = approved ? tab : "shop";
  const shared = { user, products, items, categories, reload };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Seller panel</h1>
        <span className="text-gray-600">{profile.shop_name}</span>
        <span className={`text-xs rounded px-2 py-1 ${approved ? "bg-green-100 text-green-900" : "bg-orange-100 text-orange-900"}`}>
          {approved ? "Approved" : "Pending approval"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} disabled={!approved && k !== "shop"} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 border disabled:opacity-40 ${current === k ? "bg-orange-700 text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      {current === "overview" && <Overview {...shared} />}
      {current === "products" && <ProductsTab {...shared} />}
      {current === "orders" && <OrdersTab {...shared} />}
      {current === "inventory" && <InventoryTab {...shared} />}
      {current === "analytics" && <AnalyticsTab {...shared} />}
      {current === "reviews" && <ReviewsTab {...shared} />}
      {current === "shop" && <ShopTab user={user} profile={profile} />}
    </div>
  );
}