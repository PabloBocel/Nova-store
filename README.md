# NOVA Store

Aplicación web de catálogo y reservación de productos desarrollada en **Angular** y **Tailwind CSS** para la prueba técnica (*Programador Web y Diseñador Junior*), conectada en vivo a la API pública [DummyJSON Products](https://dummyjson.com/products).

> **Versión inicial (rama `main`):** https://nova-store.andresbocel0.workers.dev  
> **Rama de evolución (Prueba Técnica II):** `feature/segunda-prueba`

## Evolución en Prueba Técnica II

Sobre la base de la primera versión (manteniendo intacta la identidad visual y la rama `main`), se implementaron las siguientes mejoras:

### 1. Catálogo y navegación
- **Tarjetas de producto mejoradas (`ProductCardComponent`):** Insignias de descuento y disponibilidad (`Out` / unidades restantes), precio actual con precio anterior tachado, descripción limitada a 2 líneas en escritorio y botón directo **`Reserve`**.
- **Filtros avanzados en categoría y búsqueda:** Barra lateral izquierda en escritorio y panel inferior (*bottom sheet*) en móvil con filtros por **marca** (con opción *View all*), rango de **precio** (`From` / `To`), **In stock only**, **On sale (5%+)** y selector de ordenamiento (**Featured**, precio y calificación).
- **Inicio limpio y novedades:** `Home` mantiene el descubrimiento por carruseles horizontales deslizables y el encabezado *sticky* suma una campanita de novedades (*What's new*) junto al contador de reservaciones.

### 2. Vista detallada del producto (`/product/:id`)
- **Ficha equilibrada:** Galería de imágenes interactiva, precio con ahorro calculado (`Save $XX.XX`), selector de cantidad en línea con botón **`Reserve product`**, y bloque de garantía, envío y devoluciones.
- **Especificaciones separadas y productos relacionados:** Descripción y tabla técnica en un bloque independiente, seguidas de un carrusel horizontal de **productos relacionados** antes de la sección de reseñas.

### 3. Módulo de reservación (`/reserve/:id`)
- **Flujo en 2 pasos + página de confirmación:**
  1. **Entrega y horario:** Recogida gratuita en tienda (**Store Pickup FREE**) por defecto o envío a domicilio (**Home Delivery**), datos de contacto/dirección, notas opcionales, **calendario mensual interactivo** (bloqueando fechas pasadas) y selección de **horarios en formato 24h**.
  2. **Método de pago:** Pago al recoger/contra entrega, tarjeta de crédito/débito o transferencia bancaria.
  3. **Confirmación (Thank You page):** Vista centrada con código de confirmación único primero, tarjeta de recibo con el producto y detalles de entrega/recogida, totales y botones de acción.
- **Checkout móvil optimizado:** Resumen de pedido colapsable estilo acordeón en la parte superior en dispositivos móviles.
- **Panel `My Reservations` y persistencia:** Drawer lateral derecho en escritorio y *bottom sheet* animado en móvil, con persistencia local mediante `localStorage` (`nova_store_reservations_v2`) y opción para cancelar reservaciones.

## Funcionalidades base (v1)

- **Catálogo en vivo y navegación por categorías:** Carruseles por categoría en `Home`, menú desplegable `Categories` con las 24 categorías de la API y pestañas rápidas.
- **Búsqueda optimizada:** Barra en el encabezado con *debounce* de `300 ms` y cancelación de peticiones previas (`switchMap`), sincronizada con la URL (`?q=`).
- **Diseño responsivo y ruta 404:** Adaptada para móvil y escritorio, con página dedicada para rutas no encontradas (`**`).

## Paleta oficial aplicada

| Rol | Código hexadecimal |
| :--- | :--- |
| Primario | `#174B5B` |
| Secundario | `#329D9C` |
| Acento | `#E8A23D` |
| Fondo | `#F4F6F8` |
| Texto | `#263238` |
| Blanco | `#FFFFFF` |

## Stack y estructura

- **Angular 22** (componentes *standalone*, Signals, Router, `HttpClient` con `fetch`)
- **Tailwind CSS v4** (`@tailwindcss/postcss`) con tipografía **Plus Jakarta Sans**
- **Cloudflare Workers Static Assets** (`wrangler.jsonc` con `preview_urls: true`)
- `src/app/models/` — Interfaces tipadas del catálogo (`product.model.ts`) y reservaciones (`reservation.model.ts`)
- `src/app/services/` — Consumo HTTP (`ProductService`), estado de búsqueda/categorías (`SearchStateService`) y gestión de reservaciones con `localStorage` (`ReservationService`)
- `src/app/components/` — `HeaderComponent`, `FooterComponent`, `ProductCardComponent`, `StarRatingComponent`, `ReservationsPanelComponent`
- `src/app/pages/` — `CatalogComponent`, `ProductDetailComponent`, `ReserveComponent`, `NotFoundComponent`

## Ejecución local

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (http://localhost:4200)
npm start

# Build de producción (dist/nova-store/browser)
npm run build

# Pruebas unitarias
npm test
```
