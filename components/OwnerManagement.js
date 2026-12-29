"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const box = "bg-white border border-slate-200 rounded-xl p-4";

const input =
  "border border-slate-200 rounded-lg px-4 py-3 outline-none focus:border-teal-600";

const primary =
  "bg-teal-700 text-white rounded-lg px-4 py-2 hover:bg-teal-800 disabled:opacity-50";

const secondary =
  "border border-slate-200 rounded-lg px-4 py-2 hover:bg-slate-50 disabled:opacity-50";

const danger =
  "border border-red-200 text-red-600 rounded-lg px-4 py-2 hover:bg-red-50 disabled:opacity-50";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;


function useRemote(name) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase.rpc(name);

    if (error) {
      setError(error.message);
    } else {
      setData(data);
    }

    setLoading(false);
  }, [name]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}


function ProductHistory({ productId }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    supabase.rpc("kinbo_owner_product_orders", {
      p_product: productId,
    }).then(({ data, error }) => {
      if (!alive) return;

      if (error) setError(error.message);
      else setOrders(data || []);
    });

    return () => {
      alive = false;
    };
  }, [productId]);

  if (error) {
    return <p className="text-red-600 text-sm">{error}</p>;
  }

  if (!orders) {
    return <p className="text-sm">Loading order history...</p>;
  }

  return (
    <div className="bg-slate-50 rounded-xl p-4 space-y-3">

      <h3 className="font-semibold">
        Product order history
      </h3>

      {orders.length === 0 && (
        <p className="text-sm text-slate-500">
          This product has not been ordered yet.
        </p>
      )}

      {orders.map((order) => (
        <div key={order.id} className="border-b pb-3 text-sm">

          <div className="flex justify-between gap-2">
            <b>#{order.order_id.slice(0, 8)}</b>
            <span>{new Date(order.created_at).toLocaleDateString()}</span>
          </div>

          <p>{order.customer_name || "Customer"}</p>

          <div className="flex justify-between">
            <span>Quantity: {order.qty}</span>
            <b>{money(order.qty * order.price)}</b>
          </div>

          <p className="text-slate-500">{order.status}</p>

        </div>
      ))}

    </div>
  );
}


function ProductRow({ product, refresh }) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    setBusy(true);
    setError("");

    const { error } = await supabase.rpc(
      "kinbo_owner_product_visibility",
      {
        p_product: product.id,
        p_active: !product.active,
      }
    );

    if (error) {
      setError(error.message);
    } else {
      await refresh();
    }

    setBusy(false);
  };

  return (
    <div className={`${box} space-y-3`}>

      <div className="flex flex-wrap items-center gap-4">

        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-16 h-16 rounded-lg object-contain bg-slate-50"
          />
        ) : (
          <div className="w-16 h-16 bg-slate-100 rounded-lg" />
        )}

        <div className="flex-1 min-w-[150px]">

          <div className="font-semibold">
            {product.name}
          </div>

          <div className="text-sm text-slate-500">
            {product.shop_name}
          </div>

          <div className="text-sm mt-1">
            {money(product.price)} · Stock: {product.stock}
          </div>

          <div className="text-xs text-slate-500 mt-1">
            Delivered: {product.delivered_qty} units ·{" "}
            {money(product.delivered_value)}
          </div>

        </div>

        <span className={`text-xs rounded-full px-3 py-1 ${
          product.active
            ? "bg-teal-50 text-teal-700"
            : "bg-slate-100 text-slate-600"
        }`}>
          {product.active ? "Published" : "Hidden"}
        </span>

        <button
          className={secondary}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Close history" : "Order history"}
        </button>

        <button
          className={secondary}
          disabled={busy}
          onClick={toggle}
        >
          {product.active ? "Hide" : "Publish"}
        </button>

      </div>

      {error && (
        <p className="text-red-600 text-sm">{error}</p>
      )}

      {expanded && (
        <ProductHistory productId={product.id} />
      )}

    </div>
  );
}


export function OwnerProducts() {
  const { data, error, loading, reload } =
    useRemote("kinbo_owner_catalogue");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [seller, setSeller] = useState("all");

  const products = data?.products || [];
  const shops = data?.shops || [];

  const filtered = products.filter((product) => {
    const text =
      `${product.name} ${product.shop_name}`.toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (seller === "all" || product.seller_id === seller) &&
      (
        status === "all" ||
        (status === "active" && product.active) ||
        (status === "hidden" && !product.active)
      )
    );
  });

  if (loading && !data) return <p>Loading products...</p>;

  return (
    <div className="space-y-3">

      <div className={`${box} flex flex-wrap items-center gap-3`}>

        <input
          className={`${input} flex-1 min-w-[160px]`}
          placeholder="Search products or shop"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className={input}
          value={seller}
          onChange={(e) => setSeller(e.target.value)}
        >
          <option value="all">All shops</option>

          {shops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.shop_name || shop.full_name}
            </option>
          ))}
        </select>

        <select
          className={input}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All products</option>
          <option value="active">Published</option>
          <option value="hidden">Hidden</option>
        </select>

        <button className={secondary} onClick={reload}>
          Refresh
        </button>

      </div>

      {error && <p className="text-red-600">{error}</p>}

      {!error && (
        <p className="text-sm text-slate-500">
          {filtered.length} products
        </p>
      )}

      {!error && filtered.length === 0 && (
        <p>No matching products.</p>
      )}

      {filtered.map((product) => (
        <ProductRow
          key={product.id}
          product={product}
          refresh={reload}
        />
      ))}

    </div>
  );
}


export function OwnerShops() {
  const { data, error, loading, reload } =
    useRemote("kinbo_owner_catalogue");

  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState("");

  const shops = data?.shops || [];
  const products = data?.products || [];

  const filtered = shops.filter((shop) =>
    `${shop.shop_name || ""} ${shop.full_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const toggle = async (shop) => {
    if (shop.approved && !window.confirm("Suspend this shop?")) {
      return;
    }

    setBusy(shop.id);
    setMsg("");

    const { error } = await supabase.rpc(
      "kinbo_owner_shop_approval",
      {
        p_seller: shop.id,
        p_approved: !shop.approved,
      }
    );

    if (error) setMsg(error.message);
    else await reload();

    setBusy(null);
  };

  if (loading && !data) return <p>Loading shops...</p>;

  return (
    <div className="space-y-4">

      <input
        className={`${input} w-full`}
        placeholder="Search shops or sellers"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {(error || msg) && (
        <p className="text-red-600">{error || msg}</p>
      )}

      {filtered.map((shop) => {

        const shopProducts = products.filter(
          (product) => product.seller_id === shop.id
        );

        return (
          <section key={shop.id} className={`${box} space-y-4`}>

            <div className="flex flex-wrap justify-between items-center gap-3">

              <div>

                <h2 className="text-lg font-bold">
                  {shop.shop_name || "Unnamed shop"}
                </h2>

                <p className="text-sm text-slate-500">
                  {shop.full_name}
                </p>

              </div>

              <span className={`rounded-full px-3 py-1 text-xs ${
                shop.approved
                  ? "bg-teal-100 text-teal-800"
                  : "bg-amber-100 text-amber-800"
              }`}>
                {shop.approved ? "Approved" : "Not approved"}
              </span>

            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

              {[
                ["Total products", shop.product_count],
                ["Published", shop.active_count],
                [
                  "Hidden",
                  Number(shop.product_count) - Number(shop.active_count),
                ],
                ["Delivered item value", money(shop.delivered_value)],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="bg-slate-50 rounded-lg p-3"
                >
                  <p className="text-xs text-slate-500">
                    {label}
                  </p>

                  <p className="font-bold text-lg text-teal-700">
                    {value}
                  </p>
                </div>

              ))}

            </div>

            <div className="flex flex-wrap gap-2">

              <button
                className={primary}
                onClick={() =>
                  setExpanded(expanded === shop.id ? null : shop.id)
                }
              >
                {expanded === shop.id
                  ? "Close products"
                  : "View shop products"}
              </button>

              <button
                className={secondary}
                disabled={busy === shop.id}
                onClick={() => toggle(shop)}
              >
                {shop.approved ? "Suspend shop" : "Approve shop"}
              </button>

            </div>

            {expanded === shop.id && (
              <div className="space-y-3 border-t pt-4">

                <h3 className="font-semibold">
                  Products from {shop.shop_name || "this shop"}
                </h3>

                {shopProducts.length === 0 && (
                  <p className="text-sm text-slate-500">
                    This seller has no products.
                  </p>
                )}

                {shopProducts.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    refresh={reload}
                  />
                ))}

              </div>
            )}

          </section>
        );
      })}

      {!error && filtered.length === 0 && (
        <p>No matching shops.</p>
      )}

    </div>
  );
}


export function OwnerCustomers() {
  const { data, error, loading, reload } =
    useRemote("kinbo_owner_customers");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState("");

  const customers = data || [];

  const filtered = customers.filter((customer) => (
    `${customer.full_name || ""} ${customer.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()) &&
    (
      status === "all" ||
      (status === "active" && !customer.blacklisted) ||
      (status === "blacklisted" && customer.blacklisted)
    )
  ));

  const toggle = async (customer) => {
    let reason = null;

    if (customer.blacklisted) {

      if (!window.confirm("Restore this customer's purchasing access?")) {
        return;
      }

    } else {

      reason = window.prompt(
        "Reason for blacklisting this customer (optional):",
        ""
      );

      if (reason === null) return;

      if (!window.confirm(
        "Blacklist this customer? They will be unable to purchase products or use family carts."
      )) {
        return;
      }

    }

    setBusy(customer.id);
    setMsg("");

    const { error } = await supabase.rpc(
      "kinbo_owner_block_customer",
      {
        p_customer: customer.id,
        p_block: !customer.blacklisted,
        p_reason: reason,
      }
    );

    if (error) {
      setMsg(error.message);
    } else {
      await reload();
    }

    setBusy(null);
  };

  if (loading && !data) return <p>Loading customers...</p>;

  return (
    <div className="space-y-4">

      <div className={`${box} flex flex-wrap gap-3`}>

        <input
          className={`${input} flex-1 min-w-[160px]`}
          placeholder="Search customer name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className={input}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All customers</option>
          <option value="active">Active customers</option>
          <option value="blacklisted">Blacklisted</option>
        </select>

      </div>

      {(error || msg) && (
        <p className="text-red-600">{error || msg}</p>
      )}

      {filtered.map((customer) => (

        <section key={customer.id} className={`${box} space-y-4`}>

          <div className="flex flex-wrap justify-between items-center gap-3">

            <div>

              <div className="font-bold text-lg">
                {customer.full_name || "Unnamed customer"}
              </div>

              <p className="text-sm text-slate-500">
                {customer.email}
              </p>

            </div>

            <span className={`text-xs rounded-full px-3 py-1 ${
              customer.blacklisted
                ? "bg-red-100 text-red-700"
                : "bg-teal-100 text-teal-800"
            }`}>
              {customer.blacklisted ? "Blacklisted" : "Active"}
            </span>

          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

            {[
              ["Total orders", customer.total_orders],
              ["Delivered orders", customer.delivered_orders],
              ["Recorded payments", money(customer.paid_total)],
              ["Delivered order value", money(customer.delivered_value)],
            ].map(([label, value]) => (

              <div key={label} className="bg-slate-50 rounded-lg p-3">

                <p className="text-xs text-slate-500">
                  {label}
                </p>

                <p className="text-lg font-bold text-teal-700">
                  {value}
                </p>

              </div>

            ))}

          </div>

          {Number(customer.demo_total) > 0 && (
            <p className="text-sm text-slate-500">
              Demo payments: {money(customer.demo_total)}
            </p>
          )}

          {customer.blacklisted && customer.reason && (
            <p className="text-sm text-red-700">
              Reason: {customer.reason}
            </p>
          )}

          <button
            className={customer.blacklisted ? primary : danger}
            disabled={busy === customer.id}
            onClick={() => toggle(customer)}
          >
            {customer.blacklisted
              ? "Unblacklist customer"
              : "Blacklist customer"}
          </button>

        </section>

      ))}

      {!error && filtered.length === 0 && (
        <p>No matching customers.</p>
      )}

    </div>
  );
}