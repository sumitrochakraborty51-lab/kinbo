"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

import Overview from "@/components/seller/Overview";
import ProductsTab from "@/components/seller/ProductsTab";
import OrdersTab from "@/components/seller/OrdersTab";
import InventoryTab from "@/components/seller/InventoryTab";
import AnalyticsTab from "@/components/seller/AnalyticsTab";
import ReviewsTab from "@/components/seller/ReviewsTab";
import ShopTab from "@/components/seller/ShopTab";

const TAB_NAMES = {
  overview: "Overview",
  products: "Products",
  orders: "Orders",
  inventory: "Inventory",
  analytics: "Analytics",
  reviews: "Reviews",
  shop: "Shop profile",
};

function SellerWorkspace() {
  const { user, profile } = useApp();
  const params = useSearchParams();

  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);

  const isSeller = profile?.role === "seller";
  const userId = user?.id;

  const reload = useCallback(() => {
    if (!userId || !isSeller) return;

    supabase
      .from("products")
      .select("*")
      .eq("seller_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setProducts(data || []));

    supabase
      .from("order_items")
      .select("*, orders(created_at, status, customer_name)")
      .eq("seller_id", userId)
      .then(({ data }) => setItems(data || []));
  }, [userId, isSeller]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!isSeller) return;

    supabase
      .from("categories")
      .select("*")
      .order("id")
      .then(({ data }) => setCategories(data || []));
  }, [isSeller]);

  if (!user) {
    return (
      <p>
        Please{" "}
        <Link href="/login" className="underline">
          login
        </Link>.
      </p>
    );
  }

  if (!profile) {
    return <p>Loading...</p>;
  }

  if (!isSeller) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">

        <h1 className="text-2xl font-bold">
          Seller access only
        </h1>

        <p className="text-slate-600">
          This dashboard is reserved for registered sellers.
        </p>

        <Link
          href={profile.role === "owner" ? "/owner" : "/"}
          className="inline-block bg-teal-700 text-white rounded-lg px-5 py-3"
        >
          {profile.role === "owner"
            ? "Go to owner dashboard"
            : "Back to homepage"}
        </Link>

      </div>
    );
  }

  const approved = profile.approved;
  const requested = params.get("tab") || "overview";

  const validTab = Object.prototype.hasOwnProperty.call(
    TAB_NAMES,
    requested
  )
    ? requested
    : "overview";

  const current = approved ? validTab : "shop";

  const shared = {
    user,
    products,
    items,
    categories,
    reload,
  };

  return (
    <div className="space-y-5">

      <div className="flex flex-wrap justify-between items-center gap-3">

        <div>
          <h1 className="text-2xl font-bold">
            {TAB_NAMES[current]}
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            {profile.shop_name}
          </p>
        </div>

        <span
          className={`text-xs font-semibold rounded-full px-3 py-1.5 ${
            approved
              ? "bg-green-100 text-green-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          {approved ? "Approved" : "Pending approval"}
        </span>

      </div>

      {current === "overview" && <Overview {...shared} />}

      {current === "products" && <ProductsTab {...shared} />}

      {current === "orders" && <OrdersTab {...shared} />}

      {current === "inventory" && <InventoryTab {...shared} />}

      {current === "analytics" && <AnalyticsTab {...shared} />}

      {current === "reviews" && <ReviewsTab {...shared} />}

      {current === "shop" && (
        <ShopTab user={user} profile={profile} />
      )}

    </div>
  );
}

export default function SellerPage() {
  return (
    <Suspense fallback={<p>Loading seller dashboard...</p>}>
      <SellerWorkspace />
    </Suspense>
  );
}