"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const { user, profile, cart, wishlist } = useApp();
  const router = useRouter();
  const [term, setTerm] = useState("");
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const isSeller = profile?.role === "seller";
  const isOwner = profile?.role === "owner";

  const logout = async () => { await supabase.auth.signOut(); router.push("/"); };
  const search = (e) => {
    e.preventDefault();
    router.push(term.trim() ? `/?q=${encodeURIComponent(term.trim())}` : "/");
  };

  return (
    <header>
      <div className="bg-gray-900 text-gray-200 text-xs">
        <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>Cash on delivery · bKash · Nagad</span>
          <div className="flex-1" />
          {isOwner && <Link href="/owner" className="font-semibold text-orange-300">Owner panel</Link>}
          {(isSeller || isOwner) && <Link href="/seller">Seller panel</Link>}
          {!user && <Link href="/register">Sell on Kinbo</Link>}
          {!isSeller && <Link href="/family">Family card</Link>}
          {user ? (
            <>
              <span>Hi, {profile?.full_name || "there"}</span>
              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link href="/register">Register</Link>
            </>
          )}
        </div>
      </div>
      <div className="bg-orange-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <Link href="/" className="text-3xl font-extrabold tracking-tight">Kinbo</Link>
          <form onSubmit={search} className="order-last md:order-none w-full md:w-auto md:flex-1 flex">
            <input
              className="flex-1 rounded-l-lg p-3 text-gray-900"
              placeholder="Search in Kinbo"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
            <button className="bg-gray-900 rounded-r-lg px-5 font-semibold">Search</button>
          </form>
          <div className="flex items-center gap-4 ml-auto md:ml-0">
            {user && !isSeller && <Link href="/wishlist">♡ Wishlist ({wishlist.length})</Link>}
            {user && !isSeller && <Link href="/orders">Orders</Link>}
            {!isSeller && <Link href="/cart" className="font-semibold">Cart ({count})</Link>}
          </div>
        </div>
      </div>
    </header>
  );
}