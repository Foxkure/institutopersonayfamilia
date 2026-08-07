# Reapertura 72h $4,500 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reopen the $4,500 price on both diplomados for exactly 72 hours, from Thu Aug 6 2026 22:00 CDMX to Sun Aug 9 2026 22:00 CDMX, with the pages switching themselves on and off with no deploy at either boundary.

**Architecture:** `JS/lanzamiento.js` gains an optional `data-price-start` attribute so it understands a window rather than only a deadline. Both landing pages declare the window in `<body>` and default to `fase-2` ($6,000) so a JS failure never promises a discount. Copy is reframed as an "oferta de reapertura", and two price mentions that sit outside the phase system are made phase-aware.

**Tech Stack:** Vanilla JS (no build step), `node --test` for the engine, static HTML/CSS. Backend untouched.

## Global Constraints

- Window start: `2026-08-07T04:00:00Z` = jue 6 ago 2026, 22:00 CDMX.
- Window end: `2026-08-10T04:00:00Z` = dom 9 ago 2026, 22:00 CDMX. Exactly 72.0 h.
- `data-event-start` must NOT change: Pareja `2026-08-13T02:00:00Z`, Desarrollo `2026-08-12T02:00:00Z`.
- CDMX = UTC-6, so 22:00 CDMX falls on the **next UTC day**. Verify any date with `toLocaleString('es-MX', {timeZone:'America/Mexico_City'})`.
- The existing 10 tests in `JS/lanzamiento.test.js` call `getPhase` with three arguments and must keep passing **unmodified**.
- Prices in copy: fase-1 `$4,500` with `o 3 pagos mensuales de $1,500`; fase-2 `$6,000` with `o 3 pagos mensuales de $2,000`.
- No backend changes. No changes to `seminario.html`, `diplomados.html`, `index.html`.
- Both diplomado pages carry identical fase-1 strings; every copy edit applies to both files.

---

### Task 1: Teach the engine a start boundary

**Files:**
- Modify: `JS/lanzamiento.js`
- Test: `JS/lanzamiento.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `getPhase(nowMs, deadlineMs, eventMs, startMs)` — `startMs` optional; when it is `undefined` or `NaN` the function behaves exactly as before. Returns `1 | 2 | 3`. The DOM wiring reads `data-price-start` off `<body>` and supports `?fase=1`.

- [ ] **Step 1: Write the failing tests**

Append to `JS/lanzamiento.test.js` (keep the existing `DEADLINE` / `EVENT` constants and all existing tests untouched):

```js
const START = Date.UTC(2026, 7, 7, 4, 0, 0);   // 6 ago 2026 22:00 CDMX
const END   = Date.UTC(2026, 7, 10, 4, 0, 0);  // 9 ago 2026 22:00 CDMX
const INICIO = Date.UTC(2026, 7, 13, 2, 0, 0); // 12 ago 2026 20:00 CDMX (Pareja)

test('getPhase: before the window opens = 2 (precio normal)', () => {
    assert.strictEqual(getPhase(START - 1, END, INICIO, START), 2);
});
test('getPhase: exactly at the start = 1', () => {
    assert.strictEqual(getPhase(START, END, INICIO, START), 1);
});
test('getPhase: inside the window = 1', () => {
    assert.strictEqual(getPhase(START + 3600000, END, INICIO, START), 1);
});
test('getPhase: at the end of the window = 2', () => {
    assert.strictEqual(getPhase(END, END, INICIO, START), 2);
});
test('getPhase: after the window, before the course = 2', () => {
    assert.strictEqual(getPhase(END + 3600000, END, INICIO, START), 2);
});
test('getPhase: at/after course start = 3 even inside the window', () => {
    assert.strictEqual(getPhase(INICIO, END, INICIO, START), 3);
});
test('getPhase: NaN start behaves like no start', () => {
    assert.strictEqual(getPhase(START - 1, END, INICIO, NaN), 1);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test JS/lanzamiento.test.js`
Expected: FAIL. The "before the window opens" case returns `1` instead of `2`, because the current `getPhase` ignores a fourth argument.

- [ ] **Step 3: Replace `getPhase` in `JS/lanzamiento.js`**

Replace the existing three-argument function:

```js
    function getPhase(nowMs, deadlineMs, eventMs, startMs) {
        if (nowMs >= eventMs) return 3;
        if (!isNaN(startMs) && startMs != null && nowMs < startMs) return 2;
        if (nowMs < deadlineMs) return 1;
        return 2;
    }
```

Checking the event first is equivalent to the old order whenever `deadline <= event`, which holds on both pages.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test JS/lanzamiento.test.js`
Expected: PASS, 17 tests (10 existing + 7 new), 0 failures.

- [ ] **Step 5: Wire `data-price-start` into the DOM code**

In the `DOMContentLoaded` handler, read the new attribute right after `eventStart`:

```js
        var priceStart = parseDate(body.getAttribute('data-price-start')); // opcional
```

Leave the existing `if (isNaN(deadline) || isNaN(eventStart)) return;` guard exactly as it is — `priceStart` is optional and must not be part of that guard.

Extend the test override so phase 1 is previewable:

```js
            var forced = new URLSearchParams(window.location.search).get('fase');
            if (forced === '1' && !isNaN(priceStart)) offset = priceStart - Date.now() + 1000;
            if (forced === '2') offset = deadline - Date.now() + 1000;
            if (forced === '3') offset = eventStart - Date.now() + 1000;
```

And pass the new argument in `tick()`:

```js
            var phase = getPhase(n, deadline, eventStart, priceStart);
```

- [ ] **Step 6: Verify the whole suite still passes**

Run: `node --test JS/lanzamiento.test.js`
Expected: PASS, 17 tests, 0 failures.

- [ ] **Step 7: Commit**

```bash
git add JS/lanzamiento.js JS/lanzamiento.test.js
git commit -m "feat(lanzamiento): optional data-price-start so an offer can open on a schedule"
```

---

### Task 2: Reopen the offer on both diplomado pages

**Files:**
- Modify: `curso-pareja.html`
- Modify: `curso-desarrollo.html`

**Interfaces:**
- Consumes: `data-price-start` and the four-argument `getPhase` from Task 1.
- Produces: nothing consumed by later tasks.

Every edit below applies to **both** files. The fase-1 strings are byte-identical
across the two pages; only line numbers differ (the compra block sits ~15 lines
lower in `curso-desarrollo.html`).

- [ ] **Step 1: Set the window on `<body>` (line 35 in both files)**

`curso-pareja.html` — from:

```html
<body class="fase-1" data-price-deadline="2026-08-02T05:59:59Z" data-event-start="2026-08-13T02:00:00Z">
```

to:

```html
<body class="fase-2" data-price-start="2026-08-07T04:00:00Z" data-price-deadline="2026-08-10T04:00:00Z" data-event-start="2026-08-13T02:00:00Z">
```

`curso-desarrollo.html` — same change, but keep its own `data-event-start="2026-08-12T02:00:00Z"`.

The class flips `fase-1` → `fase-2`: that is the pre-JS default, and $6,000 is the safe thing to render if the script never runs.

- [ ] **Step 2: Rewrite the fase-1 copy**

Apply these exact replacements in both files:

| From | To |
|---|---|
| `25% de descuento · Promoción válida hasta el 1 de agosto · Asegura tu lugar` | `Reabrimos el precio de lanzamiento · Solo 72 horas · Asegura tu lugar` |
| `<span class="solo-fase-1">Lanzamiento<strong>` | `<span class="solo-fase-1">Reapertura<strong>` |
| `<i class="fas fa-hourglass-half"></i> El precio de lanzamiento termina en:` | `<i class="fas fa-hourglass-half"></i> La oferta de reapertura termina en:` |
| `Quiero inscribirme al precio de lanzamiento` | `Quiero inscribirme al precio de reapertura` |
| `Precio de lanzamiento $4,500 · aprovéchalo antes del 1 de agosto.` | `Precio de reapertura $4,500 · solo por 72 horas.` |
| `<span class="hero-card-etiqueta solo-fase-1">Precio de lanzamiento</span>` | `<span class="hero-card-etiqueta solo-fase-1">Precio de reapertura</span>` (occurs twice — hero card and compra card; replace both) |
| `Aprovéchalo antes del 1 de agosto.` | `Termina el domingo 9 de agosto a las 10:00 pm.` |
| `Asegura tu lugar al precio de lanzamiento.` | `Asegura tu lugar al precio de reapertura.` |
| `Promoción válida del 13 de julio al 1 de agosto de 2026.` | `Oferta de reapertura: del 6 al 9 de agosto de 2026 (72 horas).` |
| `<i class="fas fa-hourglass-half"></i> El precio de lanzamiento termina en <strong data-countdown>` | `<i class="fas fa-hourglass-half"></i> La oferta de reapertura termina en <strong data-countdown>` |
| `<i class="fas fa-hourglass-half"></i> Lanzamiento termina en <strong data-countdown-corto>` | `<i class="fas fa-hourglass-half"></i> La oferta termina en <strong data-countdown-corto>` |

Do NOT touch: the amounts, the struck-through `$6,000`, `o 3 pagos mensuales de $1,500`, `Inscribirme por $4,500`, or any `solo-fase-2` / `solo-fase-3` string.

**Case-sensitivity warning:** two rows above both end in "antes del 1 de agosto." — the microcopy uses lowercase `aprovéchalo` (line 96) and the hero anchor uses capitalised `Aprovéchalo` (line 111). Match case-sensitively and apply the full-string microcopy row first, or one replacement will swallow the other.

**Do not use `replace_all` on `Precio de lanzamiento`** — it is a substring of the `landing-microcopy` line, which has its own replacement. Replace the two `hero-card-etiqueta` spans by their full tag as written in the table.

- [ ] **Step 3: Add the fase-2 installments line**

`solo-fase-1` already has a `precio-mensual` line; fase-2 has none. In the hero card, after the fase-2 amount:

```html
                    <p class="hero-card-precio solo-fase-2">$6,000 <span class="hero-card-mxn">MXN</span></p>
                    <span class="precio-mensual solo-fase-2">o 3 pagos mensuales de $2,000</span>
```

And the same in the compra card:

```html
                        <p class="compra-monto solo-fase-2">$6,000 <span class="hero-card-mxn">MXN</span></p>
                        <span class="precio-mensual solo-fase-2">o 3 pagos mensuales de $2,000</span>
```

- [ ] **Step 4: Make the transfer block phase-aware**

`curso-pareja.html:375` / `curso-desarrollo.html:390` — this `<p>` currently states $4,500 in every phase. Replace the single paragraph with two variants:

```html
                        <p class="solo-fase-1">Puedes pagar <strong>$4,500 MXN</strong> por transferencia, o consultar los <strong>3 pagos mensuales de $1,500</strong>. Envía tu comprobante con tu nombre y correo, o escríbenos y te ayudamos:</p>
                        <p class="solo-fase-2">Puedes pagar <strong>$6,000 MXN</strong> por transferencia, o consultar los <strong>3 pagos mensuales de $2,000</strong>. Envía tu comprobante con tu nombre y correo, o escríbenos y te ayudamos:</p>
```

The surrounding `<div class="pago-alterno solo-compra">` is unchanged — `solo-compra` already hides the whole block in fase-3.

- [ ] **Step 5: Make the FAQ answer phase-aware**

`curso-pareja.html:482` / `curso-desarrollo.html:477` — replace:

```html
                            <p class="faq-respuesta">Puedes pagar $4,500 de contado o en 3 pagos mensuales de $1,500. Para activar el pago en parcialidades, escríbenos por WhatsApp y te indicamos el proceso.</p>
```

with:

```html
                            <p class="faq-respuesta solo-fase-1">Puedes pagar $4,500 de contado o en 3 pagos mensuales de $1,500. Para activar el pago en parcialidades, escríbenos por WhatsApp y te indicamos el proceso.</p>
                            <p class="faq-respuesta solo-fase-2">Puedes pagar $6,000 de contado o en 3 pagos mensuales de $2,000. Para activar el pago en parcialidades, escríbenos por WhatsApp y te indicamos el proceso.</p>
```

- [ ] **Step 6: Verify no stale dates or unconditional prices remain**

Run:

```bash
grep -n "1 de agosto\|31 de julio\|13 de julio" curso-pareja.html curso-desarrollo.html
```

Expected: no output.

```bash
grep -c "solo-fase-1" curso-pareja.html curso-desarrollo.html
```

Expected: 19 in each file (17 before, plus the split transfer paragraph and FAQ answer).

- [ ] **Step 7: Confirm the phase dates resolve to the intended CDMX wall-clock**

Run:

```bash
node -e "const f=i=>new Date(i).toLocaleString('es-MX',{timeZone:'America/Mexico_City',dateStyle:'full',timeStyle:'short'});['2026-08-07T04:00:00Z','2026-08-10T04:00:00Z','2026-08-13T02:00:00Z','2026-08-12T02:00:00Z'].forEach(x=>console.log(x,'=',f(x)));"
```

Expected: start = jue 6 ago 22:00; end = dom 9 ago 22:00; Pareja = mié 12 ago 20:00; Desarrollo = mar 11 ago 20:00.

- [ ] **Step 8: Commit**

```bash
git add curso-pareja.html curso-desarrollo.html
git commit -m "feat(diplomados): 72h reapertura at \$4,500 opening Aug 6 22:00 CDMX"
```

---

### Task 3: Verify the three phases render correctly

**Files:**
- No production files change. This task only runs and inspects.

**Interfaces:**
- Consumes: everything from Tasks 1 and 2.
- Produces: a go/no-go for deployment.

- [ ] **Step 1: Serve the site locally**

```bash
python -m http.server 8080
```

If Python is not installed, opening the files directly over `file://` is fine for this check — the phase engine is a local script with no fetch, so it behaves identically. Only the CDN font/icon requests need network.

- [ ] **Step 2: Check the default (pre-window) state**

Open `http://localhost:8080/curso-pareja.html` with no query string. Because it is before 22:00 CDMX, the page must show **$6,000**, the "Inversión" label, `o 3 pagos mensuales de $2,000`, no promo bar, and a countdown reading "El diplomado comienza en". The transfer block and the parcialidades FAQ must both say $6,000 / $2,000.

If the local clock is already past 22:00 CDMX, this state instead shows the offer — note it and check the pre-window state with the engine tests rather than the browser.

- [ ] **Step 3: Check the offer state**

Open `http://localhost:8080/curso-pareja.html?fase=1`. Expect: promo bar "Reabrimos el precio de lanzamiento · Solo 72 horas", `~~$6,000~~ $4,500`, "Precio de reapertura", "Termina el domingo 9 de agosto a las 10:00 pm.", a running countdown, "Oferta de reapertura: del 6 al 9 de agosto de 2026 (72 horas)", the floating bar reading "La oferta termina en", and $4,500 / $1,500 in both the transfer block and the FAQ.

- [ ] **Step 4: Check the post-window and closed states**

`?fase=2` must match Step 2's expectations. `?fase=3` must hide the purchase UI entirely (promo bar, prices, form, floating bar) and show the WhatsApp notice, with no blank price chip.

- [ ] **Step 5: Repeat Steps 2-4 for `curso-desarrollo.html`**

Same expectations. Confirm its countdown targets **Aug 11**, not Aug 12.

- [ ] **Step 6: Run the full engine suite one last time**

Run: `node --test JS/lanzamiento.test.js`
Expected: PASS, 17 tests, 0 failures.

---

## Deployment gate (owner decision — not part of implementation)

Merging to `main` deploys to production at `www.personayfamilia.org`.

- [ ] Owner approves the preview.
- [ ] Push to `main` **before 22:00 CDMX today**. The pages stay at $6,000 until 22:00 on their own, so deploying early is safe and is the point of the start gate.
- [ ] **Thu Aug 6, 22:00 CDMX** — set Railway `PRICE_PAREJA=4500` and `PRICE_DESARROLLO=4500`.
- [ ] **Sun Aug 9, 22:00 CDMX** — set both back to `6000`.

Late on the first flip means the page shows $4,500 while Mercado Pago charges $6,000. Late on the second means charging $4,500 after the offer closed. These are env-var edits only; no backend redeploy.
