# Guille Hnos. — Propuesta de Rediseño Web (v3 · Experiencia 3D)

Propuesta de nuevo sitio web institucional y comercial para **Guille Hnos. (Citrus Guille)** — productores, empacadores y exportadores de cítricos de Villa del Rosario, Entre Ríos, Argentina.

## Vista previa en vivo

Publicado con GitHub Pages en:
`https://emilianozarza.github.io/GuilleHnos/`

## Características principales (v3 — Cálida, Táctil y 3D)

- **Mandarina interactiva en 3D (Hero)**: construida en tiempo real con **Three.js** (`vendor/three.module.min.js`, servido localmente sin dependencias CDN externas), textura procedural de cáscara cítrica con poros de aceite esencial, acabado *clearcoat*, cáliz, tallo curvo, dos hojas verdes brillantes en 3D, gotas de rocío orbitales, sombra de contacto, giro con inercia al arrastrar y parallax con el cursor.
- **Configurador 3D de Variedades**: al alternar entre **Común Criolla, Murcott, Nova, Dancy y Encore**, el modelo 3D transforma en vivo su relación de achatamiento, calibre, color, rugosidad y brillo, acompañado por un impulso de giro y perfiles comerciales animados.
- **Profundidad espacial y tarjetas con inclinación 3D (`[data-tilt]`)**: tarjetas táctiles con perspectiva 3D, reflejo especular que sigue el cursor y elementos flotantes en el eje Z (`translateZ`) en pilares, proceso productivo, canales de comercialización y fotografía.
- **Bilingüe real ES / EN**: traducción instantánea de toda la interfaz, metadatos y controles 3D.
- **Optimización y fallback**: imágenes JPEG optimizadas (reducción de ~4.3 MB a ~1.2 MB) y respaldo visual automático si WebGL no está disponible.
- **Correcciones técnicas respecto a `citrusguille.com.ar`**: teléfonos y correo reales clickeables, botón flotante de WhatsApp, enlace directo a Instagram (`@guille.hnos`) y tarjeta audiovisual hacia el canal oficial de YouTube en lugar del video bloqueado.

## Tecnologías

- HTML5 semántico
- Vanilla CSS (variables, Grid/Flexbox, `preserve-3d`)
- JavaScript (ES Modules)
- Three.js r169 (empaquetado localmente en `vendor/`)
- Listo para GitHub Pages (`.nojekyll` incluido)

## Novedades v3.3
- **Globo 3D de exportación** (`globe3d.js`, Three.js): continentes en puntos generados desde una máscara liviana (`assets/land-mask.png`, ~4 KB), ruta nacional Villa del Rosario → Mercado Central / Puerto BA y rutas de exportación ilustrativas animadas. Se puede girar arrastrando y vuelve solo a la vista inicial.
- **Movimiento ligado al scroll** en las mandarinas 3D del Hero (giro, elevación y leve alejamiento al bajar). Respeta `prefers-reduced-motion`.
