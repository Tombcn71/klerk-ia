export const sectorPages = {
  gestorias: {
    name: "Gestorías",
    title: "Más atención para tus clientes.",
    emphasis: "Tu web ya te echa una mano.",
    description:
      "De preguntas sobre tus servicios a una primera reunión. Klerk ayuda a los visitantes de tu web mientras tú te ocupas de su gestión.",
    question: "¿Qué documentos llevo a una primera reunión?",
    answer:
      "En esta web te pedimos una breve descripción de tu negocio y del programa de contabilidad que usas ahora. El asesor comentará contigo qué más hace falta. ¿Te ayudo a pedir una primera reunión?",
    examples: [
      [
        "Claridad sobre los documentos",
        "Muestra a los visitantes qué información deben preparar según tu forma de trabajar.",
      ],
      [
        "Una primera reunión a medida",
        "Recoge el nombre del negocio, los datos de contacto y lo que necesita para una primera conversación.",
      ],
      [
        "Tus servicios, bien explicados",
        "Responde preguntas sobre contabilidad, nóminas y la forma de trabajar de tu gestoría.",
      ],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de esta gestoría. Te ayudo con preguntas sobre tu gestión y te reservo una primera reunión. ¿Qué puedo hacer por ti?" },
      { from: "visitor", text: "Hola, acabo de darme de alta como autónomo. ¿Me podéis llevar la contabilidad?" },
      { from: "klerk", text: "¡Enhorabuena por el comienzo! La gestoría te ayuda con gusto. Para pasarte con la persona adecuada, te hago unas preguntas rápidas. ¿A qué te dedicas?" },
      { from: "visitor", text: "Soy diseñador gráfico." },
      { from: "klerk", text: "Gracias. ¿Qué prefieres delegar: la contabilidad, la declaración del IVA o las dos cosas?" },
      { from: "visitor", text: "Contabilidad e IVA." },
      { from: "klerk", text: "Entonces te reservo una primera reunión con un asesor. Para eso necesito algunos datos tuyos." },
      { from: "visitor", text: "Javier Martín, javier.martin@gmail.com, 612 345 678", form: [["Nombre completo", "Javier Martín"], ["Correo electrónico", "javier.martin@gmail.com"], ["Teléfono", "612 345 678"]] },
      { from: "klerk", text: "¡Gracias, Javier! He pasado tu solicitud. La gestoría se pondrá en contacto contigo pronto para acordar un momento para la primera reunión." },
    ],
    lead: {
      title: "Nueva solicitud de primera reunión",
      rows: [
        ["Nombre", "Javier Martín"],
        ["Negocio", "Autónomo · diseñador gráfico"],
        ["Necesita", "Contabilidad e IVA"],
        ["Contacto", "javier.martin@gmail.com"],
      ],
      status: "Pasada a la gestoría",
    },
    boundary:
      "Klerk explica a partir de tu información. El asesoramiento fiscal o financiero personal sigue en manos de tu equipo.",
  },
  consultorias: {
    name: "Consultorías",
    title: "Que tu experiencia haga el trabajo.",
    emphasis: "Klerk atiende las primeras preguntas.",
    description:
      "Para consultoría de organización, empresa y RR. HH. Ayuda a los visitantes de tu web a entender lo que haces y guíalos hacia una solicitud de primera reunión.",
    question: "¿Nos podéis ayudar a mejorar nuestros procesos de trabajo?",
    answer:
      "La consultora ofrece asesoramiento de procesos. En una primera reunión, un consultor analiza vuestra situación y vuestros objetivos. ¿Quieres dejar tu pregunta y tus datos de contacto?",
    examples: [
      [
        "Tu experiencia, fácil de entender",
        "Explica servicios y proyectos con la información que pone a disposición tu consultora.",
      ],
      [
        "Una conversación bien preparada",
        "Recoge el reto, el tipo de organización y los datos de contacto de un visitante interesado.",
      ],
      [
        "Del interés a la solicitud",
        "Ayuda a los visitantes a pedir una primera reunión o una propuesta, sin prometer una solución de entrada.",
      ],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de esta consultora. Respondo a tus preguntas y organizo una primera conversación con un consultor. ¿En qué te puedo ayudar?" },
      { from: "visitor", text: "Hola, queremos mejorar nuestros procesos de trabajo. ¿Nos podéis ayudar?" },
      { from: "klerk", text: "Un consultor lo hablará contigo encantado. Para preparar bien la conversación, te hago unas preguntas. ¿Qué tipo de organización tenéis?" },
      { from: "visitor", text: "Una empresa de instalaciones técnicas con sesenta empleados." },
      { from: "klerk", text: "Entendido. ¿Dónde tenéis ahora más problemas?" },
      { from: "visitor", text: "La planificación y el traspaso entre departamentos fallan a menudo." },
      { from: "klerk", text: "Gracias. Para eso necesito algunos datos tuyos." },
      { from: "visitor", text: "Laura Gómez, laura.gomez@outlook.com, 623 456 789", form: [["Nombre completo", "Laura Gómez"], ["Correo electrónico", "laura.gomez@outlook.com"], ["Teléfono", "623 456 789"]] },
      { from: "klerk", text: "¡Gracias, Laura! He pasado tu pregunta. Un consultor se pondrá en contacto contigo pronto para ayudaros a que vuestros procesos funcionen con más fluidez." },
    ],
    lead: {
      title: "Nueva solicitud de primera reunión",
      rows: [
        ["Nombre", "Laura Gómez"],
        ["Organización", "Empresa instaladora · 60 empleados"],
        ["Reto", "Planificación y traspaso entre departamentos"],
        ["Contacto", "laura.gomez@outlook.com"],
      ],
      status: "Pasada a un consultor",
    },
    boundary:
      "Klerk hace accesibles tus servicios. El análisis, el asesoramiento y la propuesta final siguen en manos de tus consultores.",
  },
  formacion: {
    name: "Centros de formación",
    title: "Ayuda a los visitantes a elegir su siguiente paso.",
    emphasis: "También fuera del horario de clases.",
    description:
      "Da claridad sobre tus cursos a futuros alumnos y a empresas. Klerk responde las primeras preguntas y ayuda a preparar una solicitud de información o de inscripción.",
    question: "¿Puedo compaginar este curso con mi trabajo?",
    answer:
      "Puedes elegir la modalidad a tiempo parcial con clases por la tarde. El asesor de formación puede comentar contigo qué modalidad te encaja. ¿Sobre qué curso quieres más información?",
    examples: [
      [
        "Cursos bien explicados",
        "Responde preguntas sobre modalidades, duración y requisitos de acceso a partir de la información de tus cursos.",
      ],
      [
        "De la orientación al contacto",
        "Recoge el curso deseado y los datos de contacto para una conversación con un asesor de formación.",
      ],
      [
        "También para formación a empresas",
        "Deja que las empresas indiquen su objetivo de aprendizaje y el tamaño del grupo para una solicitud a medida.",
      ],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de este centro de formación. Te ayudo a elegir y gestiono tu inscripción. ¿Qué estás buscando?" },
      { from: "visitor", text: "Me gustaría saber más sobre el curso de gestión de proyectos. ¿Puedo compaginarlo con mi trabajo?" },
      { from: "klerk", text: "Buena pregunta. El asesor de formación comentará contigo qué modalidad te encaja. Para ayudarte bien, te hago unas preguntas. ¿Cuántas horas trabajas a la semana?" },
      { from: "visitor", text: "Trabajo a jornada completa, así que mejor por la tarde." },
      { from: "klerk", text: "Entendido. ¿Buscas un curso para ti o una formación para tu equipo?" },
      { from: "visitor", text: "Para mí." },
      { from: "klerk", text: "Para eso necesito algunos datos tuyos." },
      { from: "visitor", text: "Ahmed El Amrani, ahmed.elamrani@gmail.com, 634 567 890", form: [["Nombre completo", "Ahmed El Amrani"], ["Correo electrónico", "ahmed.elamrani@gmail.com"], ["Teléfono", "634 567 890"]] },
      { from: "klerk", text: "¡Gracias, Ahmed! He pasado tu solicitud. El asesor de formación se pondrá en contacto contigo pronto y te contará todo sobre las clases de tarde y tus opciones." },
    ],
    lead: {
      title: "Nueva solicitud de información",
      rows: [
        ["Nombre", "Ahmed El Amrani"],
        ["Curso", "Gestión de proyectos"],
        ["Preferencia", "Clases de tarde, compatibles con jornada completa"],
        ["Contacto", "ahmed.elamrani@gmail.com"],
      ],
      status: "Pasada al asesor de formación",
    },
    boundary:
      "Klerk ayuda en la orientación. Tu centro confirma el acceso, la disponibilidad actual y la inscripción definitiva.",
  },
  inmobiliarias: {
    name: "Inmobiliarias",
    title: "Cada persona que busca casa recibe respuesta al momento.",
    emphasis: "También cuando estás enseñando un piso.",
    description:
      "Los visitantes que quieren saber cuánto vale su vivienda o quieren visitar un inmueble reciben respuesta al momento. Klerk responde a preguntas sobre tu forma de trabajar y tus honorarios y reserva una cita en tu agenda.",
    question: "¿Cuánto cuesta vender mi vivienda con vosotros?",
    answer:
      "La agencia trabaja con una tarifa fija o un porcentaje, lo tienes en la página de honorarios. ¿Quieres que un agente venga a tasar tu vivienda sin compromiso?",
    examples: [
      ["Reservar una tasación", "Los vendedores eligen un momento para una tasación sin compromiso, directamente en tu agenda."],
      ["Programar visitas", "Los visitantes eligen la hora que les va bien, también por la noche y el fin de semana."],
      ["Tu forma de trabajar y tus honorarios, explicados", "Responde a preguntas sobre venta, compra y costes con la información que pone a disposición tu agencia."],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de esta inmobiliaria. Respondo a tus preguntas y reservo una cita. ¿En qué te puedo ayudar?" },
      { from: "visitor", text: "Quiero vender mi piso. ¿Podéis venir a ver cuánto vale?" },
      { from: "klerk", text: "Claro, lo hacemos sin compromiso. ¿Qué hora te va mejor?" },
      { from: "visitor", text: "Jueves 13:00." },
      { from: "klerk", text: "¡Perfecto! Entonces necesito algunos datos tuyos para confirmar la cita." },
      { from: "visitor", text: "Carmen López, carmen@ejemplo.es, 623 456 789", form: [["Nombre completo", "Carmen López"], ["Correo electrónico", "carmen@ejemplo.es"], ["Teléfono", "623 456 789"]] },
      { from: "klerk", text: "¡Gracias, Carmen! La cita está en la agenda de la agencia. Recibirás una confirmación por correo.", calendar: "Jueves 13:00" },
    ],
    lead: {
      title: "Nueva cita: tasación",
      rows: [
        ["Nombre", "Carmen López"],
        ["Necesidad", "Tasar la vivienda"],
        ["Cita", "Jueves 13:00"],
        ["Contacto", "carmen@ejemplo.es"],
      ],
      status: "Está en tu agenda",
    },
    boundary:
      "Klerk explica y reserva citas. La tasación y el asesoramiento siguen siendo cosa de tus agentes.",
  },
  coaches: {
    name: "Coaches y orientadores profesionales",
    title: "Del interés a una primera conversación.",
    emphasis: "Sin correos de ida y vuelta.",
    description:
      "Quien está pensando en un coaching o en un nuevo paso profesional quiere saber rápido qué haces y cuánto cuesta. Klerk responde a preguntas sobre tus programas y reserva una primera sesión en tu agenda.",
    question: "¿Cómo funciona un programa de coaching y cuánto cuesta?",
    answer:
      "Un programa empieza con una primera sesión gratuita de media hora. Después eliges un paquete; los precios están en la página de tarifas. ¿Te reservo una primera sesión?",
    examples: [
      ["Reservar una primera sesión", "Los visitantes eligen el momento que te va bien. La cita queda directamente en tu agenda."],
      ["Tus programas, explicados", "Responde a preguntas sobre enfoque, duración y precios de los paquetes con tu propia información."],
      ["Un buen comienzo", "Klerk recoge el nombre y los datos de contacto, para que la conversación la lleves tú."],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de esta consulta. Respondo a tus preguntas y reservo una primera sesión. ¿En qué te puedo ayudar?" },
      { from: "visitor", text: "Estoy pensando en cambiar de trabajo. ¿Cuánto cuesta un programa de orientación profesional?" },
      { from: "klerk", text: "Un programa de tres sesiones cuesta 495 €. ¿Quieres tener antes una primera sesión sin compromiso?" },
      { from: "visitor", text: "Sí, por favor." },
      { from: "klerk", text: "Genial. ¿Qué momento te va mejor?" },
      { from: "visitor", text: "Martes 09:00." },
      { from: "klerk", text: "¡Perfecto! Entonces necesito algunos datos tuyos para confirmar la cita." },
      { from: "visitor", text: "Laura Gómez, laura@ejemplo.es, 612 345 678", form: [["Nombre completo", "Laura Gómez"], ["Correo electrónico", "laura@ejemplo.es"], ["Teléfono", "612 345 678"]] },
      { from: "klerk", text: "¡Gracias, Laura! La primera sesión está en la agenda. Recibirás una confirmación por correo.", calendar: "Martes 09:00" },
    ],
    lead: {
      title: "Nueva cita: primera sesión",
      rows: [
        ["Nombre", "Laura Gómez"],
        ["Necesidad", "Programa de orientación profesional"],
        ["Cita", "Martes 09:00"],
        ["Contacto", "laura@ejemplo.es"],
      ],
      status: "Está en tu agenda",
    },
    boundary:
      "Klerk responde a preguntas sobre tu oferta y reserva la primera conversación. El coaching lo haces tú.",
  },
  "asesores-financieros": {
    name: "Asesores hipotecarios y financieros",
    title: "Citas reservadas, sin llamadas.",
    emphasis: "También fuera del horario de oficina.",
    description:
      "Quien busca una hipoteca o asesoramiento financiero quiere una cita rápido. Klerk responde a preguntas sobre tu forma de trabajar y tus honorarios y reserva la primera reunión en tu agenda. Klerk no pregunta nada sobre las finanzas de nadie.",
    question: "¿Cómo es una reunión con un asesor hipotecario?",
    answer:
      "La primera reunión es sin compromiso y dura aproximadamente una hora. El asesor repasa contigo tu situación y lo que buscas. ¿Te reservo una cita?",
    examples: [
      ["Reservar una primera reunión", "Los visitantes eligen la hora, también por la tarde. La cita queda directamente en tu agenda."],
      ["Tu forma de trabajar y tus honorarios, explicados", "Responde a preguntas sobre cómo es una reunión y cuánto cuesta con tu propia información."],
      ["Solo lo necesario", "Klerk pide el nombre y los datos de contacto, y nada sobre ingresos o deudas. Eso lo hablas tú."],
    ],
    intake: [
      { from: "klerk", text: "Hola, soy Klerk, el asistente inteligente de esta asesoría. Respondo a tus preguntas y reservo una reunión con un asesor. ¿En qué te puedo ayudar?" },
      { from: "visitor", text: "Quiero comprar una casa. ¿Puedo reservar una reunión sobre una hipoteca?" },
      { from: "klerk", text: "Claro. La primera reunión es sin compromiso. ¿Qué momento te va mejor?" },
      { from: "visitor", text: "Viernes 10:30." },
      { from: "klerk", text: "¡Perfecto! Entonces necesito algunos datos tuyos para confirmar la cita." },
      { from: "visitor", text: "Ahmed El Amrani, ahmed@ejemplo.es, 687 654 321", form: [["Nombre completo", "Ahmed El Amrani"], ["Correo electrónico", "ahmed@ejemplo.es"], ["Teléfono", "687 654 321"]] },
      { from: "klerk", text: "¡Gracias, Ahmed! La cita está en la agenda del asesor. Recibirás una confirmación por correo.", calendar: "Viernes 10:30" },
    ],
    lead: {
      title: "Nueva cita: reunión informativa",
      rows: [
        ["Nombre", "Ahmed El Amrani"],
        ["Necesidad", "Hipoteca para comprar vivienda"],
        ["Cita", "Viernes 10:30"],
        ["Contacto", "ahmed@ejemplo.es"],
      ],
      status: "Está en tu agenda",
    },
    boundary:
      "Klerk reserva la reunión y explica tu forma de trabajar. El asesoramiento sobre hipotecas y finanzas sigue siendo cosa de tus asesores.",
  },
} as const;

export type SectorKey = keyof typeof sectorPages;
export function sectorHead(key: SectorKey) {
  const data = sectorPages[key];
  return {
    meta: [
      { title: `Klerk para ${data.name.toLowerCase()} — Klerk IA` },
      { name: "description", content: data.description },
      { property: "og:title", content: `Klerk para ${data.name.toLowerCase()}` },
      { property: "og:description", content: data.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

/** `form`: the visitor fills in a small form instead of typing; `calendar`: a card to add the appointment to the calendar. */
export type IntakeTurn = {
  from: "visitor" | "klerk";
  text: string;
  form?: readonly (readonly [string, string])[];
  calendar?: string;
};
