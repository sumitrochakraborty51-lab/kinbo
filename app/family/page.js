"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

export default function Family() {
  const { user, profile } = useApp();
  const [card, setCard] = useState(undefined);
  const [pct, setPct] = useState(0);
  const [f, setF] = useState({ full_name: "", members: "4", address: "" });
  const [msg, setMsg] = useState("");

  const load = () => {
    if (!user) return;
    supabase.from("family_cards").select("*").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setCard(data));
  };
  useEffect(() => {
    load();
    supabase.from("site_settings").select("value").eq("key", "family_discount").maybeSingle()
      .then(({ data }) => setPct(Number(data?.value || 0)));
  }, [user]);

  if (!user) return <p>Please <Link href="/login" className="underline">login</Link> to apply for a Family Card.</p>;
  if (profile?.role === "seller") return <p>Shop owner accounts cannot hold a Family Card.</p>;
  if (card === undefined) return <p>Loading…</p>;

  const apply = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("family_cards").insert({
      user_id: user.id, full_name: f.full_name, members: Number(f.members), address: f.address, status: "pending",
    });
    setMsg(error ? error.message : "");
    load();
  };

  const color = { approved: "text-green-300", pending: "text-yellow-300", rejected: "text-red-300" };

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Kinbo Family Card</h1>
      <p className="text-gray-700">Approved card holders get {pct}% off every order, for the whole family.</p>
      {card ? (
        <div className="rounded-2xl p-6 text-white bg-gradient-to-r from-orange-700 to-gray-900 space-y-4">
          <div className="flex justify-between"><b className="text-xl">KINBO FAMILY CARD</b><b className={color[card.status]}>{card.status.toUpperCase()}</b></div>
          <div className="text-2xl tracking-widest">KF-{user.id.slice(0, 8).toUpperCase()}</div>
          <div className="flex justify-between text-sm"><span>{card.full_name}</span><span>{card.members} members</span></div>
          {card.status === "rejected" && <p className="text-sm">Your application was not approved. Please contact support.</p>}
        </div>
      ) : (
        <form onSubmit={apply} className="bg-white rounded-xl p-5 space-y-3">
          <input className="border rounded p-2 w-full" placeholder="Head of family (full name)" required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
          <input className="border rounded p-2 w-full" type="number" min="1" max="20" placeholder="Number of family members" required value={f.members} onChange={(e) => setF({ ...f, members: e.target.value })} />
          <textarea className="border rounded p-2 w-full" placeholder="Home address" required value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          {msg && <p className="text-red-700 text-sm">{msg}</p>}
          <button className="bg-orange-700 text-white rounded-lg py-2 w-full font-semibold">Apply for Family Card</button>
        </form>
      )}
    </div>
  );
}