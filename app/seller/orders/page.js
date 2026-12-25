"use client";
import Link from "next/link";
import { useApp } from "@/lib/AppContext";
import OrderManager from "@/components/OrderManager";

export default function SellerOrders() {
  const { user, profile } = useApp();
  if (!user) return <p>Please <Link href="/login" className="underline">login</Link>.</p>;
  if (!profile) return <p>Loading…</p>;
  if (!["seller", "owner"].includes(profile.role)) return <p>Only shop owners can use this page.</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex gap-4 items-center">
        <h1 className="text-2xl font-bold">Orders for my products</h1>
        <Link href="/seller" className="underline text-teal-800">Back to products</Link>
      </div>
      <OrderManager />
    </div>
  );
}