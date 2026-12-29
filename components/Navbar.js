"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const {
    user,
    profile,
    cart,
    wishlist,
    family,
    familyInfo,
    familyCart,
  } = useApp();

  const router = useRouter();
  const menuRef = useRef(null);

  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  const personalCount = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const familyCount = familyCart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const invitationCount =
    familyInfo.incoming?.length || 0;

  useEffect(() => {
    const handleClick = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);


  const search = (e) => {
    e.preventDefault();

    router.push(
      term.trim()
        ? `/?q=${encodeURIComponent(term.trim())}`
        : "/"
    );
  };


  const logout = async () => {
    setOpen(false);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/");
  };


  const menuItem =
    "block w-full text-left px-4 py-3 rounded-lg hover:bg-teal-50 hover:text-teal-800 transition";

  const counter =
    "bg-teal-600 text-white rounded-full px-2 py-0.5 text-xs";


  if (!user || profile?.role !== "customer") {
    return null;
  }


  return (
    <header className="bg-teal-800 text-white shadow-sm">

      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center gap-3">

        <Link
          href="/"
          className="text-3xl font-extrabold tracking-tight"
        >
          Kinbo
        </Link>

        <form
          onSubmit={search}
          className="order-last lg:order-none w-full lg:flex-1 flex"
        >

          <input
            className="min-w-0 flex-1 rounded-l-xl px-4 py-3 text-slate-900 outline-none"
            placeholder="Search products..."
            aria-label="Search products"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />

          <button
            type="submit"
            className="bg-teal-600 hover:bg-teal-500 rounded-r-xl px-5 font-semibold transition"
          >
            Search
          </button>

        </form>


        <div className="flex flex-wrap items-center gap-4 ml-auto text-sm">

          <Link
            href="/wishlist"
            className="hover:text-teal-200"
          >
            ♡ Wishlist {wishlist.length}
          </Link>

          <Link
            href="/cart"
            className="flex items-center gap-1 hover:text-teal-200"
          >
            Personal cart

            <span className={counter}>
              {personalCount}
            </span>
          </Link>


          {family && (

            <Link
              href="/cart?type=family"
              className="flex items-center gap-1 hover:text-teal-200"
            >
              Family cart

              <span className={counter}>
                {familyCount}
              </span>
            </Link>

          )}


          <div className="relative" ref={menuRef}>

            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              className="border border-teal-600 hover:bg-teal-700 rounded-lg px-3 py-2 flex items-center gap-2"
            >

              Account {open ? "▴" : "▾"}

              {invitationCount > 0 && (
                <span className="bg-amber-400 text-slate-900 rounded-full px-2 text-xs font-bold">
                  {invitationCount}
                </span>
              )}

            </button>


            {open && (

              <div className="absolute right-0 top-full mt-3 w-64 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-100 p-2 z-50">

                <div className="px-4 py-3 border-b mb-1">

                  <div className="font-bold">
                    {profile.full_name || "My account"}
                  </div>

                  <div className="text-xs text-slate-500 mt-1">
                    Customer
                  </div>

                </div>


                <Link
                  href="/orders"
                  className={menuItem}
                  onClick={() => setOpen(false)}
                >
                  My orders
                </Link>


                <Link
                  href="/family"
                  className={`${menuItem} flex items-center justify-between`}
                  onClick={() => setOpen(false)}
                >

                  My family

                  {invitationCount > 0 && (
                    <span className="bg-teal-100 text-teal-800 rounded-full px-2 py-1 text-xs">
                      {invitationCount}
                    </span>
                  )}

                </Link>


                <div className="border-t mt-1 pt-1">

                  <button
                    type="button"
                    onClick={logout}
                    className={`${menuItem} text-red-600`}
                  >
                    Logout
                  </button>

                </div>

              </div>

            )}

          </div>

        </div>
      </div>
    </header>
  );
}