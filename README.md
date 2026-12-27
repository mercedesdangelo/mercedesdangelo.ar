# mercedesdangelo.ar

Portfolio web de **Mercedes D'Angelo** construido en HTML, CSS y JavaScript puro (sin build step), listo para **GitHub Pages** con panel de edición integrado en `/admin/`.

## Estructura

```
mercedesdangelo/
├── index.html          # Sitio público (Landing, Trabajos, Info, Contacto)
├── styles.css          # Estilos editoriales y responsive
├── app.js              # Navegación, scroll horizontal, shuffle de portadas y carga dinámica
├── 404.html            # Redirección para GitHub Pages
├── CNAME               # Dominio personalizado (mercedesdangelo.ar)
├── .nojekyll           # Desactiva Jekyll en GitHub Pages
├── content/
│   └── site.json       # Todos los textos, proyectos, portadas y datos de contacto
├── assets/
│   ├── portadas/       # Imágenes optimizadas del Landing (AVIF + JPEG fallback)
│   └── proyectos/      # Imágenes optimizadas de cada proyecto (AVIF + JPEG fallback)
└── admin/              # Panel de edición intuitivo conectado a GitHub API
    ├── index.html
    ├── admin.css
    └── admin.js
```

## Publicar en GitHub Pages

1. Creá un repositorio en GitHub (por ejemplo `mercedesdangelo.ar`).
2. Dentro de esta carpeta (`mercedesdangelo/`), conectá el remoto y subí los archivos:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/mercedesdangelo.ar.git
   git push -u origin main
   ```
3. En GitHub, andá a **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)`
4. El archivo `CNAME` ya contiene `mercedesdangelo.ar`. Verificá que el DNS de tu dominio apunte a GitHub Pages (registros `A` a las IPs oficiales de GitHub o `CNAME` según corresponda) y activá **Enforce HTTPS**.

## Cómo editar el sitio desde `/admin/`

1. Entrá a `https://mercedesdangelo.ar/admin/`.
2. Abrí la sección **Conexión con GitHub** y completá:
   - **Usuario / Organización**
   - **Repositorio**
   - **Rama** (`main`)
   - **GitHub Personal Access Token (Fine-grained)** con permiso **Contents: Read and write** solo para este repositorio.
     *(El panel incluye una guía paso a paso para crearlo en 1 minuto. El token queda guardado únicamente en tu navegador.)*
3. Hacé clic en **Probar conexión y cargar contenido**.
4. Desde las pestañas podés:
   - **Portadas (Landing):** subir nuevas portadas, editar el texto alternativo o eliminar imágenes.
   - **Trabajos (Proyectos):** crear, reordenar o eliminar proyectos, editar nombre/tipología/año y subir/reordenar sus imágenes.
   - **Textos:** editar el párrafo superior del Landing, la bio en español/inglés de Info y los metadatos SEO.
   - **Contacto:** actualizar mail, cuentas de Instagram y nota opcional.
   - **Analíticas:** configurar Google Analytics 4 (`Measurement ID`, `Property ID`, `Google OAuth Client ID` y acceso directo a Google Analytics), y consultar el resumen de visitas, usuarios únicos, países y páginas más vistas desde el panel.
5. Hacé clic en **Publicar cambios en GitHub**. Todos los cambios se suben en un único commit atómico y tu sitio se actualiza automáticamente en ~1 minuto.

## Configurar Google Analytics 4

1. Entrá a [analytics.google.com](https://analytics.google.com/) y creá una propiedad GA4 para `mercedesdangelo.ar`.
2. Copiá el **Measurement ID** (`G-XXXXXXXXXX`) desde **Administrar → Flujos de datos → Web** y el **Property ID** (solo números) desde **Administrar → Detalles de la propiedad**.
3. Pegalos en `/admin/` → pestaña **Analíticas** y publicá los cambios en GitHub. El sitio público activa el seguimiento automáticamente en cada vista (`/` Landing, `/trabajos/<proyecto>`, `/info` y apertura de Contacto).
4. *(Opcional, para ver el resumen de visitas y países dentro de `/admin/`):* en Google Cloud Console habilitá la **Google Analytics Data API**, creá un **ID de cliente OAuth 2.0 (Aplicación web)** autorizando el origen `https://mercedesdangelo.ar`, y pegalo en **Google OAuth Client ID** dentro de `/admin/` → **Analíticas**.

## Optimización de imágenes

- **Imágenes iniciales:** fueron optimizadas con `sips` en macOS generando archivos **AVIF** (primario) con fallback **JPEG** dentro de `assets/`, logrando una reducción del **82.7%** en peso total (de 19.96 MB a 3.45 MB en AVIF).
- **Imágenes subidas desde `/admin/`:** se redimensionan y comprimen automáticamente en tu navegador a **WebP** (máx. 1600px de alto en portadas, máx. 1400px de ancho en proyectos) antes de subirse a GitHub.
