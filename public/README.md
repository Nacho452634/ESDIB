# Cafè Pendent · Web

Abre `index.html` en el navegador (doble clic). No necesita instalar nada.

## Páginas
- `index.html`      Inicio
- `mapa.html`       Mapa (listado + mapa con filtro y buscador)
- `formulario.html` Formulario de inscripción
- `perfil.html`     Mi perfil (inscripción y perfiles guardados)
- `feed.html`       Feed (provisional, sin wireframe)

## Cómo poner tus imágenes
Todos los huecos de imagen son cuadros grises con la clase `media`.
Para poner una foto, añade el estilo al propio elemento:

    <div class="hero__media media" style="background-image:url('img/hero.jpg')"></div>

Cada hueco tiene un comentario `<!-- IMAGEN: ... -->` encima.
Las fotos de los perfiles y del mapa se ponen en `js/data.js` (campo `foto`).

## Dónde cambiar cosas
- `js/data.js`      Perfiles recomendados y lugares del mapa (coordenadas aproximadas: ajústalas).
- `css/styles.css`  Colores (variables del principio) y todo el diseño responsive.
- `js/main.js`      Navegación, scroll suave, carruseles y perfiles.
- `js/mapa.js`      Mapa. `js/formulario.js` Formulario.
- `vendor/`         Librerías incluidas (Lenis para el scroll suave, Leaflet para el mapa).

## Colores
crema #fff5e8 · vino #793c44 · granate (pie) #4a0d0c · coral #e2725c · estrella #ffce8e · gris de imagen #c4c4c4

## Importante
- Hace falta conexión a internet para las tipografías (Google Fonts) y los mapas (OpenStreetMap).
- Los perfiles guardados y la inscripción se guardan en el navegador de cada persona (no hay servidor).
