"use client";
import { useMemo } from "react";
import { LOW, money, month, lastMonths, portions, sumBy, BarChart, Stat, box } from "./helpers";

export default function Overview({ products, items }) {
  const d = useMemo(() => {
    const ps = portions(items);
    const sold = {};
    items.filter((i) => i.status !== "Cancelled").forEach((i) => {
      const r = sold[i.product_id] || (sold[i.product_id] = { name: i.name, units: 0, revenue: 0 });
      r.units += i.qty; r.revenue += i.price * i.qty;
    });
    const months = lastMonths(6), by = sumBy(items, month);
    return {
      orders: ps.length,
      pending: ps.filter((p) => p.status === "Pending").length,
      delivered: ps.filter((p) => p.status === "Delivered").length,
      cancelled: ps.filter((p) => p.status === "Cancelled").length,
      deliveredValue: items.filter((i) => i.status === "Delivered").reduce((s, i) => s + i.price * i.qty, 0),
      low: products.filter((p) => p.stock > 0 && p.stock < LOW),
      out: products.filter((p) => p.stock === 0),
      months, values: months.map((m) => by[m] || 0),
      best: Object.values(sold).sort((a, b) => b.units - a.units).slice(0, 5),
    };
  }, [products, items]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total products" value={products.length} />
        <Stat label="Total orders" value={d.orders} />
        <Stat label="Pending orders" value={d.pending} />
        <Stat label="Delivered orders" value={d.delivered} tone="text-green-800" />
        <Stat label="Cancelled orders" value={d.cancelled} tone="text-red-700" />
        <Stat label="Delivered sales value" value={money(d.deliveredValue)} />
        <Stat label="Low stock" value={d.low.length} tone="text-amber-800" />
        <Stat label="Out of stock" value={d.out.length} tone="text-red-700" />
      </div>
      <div className={box}>
        <b>Monthly sales (cancelled items not counted)</b>
        <div className="mt-3"><BarChart labels={d.months} values={d.values} /></div>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className={box}>
          <b>Best-selling products</b>
          {d.best.length === 0 && <p className="text-sm text-gray-600 mt-2">No sales yet.</p>}
          {d.best.map((p) => (
            <div key={p.name} className="flex justify-between text-sm mt-2"><span>{p.name}</span><span>{p.units} sold · {money(p.revenue)}</span></div>
          ))}
        </div>
        <div className={box}>
          <b>Stock warnings</b>
          {d.low.length + d.out.length === 0 && <p className="text-sm text-gray-600 mt-2">All products are well stocked.</p>}
          {d.out.map((p) => <div key={p.id} className="flex justify-between text-sm mt-2"><span>{p.name}</span><span className="text-red-700">Out of stock</span></div>)}
          {d.low.map((p) => <div key={p.id} className="flex justify-between text-sm mt-2"><span>{p.name}</span><span className="text-amber-800">{p.stock} left</span></div>)}
        </div>
      </div>
    </div>
  );
}
