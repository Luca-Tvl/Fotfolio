# Fotfolio

Plataforma web para fotógrafos y creadores visuales que permite registrar cuentas, crear **múltiples portfolios fotográficos** por usuario, diseñar cada galería sobre una **grilla Bento personalizable** (arrastrando y redimensionando el tamaño de cada foto), configurar datos de contacto y compartir el trabajo públicamente.

## Características principales

- **Múltiples portfolios por usuario**: creá colecciones independientes (ej. Retratos, Paisajes, Arquitectura) públicas o en borrador privado.
- **Editor interactivo de grilla Bento (12 columnas)**:
  - Subida múltiple de fotos (*drag & drop* o selector) con detección automática de proporción inicial.
  - Arrastrar y soltar para cambiar ubicación (`x, y`) y redimensionar libremente ancho y alto (`w × h`), además de ajustes rápidos (`1:1`, `6×4`, `4×6`, `8×6`, `12×6`).
  - Ajuste por foto entre `Cover` (llenar bloque) y `Contain` (mostrar foto completa), más título y descripción/EXIF.
  - Personalización por portfolio: tema `Oscuro` o `Claro`, espaciado entre fotos (`gap`), altura de fila y modo de auto-compactación o posición libre con espacios en blanco.
- **Información de contacto y perfil público (`/u/[username]`)**: biografía, foto de perfil, ubicación, email público, teléfono/WhatsApp, Instagram y sitio web.
- **Acceso público y Explorar (`/`)**: galería de exploración con buscador en tiempo real y visor **Lightbox** a pantalla completa con navegación por teclado.

## Cómo iniciar el proyecto en local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Sincronizar base de datos SQLite y cargar datos de demostración (opcional):
   ```bash
   npm run db:push
   npm run db:seed
   ```
3. Iniciar servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Abrir `http://localhost:3000`.

### Cuentas de demostración incluidas en el seed
- **Usuario**: `sofiamendez` (o `sofia@fotfolio.demo`) — **Contraseña**: `demo1234`
- **Usuario**: `mateorivas` (o `mateo@fotfolio.demo`) — **Contraseña**: `demo1234`
