"use client";

import {
  Suspense,
  useEffect,
  useState,
  useCallback,
} from "react";

import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

import { OwnerShops, OwnerProducts, OwnerCustomers } from "@/components/OwnerManagement";
import OrderManager from "@/components/OrderManager";

import {
  OWNER_TABS,
  getOwnerTab,
} from "@/components/RoleShell";

const box =
  "bg-white border border-slate-200 rounded-xl p-4";

const inp =
  "border border-slate-200 rounded-lg p-2 focus:border-teal-600 outline-none";

const btn =
  "bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-4 py-2 transition";

const danger =
  "text-red-600 hover:bg-red-50 rounded-lg px-3 py-2 text-sm";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;


const queries = {
  shops: () =>
    supabase
      .from("profiles")
      .select("*")
      .eq("role", "seller"),

  products: () =>
    supabase
      .from("products")
      .select("*, profiles(shop_name, full_name)")
      .order("created_at", { ascending: false }),

  users: () =>
    supabase
      .from("profiles")
      .select("*")
      .order("role"),

  categories: () =>
    supabase
      .from("categories")
      .select("*")
      .order("id"),

  coupons: () =>
    supabase
      .from("coupons")
      .select("*"),

  banners: () =>
    supabase
      .from("banners")
      .select("*")
      .order("id"),
};


function useRows(query) {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const { data, error } = await query();

    if (error) {
      setMsg(error.message);
    } else {
      setRows(data || []);
    }

    setLoading(false);
  }, [query]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    rows,
    msg,
    setMsg,
    loading,
    reload,
  };
}


async function saveChange(request, setMsg, reload) {
  const { error } = await request;

  if (error) {
    setMsg(error.message);
    return false;
  }

  setMsg("Saved successfully.");
  await reload();

  return true;
}


function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {

    const count = (table, filter) => {
      let query = supabase
        .from(table)
        .select("*", {
          count: "exact",
          head: true,
        });

      if (filter) query = filter(query);

      return query;
    };

    const load = async () => {

      const results = await Promise.all([

        supabase
          .from("orders")
          .select("total,status,created_at"),

        count("products"),

        count(
          "profiles",
          (q) => q.eq("role", "customer")
        ),

        count(
          "profiles",
          (q) => q.eq("role", "seller")
        ),

        count(
          "profiles",
          (q) =>
            q.eq("role", "seller").eq("approved", true)
        ),

        count(
          "profiles",
          (q) =>
            q.eq("role", "seller").eq("approved", false)
        ),

      ]);

      const failed = results.find((r) => r.error);

      if (failed) {
        setError(failed.error.message);
        return;
      }

      const orders = results[0].data || [];

      const delivered = orders.filter(
        (order) => order.status === "Delivered"
      );

      const days = Array.from(
        { length: 7 },
        (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (6 - i));
          return date.toISOString().slice(0, 10);
        }
      );

      const sums = days.map((day) =>
        delivered
          .filter(
            (order) =>
              order.created_at.slice(0, 10) === day
          )
          .reduce(
            (sum, order) => sum + Number(order.total),
            0
          )
      );

      setStats({

        deliveredValue: delivered.reduce(
          (sum, order) => sum + Number(order.total),
          0
        ),

        orders: orders.length,

        newOrders: orders.filter(
          (order) => order.status === "Placed"
        ).length,

        products: results[1].count || 0,

        customers: results[2].count || 0,

        sellers: results[3].count || 0,

        approvedShops: results[4].count || 0,

        pendingShops: results[5].count || 0,

        days,

        sums,

      });
    };

    load();

  }, []);


  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!stats) {
    return <p>Loading dashboard...</p>;
  }


  const cards = [
    ["Delivered order value", money(stats.deliveredValue)],
    ["Total orders", stats.orders],
    ["New orders", stats.newOrders],
    ["Total products", stats.products],
    ["Customers", stats.customers],
    ["Total sellers", stats.sellers],
    ["Approved shops", stats.approvedShops],
    ["Shops awaiting approval", stats.pendingShops],
  ];

  const max = Math.max(...stats.sums, 1);

  return (
    <div className="space-y-5">

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

        {cards.map(([label, value]) => (

          <div key={label} className={box}>

            <div className="text-sm text-slate-500">
              {label}
            </div>

            <div className="text-2xl font-bold text-teal-700 mt-2">
              {value}
            </div>

          </div>

        ))}

      </div>


      <section className={box}>

        <h2 className="font-bold">
          Delivered order value by order date
        </h2>

        <p className="text-xs text-slate-500 mt-1">
          Last 7 days
        </p>

        {stats.sums.every((value) => value === 0) ? (

          <p className="text-slate-500 text-center py-12">
            No delivered orders in this period.
          </p>

        ) : (

          <div className="flex items-end gap-3 h-44 mt-5">

            {stats.sums.map((value, i) => (

              <div
                key={stats.days[i]}
                className="flex-1 flex flex-col items-center justify-end h-full"
              >

                <div className="text-xs mb-1">
                  {money(value)}
                </div>

                <div
                  className="w-full bg-teal-600 rounded-t-lg"
                  style={{
                    height: `${(value / max) * 75}%`,
                  }}
                />

                <span className="text-xs mt-2">
                  {stats.days[i].slice(5)}
                </span>

              </div>

            ))}

          </div>

        )}

      </section>

    </div>
  );
}


function Categories() {
  const {
    rows,
    msg,
    setMsg,
    reload,
  } = useRows(queries.categories);

  const [name, setName] = useState("");
  const [parent, setParent] = useState("");

  const tops = rows.filter((c) => !c.parent_id);

  const add = async (e) => {
    e.preventDefault();

    if (!name.trim()) return;

    const ok = await saveChange(
      supabase.from("categories").insert({
        name: name.trim(),
        parent_id: parent ? Number(parent) : null,
      }),
      setMsg,
      reload
    );

    if (ok) setName("");
  };

  const remove = async (category) => {

    if (
      !window.confirm(
        `Delete category "${category.name}"?`
      )
    ) {
      return;
    }

    await saveChange(
      supabase
        .from("categories")
        .delete()
        .eq("id", category.id),
      setMsg,
      reload
    );
  };

  return (
    <div className="space-y-3">

      <form
        onSubmit={add}
        className={`${box} flex flex-wrap gap-3`}
      >

        <input
          className={inp}
          placeholder="Category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <select
          className={inp}
          value={parent}
          onChange={(e) => setParent(e.target.value)}
        >

          <option value="">Main category</option>

          {tops.map((category) => (

            <option
              key={category.id}
              value={category.id}
            >
              Subcategory of {category.name}
            </option>

          ))}

        </select>

        <button className={btn}>Add category</button>

      </form>


      {msg && <p className="text-sm">{msg}</p>}


      {tops.map((category) => (

        <div key={category.id} className={box}>

          <div className="flex justify-between items-center">

            <b>{category.name}</b>

            <button
              className={danger}
              onClick={() => remove(category)}
            >
              Delete
            </button>

          </div>


          {rows
            .filter((c) => c.parent_id === category.id)
            .map((sub) => (

              <div
                key={sub.id}
                className="flex justify-between items-center pl-5 border-t mt-2 pt-2 text-sm"
              >

                <span>{sub.name}</span>

                <button
                  className={danger}
                  onClick={() => remove(sub)}
                >
                  Delete
                </button>

              </div>

            ))}

        </div>

      ))}

    </div>
  );
}


function Coupons() {
  const {
    rows,
    msg,
    setMsg,
    reload,
  } = useRows(queries.coupons);

  const [form, setForm] = useState({
    code: "",
    percent: "",
    min_order: "0",
    expires_at: "",
  });

  const add = async (e) => {
    e.preventDefault();

    const ok = await saveChange(
      supabase.from("coupons").insert({
        code: form.code.trim().toUpperCase(),
        percent: Number(form.percent),
        min_order: Number(form.min_order) || 0,
        expires_at: form.expires_at || null,
      }),
      setMsg,
      reload
    );

    if (ok) {
      setForm({
        code: "",
        percent: "",
        min_order: "0",
        expires_at: "",
      });
    }
  };

  const toggle = (coupon) =>
    saveChange(
      supabase
        .from("coupons")
        .update({ active: !coupon.active })
        .eq("code", coupon.code),
      setMsg,
      reload
    );

  const remove = (coupon) => {

    if (!window.confirm(`Delete ${coupon.code}?`)) return;

    saveChange(
      supabase
        .from("coupons")
        .delete()
        .eq("code", coupon.code),
      setMsg,
      reload
    );
  };

  return (
    <div className="space-y-3">

      <form
        onSubmit={add}
        className={`${box} flex flex-wrap gap-3`}
      >

        <input
          className={`${inp} w-32`}
          placeholder="Coupon code"
          value={form.code}
          required
          onChange={(e) =>
            setForm({ ...form, code: e.target.value })
          }
        />

        <input
          className={`${inp} w-28`}
          type="number"
          min="1"
          max="90"
          placeholder="% off"
          value={form.percent}
          required
          onChange={(e) =>
            setForm({ ...form, percent: e.target.value })
          }
        />

        <input
          className={`${inp} w-32`}
          type="number"
          min="0"
          placeholder="Minimum order"
          value={form.min_order}
          onChange={(e) =>
            setForm({ ...form, min_order: e.target.value })
          }
        />

        <input
          className={inp}
          type="date"
          value={form.expires_at}
          onChange={(e) =>
            setForm({ ...form, expires_at: e.target.value })
          }
        />

        <button className={btn}>Create coupon</button>

      </form>

      {msg && <p className="text-sm">{msg}</p>}

      {rows.map((coupon) => (

        <div
          key={coupon.code}
          className={`${box} flex flex-wrap items-center gap-3`}
        >

          <b>{coupon.code}</b>

          <div className="flex-1 text-sm">

            {coupon.percent}% off · Minimum{" "}
            {money(coupon.min_order)}

            {coupon.expires_at && (
              <span> · Expires {coupon.expires_at}</span>
            )}

          </div>

          <button
            className="text-teal-700"
            onClick={() => toggle(coupon)}
          >
            {coupon.active ? "Disable" : "Enable"}
          </button>

          <button
            className={danger}
            onClick={() => remove(coupon)}
          >
            Delete
          </button>

        </div>

      ))}

    </div>
  );
}


function Banners() {
  const {
    rows,
    msg,
    setMsg,
    reload,
  } = useRows(queries.banners);

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    link: "/",
    color: "#0f766e",
  });

  const add = async (e) => {
    e.preventDefault();

    const ok = await saveChange(
      supabase.from("banners").insert(form),
      setMsg,
      reload
    );

    if (ok) {
      setForm({
        title: "",
        subtitle: "",
        link: "/",
        color: "#0f766e",
      });
    }
  };

  const toggle = (banner) =>
    saveChange(
      supabase
        .from("banners")
        .update({ active: !banner.active })
        .eq("id", banner.id),
      setMsg,
      reload
    );

  const remove = (banner) => {

    if (!window.confirm("Delete this banner?")) return;

    saveChange(
      supabase
        .from("banners")
        .delete()
        .eq("id", banner.id),
      setMsg,
      reload
    );
  };

  return (
    <div className="space-y-3">

      <form
        onSubmit={add}
        className={`${box} flex flex-wrap items-center gap-3`}
      >

        <input
          className={inp}
          placeholder="Title"
          required
          value={form.title}
          onChange={(e) =>
            setForm({ ...form, title: e.target.value })
          }
        />

        <input
          className={inp}
          placeholder="Subtitle"
          value={form.subtitle}
          onChange={(e) =>
            setForm({ ...form, subtitle: e.target.value })
          }
        />

        <input
          className={`${inp} w-32`}
          placeholder="Link"
          value={form.link}
          onChange={(e) =>
            setForm({ ...form, link: e.target.value })
          }
        />

        <input
          type="color"
          aria-label="Banner colour"
          value={form.color}
          onChange={(e) =>
            setForm({ ...form, color: e.target.value })
          }
        />

        <button className={btn}>Add banner</button>

      </form>

      {msg && <p className="text-sm">{msg}</p>}

      {rows.map((banner) => (

        <div
          key={banner.id}
          className={`${box} flex items-center gap-3`}
        >

          <span
            className="w-8 h-8 rounded"
            style={{ background: banner.color }}
          />

          <div className="flex-1">

            <b>{banner.title}</b>

            <div className="text-sm text-slate-500">
              {banner.subtitle}
            </div>

          </div>

          <button
            className="text-teal-700"
            onClick={() => toggle(banner)}
          >
            {banner.active ? "Hide" : "Show"}
          </button>

          <button
            className={danger}
            onClick={() => remove(banner)}
          >
            Delete
          </button>

        </div>

      ))}

    </div>
  );
}


function OwnerWorkspace() {
  const { user, profile } = useApp();
  const params = useSearchParams();

  const tab = getOwnerTab(params.get("tab"));

  if (!user || profile?.role !== "owner") {
    return <p>Owner access only.</p>;
  }

  const title =
    OWNER_TABS.find(([key]) => key === tab)?.[1] ||
    "Dashboard";

  return (
    <div className="space-y-5">

      <h1 className="text-2xl font-bold">
        {title}
      </h1>

      {tab === "dash" && <Dashboard />}
      {tab === "shops" && <OwnerShops />}
      {tab === "products" && <OwnerProducts />}
      {tab === "orders" && <OrderManager owner />}
      {tab === "users" && <OwnerCustomers />}
      {tab === "categories" && <Categories />}
      {tab === "coupons" && <Coupons />}
      {tab === "banners" && <Banners />}
      

    </div>
  );
}


export default function OwnerPage() {
  return (
    <Suspense fallback={<p>Loading owner dashboard...</p>}>
      <OwnerWorkspace />
    </Suspense>
  );
}