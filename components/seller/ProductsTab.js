"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { LOW, money, box, inp, btn, btn2 } from "./helpers";

const EMPTY = { name: "", description: "", price: "", old_price: "", stock: "", category_id: "" };

function CategorySelect({ categories, value, onChange }) {
  const tops = categories.filter((c) => !c.parent_id);
  return (
    <select className={`${inp} w-full`} required value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select category</option>
      {tops.map((t) => (
        <optgroup key={t.id} label={t.name}>
          <option value={t.id}>{t.name} (general)</option>
          {categories.filter((c) => c.parent_id === t.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function ImageManager({ product, userId, onChange }) {
  const [imgs, setImgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const fetchImgs = async () => {
    const { data } = await supabase.from("product_images").select("*").eq("product_id", product.id).order("position");
    return data || [];
  };
  const load = async () => {
    let list = await fetchImgs();
    if (list.length === 0 && product.image_url) {
      await supabase.from("product_images").insert({ product_id: product.id, url: product.image_url, position: 0 });
      list = await fetchImgs();
    }
    setImgs(list);
  };
  useEffect(() => { load(); }, [product.id]);

  const sync = async () => {
    const list = await fetchImgs();
    await supabase.from("products").update({ image_url: list[0]?.url ?? null }).eq("id", product.id);
    setImgs(list);
    onChange();
  };
  const upload = async (file) => {
    const path = `${userId}/${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file);
    if (error) { setMsg(error.message); return null; }
    return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  };
  const add = async (files) => {
    setBusy(true); setMsg("");
    let pos = imgs.length ? Math.max(...imgs.map((i) => i.position)) + 1 : 0;
    for (const f of files) {
      const url = await upload(f);
      if (url) await supabase.from("product_images").insert({ product_id: product.id, url, position: pos++ });
    }
    await sync(); setBusy(false);
  };
  const replace = async (img, file) => {
    setBusy(true); setMsg("");
    const url = await upload(file);
    if (url) await supabase.from("product_images").update({ url }).eq("id", img.id);
    await sync(); setBusy(false);
  };
  const remove = async (img) => {
    if (!window.confirm("Remove this image?")) return;
    await supabase.from("product_images").delete().eq("id", img.id);
    await sync();
  };
  const makeMain = async (img) => {
    const order = [img, ...imgs.filter((i) => i.id !== img.id)];
    for (let i = 0; i < order.length; i++) await supabase.from("product_images").update({ position: i }).eq("id", order[i].id);
    await sync();
  };

  return (
    <div className="space-y-2">
      <b className="text-sm">Images</b>
      <div className="flex flex-wrap gap-3">
        {imgs.map((img, i) => (
          <div key={img.id} className="w-28 space-y-1">
            <img src={img.url} alt="" className="w-28 h-28 object-cover rounded" />
            {i === 0 ? <div className="text-xs font-bold text-orange-700">Main image</div>
              : <button type="button" className="text-xs underline" onClick={() => makeMain(img)}>Make main</button>}
            <div className="flex gap-2 text-xs">
              <label className="underline cursor-pointer">Replace
                <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => e.target.files[0] && replace(img, e.target.files[0])} />
              </label>
              <button type="button" className="text-red-700 underline" onClick={() => remove(img)}>Remove</button>
            </div>
          </div>
        ))}
      </div>
      <label className="text-sm">Add images: <input type="file" multiple accept="image/png,image/jpeg" disabled={busy}
        onChange={(e) => e.target.files.length && add(Array.from(e.target.files))} /></label>
      {busy && <p className="text-sm text-gray-600">Working…</p>}
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </div>
  );
}

function EditForm({ p, categories, userId, onChange }) {
  const [e, setE] = useState({
    name: p.name, description: p.description || "", price: p.price,
    old_price: p.old_price ?? "", stock: p.stock, category_id: p.category_id ?? "",
  });
  const [msg, setMsg] = useState("");
  const save = async (ev) => {
    ev.preventDefault();
    const { error } = await supabase.from("products").update({
      name: e.name, description: e.description, price: Number(e.price),
      old_price: e.old_price === "" ? null : Number(e.old_price),
      stock: Number(e.stock), category_id: e.category_id ? Number(e.category_id) : null,
    }).eq("id", p.id);
    setMsg(error ? error.message : "Saved.");
    onChange();
  };
  const L = ({ t, children }) => <label className="block text-sm">{t}{children}</label>;
  return (
    <div className="border-t mt-3 pt-3 space-y-4">
      <form onSubmit={save} className="grid md:grid-cols-2 gap-3">
        <L t="Name"><input className={`${inp} w-full`} required value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} /></L>
        <L t="Category"><CategorySelect categories={categories} value={e.category_id} onChange={(v) => setE({ ...e, category_id: v })} /></L>
        <L t="Price (৳)"><input className={`${inp} w-full`} type="number" min="0" required value={e.price} onChange={(x) => setE({ ...e, price: x.target.value })} /></L>
        <L t="Original price (৳, optional)"><input className={`${inp} w-full`} type="number" min="0" value={e.old_price} onChange={(x) => setE({ ...e, old_price: x.target.value })} /></L>
        <L t="Stock"><input className={`${inp} w-full`} type="number" min="0" required value={e.stock} onChange={(x) => setE({ ...e, stock: x.target.value })} /></L>
        <div className="md:col-span-2"><L t="Description"><textarea className={`${inp} w-full`} value={e.description} onChange={(x) => setE({ ...e, description: x.target.value })} /></L></div>
        <div className="md:col-span-2 flex items-center gap-3"><button className={btn}>Save changes</button>{msg && <span className="text-sm text-green-800">{msg}</span>}</div>
      </form>
      <ImageManager product={p} userId={userId} onChange={onChange} />
    </div>
  );
}

function History({ p, items }) {
  const rows = items.filter((i) => i.product_id === p.id)
    .sort((a, b) => (b.orders?.created_at || "").localeCompare(a.orders?.created_at || ""));
  return (
    <div className="border-t mt-3 pt-3 text-sm space-y-1">
      <b>Order history for this product</b>
      {rows.length === 0 && <p className="text-gray-600">No orders yet.</p>}
      {rows.map((i) => (
        <div key={i.id} className="flex flex-wrap justify-between gap-2">
          <span>{i.orders?.created_at?.slice(0, 10)} · #{i.order_id.slice(0, 8)} · {i.orders?.customer_name || "Customer"}</span>
          <span>{i.qty} × {money(i.price)} · {i.status}</span>
        </div>
      ))}
    </div>
  );
}

export default function ProductsTab({ user, products, items, categories, reload }) {
  const [showAdd, setShowAdd] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [vis, setVis] = useState("");
  const [stk, setStk] = useState("");
  const [sort, setSort] = useState("new");
  const [editing, setEditing] = useState(null);
  const [history, setHistory] = useState(null);

  const list = useMemo(() => {
    let l = products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q.toLowerCase())) return false;
      if (cat && String(p.category_id) !== cat) return false;
      if (vis === "pub" && !p.active) return false;
      if (vis === "hid" && p.active) return false;
      if (stk === "low" && !(p.stock > 0 && p.stock < LOW)) return false;
      if (stk === "out" && p.stock !== 0) return false;
      return true;
    });
    if (sort === "name") l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "stock") l = [...l].sort((a, b) => a.stock - b.stock);
    return l;
  }, [products, q, cat, vis, stk, sort]);

  const publish = async (e) => {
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
      price: Number(f.price), old_price: f.old_price ? Number(f.old_price) : null,
      stock: Number(f.stock), category_id: f.category_id ? Number(f.category_id) : null,
      image_url: urls[0] ?? null,
    }).select().single();
    if (error) { setBusy(false); return setMsg(error.message); }
    if (urls.length)
      await supabase.from("product_images").insert(urls.map((url, i) => ({ product_id: prod.id, url, position: i })));
    setBusy(false); setF(EMPTY); setFiles([]); e.target.reset();
    setMsg("Product published.");
    reload();
  };

  const toggle = async (p) => { await supabase.from("products").update({ active: !p.active }).eq("id", p.id); reload(); };
  const del = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    setMsg(error ? error.message : `Deleted "${p.name}".`);
    reload();
  };

  return (
    <div className="space-y-4">
      <div className={box}>
        <button className={btn2} onClick={() => setShowAdd(!showAdd)}>{showAdd ? "Close" : "+ Add new product"}</button>
        {showAdd && (
          <form onSubmit={publish} className="mt-3 grid md:grid-cols-2 gap-3">
            <input className={inp} placeholder="Product name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <CategorySelect categories={categories} value={f.category_id} onChange={(v) => setF({ ...f, category_id: v })} />
            <input className={inp} type="number" min="0" placeholder="Price (৳)" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
            <input className={inp} type="number" min="0" placeholder="Original price ৳ (optional, shows a discount)" value={f.old_price} onChange={(e) => setF({ ...f, old_price: e.target.value })} />
            <input className={inp} type="number" min="0" placeholder="Stock" required value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} />
            <input type="file" multiple accept="image/png,image/jpeg" onChange={(e) => setFiles(Array.from(e.target.files))} />
            <textarea className={`${inp} md:col-span-2`} placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <button disabled={busy} className={btn}>{busy ? "Uploading…" : "Publish"}</button>
          </form>
        )}
        {msg && <p className="text-sm text-green-800 mt-2">{msg}</p>}
      </div>

      <div className={`${box} flex flex-wrap gap-2`}>
        <input className={`${inp} flex-1 min-w-[140px]`} placeholder="Search my products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inp} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? "— " : ""}{c.name}</option>)}
        </select>
        <select className={inp} value={vis} onChange={(e) => setVis(e.target.value)}>
          <option value="">All visibility</option><option value="pub">Published</option><option value="hid">Hidden</option>
        </select>
        <select className={inp} value={stk} onChange={(e) => setStk(e.target.value)}>
          <option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
        <select className={inp} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option><option value="name">Name A-Z</option>
          <option value="low">Price: low to high</option><option value="high">Price: high to low</option>
          <option value="stock">Stock: lowest first</option>
        </select>
      </div>

      <p className="text-sm text-gray-600">{list.length} of {products.length} products</p>
      {list.map((p) => (
        <div key={p.id} className={box}>
          <div className="flex flex-wrap items-center gap-3">
            {p.image_url ? <img src={p.image_url} alt="" className="w-14 h-14 object-cover rounded" /> : <div className="w-14 h-14 bg-gray-100 rounded" />}
            <div className="flex-1 min-w-[140px]">
              <b>{p.name}</b>
              {!p.active && <span className="ml-2 text-xs bg-gray-200 rounded px-2 py-0.5">Hidden</span>}
              <div className="text-sm text-gray-600">{money(p.price)} · stock {p.stock}</div>
            </div>
            <button className={btn2} onClick={() => { setEditing(editing === p.id ? null : p.id); setHistory(null); }}>Edit</button>
            <button className={btn2} onClick={() => { setHistory(history === p.id ? null : p.id); setEditing(null); }}>Orders</button>
            <button className={btn2} onClick={() => toggle(p)}>{p.active ? "Hide" : "Publish"}</button>
            <button className="text-red-700 text-sm" onClick={() => del(p)}>Delete</button>
          </div>
          {editing === p.id && <EditForm p={p} categories={categories} userId={user.id} onChange={reload} />}
          {history === p.id && <History p={p} items={items} />}
        </div>
      ))}
    </div>
  );
}