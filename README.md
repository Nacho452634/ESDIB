# Cafè Pendent

Web que conecta generaciones con encuentros en cafeterías y actividades por Mallorca.
Servidor en Node.js (Express), datos en MongoDB y despliegue en Azure App Service.

## Arrancar en local

```bash
npm install
npm run dev
```

La web queda en <http://localhost:4000> y el panel en <http://localhost:4000/admin.html>.
No la abras con Live Server (puerto 5500): solo sirve los archivos, sin la API, y ni el
panel ni el formulario funcionan. Sin base de datos también funciona: muestra
el catálogo de `data/seed.js`, pero no se pueden enviar inscripciones.

Para conectar con MongoDB, copia `.env.example` como `.env` y rellena los valores.
El archivo `.env` contiene contraseñas y no se sube a GitHub.

## Acceder al backend

| Qué | Dónde |
| --- | --- |
| Estado del servidor | `/api/health` (`mongo: true` si hay base de datos) |
| Inscripciones recibidas | `/api/inscripciones` (pide contraseña) |
| Fotos subidas | `/api/fotos` (lista) y `/api/fotos/<id>` (imagen) |
| Actividades, perfiles, lugares, feed y cafeterías | `/api/activities`, `/api/profiles`, `/api/places`, `/api/feed`, `/api/cafes` |

En `/api/inscripciones` el navegador pide usuario y contraseña: el usuario puede ser
cualquiera y la contraseña es el valor de `FORM_PASSWORD`. Apuntarse desde el formulario no pide contraseña; crear (`POST`) o
borrar (`DELETE`) cualquier otro dato sí.

### Subir una foto

Necesita MongoDB y Azure Blob Storage configurados:

```bash
curl -u admin:CONTRASEÑA -F files=@foto.jpg -F descripcion="Taller de cocina" http://localhost:4000/api/fotos
```

La respuesta incluye `ruta` (`/api/fotos/<id>`): úsala como campo `foto` al crear una
actividad, un perfil, un lugar o una publicación.

## Fechas de las actividades

En el panel, cada actividad puede tener primer día, último día y días de la semana:

| Ejemplo | Qué rellenar |
| --- | --- |
| Obra de teatro o exposición | Primer y último día |
| Mercadillo semanal | Solo los días de la semana |
| Mirador, museo… | Nada: es permanente |

Al pasar el último día deja de verse en la portada, el mapa y el formulario, y el servidor
no acepta más inscripciones. En el panel sigue saliendo como "caducada": para repetirla,
cambia las fechas. El lugar debe escribirse igual que en "Lugares del mapa". La regla está
en `public/js/vigencia.js`.

### Varias actividades en un mismo lugar

El segundo desplegable del formulario muestra todas las actividades vigentes del lugar elegido.
Para añadir otra, crea en el panel una actividad con el mismo lugar. Si son muchas, añádelas
a `data/agenda.js` y ejecuta `npm run agenda` (con `-- --probar` solo enseña lo que haría)
y después `npm run datos`. En la portada sale una tarjeta por lugar, con la que antes termina.

## Cambiar contenidos

1. Edita `data/seed.js` (actividades, perfiles, lugares, feed).
2. Ejecuta `npm run datos` para regenerar `public/js/data.js`.

Si añades una foto, apunta su autoría en `public/creditos.html`.

## Estructura

```
server.js            Arranque del servidor
src/                 Código del servidor
  config.js          Variables de entorno
  db.js              Conexión a MongoDB
  seguridad.js       Cabeceras y contraseña
  validacion.js      Comprobación de los datos recibidos
  catalogo.js        Mezcla data/seed.js con MongoDB
  almacenamiento.js  Azure Blob Storage
  rutas/             Rutas de la API
  limite.js          Límite de intentos y envíos por IP
data/seed.js         Contenidos de la web
data/agenda.js       Actividades con fecha
tests/               Comprobaciones (npm test)
scripts/             Tareas (npm run datos, npm run agenda, npm run seed)
public/              Web: HTML, css/, js/ e img/
```

## Publicar

Al subir cambios a `main`, GitHub Actions despliega en Azure.

- Descargar lo último: `git pull`
- Guardar y subir: `git add .`, `git commit -m "mensaje"` y `git push`
