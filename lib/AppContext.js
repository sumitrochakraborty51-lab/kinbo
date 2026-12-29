"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";

import { supabase } from "./supabase";

const Ctx = createContext(null);

export const useApp = () => useContext(Ctx);

const EMPTY_CART = {
  items: [],
  snapshot: [],
  total: 0,
  family_id: null,
  address: null,
};

const EMPTY_FAMILY = {
  family: null,
  members: [],
  incoming: [],
  outgoing: [],
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [sessionReady, setSessionReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [profileFailure, setProfileFailure] = useState(null);
  const [authAttempt, setAuthAttempt] = useState(0);

  const [wishlistRecord, setWishlistRecord] = useState(null);

  const [carts, setCarts] = useState({
    personal: null,
    family: null,
  });

  const [familyRecord, setFamilyRecord] = useState(null);
  const [busy, setBusy] = useState({});

  const activeUser = useRef(null);

  const sequence = useRef({
    personal: 0,
    family: 0,
    familyInfo: 0,
  });

  const changing = useRef(new Set());

  const userId = user?.id || null;
  const currentProfile = profile?.id === userId ? profile : null;
  const isCustomer = currentProfile?.role === "customer";
  const canShop = isCustomer;

  const profileError =
    authError ||
    (profileFailure?.userId === userId ? profileFailure.message : "");

  const authReady =
    sessionReady && (!userId || !!currentProfile || !!profileError);

  const authStage = !sessionReady ? "session" :
    !authReady ? "profile" : "ready";

  const retryAuth = useCallback(() => {
    activeUser.current = null;
    setUser(null);
    setProfile(null);
    setSessionReady(false);
    setAuthError("");
    setProfileFailure(null);
    setAuthAttempt(n => n + 1);
  }, []);

  // Authentication
  useEffect(() => {
    let alive = true;
    let resolved = false;
    let revision = 0;
    let eventTimer;
    let fallback;
    let subscription;

    const finish = (session, message = "") => {
      if (!alive) return;

      resolved = true;
      clearTimeout(deadline);
      clearTimeout(fallback);

      const nextUser = session?.user || null;
      activeUser.current = nextUser?.id || null;
      setUser(nextUser);
      setAuthError(message);
      setSessionReady(true);
    };

    const deadline = setTimeout(() => {
      if (!alive || resolved) return;
      setAuthError("The login session is not responding.");
      setSessionReady(true);
    }, 12000);

    try {
      const { data } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          const ticket = ++revision;
          clearTimeout(eventTimer);

          eventTimer = setTimeout(() => {
            if (alive && ticket === revision) finish(session);
          }, 0);
        }
      );

      subscription = data.subscription;
    } catch (error) {
      finish(null, error.message || "Could not initialize login.");
    }

    // Fallback if the initial auth event never arrives.
    fallback = setTimeout(async () => {
      if (!alive || resolved) return;
      const ticket = revision;

      try {
        const { data, error } = await supabase.auth.getSession();

        if (!alive || resolved || revision !== ticket) return;

        if (error && error.name !== "AuthSessionMissingError") {
          finish(null, error.message || "Could not restore login.");
        } else {
          finish(data?.session || null);
        }
      } catch (error) {
        if (alive && !resolved && revision === ticket) {
          finish(null, error.message || "Could not restore login.");
        }
      }
    }, 1500);

    return () => {
      alive = false;
      clearTimeout(deadline);
      clearTimeout(fallback);
      clearTimeout(eventTimer);
      subscription?.unsubscribe();
    };
  }, [authAttempt]);

  // Load the authenticated user's database profile.
  useEffect(() => {
    setProfile(null);
    setProfileFailure(null);

    if (!sessionReady || !userId) return;

    let alive = true;
    let finished = false;
    const controller = new AbortController();

    const fail = message => {
      if (!alive || finished) return;
      finished = true;
      clearTimeout(timer);
      setProfileFailure({ userId, message });
    };

    const timer = setTimeout(() => {
      fail("Your account profile is not responding.");
      controller.abort();
    }, 12000);

    supabase.from("profiles").select("*").eq("id", userId)
      .abortSignal(controller.signal)
      .single()
      .then(({ data, error }) => {
        if (!alive || finished) return;

        if (error || !data) {
          fail(error?.message || "Account profile not found.");
          return;
        }

        finished = true;
        clearTimeout(timer);
        setProfile(data);
      })
      .catch(error => fail(error.message || "Could not load profile."));

    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [userId, sessionReady, authAttempt]);

  // Only customers need wishlist data.
  useEffect(() => {
    setWishlistRecord(null);
    if (!isCustomer || !userId) return;

    let alive = true;

    supabase.from("wishlist").select("product_id")
      .eq("user_id", userId)
      .then(({ data, error }) => {
        if (!alive || error || activeUser.current !== userId) return;

        setWishlistRecord({
          userId,
          items: (data || []).map(row => row.product_id),
        });
      })
      .catch(() => {});

    return () => { alive = false; };
  }, [userId, isCustomer, authAttempt]);

  const wishlist =
    wishlistRecord?.userId === userId
      ? wishlistRecord.items
      : [];


  const toggleWishlist = async (productId) => {
    if (!userId || !canShop) return false;

    const saved = wishlist.includes(productId);

    const result = saved
      ? await supabase
          .from("wishlist")
          .delete()
          .eq("user_id", userId)
          .eq("product_id", productId)
      : await supabase
          .from("wishlist")
          .insert({
            user_id: userId,
            product_id: productId,
          });

    if (result.error) {
      alert(result.error.message);
      return false;
    }

    if (activeUser.current !== userId) return false;

    setWishlistRecord((previous) => {
      const items =
        previous?.userId === userId ? previous.items : [];

      return {
        userId,
        items: saved
          ? items.filter((id) => id !== productId)
          : [...new Set([...items, productId])],
      };
    });

    return true;
  };


  // Load a personal or family cart from Supabase

  const readCart = useCallback(
    async (type, silent = false) => {
      if (!userId || !canShop) return null;
      if (type === "family" && !isCustomer) return null;

      const ticket = ++sequence.current[type];

      if (!silent) {
        setCarts((previous) => ({
          ...previous,
          [type]: {
            userId,
            data:
              previous[type]?.userId === userId
                ? previous[type].data
                : EMPTY_CART,
            loading: true,
            error: "",
          },
        }));
      }

      try {
        const { data, error } = await supabase.rpc(
          "kinbo_cart_state",
          {
            p_cart: type,
          }
        );

        if (error) throw error;

        if (
          activeUser.current === userId &&
          sequence.current[type] === ticket
        ) {
          setCarts((previous) => ({
            ...previous,
            [type]: {
              userId,
              data: data || EMPTY_CART,
              loading: false,
              error: "",
            },
          }));
        }

        return data;
      } catch (error) {
        if (
          activeUser.current === userId &&
          sequence.current[type] === ticket
        ) {
          setCarts((previous) => ({
            ...previous,
            [type]: {
              userId,
              data: EMPTY_CART,
              loading: false,
              error: error.message || "Could not load cart.",
            },
          }));
        }

        return null;
      }
    },
    [userId, canShop, isCustomer]
  );


  const refreshPersonalCart = useCallback(
    (silent = false) => readCart("personal", silent),
    [readCart]
  );


  const refreshFamilyCart = useCallback(
    (silent = false) => readCart("family", silent),
    [readCart]
  );


  // Load family, membership and invitations

  const refreshFamily = useCallback(
    async (silent = false) => {
      if (!userId || !isCustomer) return null;

      const ticket = ++sequence.current.familyInfo;

      if (!silent) {
        setFamilyRecord((previous) => ({
          userId,
          data:
            previous?.userId === userId
              ? previous.data
              : EMPTY_FAMILY,
          loading: true,
          error: "",
        }));
      }

      try {
        const { data, error } = await supabase.rpc(
          "kinbo_family_state"
        );

        if (error) throw error;

        if (
          activeUser.current !== userId ||
          sequence.current.familyInfo !== ticket
        ) {
          return null;
        }

        setFamilyRecord({
          userId,
          data: data || EMPTY_FAMILY,
          loading: false,
          error: "",
        });

        if (data?.family) {
          await readCart("family", true);
        } else {
          sequence.current.family++;

          setCarts((previous) => ({
            ...previous,
            family: {
              userId,
              data: EMPTY_CART,
              loading: false,
              error: "",
            },
          }));
        }

        return data;
      } catch (error) {
        if (
          activeUser.current === userId &&
          sequence.current.familyInfo === ticket
        ) {
          setFamilyRecord({
            userId,
            data: EMPTY_FAMILY,
            loading: false,
            error:
              error.message || "Could not load family.",
          });
        }

        return null;
      }
    },
    [userId, isCustomer, readCart]
  );


  // Load carts whenever a customer signs in

  useEffect(() => {
    if (canShop) {
      refreshPersonalCart();
    }
  }, [canShop, refreshPersonalCart]);


  // Refresh family information automatically

  useEffect(() => {
    if (!isCustomer) return;

    refreshFamily();

    let running = false;

    const update = async () => {
      if (running) return;
      if (document.visibilityState !== "visible") return;

      running = true;

      try {
        await refreshFamily(true);
      } finally {
        running = false;
      }
    };

    const timer = setInterval(update, 8000);

    window.addEventListener("focus", update);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [isCustomer, refreshFamily]);


  // Modify either cart

  const changeCart = async (
    type,
    productId,
    action,
    qty = 1
  ) => {
    if (!userId || !canShop) return false;
    if (type === "family" && !isCustomer) return false;

    const key = `${userId}:${type}`;

    if (changing.current.has(key)) return false;

    changing.current.add(key);

    setBusy((previous) => ({
      ...previous,
      [key]: true,
    }));

    try {
      const { data, error } = await supabase.rpc(
        "kinbo_cart_change",
        {
          p_cart: type,
          p_product: productId,
          p_action: action,
          p_qty: qty,
        }
      );

      if (error) throw error;

      if (activeUser.current !== userId) return false;

      sequence.current[type]++;

      setCarts((previous) => ({
        ...previous,
        [type]: {
          userId,
          data: data || EMPTY_CART,
          loading: false,
          error: "",
        },
      }));

      return true;
    } catch (error) {
      if (activeUser.current === userId) {
        setCarts((previous) => ({
          ...previous,
          [type]: {
            userId,
            data:
              previous[type]?.userId === userId
                ? previous[type].data
                : EMPTY_CART,
            loading: false,
            error: error.message || "Cart update failed.",
          },
        }));
      }

      return false;
    } finally {
      changing.current.delete(key);

      setBusy((previous) => ({
        ...previous,
        [key]: false,
      }));
    }
  };


  // Family management operations

  const familyAction = async (action, details = {}) => {
    if (!isCustomer) {
      throw new Error("Only customers can manage families.");
    }

    const { data, error } = await supabase.rpc(
      "kinbo_family_action",
      {
        p_action: action,
        p_data: details,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    await refreshFamily();

    return data;
  };


  // Expose only data belonging to the current account

  const personalRecord =
    carts.personal?.userId === userId
      ? carts.personal
      : null;

  const sharedRecord =
    carts.family?.userId === userId
      ? carts.family
      : null;

  const currentFamilyRecord =
    familyRecord?.userId === userId
      ? familyRecord
      : null;

  const familyInfo =
    isCustomer && currentFamilyRecord
      ? currentFamilyRecord.data
      : EMPTY_FAMILY;

  const family = familyInfo.family;

  const personalCartState =
    canShop && personalRecord
      ? personalRecord.data
      : EMPTY_CART;

  const familyCartState =
    family &&
    sharedRecord?.data?.family_id === family.id
      ? sharedRecord.data
      : EMPTY_CART;

  const cart = personalCartState.items || [];
  const familyCart = familyCartState.items || [];

  const cartBusy = Boolean(
    busy[`${userId}:personal`]
  );

  const familyCartBusy = Boolean(
    busy[`${userId}:family`]
  );

  const cartLoading =
    canShop &&
    (!personalRecord || personalRecord.loading);

  const familyLoading =
    isCustomer &&
    (!currentFamilyRecord || currentFamilyRecord.loading);

  const familyCartLoading =
    Boolean(family) &&
    (
      !sharedRecord ||
      sharedRecord.loading ||
      (
        !sharedRecord.error &&
        sharedRecord.data?.family_id !== family.id
      )
    );

  const addToCart = (product, qty = 1) =>
    changeCart("personal", product.id, "add", qty);

  const addToFamilyCart = (product, qty = 1) =>
    changeCart("family", product.id, "add", qty);

  const setQty = (id, qty) =>
    changeCart("personal", id, "set", Math.max(1, qty));

  const setFamilyQty = (id, qty) =>
    changeCart("family", id, "set", Math.max(1, qty));

  const removeItem = (id) =>
    changeCart("personal", id, "remove");

  const removeFamilyItem = (id) =>
    changeCart("family", id, "remove");

  // The new checkout function clears purchased items.
  const clearCart = () => refreshPersonalCart();


  return (
    <Ctx.Provider
      value={{
        user,
        profile: currentProfile,
        authReady,
        profileError,
        authStage,
        retryAuth,

        wishlist,
        toggleWishlist,

        cart,
        total: Number(personalCartState.total || 0),
        personalCartState,
        cartLoading,
        cartBusy,
        cartError: personalRecord?.error || "",

        addToCart,
        setQty,
        removeItem,
        clearCart,
        refreshPersonalCart,

        family,
        familyInfo,
        familyLoading,
        familyError: currentFamilyRecord?.error || "",
        familyAction,
        refreshFamily,

        familyCart,
        familyCartState,
        familyTotal: Number(familyCartState.total || 0),
        familyCartLoading,
        familyCartBusy,
        familyCartError: sharedRecord?.error || "",

        addToFamilyCart,
        setFamilyQty,
        removeFamilyItem,
        refreshFamilyCart,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}