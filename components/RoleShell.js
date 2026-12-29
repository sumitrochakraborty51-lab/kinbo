"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import { useApp } from "@/lib/AppContext";
import { supabase } from "@/lib/supabase";

import Navbar from "./Navbar";
import Footer from "./Footer";

export const SELLER_TABS = [
  ["overview", "Overview"],
  ["products", "Products"],
  ["orders", "Orders"],
  ["inventory", "Inventory"],
  ["analytics", "Analytics"],
  ["reviews", "Reviews"],
  ["shop", "Shop profile"],
];

export const OWNER_TABS = [
  ["dash", "Dashboard"],
  ["shops", "Shops"],
  ["products", "Products"],
  ["orders", "Orders"],
  ["users", "Customers"],
  ["categories", "Categories"],
  ["coupons", "Coupons"],
  ["banners", "Banners"],
  
];

export function getSellerTab(tab, approved) {
  if (!approved) return "shop";

  return SELLER_TABS.some(([key]) => key === tab)
    ? tab
    : "overview";
}

export function sellerHref(tab) {
  return tab === "overview"
    ? "/seller"
    : `/seller?tab=${tab}`;
}

export function getOwnerTab(tab) {
  return OWNER_TABS.some(([key]) => key === tab)
    ? tab
    : "dash";
}

export function ownerHref(tab) {
  return tab === "dash"
    ? "/owner"
    : `/owner?tab=${tab}`;
}


function GuestNavbar() {
  return (
    <header className="bg-teal-800 text-white">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">

        <Link
          href="/"
          className="text-3xl font-extrabold tracking-tight"
        >
          Kinbo
        </Link>

        <div className="flex items-center gap-4">

          <Link
            href="/login"
            className="hover:text-teal-200"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="bg-white text-teal-800 rounded-lg px-4 py-2 font-semibold"
          >
            Register
          </Link>

        </div>
      </div>
    </header>
  );
}


function WorkspaceNavbar({ role, approved }) {
  const params = useSearchParams();
  const router = useRouter();

  const isOwner = role === "owner";

  const tabs = isOwner
    ? OWNER_TABS
    : approved
      ? SELLER_TABS
      : SELLER_TABS.filter(([key]) => key === "shop");

  const current = isOwner
    ? getOwnerTab(params.get("tab"))
    : getSellerTab(params.get("tab"), approved);

  const href = isOwner ? ownerHref : sellerHref;

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/");
  };

  return (
    <header className="bg-teal-800 text-white">

      <div className="max-w-6xl mx-auto px-4 py-4">

        <div className="flex justify-between items-center gap-3">

          <Link
            href={isOwner ? "/owner" : "/seller"}
            className="text-2xl font-extrabold"
          >
            Kinbo{" "}
            <span className="text-teal-200 font-medium">
              {isOwner ? "Owner" : "Seller"}
            </span>
          </Link>

          <button
            onClick={logout}
            className="border border-teal-600 hover:bg-teal-700 rounded-lg px-4 py-2 text-sm"
          >
            Logout
          </button>

        </div>

        <nav className="flex gap-2 overflow-x-auto mt-4 pb-1">

          {tabs.map(([key, label]) => (

            <Link
              key={key}
              href={href(key)}
              className={`whitespace-nowrap text-sm px-4 py-2.5 rounded-lg transition ${
                current === key
                  ? "bg-white text-teal-800"
                  : "text-teal-50 hover:bg-teal-700"
              }`}
            >
              {label}
            </Link>

          ))}

        </nav>

      </div>

    </header>
  );
}


export default function RoleShell({ children }) {
  const { user, profile, authReady, profileError, authStage, retryAuth } = useApp();

  const pathname = usePathname() || "/";
  const router = useRouter();
  const role = profile?.role;

  const [redirectFailed, setRedirectFailed] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState("");

  const sellerRoute =
    pathname === "/seller" || pathname.startsWith("/seller/");

  const ownerRoute =
    pathname === "/owner" || pathname.startsWith("/owner/");

  const customerRoute =
    ["/cart", "/checkout", "/orders", "/wishlist", "/family"]
      .some(path => pathname === path || pathname.startsWith(path + "/"));

  let redirect = null;

  if (authReady && !profileError) {
    if (role === "seller" && !sellerRoute) redirect = "/seller";
    if (role === "owner" && !ownerRoute) redirect = "/owner";
    if (role === "customer" && (sellerRoute || ownerRoute)) redirect = "/";
    if (!user && (sellerRoute || ownerRoute || customerRoute)) redirect = "/login";
  }

  // Recover from failed client-side redirects.
  useEffect(() => {
    setRedirectFailed(false);

    if (!redirect) {
      if (authReady && !profileError) {
        try {
          sessionStorage.removeItem("kinbo:redirect");
        } catch {}
      }

      return;
    }

    router.replace(redirect);

    const timer = setTimeout(() => {
      try {
        const previous = JSON.parse(
          sessionStorage.getItem("kinbo:redirect") || "null"
        );

        if (
          previous?.to === redirect &&
          Date.now() - previous.at < 30000
        ) {
          setRedirectFailed(true);
          return;
        }

        sessionStorage.setItem(
          "kinbo:redirect",
          JSON.stringify({
            to: redirect,
            at: Date.now(),
          })
        );

        window.location.replace(redirect);
      } catch {
        setRedirectFailed(true);
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [redirect, router, authReady, profileError]);

  // Reset only Kinbo's local login.
  const resetLogin = async () => {
    if (recovering) return;

    setRecovering(true);
    setRecoveryError("");

    let signedOut = false;

    try {
      const result = await Promise.race([
        supabase.auth.signOut({ scope: "local" }),
        new Promise(resolve =>
          setTimeout(() => resolve(null), 2500)
        ),
      ]);

      signedOut = !!result && !result.error;
    } catch {}

    try {
      const key = "sb-ugkzyifrdqupnxdpzxsn-auth-token";

      for (const suffix of ["", "-user", "-code-verifier"]) {
        localStorage.removeItem(key + suffix);
      }
    } catch {
      if (!signedOut) {
        setRecoveryError(
          "Browser storage could not be accessed. Try again."
        );

        setRecovering(false);
        return;
      }
    }

    window.location.replace("/login");
  };

  if (
    profileError ||
    (
      authReady &&
      user &&
      !["customer", "seller", "owner"].includes(role)
    )
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white border rounded-xl p-6 w-full max-w-md text-center space-y-4">

          <h1 className="text-xl font-bold">
            Unable to load your account
          </h1>

          <p className="text-slate-600">
            {profileError || "Account role not available."}
          </p>

          {recoveryError && (
            <p className="text-sm text-red-700">
              {recoveryError}
            </p>
          )}

          <button
            disabled={recovering}
            onClick={retryAuth}
            className="w-full bg-teal-700 text-white rounded-lg px-4 py-3 disabled:opacity-50"
          >
            Try again
          </button>

          <button
            disabled={recovering}
            onClick={resetLogin}
            className="w-full border rounded-lg px-4 py-3 disabled:opacity-50"
          >
            {recovering ? "Resetting login…" : "Sign in again"}
          </button>

          <p className="text-xs text-slate-500">
            Signing in again resets only the Kinbo login on this browser.
          </p>

        </div>
      </div>
    );
  }

  if (redirectFailed && redirect) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white border rounded-xl p-6 text-center max-w-md space-y-4">

          <h1 className="text-xl font-bold">
            Unable to open your page
          </h1>

          <a
            href={redirect}
            className="block bg-teal-700 text-white rounded-lg px-4 py-3"
          >
            Open my page
          </a>

          <a href="/" className="block text-teal-700">
            Return to Kinbo
          </a>

        </div>
      </div>
    );
  }

  if (!authReady || redirect) {
    return (
      <div className="min-h-screen flex flex-col gap-3 items-center justify-center text-teal-800">

        <div className="w-8 h-8 rounded-full border-4 border-teal-100 border-t-teal-700 animate-spin" />

        <p>
          {redirect
            ? "Opening your page…"
            : authStage === "profile"
              ? "Loading your account…"
              : "Restoring your session…"}
        </p>

      </div>
    );
  }

  const workspace =
    role === "seller" || role === "owner";

  return (
    <>

      {workspace ? (

        <Suspense fallback={<div className="h-24 bg-teal-800" />}>

          <WorkspaceNavbar
            role={role}
            approved={profile?.approved}
          />

        </Suspense>

      ) : user ? (

        <Navbar />

      ) : (

        <GuestNavbar />

      )}

      <main className="max-w-6xl w-full mx-auto p-4 flex-1">
        {children}
      </main>

      {!workspace && <Footer />}

    </>
  );
}