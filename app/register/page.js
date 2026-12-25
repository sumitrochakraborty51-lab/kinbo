"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const router = useRouter();
  const [f, setF] = useState({ full_name: "", email: "", password: "", role: "customer", shop_name: "" });
  const [msg, setMsg] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: { data: { full_name: f.full_name, role: f.role, shop_name: f.shop_name } },
    });
    if (error)
      return setMsg(
        error.message.toLowerCase().includes("already")
          ? "This email is already registered. Use a different email, or login."
          : error.message
      );
    router.push(f.role === "seller" ? "/seller" : "/");
  };

  return (
    <form onSubmit={submit} className="max-w-md mx-auto bg-white border rounded-xl p-6 space-y-3">
      <h1 className="text-2xl font-bold">Create account</h1>
      <select className="border rounded p-2 w-full" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
        <option value="customer">Customer (buy products)</option>
        <option value="seller">Shop owner (sell products)</option>
      </select>
      {f.role === "seller" && (
        <>
          <input className="border rounded p-2 w-full" placeholder="Shop name" required
            value={f.shop_name} onChange={(e) => setF({ ...f, shop_name: e.target.value })} />
          <p className="text-sm text-gray-600">New shops are reviewed by the Kinbo owner before they can add products.</p>
        </>
      )}
      <input className="border rounded p-2 w-full" placeholder="Full name" required
        value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
      <input className="border rounded p-2 w-full" type="email" placeholder="Email" required
        value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <input className="border rounded p-2 w-full" type="password" placeholder="Password (min 6)" required minLength={6}
        value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      <button className="bg-orange-700 text-white rounded-lg py-2 w-full">Register</button>
    </form>
  );
}