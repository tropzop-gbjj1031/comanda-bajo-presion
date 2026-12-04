"use strict";
/* La comanda bajo presión. Todo ocurre en el navegador: no se guarda ni se envía ningún dato. */

const SEGUNDOS = 20;

const RONDAS = {
  1: {
    mesa: "Mesa 4",
    platos: [
      ["Bandeja paisa", "sin chicharrón", ["bandeja", "paisa"]],
      ["Pasta Alfredo con pollo", "queso aparte", ["pasta", "alfredo"]],
      ["Ensalada césar", "sin nueces", ["ensalada", "cesar"]],
      ["Hamburguesa", "papas a la francesa", ["hamburguesa"]],
      ["Sancocho de gallina", "arroz adicional", ["sancocho", "gallina"]],
      ["Mojarra frita", "con patacón", ["mojarra"]],
    ],
    alergia: "Ensalada césar: NUECES",
    preguntas: [
      { id: "plato", texto: "¿Qué plato tenía la alergia?", opciones: ["Mojarra frita", "Ensalada césar", "Pasta Alfredo", "Sancocho"], correcta: 1 },
      { id: "alergeno", texto: "¿A qué era la alergia?", opciones: ["Maní", "Mariscos", "Nueces", "Lácteos"], correcta: 2 },
      { id: "detalle", texto: "¿Sin qué iba la bandeja paisa?", opciones: ["Sin huevo", "Sin chicharrón", "Sin arroz", "Sin aguacate"], correcta: 1 },
    ],
  },
  2: {
    mesa: "Mesa 7",
    platos: [
      ["Churrasco", "término medio", ["churrasco"]],
      ["Arroz con pollo", "sin arveja", ["arroz"]],
      ["Wrap de verduras", "sin maní", ["wrap", "verduras"]],
      ["Perro caliente", "papas en casco", ["perro", "caliente", "hotdog"]],
      ["Ajiaco santafereño", "sin alcaparras", ["ajiaco"]],
      ["Trucha al ajillo", "ensalada aparte", ["trucha"]],
    ],
    alergia: "Wrap de verduras: MANÍ",
    preguntas: [
      { id: "plato", texto: "¿Qué plato tenía la alergia?", opciones: ["Arroz con pollo", "Trucha al ajillo", "Wrap de verduras", "Ajiaco"], correcta: 2 },
      { id: "alergeno", texto: "¿A qué era la alergia?", opciones: ["Maní", "Nueces", "Huevo", "Gluten"], correcta: 0 },
      { id: "detalle", texto: "¿Sin qué iba el ajiaco?", opciones: ["Sin crema", "Sin mazorca", "Sin alcaparras", "Sin pollo"], correcta: 2 },
      { id: "decision", texto: "Con la mesa reclamando, ¿qué haces primero?", opciones: [
        "Paso la comanda a cocina señalando la alergia y luego le doy a la otra mesa una respuesta honesta sobre la demora",
        "Voy de una a la otra mesa y dejo la comanda para después",
        "Paso la comanda rápido sin mencionar la alergia",
        "Le respondo a la mesa que tiene que esperar como todos",
      ], correcta: 0 },
    ],
  },
};

const VOCES = {
  reclamo: { quien: "Mesa 2 reclama", texto: "«Señor, llevamos 40 minutos esperando, ¿nos van a atender o no?»" },
  cocina: { quien: "Desde la cocina", texto: "«¡Mesa siete! ¿Dónde está esa comanda?»" },
  insiste: { quien: "Mesa 2 insiste", texto: "«Oiga, ¿y entonces? Seguimos esperando.»" },
};

const estado = { sonido: true, r1: null, r2: null, cierre: "" };
const app = document.getElementById("app");

/* ---------- Sonido (ambiente de cocina, voces sintéticas y efectos propios) ---------- */
const audio = {
  ctx: null, salida: null, voces: {}, murmullo: null, turnoAmbiente: 0, activos: new Set(),
  iniciar() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.salida = this.ctx.createGain();
      this.salida.gain.value = estado.sonido ? 1 : 0;
      this.salida.connect(this.ctx.destination);
      for (const nombre of [...Object.keys(VOCES), "ambiente"]) {
        this.voces[nombre] = fetch(`audio/${nombre}.mp3`)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
          .then((b) => new Promise((ok, mal) => this.ctx.decodeAudioData(b, ok, mal)))
          .catch(() => null);
      }
    }
    if (this.ctx.state !== "running") this.ctx.resume();
  },
  silenciar(si) { if (this.salida) this.salida.gain.value = si ? 0 : 1; },
  tono(frec, dur, vol, tipo = "square", cuando = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + cuando;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.value = frec;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.salida);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  tic(par) { this.tono(par ? 1500 : 1100, 0.05, 0.16); },
  timbre() { this.tono(2093, 0.9, 0.2, "sine"); this.tono(2637, 0.7, 0.12, "sine", 0.02); },
  campanita() { this.tono(880, 0.5, 0.14, "sine"); this.tono(1318, 0.6, 0.1, "sine", 0.14); },
  ruido(segundos) {
    const n = Math.floor(this.ctx.sampleRate * segundos);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    return s;
  },
  papel() {
    if (!this.ctx) return;
    const s = this.ruido(0.35);
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    f.type = "highpass"; f.frequency.value = 1800;
    g.gain.setValueAtTime(0.25, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.33);
    s.connect(f).connect(g).connect(this.salida);
    s.start();
  },
  async ambiente(si) {
    const turno = ++this.turnoAmbiente; // invalida una carga anterior que aún no haya terminado
    if (this.murmullo) { this.murmullo.stop(); this.murmullo = null; }
    if (!si || !this.ctx) return;
    const buf = await this.voces.ambiente;
    if (!buf || turno !== this.turnoAmbiente) return;
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.buffer = buf;
    s.loop = true;
    g.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(1.1, this.ctx.currentTime + 0.6);
    s.connect(g).connect(this.salida);
    s.start(0, Math.random() * buf.duration);
    this.murmullo = s;
  },
  async voz(nombre, vigente) {
    if (!this.ctx) return;
    const buf = await this.voces[nombre];
    if (!buf || !vigente()) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.connect(this.salida);
    s.onended = () => this.activos.delete(s);
    this.activos.add(s);
    s.start();
  },
  parar() {
    this.ambiente(false);
    for (const s of this.activos) s.stop();
    this.activos.clear();
  },
};

/* ---------- Utilidades ---------- */
let escena = 0;          // cambia en cada pantalla: cancela lo pendiente de la anterior
let pendientes = [];
function despues(ms, fn) { pendientes.push(setTimeout(fn, ms)); }
function limpiar() {
  escena++;
  pendientes.forEach(clearTimeout);
  pendientes = [];
  audio.parar();
  document.getElementById("reclamo").hidden = true;
  document.body.classList.remove("presion");
}

function el(etiqueta, props = {}, ...hijos) {
  const n = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const h of hijos.flat()) if (h !== null && h !== undefined && h !== false) n.append(h);
  return n;
}

function pantalla(...nodos) {
  app.replaceChildren(...nodos.filter(Boolean));
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

const boton = (texto, fn, clase = "boton") => el("button", { type: "button", class: clase, onclick: fn }, texto);

function reclamar(nombre, ms = 5500) {
  const mia = escena;
  const caja = document.getElementById("reclamo");
  caja.replaceChildren(el("b", {}, VOCES[nombre].quien), VOCES[nombre].texto);
  caja.hidden = true;
  void caja.offsetWidth; // reinicia la animación
  caja.hidden = false;
  audio.voz(nombre, () => mia === escena);
  if (navigator.vibrate) navigator.vibrate([90, 60, 90]);
  despues(ms, () => { caja.hidden = true; });
}

function hojaComanda(num) {
  const r = RONDAS[num];
  return el("article", { class: "hoja comanda" },
    el("header", {}, el("strong", {}, "COMANDA"), `Ronda ${num} · ${r.mesa}`),
    el("ol", {}, r.platos.map(([plato, nota]) => el("li", {}, plato, el("span", {}, nota)))),
    el("div", { class: "alergia" }, "¡OJO! ALERGIA", el("br"), r.alergia));
}

/* ---------- Pantallas ---------- */
function inicio() {
  limpiar();
  estado.r1 = estado.r2 = null;
  estado.cierre = "";
  pantalla(el("section", { class: "hoja" },
    el("h1", {}, "La comanda bajo presión"),
    el("p", { class: "sub" }, "Eres mesero en hora pico. Dos mesas, dos comandas y una alergia que no se puede olvidar."),
    el("ul", { class: "procesos" }, el("li", {}, "Memoria"), el("li", {}, "Emoción"), el("li", {}, "Pensamiento")),
    el("h3", {}, "Objetivo"),
    el("p", {}, "Experimentar cómo la emoción que genera la presión puede influir en la memoria y en la toma de decisiones."),
    el("h3", {}, "Reglas"),
    el("ol", { class: "reglas" },
      el("li", {}, `Mira cada comanda solo ${SEGUNDOS} segundos, sin anotar ni tomar foto.`),
      el("li", {}, "Cuando se oculte, responde de memoria."),
      el("li", {}, "La ronda 1 se hace en calma; la ronda 2, con cronómetro sonando y un reclamo en audio."),
      el("li", {}, "No te devuelvas a mirar.")),
    el("p", { class: "aviso" }, "Sube el volumen (en iPhone, quita el modo silencio). Dura unos 3 minutos. No hay registro y tus respuestas no se guardan ni se envían."),
    el("div", { class: "acciones" },
      boton("Probar sonido", () => { audio.iniciar(); audio.campanita(); }, "boton suave"),
      boton("Empezar", () => { audio.iniciar(); preparar(1); }))));
}

function preparar(num) {
  limpiar();
  const calma = num === 1;
  pantalla(el("section", { class: "hoja" },
    el("h2", {}, calma ? "Ronda 1: en calma" : "Ronda 2: bajo presión"),
    el("p", {}, calma
      ? "El salón está tranquilo. Respira una vez. La mesa 4 acaba de hacer su pedido."
      : "Ahora el salón está lleno. Vas a escuchar el reloj, la cocina y una mesa molesta mientras tomas el pedido de la mesa 7."),
    el("p", {}, `Tendrás ${SEGUNDOS} segundos para mirar la comanda.`),
    el("div", { class: "acciones" }, boton("Ver la comanda", () => { audio.iniciar(); mirar(num); }))));
}

function mirar(num) {
  limpiar();
  const mia = escena;
  const presion = num === 2;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 72 72");
  svg.setAttribute("aria-hidden", "true");
  const LARGO = 2 * Math.PI * 31;
  const circulo = (clase) => {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("class", clase);
    c.setAttribute("cx", "36"); c.setAttribute("cy", "36"); c.setAttribute("r", "31");
    svg.append(c);
    return c;
  };
  circulo("fondo");
  const avance = circulo("avance");
  avance.setAttribute("stroke-dasharray", String(LARGO));
  const numero = el("b", { role: "timer" }, String(SEGUNDOS));
  const reloj = el("div", { class: "reloj" }, svg, numero);
  const hoja = hojaComanda(num);
  pantalla(reloj, hoja);

  if (presion) {
    document.body.classList.add("presion");
    audio.ambiente(true);
    audio.timbre();
    despues(2500, () => reclamar("reclamo"));
    despues(9500, () => audio.timbre());
    despues(11500, () => reclamar("cocina", 4000));
  } else {
    audio.campanita();
  }

  const fin = performance.now() + SEGUNDOS * 1000;
  let ultimoTic = 0;
  let par = false;
  (function paso() {
    if (mia !== escena) return;
    const resta = Math.max(0, (fin - performance.now()) / 1000);
    numero.textContent = String(Math.ceil(resta));
    avance.setAttribute("stroke-dashoffset", String(LARGO * (1 - resta / SEGUNDOS)));
    if (presion) {
      reloj.classList.toggle("urge", resta <= 8);
      const cada = resta > 10 ? 1000 : resta > 5 ? 500 : 250;
      if (performance.now() - ultimoTic >= cada - 30) { audio.tic((par = !par)); ultimoTic = performance.now(); }
    }
    if (resta > 0) { despues(50, paso); return; }
    hoja.classList.add("arranca");
    audio.papel();
    despues(480, () => preguntas(num));
  })();
}

function preguntas(num) {
  limpiar();
  const mia = escena;
  const presion = num === 2;
  const form = el("form", { class: "hoja", novalidate: "" });
  const error = el("p", { class: "error", role: "alert" });
  let n = 1;
  const grupo = (titulo, ...hijos) => el("fieldset", {}, el("legend", {}, `${n++}. ${titulo}`), el("div", {}, ...hijos));

  form.append(el("h2", {}, `Ronda ${num}: responde de memoria`));
  form.append(grupo("Escribe los platos que recuerdes.",
    el("textarea", { name: "platos", rows: "4", "aria-label": "Platos que recuerdas", placeholder: "Uno por línea o separados por comas" })));
  for (const p of RONDAS[num].preguntas) {
    form.append(grupo(p.texto, p.opciones.map((texto, i) =>
      el("label", { class: "opcion" }, el("input", { type: "radio", name: p.id, value: String(i) }), el("span", {}, texto)))));
  }
  form.append(grupo("Del 1 al 5, ¿cuánta tensión sentiste?",
    el("div", { class: "escala" }, [1, 2, 3, 4, 5].map((v) =>
      el("label", {}, el("input", { type: "radio", name: "tension", value: String(v), "aria-label": String(v) }), el("span", {}, String(v))))),
    el("div", { class: "extremos" }, el("span", {}, "nada"), el("span", {}, "muchísima"))));
  form.append(error, el("div", { class: "acciones" }, el("button", { type: "submit", class: "boton" }, presion ? "Entregar la ronda 2" : "Entregar la ronda 1")));

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const datos = new FormData(form);
    const nombres = [...RONDAS[num].preguntas.map((p) => p.id), "tension"];
    let primera = null;
    for (const nombre of nombres) {
      const campo = form.querySelector(`[name="${nombre}"]`).closest("fieldset");
      const falta = !datos.has(nombre);
      campo.classList.toggle("falta", falta);
      if (falta && !primera) primera = campo;
    }
    if (primera) {
      error.textContent = "Faltan respuestas (marcadas en rojo). Si no te acuerdas, arriésgate con una.";
      primera.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const resp = {};
    for (const nombre of nombres) resp[nombre] = Number(datos.get(nombre));
    resp.recordados = reconocer(String(datos.get("platos") || ""), RONDAS[num].platos);
    estado[`r${num}`] = resp;
    if (num === 1) preparar(2); else cierre();
  });

  if (presion) {
    const crono = el("p", { class: "espera", role: "timer" }, "");
    pantalla(crono, form);
    document.body.classList.add("presion");
    audio.ambiente(true);
    const t0 = performance.now();
    let par = false;
    (function paso() {
      if (mia !== escena) return;
      const s = Math.floor((performance.now() - t0) / 1000);
      crono.textContent = `La mesa 2 lleva ${40 + Math.floor(s / 10)} minutos esperando · tú, ${s} s respondiendo`;
      audio.tic((par = !par));
      despues(1000, paso);
    })();
    despues(6000, () => reclamar("insiste", 4000));
    despues(24000, () => reclamar("reclamo"));
    despues(60000, () => audio.ambiente(false));
  } else {
    pantalla(form);
  }
}

function cierre() {
  limpiar();
  const texto = el("textarea", { rows: "5", "aria-label": "Tu comparación", placeholder: "Escribe con tus palabras (opcional)" });
  pantalla(el("section", { class: "hoja" },
    el("h2", {}, "Cierre: ya pasó la hora pico"),
    el("p", {}, "Antes de ver los resultados: compara las dos rondas. ¿Qué cambió en lo que recordaste y en cómo decidiste?"),
    texto,
    el("div", { class: "acciones" }, boton("Ver resultados", () => { estado.cierre = texto.value.trim(); resultados(); }))));
}

/* ---------- Reconocimiento de platos escritos ---------- */
function normalizar(s) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/hot\s*dog/g, "hotdog").replace(/[^a-z]+/g, " ").trim();
}
const COMUNES = new Set(["pero", "hasta", "basta", "pasa", "pausa"]); // palabras corrientes que no son un plato mal escrito
function casiIgual(a, b) { // tolera un error de tecleo en palabras largas
  if (a === b) return true;
  if (COMUNES.has(a) || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
function reconocer(texto, platos) {
  const palabras = normalizar(texto).split(" ").filter(Boolean);
  return platos.filter(([, , claves]) => claves.some((c) => palabras.some((p) => casiIgual(p, c)))).map(([plato]) => plato);
}

/* ---------- Resultados ---------- */
function aciertos(num) {
  const r = estado[`r${num}`];
  return RONDAS[num].preguntas.filter((p) => p.id !== "decision" && r[p.id] === p.correcta).length;
}

function lectura() {
  const { r1, r2 } = estado;
  const total1 = r1.recordados.length + aciertos(1);
  const total2 = r2.recordados.length + aciertos(2);
  const tension = r2.tension - r1.tension;
  const t = tension > 0 ? "Sentiste más tensión en la ronda 2" : tension < 0 ? "Sentiste menos tensión en la ronda 2" : "Sentiste la misma tensión en las dos rondas";
  const m = total2 < total1 ? "y recordaste menos." : total2 > total1 ? "y recordaste más." : "y recordaste lo mismo.";
  let porque;
  if (tension > 0 && total2 < total1) porque = "Es compatible con la idea de que la presión estrecha la atención y deja pasar detalles.";
  else if (tension > 0 && total2 >= total1) porque = "La activación no siempre estorba: a veces da foco. También pudo ayudarte que ya conocías la dinámica por la ronda 1.";
  else porque = "Cada persona vive la presión de forma distinta, y la práctica de la primera ronda también pudo influir.";
  return `${t} ${m} ${porque}`;
}

function grafico(titulo, v1, v2, max) {
  const fila = (nombre, v, clase) => el("div", { class: "fila" }, el("span", {}, nombre),
    el("progress", { max: String(max), value: String(v), class: clase, "aria-label": `${titulo}, ${nombre}` }), el("span", {}, `${v}/${max}`));
  return el("div", { class: "barra-g" }, el("p", {}, titulo), fila("Calma", v1, "r1"), fila("Presión", v2, "r2"));
}

function detalle(num) {
  const r = estado[`r${num}`];
  const filas = RONDAS[num].preguntas.map((p) => {
    const bien = r[p.id] === p.correcta;
    return el("tr", {}, el("td", {}, p.texto),
      el("td", {}, el("span", { class: bien ? "ok" : "no" }, bien ? "✓ " : "✗ "), p.opciones[r[p.id]], bien ? null : el("div", {}, `Correcta: ${p.opciones[p.correcta]}`)));
  });
  return el("details", {}, el("summary", {}, `Tus respuestas de la ronda ${num}`),
    el("p", {}, `Platos reconocidos en lo que escribiste: ${r.recordados.join(", ") || "ninguno"}.`),
    el("table", {}, el("tbody", {}, filas)));
}

function resumenTexto() {
  const { r1, r2 } = estado;
  const decision = `«${RONDAS[2].preguntas.find((p) => p.id === "decision").opciones[r2.decision]}»`;
  return [
    "Mi resultado en «La comanda bajo presión»",
    `Ronda 1 (calma): ${r1.recordados.length}/6 platos, ${aciertos(1)}/3 preguntas, tensión ${r1.tension}/5.`,
    `Ronda 2 (presión): ${r2.recordados.length}/6 platos, ${aciertos(2)}/3 preguntas, tensión ${r2.tension}/5.`,
    `Decisión bajo presión: ${decision}.`,
    estado.cierre ? `Mi comparación: ${estado.cierre}` : "",
  ].filter(Boolean).join("\n");
}

function resultados() {
  limpiar();
  audio.campanita();
  const { r1, r2 } = estado;
  const bien = r2.decision === 0;
  const aviso = el("p", { class: "sub", role: "status" });
  const respaldo = el("textarea", { rows: "6", readonly: "", "aria-label": "Tu resultado" });
  respaldo.hidden = true;
  const copiar = async () => {
    const t = resumenTexto();
    try {
      await navigator.clipboard.writeText(t);
      aviso.textContent = "Copiado. Ya puedes pegarlo donde quieras compartirlo.";
    } catch {
      respaldo.value = t; respaldo.hidden = false; respaldo.select();
      aviso.textContent = "Selecciona el texto y cópialo.";
    }
  };

  pantalla(
    el("section", { class: "hoja" },
      el("h2", {}, "Tus dos rondas"),
      el("div", { class: "barras" },
        grafico("Platos recordados", r1.recordados.length, r2.recordados.length, 6),
        grafico("Preguntas acertadas", aciertos(1), aciertos(2), 3),
        grafico("Tensión que sentiste", r1.tension, r2.tension, 5)),
      el("p", {}, lectura()),
      el("h3", {}, "Tu decisión bajo presión"),
      el("p", {}, el("span", { class: bien ? "ok" : "no" }, bien ? "✓ Priorizaste bien. " : "✗ Ojo con esa decisión. "),
        bien
          ? "Primero se protege a la persona alérgica y luego se atiende el reclamo con honestidad."
          : "La alergia es un riesgo para la salud: conviene señalarla en cocina primero y después responder con honestidad sobre la demora."),
      detalle(1), detalle(2),
      estado.cierre ? el("div", {}, el("h3", {}, "Tu comparación"), el("p", {}, estado.cierre)) : null),
    el("section", { class: "hoja" },
      el("h2", {}, "¿Cómo se relacionan los tres procesos?"),
      el("div", { class: "flujo" },
        el("div", {}, el("b", {}, "Memoria (proceso básico). "), "Retiene la comanda y la recupera: qué platos eran y cuál llevaba la alergia."),
        el("div", {}, el("b", {}, "Emoción (proceso activador). "), "El reloj y el reclamo generan tensión. Da urgencia, pero si es mucha puede estrechar la atención y hacer olvidar detalles."),
        el("div", {}, el("b", {}, "Pensamiento (proceso superior). "), "Analiza y jerarquiza: primero la alergia, luego la demora, en vez de actuar por impulso.")),
      el("p", {}, "Es una relación de ida y vuelta: la emoción cambia lo que se recuerda y cómo se decide, y pensar con calma (ver el reclamo como un problema que tiene solución) también cambia la emoción."),
      el("p", {}, "Palmero y colaboradores (2004) plantean la necesidad de integrar motivación, emoción y cognición para entender la conducta."),
      el("p", { class: "aviso" }, "Esta actividad es para reflexionar; no es una medición científica ni un diagnóstico. Las dos comandas son distintas y la práctica de la primera ronda influye en la segunda."),
      el("details", {}, el("summary", {}, "Ver las dos comandas"), el("div", { class: "dos" }, hojaComanda(1), hojaComanda(2))),
      el("p", { class: "ref" }, "Ambiente de cocina: video «[FREE] Sonido de cocina de restaurante de comida rápida | Efecto de sonido»."),
      el("h3", {}, "Referencia"),
      el("p", { class: "ref" }, "Palmero, F., Gómez, C., Carpi, A., Díez, J. L., Martínez, R., & Guerrero, C. (2004). De ciertas relaciones en psicología de la motivación y la emoción. ", el("em", {}, "EduPsykhé, 3"), "(1), 19-57."),
      el("div", { class: "acciones" }, boton("Copiar mi resultado", copiar), boton("Jugar de nuevo", inicio, "boton suave")),
      respaldo, aviso));
}

/* ---------- Arranque ---------- */
document.getElementById("sonido").addEventListener("click", (ev) => {
  estado.sonido = !estado.sonido;
  ev.currentTarget.textContent = `Sonido: ${estado.sonido ? "sí" : "no"}`;
  ev.currentTarget.setAttribute("aria-pressed", String(estado.sonido));
  audio.silenciar(!estado.sonido);
});
inicio();
