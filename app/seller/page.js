"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

export default function Seller() {
  const { user, profile } = useApp();
  const [categories, setCategories] = useState([]);
  const [mine, setMine] = useState([]);
  const [f, setF] = useState({ name: "", description: "", price: "", stock: "", category_id: "" });
  const [files, setFiles] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    if (!user) return;
    supabase.from("products").select("*").eq("seller_id", user.id)
      .order("created_at", { ascending: false }).then(({ data }) => setMine(data || []));
  };

  useEffect(() => {
    supabase.from("categories").select("*").order("id").then(({ data }) => setCategories(data || []));
  }, []);
  useEffect(load, [user]);

  if (!user) return <p>Please <Link href="/login" className="underline">login</Link>.</p>;
  if (!profile) return <p>Loading…</p>;
  if (!["seller", "owner"].includes(profile.role)) return <p>Only shop owners can use this page.</p>;
  if (!profile.approved)
    return (
      <div className="max-w-xl bg-white border rounded-xl p-6">
        <h1 className="text-2xl font-bold">Waiting for approval</h1>
        <p className="mt-2 text-gray-700">Your shop is under review by the Kinbo owner. You can add products once it is approved.</p>
      </div>
    );

  const tops = categories.filter((c) => !c.parent_id);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    const urls = [];
    for (const file of files) {
      const path = `${user.id}/${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file);
      if (upErr) { setBusy(false); return setMsg(upErr.message); }
      urls.push(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }
    const { data: prod, error } = await supabase.from("products").insert({
      seller_id: user.id, name: f.name, description: f.description,
      price: Number(f.price), stock: Number(f.stock),
      category_id: f.category_id ? Number(f.category_id) : null,
      image_url: urls[0] ?? null,
    }).select().single();
    if (error) { setBusy(false); return setMsg(error.message); }
    if (urls.length)
      await supabase.from("product_images").insert(urls.map((url, i) => ({ product_id: prod.id, url, position: i })));
    setBusy(false);
    setF({ name: "", description: "", price: "", stock: "", category_id: "" });
    setFiles([]);
    e.target.reset();
    setMsg("Product published.");
    load();
  };

  const update = async (id, changes) => {
    const { error } = await supabase.from("products").update(changes).eq("id", id);
    setMsg(error ? error.message : "Saved.");
    load();
  };

  const remove = async (id) => {
    await supabase.from("products").delete().eq("id", id);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <h1 className="text-2xl font-bold">Seller panel</h1>
        <Link href="/seller/orders" className="underline text-teal-800">Orders for my products</Link>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={submit} className="bg-white border rounded-xl p-6 space-y-3">
          <h2 className="text-xl font-bold">Add product</h2>
          <input className="border rounded p-2 w-full" placeholder="Product name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <select className="border rounded p-2 w-full" required value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
            <option value="">Select category</option>
            {tops.map((t) => (
              <optgroup key={t.id} label={t.name}>
                <option value={t.id}>{t.name} (general)</option>
                {categories.filter((c) => c.parent_id === t.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="flex gap-2">
            <input className="border rounded p-2 w-full" type="number" min="0" placeholder="Price (৳)" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
            <input className="border rounded p-2 w-full" type="number" min="0" placeholder="Stock" required value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} />
          </div>
          <textarea className="border rounded p-2 w-full" placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div>
            <input type="file" multiple accept="image/png,image/jpeg" onChange={(e) => setFiles(Array.from(e.target.files))} />
            <p className="text-sm text-gray-600 mt-1">You can select several photos. The first one is the main image.</p>
          </div>
          {msg && <p className="text-sm text-teal-800">{msg}</p>}
          <button disabled={busy} className="bg-orange-700 text-white rounded-lg py-2 w-full disabled:opacity-50">
            {busy ? "Uploading…" : "Publish"}
          </button>
        </form>
        <div className="space-y-3">
          <h2 className="text-xl font-bold">My products ({mine.length})</h2>
          <p className="text-sm text-gray-600">Edit price or stock, then click outside the box to save.</p>
          {mine.map((p) => (
            <div key={p.id} className="bg-white border rounded-xl p-3 flex flex-wrap items-center gap-3">
              {p.image_url ? <img src={p.image_url} alt="" className="w-14 h-14 object-cover rounded" /> : <div className="w-14 h-14 bg-teal-50 rounded" />}
              <div className="flex-1 min-w-[120px]"><b>{p.name}</b></div>
              <label className="text-sm">৳
                <input type="number" min="0" className="border rounded p-1 w-20 ml-1" defaultValue={p.price}
                  onBlur={(e) => Number(e.target.value) !== Number(p.price) && update(p.id, { price: Number(e.target.value) })} />
              </label>
              <label className="text-sm">Stock
                <input type="number" min="0" className="border rounded p-1 w-16 ml-1" defaultValue={p.stock}
                  onBlur={(e) => Number(e.target.value) !== Number(p.stock) && update(p.id, { stock: Number(e.target.value) })} />
              </label>
              <button className="text-red-700 text-sm" onClick={() => remove(p.id)}>Delete</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}