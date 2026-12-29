"use client";
import { useState } from "react";
import { money, day, month, weekStart, lastDays, lastWeeks, lastMonths, sumBy, portions, BarChart, Stat, box, btn2 } from "./helpers";

export default function AnalyticsTab({ products, items }) {
  const [mode, setMode] = useState("daily");
  const live = items.filter((i) => i.status !== "Cancelled");
  const cancelled = items.filter((i) => i.status === "Cancelled");
  const cfg = {
    daily: [lastDays(14), day, (k) => k.slice(5)],
    weekly: [lastWeeks(8), weekStart, (k) => `wk ${k.slice(5)}`],
    monthly: [lastMonths(6), month, (k) => k],
  }[mode];
  const by = sumBy(items, cfg[1]);
  const values = cfg[0].map((k) => by[k] || 0);

  const perProduct = {};
  live.forEach((i) => {
    const r = perProduct[i.product_id] || (perProduct[i.product_id] = { name: i.name, units: 0, revenue: 0 });
    r.units += i.qty; r.revenue += i.price * i.qty;
  });
  products.forEach((p) => { if (!perProduct[p.id]) perProduct[p.id] = { name: p.name, units: 0, revenue: 0 }; });
  const rows = Object.values(perProduct).sort((a, b) => b.units - a.units);
  const totalSales = live.reduce((s, i) => s + i.price * i.qty, 0);
  const units = live.reduce((s, i) => s + i.qty, 0);
  const cancelValue = cancelled.reduce((s, i) => s + i.price * i.qty, 0);
  const rate = items.length ? Math.round((cancelled.length / items.length) * 100) : 0;
  const orders = portions(items).filter((p) => p.status !== "Cancelled").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total sales" value={money(totalSales)} />
        <Stat label="Units sold" value={units} />
        <Stat label="Active orders" value={orders} />
        <Stat label="Cancellation rate" value={`${rate}%`} tone="text-red-700" />
      </div>
      <div className={box}>
        <div className="flex flex-wrap items-center gap-2">
          <b className="mr-auto">Sales</b>
          {["daily", "weekly", "monthly"].map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`${btn2} ${mode === m ? "bg-orange-700 text-white" : ""}`}>{m}</button>
          ))}
        </div>
        <div className="mt-3"><BarChart labels={cfg[0].map(cfg[2])} values={values} /></div>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className={box}>
          <b>Best-selling</b>
          {rows.filter((r) => r.units > 0).slice(0, 3).map((r) => <div key={r.name} className="flex justify-between text-sm mt-2"><span>{r.name}</span><span>{r.units} units</span></div>)}
          {rows.every((r) => r.units === 0) && <p className="text-sm text-gray-600 mt-2">No sales yet.</p>}
        </div>
        <div className={box}>
          <b>Least-selling</b>
          {[...rows].reverse().slice(0, 3).map((r) => <div key={r.name} className="flex justify-between text-sm mt-2"><span>{r.name}</span><span>{r.units} units</span></div>)}
        </div>
      </div>
      <div className={box}>
        <b>Cancellations</b>
        <p className="text-sm mt-1">{cancelled.length} cancelled items worth {money(cancelValue)} ({rate}% of all items).</p>
      </div>
      <div className={box}>
        <b>Product-wise performance</b>
        {rows.map((r) => (
          <div key={r.name} className="flex flex-wrap justify-between text-sm mt-2 gap-2">
            <span>{r.name}</span><span>{r.units} units · {money(r.revenue)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}