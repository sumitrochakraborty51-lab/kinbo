"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/lib/AppContext";

const box = "bg-white border border-slate-200 rounded-2xl p-5";

const input =
  "w-full border border-slate-200 rounded-lg p-3 outline-none focus:border-teal-600";

const primary =
  "bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-4 py-2 font-medium transition disabled:opacity-50";

const secondary =
  "border border-slate-200 rounded-lg px-4 py-2 hover:bg-slate-50 transition disabled:opacity-50";

const danger =
  "border border-red-200 text-red-600 rounded-lg px-3 py-2 hover:bg-red-50 transition disabled:opacity-50";

export default function FamilyPage() {
  const {
    user,
    profile,
    family,
    familyInfo,
    familyLoading,
    familyError,
    familyAction,
    refreshFamily,
    familyCart,
  } = useApp();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [email, setEmail] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const members = familyInfo.members || [];
  const incoming = familyInfo.incoming || [];
  const outgoing = familyInfo.outgoing || [];

  const isHead =
    Boolean(family) && family.head_id === user?.id;

  const cartCount = familyCart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  useEffect(() => {
    setNewAddress(family?.address || "");
  }, [family?.address, family?.id]);


  const perform = async (action, details, success) => {
    if (busy) return false;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await familyAction(action, details);

      setMessage(success);

      return true;
    } catch (err) {
      setError(err.message || "Something went wrong.");

      return false;
    } finally {
      setBusy(false);
    }
  };


  const createFamily = async (e) => {
    e.preventDefault();

    const ok = await perform(
      "create",
      { name, address },
      "Your family has been created."
    );

    if (ok) {
      setName("");
      setAddress("");
    }
  };


  const invite = async (e) => {
    e.preventDefault();

    const ok = await perform(
      "invite",
      { email },
      "Invitation saved. Your friend can accept it in Kinbo."
    );

    if (ok) setEmail("");
  };


  const removeMember = (member) => {
    if (
      !window.confirm(
        `Remove ${member.full_name} from this family?`
      )
    ) {
      return;
    }

    perform(
      "remove_member",
      { user_id: member.user_id },
      "Member removed."
    );
  };


  const transferHead = (member) => {
    if (
      !window.confirm(
        `Make ${member.full_name} the new family head?`
      )
    ) {
      return;
    }

    perform(
      "transfer_head",
      { user_id: member.user_id },
      "Family leadership transferred."
    );
  };


  const leaveFamily = () => {
    const warning = isHead && members.length === 1
      ? "Delete this family and its shared cart?"
      : "Are you sure you want to leave this family?";

    if (!window.confirm(warning)) return;

    perform("leave", {}, "You have left the family.");
  };


  if (!user) {
    return (
      <div className={`${box} max-w-lg mx-auto text-center`}>
        <h1 className="text-2xl font-bold">
          My family
        </h1>

        <p className="text-slate-500 my-4">
          Log in to create or join a family.
        </p>

        <Link href="/login" className={primary}>
          Login
        </Link>
      </div>
    );
  }


  if (profile?.role !== "customer") {
    return (
      <div className={`${box} max-w-lg mx-auto text-center`}>
        <h1 className="text-xl font-bold">
          Customer access only
        </h1>

        <p className="text-slate-500 mt-3">
          Family Cart is available to customer accounts.
        </p>
      </div>
    );
  }


  if (familyLoading && !family) {
    return (
      <p className="text-center py-12 text-teal-700">
        Loading family...
      </p>
    );
  }


  return (
    <div className="max-w-4xl mx-auto space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h1 className="text-2xl font-bold">
            My family
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Shop together with the people you invite.
          </p>
        </div>

        <button
          className={secondary}
          onClick={() => refreshFamily()}
          disabled={busy}
        >
          Refresh
        </button>

      </div>


      {(error || familyError) && (
        <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-4 text-sm">
          {error || familyError}
        </div>
      )}

      {message && (
        <div className="bg-teal-50 text-teal-800 border border-teal-200 rounded-xl p-4 text-sm">
          {message}
        </div>
      )}


      {incoming.length > 0 && (
        <section className={`${box} space-y-4`}>

          <h2 className="text-lg font-bold">
            Family invitations ({incoming.length})
          </h2>

          {incoming.map((invitation) => (
            <div
              key={invitation.id}
              className="flex flex-wrap items-center gap-3 border-t pt-4"
            >

              <div className="flex-1">
                <div className="font-semibold">
                  {invitation.family_name}
                </div>

                <div className="text-sm text-slate-500">
                  Invited by {invitation.invited_by_name}
                </div>
              </div>

              <button
                className={primary}
                disabled={busy || Boolean(family)}
                onClick={() =>
                  perform(
                    "accept",
                    { invite_id: invitation.id },
                    "Family invitation accepted."
                  )
                }
              >
                Accept
              </button>

              <button
                className={secondary}
                disabled={busy}
                onClick={() =>
                  perform(
                    "decline",
                    { invite_id: invitation.id },
                    "Invitation declined."
                  )
                }
              >
                Decline
              </button>

            </div>
          ))}

          {family && (
            <p className="text-sm text-slate-500">
              You must leave your current family before
              joining another one.
            </p>
          )}

        </section>
      )}


      {!family ? (

        <section className={`${box} max-w-xl mx-auto space-y-4`}>

          <h2 className="text-xl font-bold">
            Create a family
          </h2>

          <p className="text-sm text-slate-500">
            Create a shared cart for your friends or
            household. You will become the first family head.
          </p>

          <form onSubmit={createFamily} className="space-y-4">

            <label className="block text-sm font-medium">
              Family name

              <input
                className={`${input} mt-2`}
                placeholder="Enter family name"
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="block text-sm font-medium">
              Home address

              <textarea
                className={`${input} mt-2`}
                placeholder="Enter the complete delivery address"
                value={address}
                maxLength={500}
                rows={3}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </label>

            <button
              className={`${primary} w-full py-3`}
              disabled={busy}
            >
              {busy ? "Creating..." : "Create family"}
            </button>

          </form>

        </section>

      ) : (

        <>

          <section className="bg-teal-800 text-white rounded-2xl p-6">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <div className="text-sm text-teal-200">
                  Your family
                </div>

                <h2 className="text-3xl font-bold mt-1">
                  {family.name}
                </h2>

                <p className="mt-2 text-teal-100 text-sm">
                  {members.length} members ·{" "}
                  {isHead ? "Family head" : "Member"}
                </p>

              </div>

              <Link
                href="/cart?type=family"
                className="bg-white text-teal-800 rounded-xl px-4 py-3 font-semibold"
              >
                Family cart ({cartCount})
              </Link>

            </div>

          </section>


          <section className={`${box} space-y-4`}>

            <h2 className="text-lg font-bold">
              Family delivery address
            </h2>

            {isHead ? (

              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();

                  perform(
                    "update_address",
                    { address: newAddress },
                    "Family address updated."
                  );
                }}
              >

                <textarea
                  className={input}
                  rows={3}
                  maxLength={500}
                  value={newAddress}
                  required
                  onChange={(e) => setNewAddress(e.target.value)}
                />

                <button
                  className={primary}
                  disabled={
                    busy ||
                    newAddress.trim() === family.address
                  }
                >
                  Save address
                </button>

              </form>

            ) : (

              <p className="text-slate-700 whitespace-pre-wrap">
                {family.address}
              </p>

            )}

          </section>


          <section className={`${box} space-y-4`}>

            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">
                Members
              </h2>

              <span className="bg-teal-50 text-teal-700 rounded-full px-3 py-1 text-sm">
                {members.length}
              </span>
            </div>

            {members.map((member) => (

              <div
                key={member.user_id}
                className="flex flex-wrap items-center gap-3 border-t pt-4"
              >

                <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center text-teal-800 font-bold">
                  {member.full_name?.trim()?.charAt(0)?.toUpperCase() || "M"}
                </div>

                <div className="flex-1 min-w-[120px]">

                  <div className="font-semibold">
                    {member.full_name}
                    {member.user_id === user.id && " (You)"}
                  </div>

                  <div className="text-xs text-slate-500">
                    {member.is_head ? "Family head" : "Member"}
                  </div>

                </div>

                {member.is_head && (
                  <span className="text-xs bg-amber-100 text-amber-800 rounded-full px-3 py-1">
                    Head
                  </span>
                )}

                {isHead && member.user_id !== user.id && (
                  <>
                    <button
                      className={secondary}
                      disabled={busy}
                      onClick={() => transferHead(member)}
                    >
                      Make head
                    </button>

                    <button
                      className={danger}
                      disabled={busy}
                      onClick={() => removeMember(member)}
                    >
                      Remove
                    </button>
                  </>
                )}

              </div>

            ))}

          </section>


          <section className={`${box} space-y-4`}>

            <h2 className="text-lg font-bold">
              Invite a member
            </h2>

            <p className="text-sm text-slate-500">
              Enter the email address your friend uses
              for their Kinbo customer account.
            </p>

            <form
              onSubmit={invite}
              className="flex flex-col sm:flex-row gap-3"
            >

              <input
                type="email"
                className={input}
                placeholder="Friend's email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <button
                className={`${primary} whitespace-nowrap`}
                disabled={busy}
              >
                Send invitation
              </button>

            </form>

          </section>


          {outgoing.length > 0 && (

            <section className={`${box} space-y-4`}>

              <h2 className="text-lg font-bold">
                Pending invitations
              </h2>

              {outgoing.map((invitation) => (

                <div
                  key={invitation.id}
                  className="flex items-center gap-3 border-t pt-4"
                >

                  <div className="flex-1">
                    <p className="font-semibold">
                      {invitation.full_name}
                    </p>

                    <p className="text-xs text-amber-700">
                      Awaiting acceptance
                    </p>
                  </div>

                  {(isHead ||
                    invitation.invited_by === user.id) && (

                    <button
                      className={danger}
                      disabled={busy}
                      onClick={() =>
                        perform(
                          "cancel_invite",
                          { invite_id: invitation.id },
                          "Invitation cancelled."
                        )
                      }
                    >
                      Cancel
                    </button>

                  )}

                </div>

              ))}

            </section>

          )}


          <section className={`${box} space-y-3`}>

            <h2 className="font-bold">
              Leave family
            </h2>

            {isHead && members.length > 1 ? (

              <p className="text-sm text-slate-500">
                Transfer leadership to another member
                before leaving.
              </p>

            ) : (

              <button
                className={danger}
                disabled={busy}
                onClick={leaveFamily}
              >
                {isHead ? "Delete family" : "Leave family"}
              </button>

            )}

          </section>

        </>

      )}

    </div>
  );
}