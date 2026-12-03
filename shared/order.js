/* Shared basket + order submit logic for the design pages.
   Each page draws its own UI and listens with Cart.onChange(fn). */
const money = v => "$" + (Number.isInteger(v) ? v.toFixed(0) : v.toFixed(2));
const money2 = v => "$" + v.toFixed(2);
const escHTML = s => String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");

const Cart = {
  lines: {},              // label -> {price, qty}
  _subs: [],
  onChange(fn){ this._subs.push(fn); fn(this.totals()); },
  _emit(){ const t = this.totals(); this._subs.forEach(f => f(t)); },
  add(name, size, price){
    const label = size ? `${name} (${size})` : name;
    (this.lines[label] ||= {price:+price, qty:0}).qty++;
    this._emit();
    return label;
  },
  change(label, d){
    if(!this.lines[label]) return;
    this.lines[label].qty += d;
    if(this.lines[label].qty <= 0) delete this.lines[label];
    this._emit();
  },
  clear(){ this.lines = {}; this._emit(); },
  totals(){
    const keys = Object.keys(this.lines);
    return {
      keys,
      count: keys.reduce((s,k) => s + this.lines[k].qty, 0),
      total: keys.reduce((s,k) => s + this.lines[k].qty * this.lines[k].price, 0)
    };
  }
};

/* Saves the order. For now: this browser only (localStorage "noor_orders").
   When the admin panel / backend is ready, replace this with a fetch() POST. */
async function saveOrder(order){
  try{
    const list = JSON.parse(localStorage.getItem("noor_orders") || "[]");
    list.push(order);
    localStorage.setItem("noor_orders", JSON.stringify(list));
  }catch(e){}
  return order;
}

/* Validates the form, saves the order, clears the basket.
   Returns {error} or {order}. */
async function submitOrder({name, phone, time, notes}){
  name = (name||"").trim(); phone = (phone||"").trim();
  if(!name) return {error:"Please enter your name", field:"name"};
  if(!/^[0-9 +()-]{8,}$/.test(phone)) return {error:"Please enter a valid phone number", field:"phone"};
  const {keys, total} = Cart.totals();
  if(!keys.length) return {error:"Your basket is empty"};
  const order = {
    id: "N" + Date.now().toString().slice(-6),
    createdAt: new Date().toISOString(),
    status: "new",
    name, phone,
    pickupTime: (time||"").trim() || "ASAP",
    notes: (notes||"").trim(),
    items: keys.map(k => ({item:k, qty:Cart.lines[k].qty, price:Cart.lines[k].price})),
    total
  };
  await saveOrder(order);
  Cart.clear();
  return {order};
}

function orderSummaryText(order){
  return [
    ...order.items.map(i => `${i.qty} x ${i.item}  ${money2(i.qty*i.price)}`),
    ...(order.notes ? ["", `Notes: ${order.notes}`] : []),
    "", `TOTAL: ${money2(order.total)}  (pay at pick up)`
  ].join("\n");
}

/* Smooth in-page links with sticky-header offset (works in any viewer) */
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]'); if(!a) return;
  const id = a.getAttribute("href").slice(1);
  e.preventDefault();
  if(!id || id === "top"){ scrollTo({top:0, behavior:"smooth"}); return; }
  const el = document.getElementById(id); if(!el) return;
  const offset = (document.querySelector("header")?.offsetHeight || 0) + (innerWidth <= 760 ? 56 : 16);
  scrollTo({top: el.getBoundingClientRect().top + scrollY - offset, behavior:"smooth"});
});

/* Halal sign SVG (shared) */
function halalSVG(size, bg="#2A272C", ring="#FCDA25", text="#FFF6D6"){
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Halal">
    <circle cx="60" cy="60" r="56" fill="${bg}"/>
    <circle cx="60" cy="60" r="48" fill="none" stroke="${ring}" stroke-width="2.5"/>
    <text x="60" y="64" text-anchor="middle" fill="${ring}" font-size="34" font-weight="700" font-family="'Segoe UI','Noto Naskh Arabic','Geeza Pro',Tahoma,sans-serif">حلال</text>
    <text x="60" y="90" text-anchor="middle" fill="${text}" font-size="14" font-weight="800" letter-spacing="3" font-family="Arial,sans-serif">HALAL</text>
  </svg>`;
}
