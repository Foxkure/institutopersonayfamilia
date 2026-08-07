# Reapertura de 72 horas — $4,500 en ambos diplomados

**Fecha:** 2026-08-06
**Estado:** aprobado (diseño)

## Objetivo

Reabrir el precio de $4,500 MXN en los dos diplomados durante **72 horas exactas**,
desde el **jueves 6 de agosto de 2026 a las 22:00 CDMX** hasta el **domingo 9 de
agosto de 2026 a las 22:00 CDMX**. La ventana arranca justo al terminar el
seminario de esa noche (20:00–22:00). Al cerrarse, las páginas vuelven solas a
$6,000.

## Estado actual (verificado)

- `curso-pareja.html` y `curso-desarrollo.html` están hoy en **fase-2** y muestran
  **$6,000**: `data-price-deadline="2026-08-02T05:59:59Z"` (1 ago 23:59 CDMX) ya pasó.
- El motor `JS/lanzamiento.js` solo conoce una fecha de fin. `getPhase(now, deadline, event)`:
  `now < deadline → 1`, `now < event → 2`, si no `3`. **No existe** el concepto de inicio,
  así que mover la fecha de fin a agosto 9 encendería el precio de $4,500 en el momento
  del deploy, no a las 22:00.
- 10 pruebas del motor pasan (`node --test JS/lanzamiento.test.js`).
- Los inicios de cada diplomado no cambian: Desarrollo 11 ago, Pareja 12 ago (20:00 CDMX).

## Fechas (verificadas contra `America/Mexico_City`)

| Concepto | ISO (UTC) | CDMX |
|---|---|---|
| Inicio de la oferta | `2026-08-07T04:00:00Z` | jue 6 ago, 22:00 |
| Fin de la oferta | `2026-08-10T04:00:00Z` | dom 9 ago, 22:00 |
| Inicio Desarrollo | `2026-08-12T02:00:00Z` | mar 11 ago, 20:00 |
| Inicio Pareja | `2026-08-13T02:00:00Z` | mié 12 ago, 20:00 |

Ventana medida: 72.0 horas. CDMX = UTC-6, por lo que las 22:00 CDMX caen en el
**día UTC siguiente** — la trampa de fechas ya documentada en este proyecto.

## Diseño

### 1. Motor: atributo `data-price-start`

`JS/lanzamiento.js` acepta un `data-price-start` **opcional** en `<body>`.
`getPhase` recibe un cuarto argumento opcional, de modo que las 10 pruebas
existentes (que lo llaman con tres) siguen pasando sin tocarse:

```js
function getPhase(now, deadline, event, start) {
  if (now >= event) return 3;
  if (!isNaN(start) && now < start) return 2;  // antes de la ventana: precio normal
  if (now < deadline) return 1;
  return 2;
}
```

El orden cambia (evento primero) pero es equivalente al anterior siempre que
`deadline <= event`, que se cumple en ambas páginas.

En fase-2 el contador ya apunta al inicio del diplomado, así que antes de las
22:00 la página dice con verdad "El diplomado comienza en…". El `tick()` corre
cada segundo, por lo que la página se enciende sola a las 22:00:00 **sin deploy
ni intervención**.

Se agrega el override `?fase=1` (hoy solo existen `?fase=2` y `?fase=3`) para
poder revisar la oferta antes de que esté viva.

Pruebas nuevas en `JS/lanzamiento.test.js`: antes del inicio → 2; justo en el
inicio → 1; dentro de la ventana → 1; en el fin → 2; después del evento → 3;
y sin `start` el comportamiento previo se conserva.

### 2. Las dos páginas

```html
<body class="fase-2"
      data-price-start="2026-08-07T04:00:00Z"
      data-price-deadline="2026-08-10T04:00:00Z"
      data-event-start="...">   <!-- sin cambio -->
```

La clase inicial pasa de `fase-1` a `fase-2`. Es el modo de fallo seguro: si el
JS se rompe o se bloquea, la página muestra $6,000 en vez de prometer un
descuento que no está vivo.

### 3. Copia — "oferta de reapertura"

Ambos archivos tienen exactamente las mismas cadenas fase-1 (cambian solo los
números de línea). Cambios por página:

| Actual | Nueva |
|---|---|
| `25% de descuento · Promoción válida hasta el 1 de agosto · Asegura tu lugar` | `Reabrimos el precio de lanzamiento · Solo 72 horas · Asegura tu lugar` |
| `Lanzamiento` (badge del hero) | `Reapertura` |
| `El precio de lanzamiento termina en:` | `La oferta de reapertura termina en:` |
| `Quiero inscribirme al precio de lanzamiento` | `Quiero inscribirme al precio de reapertura` |
| `Precio de lanzamiento $4,500 · aprovéchalo antes del 1 de agosto.` | `Precio de reapertura $4,500 · solo por 72 horas.` |
| `Precio de lanzamiento` (etiqueta ×2) | `Precio de reapertura` |
| `Aprovéchalo antes del 1 de agosto.` | `Termina el domingo 9 de agosto a las 10:00 pm.` |
| `Asegura tu lugar al precio de lanzamiento.` | `Asegura tu lugar al precio de reapertura.` |
| `Promoción válida del 13 de julio al 1 de agosto de 2026.` | `Oferta de reapertura: del 6 al 9 de agosto de 2026 (72 horas).` |
| `El precio de lanzamiento termina en` (tarjeta de compra) | `La oferta de reapertura termina en` |
| `Lanzamiento termina en` (barra flotante) | `La oferta termina en` |

Sin cambios: los montos, el `$6,000` tachado, `o 3 pagos mensuales de $1,500`,
`Inscribirme por $4,500`, el contador y toda la copia de fase-2 y fase-3.

### 4. Corrección: $4,500 incondicional

Dos bloques quedaron fuera del sistema de fases y hoy, en fase-2, contradicen a
la tarjeta ($6,000):

- Bloque de transferencia: `curso-pareja.html:375`, `curso-desarrollo.html:390`
- Respuesta del FAQ "¿Cómo funcionan los tres pagos?": `curso-pareja.html:482`,
  `curso-desarrollo.html:477`

Se parten en variantes `solo-fase-1` / `solo-fase-2` para que sigan a la tarjeta
en ambas fases: fase-1 mantiene el texto actual ($4,500 y 3 pagos mensuales de
$1,500); fase-2 dice **$6,000 y 3 pagos mensuales de $2,000** (confirmado por el
dueño; es además la cifra que el sitio publicaba cuando el precio era $6,000).

Por coherencia, se agrega también la línea `precio-mensual solo-fase-2`
—`o 3 pagos mensuales de $2,000`— bajo el monto de $6,000 en la tarjeta del hero
y en la de compra, donde hoy fase-1 tiene su línea de $1,500 y fase-2 no tiene
ninguna.

## Fuera de alcance

- **Sin cambios en el backend.** El monto cobrado lo decide Railway.
- `seminario.html`, `diplomados.html` e `index.html` no se tocan.
- El valor `4500` del pixel de Meta (`ViewContent`) queda como está: ya era fijo
  antes de este cambio y es una aproximación para atribución, no un precio.

## Riesgo operativo (dueño, manual)

La ventana es **solo de despliegue visual**. El cobro depende de dos cambios
manuales de variables de entorno en Railway:

1. **Hoy jue 6 ago, 22:00 CDMX** → `PRICE_PAREJA=4500` y `PRICE_DESARROLLO=4500`
2. **Dom 9 ago, 22:00 CDMX** → ambas de vuelta a `6000`

Si el paso 1 se hace tarde: la página muestra $4,500 y Mercado Pago cobra $6,000
(cobro de más). Si el paso 2 se hace tarde: se cobra $4,500 con la oferta ya
cerrada. Solo son valores de entorno; no hay que redesplegar código de backend.

## Verificación

- `node --test JS/lanzamiento.test.js` — las 10 pruebas previas más las nuevas.
- Preview de Vercel con `?fase=1` (oferta), `?fase=2` (antes/después) y `?fase=3`.
- Sin parámetro, antes de las 22:00 la página debe mostrar **$6,000**.
- Revisar que el bloque de transferencia y el FAQ concuerden con la tarjeta en
  cada fase.
