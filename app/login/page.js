"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg(error.message);
    router.push("/");
  };

  return (
    <form onSubmit={submit} className="max-w-md mx-auto bg-white border rounded-xl p-6 space-y-3">
      <h1 className="text-2xl font-bold">Login</h1>
      <input className="border rounded p-2 w-full" type="email" placeholder="Email" required
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="border rounded p-2 w-full" type="password" placeholder="Password" required
        value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      <button className="bg-orange-700 text-white rounded-lg py-2 w-full">Login</button>
    </form>
  );
}