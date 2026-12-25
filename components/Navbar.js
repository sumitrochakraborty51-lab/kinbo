"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const { user, profile, cart } = useApp();
  const router = useRouter();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const isSeller = profile?.role === "seller";
  const isOwner = profile?.role === "owner";
  const logout = async () => { await supabase.auth.signOut(); router.push("/"); };

  return (
    <nav className="bg-teal-800 text-white">
      <div className="max-w-6xl mx-auto p-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/" className="text-2xl font-bold">Kinbo</Link>
        <div className="flex-1" />
        {isOwner && <Link href="/owner">Owner panel</Link>}
        {(isSeller || isOwner) && <Link href="/seller">Seller panel</Link>}
        {user && !isSeller && <Link href="/wishlist">Wishlist</Link>}
        {user && !isSeller && <Link href="/orders">My orders</Link>}
        {!isSeller && <Link href="/cart">Cart ({count})</Link>}
        {user ? (
          <button onClick={logout}>Logout</button>
        ) : (
          <>
            <Link href="/login">Login</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}