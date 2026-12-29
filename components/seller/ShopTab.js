"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { box, inp, btn } from "./helpers";

export default function ShopTab({ user, profile }) {
  const [f, setF] = useState({
    name: profile.shop_name || "", desc: profile.shop_description || "",
    logo: profile.logo_url || "", banner: profile.banner_url || "",
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const upload = async (file, kind) => {
    setBusy(true); setMsg("");
    const path = `${user.id}/shop-${kind}-${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file);
    if (error) setMsg(error.message);
    else setF((x) => ({ ...x, [kind]: supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl }));
    setBusy(false);
  };
  const save = async () => {
    const { error } = await supabase.rpc("update_shop_profile", {
      p_name: f.name, p_desc: f.desc, p_logo: f.logo || null, p_banner: f.banner || null,
    });
    setMsg(error ? error.message : "Shop profile saved.");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className={`${box} ${profile.approved ? "border-l-4 border-green-700" : "border-l-4 border-orange-700"}`}>
        <b>Approval status: {profile.approved ? "Approved" : "Pending"}</b>
        <p className="text-sm text-gray-700 mt-1">
          {profile.approved
            ? "Your shop is live. Customers can find your products."
            : "The Kinbo owner is reviewing your shop. You can edit this profile now, and add products once approved."}
        </p>
        {profile.approved && <Link href={`/shop/${user.id}`} className="underline text-orange-700 text-sm">View my public shop page</Link>}
      </div>
      <div className={`${box} space-y-3`}>
        <label className="block text-sm">Shop name
          <input className={`${inp} w-full mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="block text-sm">Shop description
          <textarea className={`${inp} w-full mt-1`} rows={4} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></label>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2 text-sm">
            <b>Logo</b>
            {f.logo ? <img src={f.logo} alt="" className="w-24 h-24 rounded-full object-cover" /> : <div className="w-24 h-24 rounded-full bg-gray-100" />}
            <input type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(e) => e.target.files[0] && upload(e.target.files[0], "logo")} />
          </div>
          <div className="space-y-2 text-sm">
            <b>Banner</b>
            {f.banner ? <img src={f.banner} alt="" className="w-full h-24 rounded object-cover" /> : <div className="w-full h-24 rounded bg-gray-100" />}
            <input type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(e) => e.target.files[0] && upload(e.target.files[0], "banner")} />
          </div>
        </div>
        {msg && <p className="text-sm text-green-800">{msg}</p>}
        <button disabled={busy} onClick={save} className={btn}>Save shop profile</button>
      </div>
    </div>
  );
}