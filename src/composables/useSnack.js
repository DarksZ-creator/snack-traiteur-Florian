import { computed, ref, onMounted, onUnmounted } from "vue";

// État partagé par les écrans, appels API et actions du client et du responsable.
export function useSnack() {
  const page = ref("menu"),
    meals = ref([]),
    orders = ref([]),
    cart = ref({}),
    receipt = ref(null);
  const search = ref("");
  const filteredMeals = computed(() =>
    meals.value.filter((m) =>
      m.name
        .toLocaleLowerCase("fr")
        .includes(search.value.trim().toLocaleLowerCase("fr")),
    ),
  );
  const settings = ref({ piment: true, grain: true }),
    choices = ref({}),
    mine = ref([]),
    tokens = ref(JSON.parse(localStorage.getItem("orderTokens") || "[]")),
    authenticated = ref(false),
    messages = ref({});
  // Le jeton reste dans ce navigateur et voyage dans un en-tête.
  async function loadMine() {
    mine.value = (
      await Promise.all(
        tokens.value.map((token) =>
          fetch("/api/my-orders", { headers: { "X-Order-Token": token } }).then(
            (r) => (r.ok ? r.json() : null),
          ),
        ),
      )
    ).filter(Boolean);
  }
  function showMine() {
    run(async () => {
      await loadMine();
      go("myorders");
    });
  }
  function decide(order, status) {
    run(async () => {
      await api(
        "orders/" + order.id + "/status",
        { status, message: messages.value[order.id] || "" },
        "PUT",
      );
      orders.value = await api("orders");
    });
  }
  function toggleOption(option) {
    run(async () => {
      settings.value = await api(
        "settings",
        {
          piment: settings.value.piment,
          grain: settings.value.grain,
          [option]: !settings.value[option],
        },
        "PUT",
      );
    });
  }

  const name = ref(""),
    phone = ref(""),
    pickupTime = ref(""),
    password = ref(""),
    edit = ref({}),
    price = ref("");
  const busy = ref(false),
    error = ref(""),
    loaded = ref(false),
    open = ref(false),
    ordersOpen = ref(false);
  const admin = computed(() => ["orders", "meals"].includes(page.value));
  const lines = computed(() => meals.value.filter((m) => cart.value[m.id]));
  const count = computed(() =>
    lines.value.reduce((n, m) => n + cart.value[m.id], 0),
  );
  const total = computed(() =>
    lines.value.reduce((n, m) => n + cart.value[m.id] * m.price, 0),
  );
  const euros = (n) =>
    (n / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  const time = (date) =>
    new Date(date)
      .toLocaleTimeString("fr-FR", {
        timeZone: "Indian/Reunion",
        hour: "2-digit",
        minute: "2-digit",
      })
      .replace(":", " h ");
  const number = (id) => id.slice(-6).toUpperCase();
  function go(next) {
    page.value = next;
    error.value = "";
    document.querySelector("main")?.scrollTo(0, 0);
  }
  function change(m, delta) {
    cart.value[m.id] = Math.max(
      0,
      Math.min(50, (cart.value[m.id] || 0) + delta),
    );
    if (!count.value) go("menu");
  }
  async function api(path, body, method = body ? "POST" : "GET") {
    const r = await fetch("/api/" + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => null);
    if (r.status === 401) go("login");
    if (!r.ok || !data)
      throw Error(
        data?.error || "Service indisponible. Réessaie dans un instant.",
      );
    return data;
  }
  async function run(fn) {
    if (busy.value) return;
    busy.value = true;
    error.value = "";
    try {
      await fn();
    } catch (e) {
      error.value =
        e instanceof TypeError ? "Connexion au snack impossible." : e.message;
    } finally {
      busy.value = false;
    }
  }
  async function load() {
    meals.value = await api("meals");
    settings.value = await api("settings");
    for (const choice of Object.values(choices.value)) {
      if (!settings.value.grain) choice.grain = false;
      if (!settings.value.piment) choice.piment = false;
    }
    loaded.value = true;
    for (const m of meals.value) if (!m.available) delete cart.value[m.id];
  }
  function send() {
    const items = lines.value.map((m) => ({
      id: m.id,
      quantity: cart.value[m.id],
      price: m.price,
      piment: settings.value.piment && !!choices.value[m.id]?.piment,
      grain: settings.value.grain && !!choices.value[m.id]?.grain,
    }));
    run(async () => {
      try {
        receipt.value = await api("orders", {
          name: name.value,
          phone: phone.value,
          pickupTime: pickupTime.value,
          items,
        });
      } catch (e) {
        await load();
        if (!count.value) go("menu");
        throw e;
      }
      tokens.value.push(receipt.value.accessToken);
      localStorage.setItem("orderTokens", JSON.stringify(tokens.value));
      cart.value = {};
      phone.value = "";
      pickupTime.value = "";
      name.value = "";
      go("success");
    });
  }
  function showOrders() {
    const origin = page.value;
    run(async () => {
      orders.value = await api("orders");
      if (page.value === origin && origin !== "orders") go("orders");
    });
  }
  function login() {
    run(async () => {
      await api("login", { password: password.value });
      password.value = "";
      authenticated.value = true;
      orders.value = await api("orders");
      go("orders");
    });
  }
  function form(m) {
    edit.value = m
      ? { ...m }
      : { name: "", photo: "", allergens: "", available: true, enabled: true };
    price.value = m ? (m.price / 100).toFixed(2).replace(".", ",") : "";
    go("edit");
  }
  function photo(event) {
    const file = event.target.files[0];
    if (!file) return;
    error.value = "";
    if (
      file.size > 1000000 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      error.value = "Choisis une photo JPEG, PNG ou WebP de moins de 1 Mo.";
      return;
    }
    const reader = new FileReader(),
      target = edit.value;
    reader.onload = () => (target.photo = reader.result);
    reader.onerror = () => (error.value = "Photo illisible.");
    reader.readAsDataURL(file);
  }
  function save(m) {
    const fromEditor = page.value === "edit";
    run(async () => {
      const result = await api(
        m.id ? "meals/" + m.id : "meals",
        m,
        m.id ? "PUT" : "POST",
      );
      if (m.id)
        meals.value = meals.value.map((x) => (x.id === result.id ? result : x));
      else meals.value.push(result);
      if (!result.available) delete cart.value[result.id];
      if (fromEditor && page.value === "edit") go("meals");
    });
  }
  // Les horaires du snack et des commandes sont indépendants.
  function tick() {
    const h = Number(time(Date.now()).slice(0, 2));
    open.value = (h >= 10 && h < 14) || (h >= 18 && h < 21);
    ordersOpen.value = (h >= 9 && h < 11) || (h >= 17 && h < 19);
    if (page.value === "orders") showOrders();
  }
  let timer;
  onMounted(() => {
    if (location.pathname === "/responsable") go("login");
    fetch("/api/session").then((r) => {
      authenticated.value = r.ok;
    });
    run(load);
    tick();
    timer = setInterval(tick, 20000);
  });
  onUnmounted(() => clearInterval(timer));

  return {
    page,
    meals,
    orders,
    cart,
    receipt,
    search,
    filteredMeals,
    settings,
    choices,
    mine,
    tokens,
    authenticated,
    messages,
    name,
    phone,
    pickupTime,
    password,
    edit,
    price,
    busy,
    error,
    loaded,
    open,
    ordersOpen,
    admin,
    lines,
    count,
    total,
    euros,
    time,
    number,
    go,
    change,
    send,
    showOrders,
    login,
    form,
    photo,
    save,
    showMine,
    decide,
    toggleOption,
  };
}
