const $ = (s) => document.querySelector(s);
const key = "emolientePlus:v1";
let db = { clients: [], products: [], sales: [] },
  snapshot = null,
  enabled = true;
try {
  snapshot = localStorage.getItem(key);
  if (snapshot) {
    const data = JSON.parse(snapshot);
    if (!["clients", "products", "sales"].every((k) => Array.isArray(data[k])))
      throw Error();
    db = data;
  }
} catch {
  enabled = false;
  $("#status").textContent =
    "No se pudo abrir el almacenamiento. Revisa los permisos o los datos locales antes de continuar.";
}
let page = 0,
  client = "",
  basket = new Map(),
  timer;
const money = (n) => "S/ " + (n / 100).toFixed(2);
const escapeText = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(
    new Date(),
  );
const empty = (s) => '<div class="empty">' + s + "</div>";
const heading = ["Nueva venta", "Clientes", "Productos", "Reportes"];
const product = (id) => db.products.find((p) => p.id === id);
const customer = () => db.clients.find((c) => c.id === client);
const nameOf = (c) => escapeText(c.first + " " + c.last);
const field = (name, label, attrs = 'maxlength="60" pattern=".*\\S.*"') =>
  `<label>${label}<input name="${name}" required ${attrs}></label>`;
const integer = 'type="number" min="0" max="100000" step="1"';
function notify(text) {
  clearTimeout(timer);
  $("#notice").textContent = text;
  timer = setTimeout(() => ($("#notice").textContent = ""), 3500);
}
function save(next) {
  if (!enabled) return false;
  try {
    if (localStorage.getItem(key) !== snapshot) {
      $("#status").textContent =
        "Hay cambios en otra pestaña. Recarga antes de continuar.";
      return false;
    }
    const json = JSON.stringify(next);
    localStorage.setItem(key, json);
    db = next;
    snapshot = json;
    return true;
  } catch {
    $("#status").textContent =
      "No se pudo guardar. Revisa el espacio y los permisos del navegador.";
    return false;
  }
}
$("#demo").onclick = () => {
  if (db.clients.length || db.products.length || db.sales.length) return;
  const products = [
    ["Emoliente clásico", 350, 24],
    ["Pan con pollo", 500, 16],
    ["Emoliente especial", 550, 18],
    ["Pan con lomito", 700, 12],
    ["Emoliente con piña", 400, 15],
    ["Pan con queso", 450, 20],
  ].map(([name, price, stock], i) => ({
    name,
    price,
    stock,
    initial: stock,
    id: "P0" + (i + 1),
    category: i % 2 ? "Panes" : "Emolientes",
    points: i + 1,
  }));
  if (
    save({
      ...db,
      clients: [{ first: "Cliente", last: "Demo", id: "00000000", points: 0 }],
      products,
    })
  ) {
    client = "00000000";
    render();
  }
};
function register(isClient) {
  const list = isClient ? "clients" : "products";
  $("#view").innerHTML =
    `<div class="split"><section class="panel"><h2>${isClient ? "Clientes registrados" : "Inventario"} · ${db[list].length}</h2>${db[list].map((item) => `<div class="line row between"><div><b>${isClient ? nameOf(item) : escapeText(item.name)}</b><small>${escapeText(item.id)} · ${item.points} pts${isClient ? "" : " · " + item.category + " · " + money(item.price)}</small></div>${isClient ? `<button data-buyer="${item.id}">Vender</button>` : `<span class="tag">${item.stock} disponibles</span>`}</div>`).join("") || empty("Aún no hay registros.")}</section>
<form class="stack panel"><h2>${isClient ? "Nuevo cliente" : "Nuevo producto"}</h2>
${isClient ? field("id", "DNI ficticio", 'inputmode="numeric" pattern="[0-9]{8}" maxlength="8" placeholder="8 dígitos"') + field("first", "Nombres") + field("last", "Apellidos") : field("id", "Código", 'maxlength="16" pattern="[a-zA-Z0-9_\\-]+"') + field("name", "Nombre") + '<label>Categoría<select name="category"><option>Emolientes</option><option>Panes</option></select></label>' + field("price", "Precio sin IGV (S/)", 'type="number" min="0.01" max="100000" step="0.01"') + field("stock", "Stock inicial", integer)}
${field("points", isClient ? "Puntos iniciales" : "Puntos por unidad", integer + ' value="0"')}<button class="primary">Registrar ${isClient ? "cliente" : "producto"}</button></form></div>`;
  $("#view form").onsubmit = (e) => {
    e.preventDefault();
    const item = Object.fromEntries(new FormData(e.target));
    item.id = item.id.toUpperCase();
    if (db[list].some((x) => x.id === item.id))
      return notify("Ese identificador ya está registrado.");
    item.points = Number(item.points);
    if (!isClient) {
      item.price = Math.round(Number(item.price) * 100);
      item.stock = Number(item.stock);
      item.initial = item.stock;
    }
    if (save({ ...db, [list]: [...db[list], item] })) {
      render();
      notify("Registro guardado");
    }
  };
}
function summary() {
  const lines = Array.from(basket, ([id, qty]) => {
    const p = product(id);
    return {
      id,
      name: p.name,
      qty,
      amount: qty * p.price,
      points: qty * p.points,
    };
  });
  const net = lines.reduce((n, l) => n + l.amount, 0),
    tax = Math.round(net * 0.18),
    total = net + tax,
    points = lines.reduce((n, l) => n + l.points, 0);
  return {
    lines,
    net,
    tax,
    total,
    points,
    gift:
      total > 2000
        ? "Pan con lomito al jugo"
        : total > 1000
          ? "Vaso de emoliente + pan con pollo"
          : "",
  };
}
const pair = (a, b, cls = "") =>
  `<div class="row between ${cls}"><span>${a}</span><b>${b}</b></div>`;
function totals(s) {
  return `<div class="stack">${pair("Subtotal", money(s.net))}${pair("IGV (18 %)", money(s.tax))}${pair("Total", money(s.total), "total")}<p>+${s.points} puntos${s.gift ? " · Obsequio incluido<br>" + s.gift : ""}</p></div>`;
}
function cart() {
  const s = summary();
  $("#cart").innerHTML =
    `<div class="items">${s.lines.map((l) => `<div class="row between line"><div><b>${escapeText(l.name)}</b><small>${money(l.amount)}</small></div><div class="row"><button data-id="${l.id}" data-delta="-1" aria-label="Quitar una unidad de ${escapeText(l.name)}"><svg class="icon i-Minus" aria-hidden="true" focusable="false"><use href="#fa-Minus"/></svg></button>${l.qty}<button data-id="${l.id}" data-delta="1" aria-label="Añadir una unidad de ${escapeText(l.name)}"><svg class="icon i-Plus" aria-hidden="true" focusable="false"><use href="#fa-Plus"/></svg></button></div></div>`).join("") || empty("Elige un producto para comenzar.")}</div>${totals(s)}<br><button class="primary full" id="checkout" ${!s.lines.length || !customer() ? "disabled" : ""}>Finalizar venta</button>`;
}
function catalog() {
  const term = $("#filter").value.trim().toLowerCase();
  $("#products").innerHTML =
    db.products
      .filter((p) =>
        (p.id + " " + p.name + " " + p.category).toLowerCase().includes(term),
      )
      .map(
        (p) =>
          `<button data-sku="${p.id}" class="tile" ${p.stock === 0 ? "disabled" : ""}><span class="tag">${p.category}</span><b>${escapeText(p.name)}</b><span class="price">${money(p.price)}<svg class="icon i-Plus" aria-hidden="true" focusable="false"><use href="#fa-Plus"/></svg></span><small>${escapeText(p.id)} · Stock ${p.stock}</small></button>`,
      )
      .join("") ||
    empty(
      db.products.length
        ? "Sin coincidencias."
        : "Registra productos o prueba con datos de ejemplo.",
    );
}
function sell() {
  $("#view").innerHTML =
    `<div class="split"><section class="panel"><h2>Catálogo</h2><input type="search" id="filter" class="full" aria-label="Buscar producto" placeholder="Buscar por producto, categoría o código"><div class="cards" id="products"></div><p class="hint">Precios sin IGV · Pulsa un producto para añadirlo al pedido.</p></section><section class="panel cart"><h2>Pedido actual</h2><label>Cliente<select id="buyer"><option value="">Seleccionar por nombre o DNI</option>${db.clients.map((c) => `<option value="${c.id}">${nameOf(c)} · ${c.id}</option>`).join("")}</select></label><div id="cart"></div></section></div>`;
  $("#buyer").value = client;
  $("#buyer").onchange = (e) => {
    client = e.target.value;
    cart();
  };
  $("#filter").oninput = catalog;
  catalog();
  cart();
}
function checkout() {
  const s = summary(),
    c = customer();
  if (!c || !s.lines.length || s.lines.some((l) => product(l.id).stock < l.qty))
    return;
  const sale = { ...s, day: today(), buyer: c.id, number: db.sales.length + 1 };
  const next = {
    sales: [...db.sales, sale],
    products: db.products.map((p) => ({
      ...p,
      stock: p.stock - (basket.get(p.id) || 0),
    })),
    clients: db.clients.map((x) =>
      x === c ? { ...x, points: x.points + s.points } : x,
    ),
  };
  if (save(next)) {
    basket.clear();
    client = "";
    render();
    receipt(sale);
  }
}
function receipt(s) {
  $("#receipt").innerHTML =
    `<p>Venta #${s.number} · ${s.day}<br>${nameOf(db.clients.find((c) => c.id === s.buyer))}</p>${s.lines.map((l) => pair(l.qty + " × " + escapeText(l.name), money(l.amount), "line")).join("")}<br>${totals(s)}<br>`;
  $("dialog").showModal();
}
function reports() {
  $("#view").innerHTML =
    '<div class="panel"><label>Fecha de venta (Lima)<input type="date" id="date" value="' +
    today() +
    '"></label></div><div id="summary"></div>';
  function update() {
    const sales = db.sales.filter((s) => s.day === $("#date").value);
    $("#summary").innerHTML = `<div class="metrics">${[
      ["Ingresos con IGV", money(sales.reduce((n, s) => n + s.total, 0))],
      ["Ventas", sales.length],
      ["Ventas con obsequio", sales.filter((s) => s.gift).length],
    ]
      .map(
        ([k, v]) => `<div class="metric"><small>${k}</small><b>${v}</b></div>`,
      )
      .join(
        "",
      )}</div><div class="split"><section class="panel"><h2>Ventas del día</h2>${
      sales
        .reverse()
        .map(
          (s) =>
            `<div class="line row between"><div>Venta #${s.number} · ${money(s.total)}<small>${s.gift || "Sin obsequio"}</small></div><button data-receipt="${s.number}">Ver detalle</button></div>`,
        )
        .join("") || empty("No hay ventas en esta fecha.")
    }</section><section class="panel"><h2>Stock actual</h2><small>Disponible / inicial · Todas las fechas</small>${db.products.map((p) => pair(escapeText(p.name), p.stock + " / " + p.initial, "line")).join("")}</section></div>`;
  }
  $("#date").onchange = update;
  update();
}
function render() {
  $("h1").textContent = heading[page];
  $("#demo").hidden = !!(
    db.clients.length ||
    db.products.length ||
    db.sales.length
  );
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === page));
  if (!page) sell();
  else if (page === 3) reports();
  else register(page === 1);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.page !== undefined) {
    page = Number(d.page);
    render();
  }
  if (d.buyer) {
    page = 0;
    client = d.buyer;
    render();
  }
  if (d.receipt) receipt(db.sales[Number(d.receipt) - 1]);
  if (b.id === "checkout") checkout();
  if (d.sku || d.delta) {
    const id = d.sku || d.id,
      qty = (basket.get(id) || 0) + Number(d.delta || 1);
    if (qty > product(id).stock)
      return notify("No hay suficientes unidades disponibles.");
    if (qty > 0) basket.set(id, qty);
    else basket.delete(id);
    cart();
    if (d.delta) {
      const target =
        document.querySelector(
          '[data-id="' + id + '"][data-delta="' + d.delta + '"]',
        ) || $("#buyer");
      target.focus();
    }
    if (d.sku)
      notify(
        "Pedido actualizado · " + qty + " unidades de " + product(id).name,
      );
  }
});
render();
