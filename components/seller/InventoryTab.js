"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { LOW, money, box, inp, btn2, Stat } from "./helpers";

export default function InventoryTab({ products, reload }) {
  const [custom, setCustom] = useState({});
  const [msg, setMsg] = useState("");
  const value = products.reduce((s, p) => s + p.price * p.stock, 0);
  const units = products.reduce((s, p) => s + p.stock, 0);
  const low = products.filter((p) => p.stock > 0 && p.stock < LOW).length;
  const out = products.filter((p) => p.stock === 0).length;
  const rows = [...products].sort((a, b) => a.name.localeCompare(b.name));

  const setStock = async (p, n) => {
    if (Number.isNaN(n) || n < 0) return;
    const { error } = await supabase.from("products").update({ stock: n }).eq("id", p.id);
    setMsg(error ? error.message : "");
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Units in stock" value={units} />
        <Stat label="Total inventory value" value={money(value)} />
        <Stat label="Low stock" value={low} tone="text-amber-800" />
        <Stat label="Out of stock" value={out} tone="text-red-700" />
      </div>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      {rows.map((p) => (
        <div key={p.id} className={`${box} flex flex-wrap items-center gap-3`}>
          <div className="flex-1 min-w-[140px]">
            <b>{p.name}</b>
            <div className="text-sm text-gray-600">{money(p.price)} each · value {money(p.price * p.stock)}</div>
          </div>
          {p.stock === 0 ? <span className="text-sm bg-red-100 text-red-800 rounded px-2 py-1">Out of stock</span>
            : p.stock < LOW ? <span className="text-sm bg-amber-100 text-amber-900 rounded px-2 py-1">Low: {p.stock} left</span>
            : <span className="text-sm bg-green-100 text-green-900 rounded px-2 py-1">{p.stock} in stock</span>}
          <button className={btn2} onClick={() => setStock(p, p.stock + 10)}>+10</button>
          <button className={btn2} onClick={() => setStock(p, p.stock + 50)}>+50</button>
          <input className={`${inp} w-20`} type="number" min="0" placeholder="Set" value={custom[p.id] ?? ""}
            onChange={(e) => setCustom({ ...custom, [p.id]: e.target.value })} />
          <button className={btn2} onClick={() => { setStock(p, Number(custom[p.id])); setCustom({ ...custom, [p.id]: "" }); }}>Set stock</button>
        </div>
      ))}
    </div>
  );
}