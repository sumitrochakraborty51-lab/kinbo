"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Stars from "@/components/Stars";
import { box, inp, btn, Stat } from "./helpers";

export default function ReviewsTab({ user }) {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState("all");
  const [drafts, setDrafts] = useState({});
  const [msg, setMsg] = useState("");

  const load = () =>
    supabase.from("reviews").select("*, products!inner(id, name, seller_id)")
      .eq("products.seller_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const all = list || [], per = {};
    all.forEach((r) => {
      const p = per[r.product_id] || (per[r.product_id] = { name: r.products.name, sum: 0, n: 0 });
      p.sum += r.rating; p.n += 1;
    });
    return { avg: all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0, per: Object.values(per) };
  }, [list]);

  const reply = async (r) => {
    const text = drafts[r.id] ?? r.seller_reply ?? "";
    const { error } = await supabase.rpc("reply_to_review", { p_review: r.id, p_reply: text });
    setMsg(error ? error.message : "Reply saved.");
    load();
  };

  if (!list) return <p>Loading…</p>;
  const shown = list.filter((r) =>
    filter === "all" || (filter === "pos" && r.rating >= 4) || (filter === "mid" && r.rating === 3) || (filter === "neg" && r.rating <= 2));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Average shop rating" value={stats.avg ? stats.avg.toFixed(1) + " / 5" : "—"} />
        <Stat label="Total reviews" value={list.length} />
        <Stat label="Positive (4-5)" value={list.filter((r) => r.rating >= 4).length} tone="text-green-800" />
        <Stat label="Negative (1-2)" value={list.filter((r) => r.rating <= 2).length} tone="text-red-700" />
      </div>
      <div className={box}>
        <b>Rating by product</b>
        {stats.per.length === 0 && <p className="text-sm text-gray-600 mt-2">No reviews yet.</p>}
        {stats.per.map((p) => (
          <div key={p.name} className="flex justify-between text-sm mt-2">
            <span>{p.name}</span><span><Stars value={p.sum / p.n} count={p.n} /></span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[["all", "All"], ["pos", "Positive"], ["mid", "Neutral"], ["neg", "Negative"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-lg px-4 py-2 border ${filter === k ? "bg-orange-700 text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      {msg && <p className="text-sm text-green-800">{msg}</p>}
      {shown.map((r) => (
        <div key={r.id} className={`${box} space-y-2`}>
          <div className="flex flex-wrap justify-between gap-2 text-sm"><b>{r.products.name}</b><Stars value={r.rating} /></div>
          <div className="text-sm"><b>{r.reviewer_name}</b>: {r.comment || <em className="text-gray-600">No comment</em>}</div>
          <textarea className={`${inp} w-full text-sm`} placeholder="Write a public reply (optional)"
            value={drafts[r.id] ?? r.seller_reply ?? ""} onChange={(e) => setDrafts({ ...drafts, [r.id]: e.target.value })} />
          <button className={btn} onClick={() => reply(r)}>{r.seller_reply ? "Update reply" : "Reply"}</button>
        </div>
      ))}
    </div>
  );
}