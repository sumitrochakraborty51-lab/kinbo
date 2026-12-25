"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("kinbo_cart");
    if (saved) setCart(JSON.parse(saved));
    setReady(true);
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setUser(session?.user ?? null)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("kinbo_cart", JSON.stringify(cart));
  }, [cart, ready]);

  useEffect(() => {
    if (!user) { setProfile(null); setWishlist([]); return; }
    supabase.from("profiles").select("*").eq("id", user.id).single()
      .then(({ data }) => setProfile(data));
    supabase.from("wishlist").select("product_id").eq("user_id", user.id)
      .then(({ data }) => setWishlist((data || []).map((r) => r.product_id)));
  }, [user]);

  const toggleWishlist = async (pid) => {
    if (!user) return;
    if (wishlist.includes(pid)) {
      await supabase.from("wishlist").delete().eq("user_id", user.id).eq("product_id", pid);
      setWishlist((w) => w.filter((x) => x !== pid));
    } else {
      await supabase.from("wishlist").insert({ user_id: user.id, product_id: pid });
      setWishlist((w) => [...w, pid]);
    }
  };

  const addToCart = (p, qty = 1) =>
    setCart((c) => {
      const f = c.find((i) => i.id === p.id);
      if (f) return c.map((i) => (i.id === p.id ? { ...i, qty: i.qty + qty } : i));
      return [...c, { id: p.id, name: p.name, price: p.price, image_url: p.image_url, qty }];
    });
  const setQty = (id, qty) =>
    setCart((c) => c.map((i) => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i)));
  const removeItem = (id) => setCart((c) => c.filter((i) => i.id !== id));
  const clearCart = () => setCart([]);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <Ctx.Provider value={{ user, profile, cart, wishlist, toggleWishlist, addToCart, setQty, removeItem, clearCart, total }}>
      {children}
    </Ctx.Provider>
  );
}