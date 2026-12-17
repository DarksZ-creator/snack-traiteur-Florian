<script setup>
import { computed, ref, onMounted, onUnmounted } from "vue";
import Plate from "./Plate.vue";
import Quantity from "./Quantity.vue";
import "./style.css";

const page = ref("menu"),
  meals = ref([]),
  orders = ref([]),
  cart = ref({}),
  receipt = ref(null);
const search=ref("");
const filteredMeals=computed(()=>meals.value.filter(m=>m.name.toLocaleLowerCase("fr").includes(search.value.trim().toLocaleLowerCase("fr"))));
const settings=ref({piment:true,grain:true}), choices=ref({}), mine=ref([]), tokens=ref(JSON.parse(localStorage.getItem("orderTokens")||"[]")), authenticated=ref(false), messages=ref({});
async function loadMine(){mine.value=(await Promise.all(tokens.value.map(token=>fetch("/api/my-orders/"+token).then(r=>r.ok?r.json():null)))).filter(Boolean)}
function showMine(){run(async()=>{await loadMine();go("myorders")})}
function decide(order,status){run(async()=>{await api("orders/"+order.id+"/status",{status,message:messages.value[order.id]||""},"PUT");orders.value=await api("orders")})}
function toggleOption(option){run(async()=>{settings.value=await api("settings",{piment:settings.value.piment,grain:settings.value.grain,[option]:!settings.value[option]},"PUT")})}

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
  cart.value[m.id] = Math.max(0, Math.min(50, (cart.value[m.id] || 0) + delta));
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
    tokens.value.push(receipt.value.accessToken); localStorage.setItem("orderTokens",JSON.stringify(tokens.value));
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
    : { name: "", photo: "", allergens: "", available: true, enabled:true };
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
function tick() {
  const h = Number(time(Date.now()).slice(0, 2));
  open.value = (h >= 10 && h < 14) || (h >= 18 && h < 21);
  ordersOpen.value = (h >= 9 && h < 11) || (h >= 17 && h < 19);
  if (page.value === "orders") showOrders();
}
let timer;
onMounted(() => {
  if(location.pathname==="/responsable") go("login");
  fetch("/api/session").then(r=>{authenticated.value=r.ok});
  run(load);
  tick();
  timer = setInterval(tick, 20000);
});
onUnmounted(() => clearInterval(timer));
</script>
<template>
  <main>
    <header v-if="['cart', 'edit', 'login'].includes(page)">
      <button class="back" @click="go(page === 'edit' ? 'meals' : 'menu')">
        <img src="./art/back.svg" alt="" />{{
          page === "edit" ? "Mes repas" : "Retour à la carte"
        }}
      </button>
    </header>
    <header v-else>
      <img width="48" src="./art/logo.svg" alt="" /><strong class="brand"
        >Chez Payet</strong
      >
      <button
        v-if="admin"
        class="status"
        @click="go('menu')"
        aria-label="Retour à la carte"
      >
        Gestion
      </button>
      <span v-else class="status" :class="{ open }">{{
        open ? (ordersOpen ? "Ouvert" : "Sur place uniquement") : "Fermé"
      }}</span>
    </header>
    <div v-if="error" role="alert">
      {{ error }} <button @click="error = ''">Fermer</button>
    </div>
    <template v-if="page === 'menu'">
      <h1 class="hero"><img src="./art/titre.svg" alt="La carte du jour" /></h1>
      <div class="hours">
        <img src="./art/clock.svg" alt="" />Commandes de 9 h à 11 h et de 17 h à
        19 h
      </div>
      <p class="empty" v-if="!meals.length">
        {{
          loaded
            ? "La carte est momentanément vide."
            : "Chargement de la carte…"
        }}
      </p>
      <section class="cloth menu-list" aria-label="Carte des repas" tabindex="0">
        <article v-for="m in meals.filter(x=>x.enabled)" :key="m.id" class="dish">
          <Plate :meal="m" />
          <div class="info">
            <h2>{{ m.name }}</h2>
            <p>
              Allergène{{ /[,;]/.test(m.allergens) ? "s" : "" }} •
              {{ m.allergens }}
            </p>
            <div class="row">
              <strong>{{ euros(m.price) }}</strong>
              <Quantity
                v-if="m.available"
                :meal="m"
                :count="cart[m.id]"
                @change="change(m, $event)"
              />
              <b v-else class="sold">Épuisé</b>
            </div>
          </div>
        </article>
      </section>
      <footer class="basket">
        <button class="primary" :disabled="!count" @click="go('cart')">
          <img src="./art/bag.svg" alt="" />{{
            count ? "Voir le panier (" + count + ")" : "Panier vide"
          }}<strong>{{ euros(total) }}</strong>
        </button>
      </footer>
      <button class="access" @click="showMine">Mes commandes</button>
      
    </template>

    <template v-else-if="page === 'success'">
      <div class="hero">
        <span class="check"
          ><img width="44" src="./art/check.svg" alt=""
        /></span>
      </div>
      <section class="thanks">
        <h1>Commande envoyée</h1>
        Merci {{ receipt.name }} ! Le snack a reçu ta demande.
      </section>
      <section class="receipt">
        <h2>Commande n° {{ number(receipt.id) }}</h2>
        <p>Heure souhaitée · {{ receipt.pickupTime }}</p>
        <p v-for="item in receipt.items" :key="item.id" class="row">
          {{ item.quantity }} × {{ item.name }} · {{item.grain ? "avec" : "sans"}} grain · {{item.piment ? "avec" : "sans"}} piment
          <b>{{ euros(item.price * item.quantity) }}</b>
        </p>
        <div class="row dashed">
          Total en espèces <strong>{{ euros(receipt.total) }}</strong>
        </div>
      </section>
      <footer>
        <button
          class="primary"
          @click="
            receipt = null;
            go('menu');
          "
        >
          Retour à la carte <img src="./art/arrow.svg" alt="" />
        </button>
      </footer>
    </template>
    <template v-else>
      <h1 class="mini">
        {{
          {
            cart: "Mon panier",
            myorders: "Mes commandes",
            login: "Gestion",
            orders: "Commandes\ndu jour",
            meals: "Mes repas",
            edit: edit.id ? "Modifier\nle repas" : "Ajouter\nun repas",
          }[page]
        }}
      </h1>
      <template v-if="page === 'cart'">
        <article v-for="m in lines" :key="m.id" class="line">
          <Plate :meal="m" />
          <div>
            <h2>{{ m.name }}</h2>
            <b>{{ euros(m.price * cart[m.id]) }}</b>
            
            <Quantity
              :meal="m"
              :count="cart[m.id]"
              @change="change(m, $event)"
            />
          </div>
        </article>
        <form @submit.prevent="send">
          <div class="fields">
            <section class="cart-options" aria-label="Accompagnements">
              <h2>Accompagnements</h2>
              <fieldset v-for="m in lines" :key="m.id">
                <legend>{{ m.name }}</legend>
                <label v-for="option in ['grain', 'piment']" :key="option" :class="{unavailable: !settings[option]}">
                  <input type="checkbox" :checked="settings[option] && !!choices[m.id]?.[option]" :disabled="!settings[option]" @change="choices[m.id]={...choices[m.id],[option]:$event.target.checked}" />
                  {{ option === 'grain' ? 'Grain' : 'Piment' }} <span v-if="!settings[option]">· Non disponible</span>
                </label>
              </fieldset>
            </section>
            <div class="row total">
              Total <strong>{{ euros(total) }}</strong>
            </div>
            <p class="cash">
              <img src="./art/cash.svg" alt="" />Paiement en espèces uniquement
            </p>
            <label>Heure souhaitée pour le repas<input v-model="pickupTime" type="time" required /></label>
            <h2 class="dashed">Mes coordonnées</h2>
            <label
              >Prénom<input
                v-model.trim="name"
                required
                autocomplete="given-name"
                maxlength="60"
                placeholder="Sarah"
            /></label>
            <label
              >Téléphone<input
                v-model.trim="phone"
                type="tel"
                required
                autocomplete="tel"
                maxlength="30"
                pattern="[+]?[0-9 .\-]{6,30}"
                placeholder="06 •• •• •• ••"
            /></label>
          </div>
          <footer>
            <button class="primary" :disabled="busy || !ordersOpen">
              {{ ordersOpen ? "Envoyer ma commande" : "Commandes fermées" }}
              <img src="./art/arrow.svg" alt="" />
            </button>
            <p v-if="!ordersOpen">
              De 9 h à 11 h et de 17 h à 19 h, heure de La Réunion.
            </p>
          </footer>
        </form>
      </template>
      <form v-if="page === 'login'" @submit.prevent="login">
        <div class="fields">
          <label
            >Mot de passe<input
              v-model="password"
              required
              type="password"
              autocomplete="current-password" /></label
          ><button class="primary" :disabled="busy">
            Se connecter <img src="./art/arrow.svg" alt="" />
          </button>
        </div>
      </form>

      <section v-if="page==='myorders'" class="tickets">
        <p v-if="!mine.length" class="empty">Aucune commande sur cet appareil.</p>
        <article class="ticket" v-for="order in mine" :key="order.id"><h2>Commande n° {{number(order.id)}}</h2>
        <p v-if="order.pickupTime">Heure souhaitée · {{ order.pickupTime }}</p>
        <p>{{order.status==='accepted'?'Validée':order.status==='rejected'?'Refusée':'En attente'}}</p>
        <p v-if="order.message">{{order.message}}</p>
        <p v-for="item in order.items" :key="item.id">{{item.quantity}} × {{item.name}} · {{item.grain?'avec':'sans'}} grain · {{item.piment?'avec':'sans'}} piment</p>
        <strong>{{euros(order.total)}}</strong></article>
        <button class="access" @click="showMine">Actualiser</button><button class="access" @click="go('menu')">Retour à la carte</button>
      </section>
      <nav v-if="admin">
        <button :class="{ active: page === 'orders' }" @click="showOrders">
          Commandes</button
        ><button :class="{ active: page === 'meals' }" @click="go('meals')">
          Repas
        </button>
      </nav>
      <template v-if="page === 'orders'">
        <p v-if="!orders.length" class="empty">Aucune commande aujourd’hui.</p>
        <div class="tickets">
          <article class="ticket" v-for="order in orders" :key="order.id">
            <div class="row">
              <h2>N° {{ number(order.id) }} · {{ order.name }}</h2>
              <b>{{ time(order.createdAt) }}</b>
            </div>
            <p>
              <img src="./art/phone.svg" alt="Téléphone" /> {{ order.phone }}
            </p>
            <p v-if="order.pickupTime">Heure souhaitée · {{ order.pickupTime }}</p>
            <div class="dashed">
              <p v-for="item in order.items" :key="item.id">
                {{ item.quantity }} × {{ item.name }} · {{item.grain ? "avec" : "sans"}} grain · {{item.piment ? "avec" : "sans"}} piment
              </p>
            </div>
            <p class="order-status">Statut · {{ order.status === 'accepted' ? 'Validée' : order.status === 'rejected' ? 'Refusée' : 'En attente' }}</p>
            <p v-if="order.message">Motif · {{ order.message }}</p>
            <div v-if="order.status === 'pending'" class="order-actions">
              <label :for="'reason-'+order.id">Message en cas de refus</label>
              <textarea :id="'reason-'+order.id" v-model.trim="messages[order.id]" maxlength="500" placeholder="Message facultatif"></textarea>
              <div><button type="button" :disabled="busy" @click="decide(order,'accepted')">Valider</button><button type="button" class="reject" :disabled="busy" @click="decide(order,'rejected')">Refuser</button></div>
            </div>
            <div class="row">
              Total en espèces <strong>{{ euros(order.total) }}</strong>
            </div>
          </article>
        </div>
        <footer />
      </template>
      <template v-if="page === 'meals'">
        <div class="fields row">Grain disponible <button role="switch" aria-label="Grain disponible" :aria-checked="settings.grain" @click="toggleOption('grain')"></button></div><div class="fields row">Piment disponible <button role="switch" aria-label="Piment disponible" :aria-checked="settings.piment" @click="toggleOption('piment')"></button></div>
        <div class="meal-search"><label for="meal-search">Rechercher un repas</label><input id="meal-search" v-model="search" type="search" placeholder="Nom du repas"></div>
        <section class="cloth meal-list" aria-label="Liste des repas" tabindex="0">
          <p v-if="!filteredMeals.length" class="empty">Aucun repas trouvé.</p>
          <article class="manage" v-for="m in filteredMeals" :key="m.id">
            <button class="modify" :disabled="busy" @click="form(m)">
              <Plate :meal="m" /><span
                ><h2>{{ m.name }}</h2>
                {{ euros(m.price) }} · {{ m.available ? "Disponible" : "Épuisé"
                }}<u><img src="./art/edit.svg" alt="" /> Modifier</u></span
              >
            </button>
            <div class="meal-controls"><label>Actif aujourd’hui <button role="switch" :aria-label="'Actif aujourd’hui · '+m.name" :aria-checked="m.enabled" :disabled="busy" @click="save({...m,enabled:!m.enabled})"></button></label>
            <label>Disponible
            <button
              role="switch"
              :aria-checked="m.available"
              :aria-label="'Disponible · ' + m.name"
              :disabled="busy"
              @click="save({ ...m, available: !m.available })"
            ></button></label></div>
          </article>
        </section>
        <footer>
          <button class="primary" :disabled="busy" @click="form()">
            Ajouter un repas <span>＋</span>
          </button>
        </footer>
      </template>
      <form
        v-if="page === 'edit'"
        @submit.prevent="
          save({
            ...edit,
            price: Math.round(Number(price.replace(',', '.')) * 100),
          })
        "
      >
        <label class="photo"
          ><Plate v-if="edit.photo" :meal="edit" /><img
            v-else
            width="42"
            src="./art/camera.svg"
            alt="" /><span>{{
            edit.photo ? "Changer la photo" : "Ajouter une photo"
          }}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            @change="photo"
        /></label>
        <div class="fields">
          <label
            >Nom du repas<input
              v-model.trim="edit.name"
              required
              maxlength="100"
              placeholder="Nom du plat"
          /></label>
          <label
            >Prix en euros<input
              v-model.trim="price"
              required
              inputmode="decimal"
              pattern="[0-9]{1,4}([.,][0-9]{1,2})?"
              placeholder="0,00"
          /></label>
          <label
            >Allergènes<input
              v-model.trim="edit.allergens"
              required
              maxlength="200"
              placeholder="Ex. lait, soja"
          /></label>
          <div class="row dashed">
            Disponible sur la carte<button
              type="button"
              role="switch"
              aria-label="Disponible sur la carte"
              :aria-checked="edit.available"
              @click="edit.available = !edit.available"
            ></button>
          </div>
        </div>
        <footer>
          <button class="primary" :disabled="busy">
            {{ edit.id ? "Enregistrer" : "Ajouter le repas" }}
            <img class="save-icon" src="./art/check.svg" width="24" alt="" />
          </button>
        </footer>
      </form>
    </template>
  </main>
</template>

