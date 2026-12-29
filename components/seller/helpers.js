export const LOW = 5;
export const box = "bg-white rounded-xl p-4";
export const inp = "border rounded p-2";
export const btn = "bg-orange-700 text-white rounded-lg px-4 py-2 disabled:opacity-50";
export const btn2 = "border border-orange-700 text-orange-700 rounded-lg px-3 py-1 text-sm";
export const money = (n) => `৳${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

export const day = (d) => new Date(d).toISOString().slice(0, 10);
export const month = (d) => new Date(d).toISOString().slice(0, 7);
export function weekStart(d) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}
export const lastDays = (n) =>
  [...Array(n)].map((_, i) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); return d.toISOString().slice(0, 10); });
export const lastWeeks = (n) =>
  [...Array(n)].map((_, i) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - 7 * (n - 1 - i)); return weekStart(d); });
export const lastMonths = (n) =>
  [...Array(n)].map((_, i) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - (n - 1 - i)); return d.toISOString().slice(0, 7); });

// sales per bucket (cancelled lines are not counted)
export function sumBy(items, keyFn) {
  const m = {};
  items.filter((i) => i.status !== "Cancelled" && i.orders?.created_at).forEach((i) => {
    const k = keyFn(i.orders.created_at);
    m[k] = (m[k] || 0) + i.price * i.qty;
  });
  return m;
}

// one entry per order: this seller's portion only
export function portions(items) {
  const m = {};
  items.forEach((i) => {
    const o = m[i.order_id] || (m[i.order_id] = { order_id: i.order_id, lines: [] });
    o.lines.push(i);
  });
  return Object.values(m).map((o) => {
    const active = o.lines.filter((l) => l.status !== "Cancelled");
    const status = active.length === 0 ? "Cancelled" : active.every((l) => l.status === "Delivered") ? "Delivered" : "Pending";
    return { ...o, status, value: active.reduce((s, l) => s + l.price * l.qty, 0) };
  });
}

export function Stat({ label, value, tone = "text-orange-700" }) {
  return (
    <div className={box}>
      <div className="text-sm text-gray-600">{label}</div>
      <div className={`text-2xl font-bold ${tone}`}>{value}</div>
    </div>
  );
}

export function BarChart({ labels, values }) {
  const mx = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-2 h-44">
      {values.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
          <span className="text-[10px] text-gray-600">{v ? money(v) : ""}</span>
          <div className="w-full bg-orange-700 rounded-t" style={{ height: `${(v / mx) * 75}%` }} />
          <span className="text-[10px] mt-1 truncate max-w-full">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}