/* =========================================================
   CAFÈ PENDENT · Datos de ejemplo
   Aquí se cambian los perfiles y los lugares del mapa.
   - foto: ruta de la imagen (ej. 'img/perfiles/antonio.jpg').
           Si se deja vacío ('') se ve un cuadro gris.
   - Las coordenadas (lat / lng) de los lugares son aproximadas:
     ajústalas con las reales (clic derecho en Google Maps > copiar coordenadas).
   ========================================================= */
window.CP_DATA = {

  /* ---------- Perfiles recomendados ---------- */
  profiles: [
    {
      id: 'antonio',
      nombre: 'Antonio Pérez',
      bio: 'Gran jugador de ajedrez y dominó. Siempre de buen humor.',
      foto: '',
      edad: 78,
      intereses: 'Ajedrez, dominó, charlar',
      lugar: 'CaixaForum',
      actividad: 'Dinosaurios de la Patagonia',
      disponibilidad: '12/01/2027',
      gmail: 'antonio@ejemplo.com',
      telefono: '600 000 001'
    },
    {
      id: 'carmen',
      nombre: 'Carmen López',
      bio: 'Jubilada, le encanta pasear por el retiro y leer libros.',
      foto: '',
      edad: 72,
      intereses: 'Pasear, leer, cafés',
      lugar: 'Es Baluard',
      actividad: 'Arte para reflexionar',
      disponibilidad: '14/01/2027',
      gmail: 'carmen@ejemplo.com',
      telefono: '600 000 002'
    },
    {
      id: 'javier',
      nombre: 'Javier Castro',
      bio: 'Estudiante de Arquitectura, busca compañía para ir a exposiciones.',
      foto: '',
      edad: 21,
      intereses: 'Arte, arquitectura, fotografía',
      lugar: 'CaixaForum',
      actividad: 'Dinosaurios de la Patagonia',
      disponibilidad: '12/01/2027',
      gmail: 'javier@ejemplo.com',
      telefono: '600 000 003'
    },
    {
      id: 'lucia',
      nombre: 'Lucía Martín',
      bio: 'Le gusta cocinar y descubrir nuevas cafeterías por su barrio.',
      foto: '',
      edad: 24,
      intereses: 'Cocinar, cafeterías, croché',
      lugar: 'Centre Flassaders',
      actividad: 'Entre hilos y recuerdos',
      disponibilidad: '19/01/2027',
      gmail: 'lucia@ejemplo.com',
      telefono: '600 000 004'
    }
  ],

  /* ---------- Lugares del mapa ----------
     tipo: 'cafeteria' | 'residencia' | 'actividad'                */
  places: [
    /* Cafeterías */
    { id: 'arabay',   tipo: 'cafeteria',  nombre: 'Arabay', direccion: 'Carrer del Sindicat, 5, 07002 Palma, Illes Balears', valoracion: 4, lat: 39.5745, lng: 2.6511, web: '', foto: '' },
    { id: 'mdq',      tipo: 'cafeteria',  nombre: 'MDQ', direccion: 'Dirección de la cafetería, Palma', valoracion: 4, lat: 39.5686, lng: 2.6406, web: '', foto: '' },
    { id: 'pes',      tipo: 'cafeteria',  nombre: 'Es Pes de sa Palla', direccion: 'Dirección de la cafetería, Palma', valoracion: 5, lat: 39.5725, lng: 2.6492, web: '', foto: '' },
    { id: 'cafe4',    tipo: 'cafeteria',  nombre: 'Cafetería 4', direccion: 'Dirección de la cafetería, Palma', valoracion: 4, lat: 39.5690, lng: 2.6530, web: '', foto: '' },

    /* Residencias */
    { id: 'res1',     tipo: 'residencia', nombre: 'Residencia 1', direccion: 'Dirección de la residencia, Palma', valoracion: 4, lat: 39.5810, lng: 2.6560, web: '', foto: '' },
    { id: 'res2',     tipo: 'residencia', nombre: 'Residencia 2', direccion: 'Dirección de la residencia, Palma', valoracion: 5, lat: 39.5650, lng: 2.6450, web: '', foto: '' },
    { id: 'res3',     tipo: 'residencia', nombre: 'Residencia 3', direccion: 'Dirección de la residencia, Palma', valoracion: 4, lat: 39.5760, lng: 2.6390, web: '', foto: '' },
    { id: 'res4',     tipo: 'residencia', nombre: 'Residencia 4', direccion: 'Dirección de la residencia, Palma', valoracion: 3, lat: 39.5700, lng: 2.6620, web: '', foto: '' },

    /* Espacios con actividades */
    { id: 'caixaforum', tipo: 'actividad', nombre: 'CaixaForum Palma', direccion: 'Plaça de Weyler, 3, 07001 Palma, Illes Balears', valoracion: 5, lat: 39.5734, lng: 2.6503, web: 'https://caixaforum.org/es/palma', foto: '' },
    { id: 'baluard',    tipo: 'actividad', nombre: 'Es Baluard Museu', direccion: 'Plaça Porta de Santa Catalina, 10, 07012 Palma, Illes Balears', valoracion: 5, lat: 39.5668, lng: 2.6365, web: 'https://www.esbaluard.org', foto: '' },
    { id: 'flassaders', tipo: 'actividad', nombre: 'Centre Flassaders', direccion: 'Carrer dels Flassaders, Palma, Illes Balears', valoracion: 4, lat: 39.5712, lng: 2.6525, web: 'https://www.palma.cat', foto: '' },
    { id: 'act4',       tipo: 'actividad', nombre: 'Espacio de ejemplo', direccion: 'Dirección del espacio, Palma', valoracion: 4, lat: 39.5780, lng: 2.6470, web: '', foto: '' }
  ]
};
