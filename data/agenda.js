/* =========================================================
   CAFÈ PENDENT · Agenda: actividades con fecha
   Son las distintas cosas que se pueden hacer en un mismo lugar (el segundo
   desplegable del formulario). Se suman a las actividades de data/seed.js.

   Para añadir más: copia una línea, ejecuta `npm run agenda` (las sube a MongoDB)
   y `npm run datos`. También se pueden crear desde el panel.
   - "lugar" tiene que ser igual que el nombre del lugar en el mapa.
   - fechaInicio, fechaFin y dias: ver public/js/vigencia.js

   Fechas consultadas el 01/01/2027. Los programas cambian: conviene repasarlas.
   ========================================================= */

const CAIXAFORUM = { lugar: 'CaixaForum Palma', web: 'https://caixaforum.org/es/palma', foto: 'img/actividades/arte.jpg' };
const PRINCIPAL = { lugar: 'Teatre Principal de Palma', web: 'https://www.teatreprincipal.com', foto: 'img/sitios/teatro-butacas.jpg' };
const XESC = { lugar: 'Teatre Municipal Xesc Forteza', web: 'https://palmacultura.es/activitats-teatre-municipal-xesc-forteza', foto: 'img/sitios/teatro-escena.jpg' };
const AUDITORIUM = { lugar: 'Auditòrium de Palma', web: 'https://auditoriumpalma.com', foto: 'img/sitios/concierto.jpg' };
const TRUI = { lugar: 'Trui Teatre', web: 'https://www.mallorca.com/en/events/locations/trui-teatre', foto: 'img/sitios/concierto-piano.jpg' };
const SOLLERIC = { lugar: 'Casal Solleric', categoria: 'Exposición', web: 'https://www.artsmallorca.com/es/centro/casal-solleric', foto: 'img/sitios/casal-solleric.jpg' };
const MIRO = { lugar: 'Fundació Miró Mallorca', categoria: 'Exposición', web: 'https://miromallorca.com', foto: 'img/sitios/fundacio-miro.jpg' };

const elDia = (fecha) => ({ fechaInicio: fecha, fechaFin: fecha });
const entre = (fechaInicio, fechaFin, dias = []) => ({ fechaInicio, fechaFin, dias });

export const agenda = [
  // ---------- Exposiciones y museos ----------
  { id: 'caixaforum-zuloaga', ...CAIXAFORUM, categoria: 'Exposición', titulo: 'Zuloaga / Anglada-Camarasa. Dos visiones de la modernidad', descripcion: 'Dos pintores y dos maneras de mirar una misma época, para comentarlas juntos sala a sala.', ...entre('', '2027-01-10') },
  { id: 'caixaforum-naco-fabre', ...CAIXAFORUM, categoria: 'Exposición', titulo: 'Ñaco Fabré. Cántico. Lo profundo es el aire', descripcion: 'Una visita tranquila a la exposición de Ñaco Fabré, con café y conversación al terminar.', ...entre('2026-09-16', '2027-01-24') },
  { id: 'caixaforum-paleontologos', ...CAIXAFORUM, categoria: 'Taller', titulo: 'Fem de paleontòlegs (taller)', descripcion: 'Taller a partir de 8 años, ideal para ir con nietos y nietas después de ver los dinosaurios.', foto: 'img/actividades/dinosaurios.jpg', ...entre('2027-01-22', '2027-01-23') },
  { id: 'caixaforum-forma-antiqva', ...CAIXAFORUM, categoria: 'Concierto', titulo: 'De sópitu, concierto de Forma Antiqva', descripcion: 'Concierto a las 19 h en CaixaForum para escuchar en buena compañía.', foto: 'img/sitios/concierto-piano.jpg', ...elDia('2027-01-26') },
  { id: 'esbaluard-terraza', lugar: 'Es Baluard Museu', categoria: 'Mirador', titulo: 'Paseo por la muralla y vistas a la bahía', descripcion: 'Un paseo sin prisas por las terrazas del museo, sobre la antigua muralla, con la bahía de Palma delante.', web: 'https://www.esbaluard.org', foto: 'img/sitios/es-baluard.jpg' },
  { id: 'solleric-pelaires', ...SOLLERIC, titulo: 'Pelaires. Una historia interminable', descripcion: 'Un recorrido por la historia de la Galeria Pelaires en pleno Passeig del Born.', ...entre('2026-11-20', '2027-01-21') },
  { id: 'solleric-merino', ...SOLLERIC, titulo: 'Eugenio Merino. Economía de la catástrofe', descripcion: 'Una exposición que da para debatir: poder, dinero y arte contemporáneo en el Casal Solleric.', ...entre('2026-12-03', '2027-03-07') },
  { id: 'miro-chispa', ...MIRO, titulo: 'Reencontrar a Miró. La chispa mágica', descripcion: 'Veremos la obra de Miró en el lugar donde vivió y trabajó, y compartiremos lo que nos sugiere.', ...entre('2026-02-11', '2027-05-02') },
  { id: 'miro-jora', ...MIRO, titulo: 'Pedro Torres. Jora', descripcion: 'Arte contemporáneo en el Espai Cúbic de la fundación, para descubrirlo entre generaciones.', ...entre('2026-09-18', '2027-04-18') },
  { id: 'miro-alenades', ...MIRO, titulo: 'Isabel Servera. Alenades', descripcion: 'La exposición de Isabel Servera en el Espai Zero de la fundación, con paseo por los jardines.', ...entre('2026-09-18', '2027-04-18') },

  // ---------- Teatro, ópera y conciertos ----------
  { id: 'principal-tabernera', ...PRINCIPAL, categoria: 'Zarzuela', titulo: 'La tabernera del puerto', descripcion: 'La zarzuela de Pablo Sorozábal en el Teatre Principal, para quien la recuerda y para quien la descubre.', ...entre('2027-01-08', '2027-01-10', ['viernes', 'domingo']) },
  { id: 'principal-orquestra-cambra', ...PRINCIPAL, categoria: 'Concierto', titulo: 'Orquestra de Cambra de Mallorca', descripcion: 'La orquesta celebra sus diez años con un concierto en el Principal.', ...elDia('2027-01-23') },
  { id: 'principal-jardin-quemado', ...PRINCIPAL, categoria: 'Teatro', titulo: 'El jardín quemado', descripcion: 'Una obra de Juan Mayorga para comentar después con un café.', ...elDia('2027-01-24') },
  { id: 'principal-orlando', ...PRINCIPAL, categoria: 'Ópera', titulo: 'Orlando furioso', descripcion: 'La ópera de Vivaldi en el Teatre Principal. ¿Será tu primera ópera o la número cien?', ...entre('2027-02-17', '2027-02-21', ['miercoles', 'viernes', 'domingo']) },
  { id: 'principal-pascua', ...PRINCIPAL, categoria: 'Concierto', titulo: 'Concierto de Pascua', descripcion: 'El concierto de Pascua del Teatre Principal, a las 20 h.', ...elDia('2027-03-24') },
  { id: 'principal-pierrot', ...PRINCIPAL, categoria: 'Concierto', titulo: 'Pierrot Lunaire', descripcion: 'La obra de Schoenberg, a las 20 h: música diferente para salir con ganas de hablar.', ...elDia('2027-04-28') },
  { id: 'principal-butterfly', ...PRINCIPAL, categoria: 'Ópera', titulo: 'Madama Butterfly', descripcion: 'Uno de los grandes títulos de Puccini para cerrar la temporada de ópera en compañía.', ...entre('2027-06-14', '2027-06-20', ['lunes', 'miercoles', 'viernes', 'domingo']) },
  { id: 'xesc-durcal', ...XESC, categoria: 'Teatro musical', titulo: 'Rocío Dúrcal es inolvidable', descripcion: 'Las canciones de siempre, a las 20 h. Se admite cantar por lo bajo.', ...elDia('2027-01-23') },
  { id: 'xesc-celda-8', ...XESC, categoria: 'Teatro', titulo: 'Celda 8', descripcion: 'El Grup de Teatre Jutipiri en el Xesc Forteza: viernes a las 20 h y sábado a las 18 h.', ...entre('2027-02-05', '2027-02-06') },
  { id: 'xesc-banda-municipal', ...XESC, categoria: 'Concierto', titulo: "Banda Municipal de Palma: Escolta'm", descripcion: 'Concierto a las 18 h sobre la música como voz contra el acoso escolar. Perfecto para ir varias generaciones.', foto: 'img/sitios/concierto.jpg', ...elDia('2027-02-20') },
  { id: 'xesc-tabu', ...XESC, categoria: 'Monólogo', titulo: 'Tabú, de Dani Alés', descripcion: 'Monólogo a las 20 h para reírse juntos de lo que no se suele decir.', ...elDia('2027-03-12') },
  { id: 'auditorium-ghibli', ...AUDITORIUM, categoria: 'Concierto', titulo: 'Studio Ghibli Experience', descripcion: 'La música de las películas de Ghibli, a las 19 h: que los jóvenes la expliquen a los mayores.', ...elDia('2027-01-17') },
  { id: 'auditorium-simfonica-enero', ...AUDITORIUM, categoria: 'Concierto', titulo: 'Orquestra Simfònica Illes Balears', descripcion: 'Concierto de la Simfònica a las 20 h en el Auditòrium.', ...elDia('2027-01-21') },
  { id: 'auditorium-simfonica-marzo', ...AUDITORIUM, categoria: 'Concierto', titulo: 'Orquestra Simfònica Illes Balears', descripcion: 'Concierto de la Simfònica a las 20 h en el Auditòrium.', ...elDia('2027-03-04') },
  { id: 'auditorium-abba', ...AUDITORIUM, categoria: 'Concierto', titulo: 'ABBA Generation', descripcion: 'Las canciones de ABBA a las 20.30 h. Aquí no hay edad que valga.', ...elDia('2027-02-19') },
  { id: 'auditorium-bonet', ...AUDITORIUM, categoria: 'Concierto', titulo: 'Maria del Mar Bonet', descripcion: 'Una voz imprescindible de Mallorca, a las 20.30 h.', ...elDia('2027-02-26') },
  { id: 'auditorium-galaxias', ...AUDITORIUM, categoria: 'Concierto', titulo: 'La música de las galaxias', descripcion: 'La Film Symphony Orchestra a las 20.30 h, para recordar juntos películas de varias épocas.', ...elDia('2027-03-13') },
  { id: 'trui-harry', ...TRUI, categoria: 'Concierto', titulo: 'Harry Sinfónico', descripcion: 'Concierto familiar a las 17 h con la música de Harry Potter.', ...elDia('2027-01-10') },
  { id: 'trui-coco', ...TRUI, categoria: 'Musical', titulo: 'Coco', descripcion: 'Musical familiar a las 17 h sobre la memoria y los abuelos.', ...elDia('2027-01-17') },
  { id: 'trui-superstar', ...TRUI, categoria: 'Musical', titulo: 'Jesucristo Superstar', descripcion: 'El clásico de los setenta, a las 20 h.', ...elDia('2027-03-24') },
  { id: 'trui-mecano', ...TRUI, categoria: 'Concierto', titulo: 'Mecano Forever', descripcion: 'Las canciones de Mecano a las 19 h, para recordarlas o estrenarlas.', ...elDia('2027-05-01') },

  // ---------- Mercados: solo sus días ----------
  { id: 'mercat-sineu', lugar: 'Mercat de Sineu', categoria: 'Mercado', titulo: 'Mañana de mercado en Sineu', descripcion: 'El mercado de los miércoles, de 8 a 13 h: puestos, producto local y un café en la plaza.', web: 'https://www.mallorca.com/es/agenda/mercats/wochenmarkt-sineu', foto: 'img/sitios/sineu.jpg', dias: ['miercoles'] },
  { id: 'mercat-santanyi', lugar: 'Mercat de Santanyí', categoria: 'Mercado', titulo: 'Mañana de mercado en Santanyí', descripcion: 'Miércoles y sábados por la mañana, el pueblo se llena de puestos para pasear y charlar.', web: 'https://thecalendarmallorca.com/es/weekly-markets-in-mallorca-2026/', foto: 'img/sitios/santanyi.jpg', dias: ['miercoles', 'sabado'] },
  { id: 'mercat-olivar', lugar: "Mercat de l'Olivar", categoria: 'Mercado', titulo: 'Compra y aperitivo en el mercado', descripcion: 'De lunes a sábado: hacemos la compra juntos y nos quedamos al aperitivo. Domingos cerrado.', web: 'https://www.mercatolivar.com', foto: 'img/sitios/mercat-olivar.jpg', dias: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'] },

  // ---------- Deporte ----------
  { id: 'trote-sant-antoni', lugar: 'Hipòdrom de Manacor', categoria: 'Carreras', titulo: 'Carreras de Sant Antoni', descripcion: 'La jornada de trote de Sant Antoni, con ambiente de fiesta en Manacor.', web: 'https://www.mallorca.com/en/magazin/news/trotting-races-mallorca', foto: 'img/sitios/hipodromo-trote.jpg', ...elDia('2027-01-17') },
  { id: 'trote-sant-sebastia', lugar: 'Hipòdrom de Son Pardo', categoria: 'Carreras', titulo: 'Diada de Sant Sebastià', descripcion: 'Trote en Son Pardo el día del patrón de Palma.', web: 'https://www.mallorca.com/en/magazin/news/trotting-races-mallorca', foto: 'img/sitios/hipodromo.jpg', ...elDia('2027-01-20') },
];
