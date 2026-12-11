import {
  CameraAngleId,
  CameraMission,
  CameraScene,
  LessonItem,
  QuizQuestion,
  ShotTypeId,
  VisualIdChallenge,
} from '../types';

export const ISO_VALUES = [100, 200, 400, 800, 1600, 3200, 6400] as const;

export const APERTURE_VALUES = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22] as const;

export const SHUTTER_VALUES = [
  { denom: 15, label: '1/15' },
  { denom: 30, label: '1/30' },
  { denom: 60, label: '1/60' },
  { denom: 125, label: '1/125' },
  { denom: 250, label: '1/250' },
  { denom: 500, label: '1/500' },
  { denom: 1000, label: '1/1000' },
  { denom: 2000, label: '1/2000' },
] as const;

export const CAMERA_SCENES: CameraScene[] = [
  {
    id: 'studio',
    name: 'Estudio de Cine (Tungsteno)',
    shortName: 'Estudio Cine',
    lightingCondition: 'Interior controlado · 3200K',
    targetEV: 8.0,
    description:
      'Set cinematográfico con dos focos cálidos en contraluz, neblina atmosférica y claqueta en movimiento.',
    colorTempK: 3200,
    hasFastMotion: true,
    motionLabel: 'Claqueta y micrófono boom en movimiento',
  },
  {
    id: 'night-street',
    name: 'Calle Nocturna Urbana',
    shortName: 'Nocturna',
    lightingCondition: 'Baja luz nocturna · 4100K',
    targetEV: 4.5,
    description:
      'Escena nocturna con reflejos de lluvia, farolas de fondo para bokeh y ciclista cruzando el encuadre.',
    colorTempK: 4100,
    hasFastMotion: true,
    motionLabel: 'Ciclista urbano con faro en tránsito',
  },
  {
    id: 'campus-action',
    name: 'Campus Exterior (Atardecer)',
    shortName: 'Exterior Sol',
    lightingCondition: 'Luz solar directa · 5600K',
    targetEV: 13.0,
    description:
      'Pradera universitaria iluminada por sol de tarde con estudiante lanzando balón en movimiento rápido.',
    colorTempK: 5600,
    hasFastMotion: true,
    motionLabel: 'Balón en vuelo y atleta en carrera',
  },
  {
    id: 'chiaroscuro',
    name: 'Retrato Claroscuro',
    shortName: 'Claroscuro',
    lightingCondition: 'Luz lateral suave · 4500K',
    targetEV: 6.5,
    description:
      'Retrato dramático estilo Rembrandt ideal para evaluar profundidad de campo y control de ruido ISO.',
    colorTempK: 4500,
    hasFastMotion: false,
    motionLabel: 'Partículas de polvo flotando en haz de luz',
  },
];

export const CAMERA_MISSIONS: CameraMission[] = [
  {
    id: 'mission-freeze',
    title: 'Congelar acción en exterior',
    sceneId: 'campus-action',
    objective:
      'Congela el movimiento del balón y el corredor en el campus sin quemar la imagen.',
    hint: 'Usa velocidad rápida (1/500 o superior) y compensa con apertura media y bajo ISO.',
    check: ({ iso, shutterDenom, evDelta }) => {
      const speedOk = shutterDenom >= 500;
      const expOk = Math.abs(evDelta) <= 0.65;
      const isoOk = iso <= 400;
      return {
        passed: speedOk && expOk && isoOk,
        checks: [
          {
            label: 'Obturación ≥ 1/500',
            ok: speedOk,
            detail: `Actual: 1/${shutterDenom}`,
          },
          {
            label: 'Exposición equilibrada (±0.6 EV)',
            ok: expOk,
            detail: `${evDelta >= 0 ? '+' : ''}${evDelta.toFixed(1)} EV`,
          },
          {
            label: 'Imagen limpia (ISO ≤ 400)',
            ok: isoOk,
            detail: `ISO ${iso}`,
          },
        ],
      };
    },
  },
  {
    id: 'mission-night',
    title: 'Corregir luz nocturna limpia',
    sceneId: 'night-street',
    objective:
      'Logra una exposición correcta de noche abriendo el diafragma sin disparar demasiado el ruido.',
    hint: 'Abre el diafragma a f/2.8 o más abierto (f/1.4, f/2), ajusta ISO ≤ 1600 y regula la obturación.',
    check: ({ iso, aperture, evDelta }) => {
      const apOk = aperture <= 2.8;
      const isoOk = iso <= 1600;
      const expOk = Math.abs(evDelta) <= 0.65;
      return {
        passed: apOk && isoOk && expOk,
        checks: [
          {
            label: 'Diafragma abierto (≤ f/2.8)',
            ok: apOk,
            detail: `Actual: f/${aperture}`,
          },
          {
            label: 'Ruido controlado (ISO ≤ 1600)',
            ok: isoOk,
            detail: `ISO ${iso}`,
          },
          {
            label: 'Exposición equilibrada (±0.6 EV)',
            ok: expOk,
            detail: `${evDelta >= 0 ? '+' : ''}${evDelta.toFixed(1)} EV`,
          },
        ],
      };
    },
  },
  {
    id: 'mission-bokeh',
    title: 'Bokeh cinematográfico en set',
    sceneId: 'studio',
    objective:
      'Separa al sujeto principal del fondo desenfocando las lámparas de estudio con poca profundidad de campo.',
    hint: 'Selecciona f/1.4 o f/2.0 y equilibra el exposímetro en 0 EV ajustando velocidad e ISO.',
    check: ({ aperture, evDelta }) => {
      const apOk = aperture <= 2.0;
      const expOk = Math.abs(evDelta) <= 0.65;
      return {
        passed: apOk && expOk,
        checks: [
          {
            label: 'Poca profundidad de campo (≤ f/2)',
            ok: apOk,
            detail: `Actual: f/${aperture}`,
          },
          {
            label: 'Exposición equilibrada (±0.6 EV)',
            ok: expOk,
            detail: `${evDelta >= 0 ? '+' : ''}${evDelta.toFixed(1)} EV`,
          },
        ],
      };
    },
  },
  {
    id: 'mission-trails',
    title: 'Barrido de luz creativo',
    sceneId: 'night-street',
    objective:
      'Crea una estela de movimiento visible del ciclista nocturno manteniendo una exposición balanceada.',
    hint: 'Baja la velocidad a 1/30 o 1/15 y cierra un poco el diafragma o baja el ISO para no sobreexponer.',
    check: ({ shutterDenom, evDelta }) => {
      const speedOk = shutterDenom <= 30;
      const expOk = Math.abs(evDelta) <= 0.7;
      return {
        passed: speedOk && expOk,
        checks: [
          {
            label: 'Velocidad lenta (≤ 1/30)',
            ok: speedOk,
            detail: `Actual: 1/${shutterDenom}`,
          },
          {
            label: 'Exposición equilibrada (±0.7 EV)',
            ok: expOk,
            detail: `${evDelta >= 0 ? '+' : ''}${evDelta.toFixed(1)} EV`,
          },
        ],
      };
    },
  },
];

export const SHOT_TYPES: Record<
  ShotTypeId,
  {
    code: string;
    name: string;
    shortName: string;
    framing: string;
    narrativeValue: string;
    exampleUse: string;
  }
> = {
  gpg: {
    code: 'GPG',
    name: 'Gran Plano General',
    shortName: 'Gran plano',
    framing: 'Muestra la totalidad del entorno y sitúa al personaje a gran escala.',
    narrativeValue:
      'Establece contexto espacial, soledad, inmensidad o magnitud del escenario antes de iniciar una escena.',
    exampleUse: 'Plano de situación al abrir una secuencia en exteriores o ciudad.',
  },
  pg: {
    code: 'PG',
    name: 'Plano General',
    shortName: 'Plano general',
    framing: 'Incluye el cuerpo completo del personaje integrado con su entorno inmediato.',
    narrativeValue:
      'Permite leer acciones físicas completas, desplazamientos y relación del personaje con el espacio.',
    exampleUse: 'Entrada de un personaje a un set o coreografía de movimiento.',
  },
  pm: {
    code: 'PM',
    name: 'Plano Medio',
    shortName: 'Plano medio',
    framing: 'Corta al personaje alrededor de la cintura o el pecho.',
    narrativeValue:
      'Equilibra la expresión facial con el lenguaje corporal de manos y torso; es el estándar para diálogos.',
    exampleUse: 'Conversaciones, entrevistas y escenas narrativas de interacción.',
  },
  pp: {
    code: 'PP',
    name: 'Primer Plano',
    shortName: 'Primer plano',
    framing: 'Encuadra el rostro y los hombros del protagonista aislando el fondo.',
    narrativeValue:
      'Genera intimidad psicológica y máxima carga emocional al destacar la mirada y microexpresiones.',
    exampleUse: 'Momentos dramáticos, decisiones clave o revelaciones.',
  },
};

export const CAMERA_ANGLES: Record<
  CameraAngleId,
  {
    name: string;
    shortName: string;
    cameraHeight: string;
    psychologicalEffect: string;
  }
> = {
  picado: {
    name: 'Ángulo picado',
    shortName: 'Picado',
    cameraHeight: 'Cámara por encima del sujeto mirando hacia abajo.',
    psychologicalEffect:
      'Transmite vulnerabilidad, inferioridad, vigilancia o fragilidad del personaje frente al entorno.',
  },
  nivel: {
    name: 'A nivel de ojos',
    shortName: 'Nivel de ojos',
    cameraHeight: 'Eje óptico paralelo a la altura natural de la mirada.',
    psychologicalEffect:
      'Genera neutralidad, empatía directa y cercanía realista sin imponer juicios de poder.',
  },
  contrapicado: {
    name: 'Ángulo contrapicado',
    shortName: 'Contrapicado',
    cameraHeight: 'Cámara por debajo del sujeto mirando hacia arriba.',
    psychologicalEffect:
      'Engrandece al personaje comunicando poder, liderazgo, heroísmo o amenaza.',
  },
};

export const LESSONS: LessonItem[] = [
  {
    id: 'lesson-framing',
    moduleId: 'directing',
    moduleTitle: 'Módulo 2: Encuadre y Ángulos de Cámara',
    number: 3,
    totalInCourse: 8,
    title: 'Encuadre, escala de planos y ángulos narrativos',
    duration: '4 min',
    interactiveType: 'framing-angles',
    summary:
      'La distancia de cámara (escala de planos) y la inclinación vertical (ángulos) moldean cómo la audiencia interpreta el poder, la emoción y la relación del personaje con su mundo.',
    keyTakeaways: [
      'Acercar el encuadre incrementa la carga emocional e intimidad psicológica.',
      'El ángulo contrapicado otorga autoridad; el picado enfatiza vulnerabilidad.',
      'La regla de los tercios ubica los ojos en la línea superior para equilibrar el cuadro.',
    ],
    narrationCue:
      'Selecciona distintos planos y ángulos en el visor para observar el cambio narrativo en vivo.',
  },
  {
    id: 'lesson-exposure',
    moduleId: 'camera-sim',
    moduleTitle: 'Módulo 1: Triángulo de Exposición',
    number: 1,
    totalInCourse: 8,
    title: 'Equilibrio entre ISO, Apertura y Obturación',
    duration: '5 min',
    interactiveType: 'exposure-triangle',
    summary:
      'Cada parámetro controla la luz pero también introduce un efecto estético propio: el diafragma define la profundidad de campo, el obturador congela o barre el movimiento y el ISO regula la sensibilidad y el grano.',
    keyTakeaways: [
      'Abrir un paso el diafragma (ej. f/4 → f/2.8) duplica la entrada de luz y reduce la profundidad de campo.',
      'Duplicar la velocidad (ej. 1/125 → 1/250) reduce la luz a la mitad y congela sujetos rápidos.',
      'Subir el ISO permite grabar en penumbra a costa de incrementar el ruido digital.',
    ],
    narrationCue:
      'Explora los tres vértices del triángulo para ver su impacto simultáneo en la exposición y la estética.',
  },
  {
    id: 'lesson-lighting',
    moduleId: 'lighting',
    moduleTitle: 'Módulo 3: Fundamentos de Iluminación',
    number: 5,
    totalInCourse: 8,
    title: 'Esquema de 3 puntos y temperatura de color',
    duration: '4 min',
    interactiveType: 'lighting-3pt',
    summary:
      'El esquema clásico combina luz principal (Key), luz de relleno (Fill) y contraluz (Backlight) para dar volumen tridimensional y separar al personaje del fondo.',
    keyTakeaways: [
      'La luz principal (Key) define la dirección de las sombras y el carácter dramático.',
      'La luz de relleno (Fill) suaviza el contraste sin eliminar por completo el modelado.',
      'La temperatura de color (3200K cálido vs 5600K luz día) comunica atmósfera emocional.',
    ],
    narrationCue:
      'Activa o desactiva cada foco y ajusta los grados Kelvin para experimentar el modelado lumínico.',
  },
  {
    id: 'lesson-audio',
    moduleId: 'audio',
    moduleTitle: 'Módulo 4: Audio y Postproducción',
    number: 7,
    totalInCourse: 8,
    title: 'Captura de diálogo y cortes narrativos J-Cut / L-Cut',
    duration: '3 min',
    interactiveType: 'audio-post',
    summary:
      'El sonido representa la mitad de la experiencia cinematográfica. Elegir el micrófono adecuado y superponer pistas de audio entre planos hace que el montaje fluya de forma invisible.',
    keyTakeaways: [
      'El micrófono shotgun en pértiga (boom) captura voz natural rechazando ruido lateral.',
      'En un J-Cut el audio de la escena siguiente entra antes que el corte visual.',
      'En un L-Cut el audio de la escena actual continúa sobre la nueva imagen.',
    ],
    narrationCue:
      'Alterna entre corte seco, J-Cut y L-Cut en la línea de tiempo para escuchar y ver el ritmo de montaje.',
  },
];

export const VISUAL_ID_CHALLENGES: VisualIdChallenge[] = [
  {
    id: 'vid-1',
    clipTitle: 'Escena 01 · El Desafío en la Azotea',
    context: 'La cámara avanza lentamente desde abajo mirando hacia el rostro decidido de la protagonista.',
    visualPreset: 'dolly-hero',
    correctShot: 'Plano Medio',
    correctAngle: 'Contrapicado',
    correctMovement: 'Dolly In (Travelling)',
    shotOptions: ['Gran Plano General', 'Plano Medio', 'Plano Detalle'],
    angleOptions: ['Picado', 'Nivel de ojos', 'Contrapicado'],
    movementOptions: ['Cámara Fija', 'Dolly In (Travelling)', 'Paneo Lateral'],
    feedback:
      'Correcto: el Plano Medio combinado con Contrapicado y un suave Dolly In construye autoridad y tensión ascendente.',
  },
  {
    id: 'vid-2',
    clipTitle: 'Escena 02 · Soledad en la Estación',
    context: 'Vista elevada desde una pasarela observando al personaje pequeño rodeado por el andén vacío.',
    visualPreset: 'high-solitude',
    correctShot: 'Gran Plano General',
    correctAngle: 'Picado',
    correctMovement: 'Cámara Fija',
    shotOptions: ['Gran Plano General', 'Primer Plano', 'Plano Medio'],
    angleOptions: ['Picado', 'Nivel de ojos', 'Contrapicado'],
    movementOptions: ['Cámara Fija', 'Paneo Lateral', 'Tilt Up'],
    feedback:
      'Exacto: el Gran Plano General en ángulo Picado con cámara fija subraya el aislamiento y la vulnerabilidad.',
  },
  {
    id: 'vid-3',
    clipTitle: 'Escena 03 · La Confesión',
    context: 'Encuadre cerrado sobre los ojos y expresión del actor a su misma altura mientras escucha una noticia.',
    visualPreset: 'closeup-tension',
    correctShot: 'Primer Plano',
    correctAngle: 'Nivel de ojos',
    correctMovement: 'Cámara Fija',
    shotOptions: ['Plano General', 'Plano Medio', 'Primer Plano'],
    angleOptions: ['Picado', 'Nivel de ojos', 'Contrapicado'],
    movementOptions: ['Cámara Fija', 'Paneo Lateral', 'Dolly Out'],
    feedback:
      'Excelente: el Primer Plano a nivel de ojos crea máxima empatía e intimidad emocional con el espectador.',
  },
  {
    id: 'vid-4',
    clipTitle: 'Escena 04 · Persecución Nocturna',
    context: 'La cámara gira horizontalmente sobre su eje siguiendo al ciclista de cuerpo completo por la avenida.',
    visualPreset: 'pan-chase',
    correctShot: 'Plano General',
    correctAngle: 'Nivel de ojos',
    correctMovement: 'Paneo Lateral',
    shotOptions: ['Plano General', 'Primer Plano', 'Plano Detalle'],
    angleOptions: ['Picado', 'Nivel de ojos', 'Contrapicado'],
    movementOptions: ['Cámara Fija', 'Paneo Lateral', 'Dolly In (Travelling)'],
    feedback:
      'Muy bien: el Plano General permite ver la acción completa mientras el Paneo Lateral acompaña el desplazamiento.',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Velocidad de Obturación',
    question:
      'Necesitas congelar por completo el salto de un atleta bajo luz solar intensa. ¿Qué velocidad de obturación debes priorizar?',
    options: ['1/15 s', '1/30 s', '1/1000 s', '1/60 s'],
    correctIndex: 2,
    explanation:
      'Las velocidades rápidas (1/500 s a 1/2000 s) reducen el tiempo de exposición del sensor y congelan sujetos en movimiento veloz sin barrido.',
  },
  {
    id: 'q2',
    topic: 'Apertura de Diafragma',
    question:
      '¿Qué valor de apertura genera el mayor desenfoque del fondo (bokeh) y deja pasar más luz al sensor?',
    options: ['f/22', 'f/11', 'f/5.6', 'f/1.4'],
    correctIndex: 3,
    explanation:
      'Un número f pequeño (como f/1.4) indica un diafragma muy abierto: entra mucha luz y la profundidad de campo se vuelve muy reducida.',
  },
  {
    id: 'q3',
    topic: 'Sensibilidad ISO',
    question:
      'Al subir el ISO de 200 a 6400 en una escena nocturna sin cambiar los otros parámetros, ¿qué efecto secundario aparece?',
    options: [
      'Aumenta la profundidad de campo',
      'Se incrementa el ruido digital (grano) y se pierde rango dinámico',
      'Se congela automáticamente cualquier objeto rápido',
      'La temperatura de color se vuelve más cálida',
    ],
    correctIndex: 1,
    explanation:
      'Aumentar el ISO amplifica electrónicamente la señal del sensor, iluminando la escena pero introduciendo ruido digital visible en sombras.',
  },
  {
    id: 'q4',
    topic: 'Ángulos de Cámara',
    question:
      'Para transmitir visualmente que un personaje es imponente, poderoso o dominante frente a otro, ¿qué ángulo conviene usar?',
    options: [
      'Ángulo picado',
      'Ángulo contrapicado',
      'Plano cenital',
      'Plano detalle',
    ],
    correctIndex: 1,
    explanation:
      'El ángulo contrapicado coloca la cámara por debajo del eje de los ojos apuntando hacia arriba, engrandeciendo psicológicamente al sujeto.',
  },
  {
    id: 'q5',
    topic: 'Escala de Planos',
    question:
      '¿Cuál es el encuadre ideal para destacar una reacción emocional íntima y microexpresiones del rostro?',
    options: [
      'Gran Plano General (GPG)',
      'Plano General (PG)',
      'Primer Plano (PP)',
      'Plano Americano',
    ],
    correctIndex: 2,
    explanation:
      'El Primer Plano encuadra rostro y hombros, eliminando distracciones del entorno y concentrando la atención en la emoción del personaje.',
  },
  {
    id: 'q6',
    topic: 'Iluminación de 3 Puntos',
    question:
      'En un esquema de iluminación cinematográfica de 3 puntos, ¿cuál es la función principal del Contraluz (Backlight)?',
    options: [
      'Eliminar todas las sombras del rostro',
      'Separar la silueta del personaje respecto al fondo creando relieve',
      'Aumentar la velocidad de obturación',
      'Reemplazar la luz principal (Key Light)',
    ],
    correctIndex: 1,
    explanation:
      'El contraluz perfila hombros y cabello creando un borde luminoso que aporta tridimensionalidad y separa al sujeto del fondo oscuro.',
  },
];

export const BASELINE_EXPOSURE_TABLE = [
  {
    condition: 'Exterior soleado (EV 13)',
    iso: 100,
    aperture: 'f/5.6',
    shutter: '1/500 s',
    purpose: 'Congelar movimiento con máxima nitidez y cero ruido',
  },
  {
    condition: 'Estudio tungsteno (EV 8)',
    iso: 400,
    aperture: 'f/2.0',
    shutter: '1/250 s',
    purpose: 'Retrato cinematográfico con bokeh suave de fondo',
  },
  {
    condition: 'Claroscuro interior (EV 6.5)',
    iso: 400,
    aperture: 'f/2.8',
    shutter: '1/60 s',
    purpose: 'Modelado de sombras Rembrandt conservando textura',
  },
  {
    condition: 'Calle nocturna (EV 4.5)',
    iso: 1600,
    aperture: 'f/2.0',
    shutter: '1/60 s',
    purpose: 'Exposición nocturna limpia sin exceder grano crítico',
  },
];
