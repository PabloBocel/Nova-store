# NOVA Store

Aplicación web de catálogo de productos desarrollada en **Angular** y **Tailwind CSS** para la prueba técnica de *Programador Web y Diseñador Junior*, conectada en vivo a la API pública [DummyJSON Products](https://dummyjson.com/products).

> **URL pública:** *(pendiente de publicación en Cloudflare Pages)*

## Funcionalidades principales

- **Catálogo en vivo y navegación híbrida por categorías:** Vista inicial (`Home`) agrupada por categorías con carruseles horizontales deslizables, menú desplegable `Categories` con las 24 categorías de la API y pestañas rápidas de acceso directo.
- **Búsqueda por nombre optimizada:** Barra de búsqueda en el encabezado con *debounce* de `300 ms` y cancelación automática de peticiones previas (`switchMap`), sincronizada con parámetros de URL (`?q=`).
- **Detalle completo del producto (`/product/:id`):** Galería interactiva de imágenes, precio con porcentaje de descuento, especificaciones reales de la API (garantía, envío, política de devoluciones, disponibilidad, SKU, dimensiones, peso, pedido mínimo y etiquetas) y sección de reseñas con distribución porcentual y medias estrellas.
- **Diseño responsivo y ruta 404:** Adaptada para computadora y dispositivos móviles, con página dedicada para rutas no encontradas (`**`).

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
- **Tailwind CSS v4** (`@tailwindcss/postcss`) con tipografía **Plus Jakarta Sans** e íconos SVG de **Lucide**
- `src/app/models/` — Interfaces tipadas del esquema DummyJSON
- `src/app/services/` — Consumo HTTP (`ProductService`) y estado compartido de búsqueda/categorías (`SearchStateService`)
- `src/app/components/` — `HeaderComponent`, `FooterComponent`, `ProductCardComponent`, `StarRatingComponent`
- `src/app/pages/` — `CatalogComponent`, `ProductDetailComponent`, `NotFoundComponent`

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
