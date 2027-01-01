/**
 * The plans and prices of Klerk IA. One source: the pricing page, the FAQ, the chat widget's answers and
 * what the assistant knows about prices all read from here. Change a number here and it changes everywhere.
 * Prices are per month, excluding VAT. Paying yearly = 10 months for 12.
 */
export type Plan = {
  name: "Inicio" | "Crecimiento";
  monthly: number;
  /** Per month, when paying yearly (two months free). */
  yearly: number;
  /** Total per year when paying yearly. */
  yearTotal: number;
  conversations: number;
  desc: string;
  perks: string[];
};

const num = (n: number) => n.toLocaleString("es-ES");

/** Everything in Klerk is in every plan. The plans only differ in the number of conversations per month. */
const included = [
  "Entrenado con tu web, tus documentos y tus listas de precios",
  "Reserva citas directamente en tu agenda",
  "Conexión con Google Calendar",
  "Conexión con Microsoft Outlook",
  "Calcula precios y recoge solicitudes de presupuesto",
  "Atiende a nuevos clientes de día y de noche",
  "Cada solicitud, al momento en tu correo y en tu panel",
  "Responde en el idioma de tu visitante",
  "Los visitantes pueden escribir o dictar",
  "Con el color de tu propia web",
  "Para usar junto con tus compañeros",
];

const make = (name: Plan["name"], monthly: number, conversations: number, desc: string): Plan => ({
  name,
  monthly,
  yearly: Math.round((monthly * 10) / 12),
  yearTotal: monthly * 10,
  conversations,
  desc,
  perks: [`${num(conversations)} conversaciones al mes`, ...included],
});

export const plans: Plan[] = [
  make("Inicio", 79, 200, "Un primer paso inteligente."),
  make("Crecimiento", 149, 500, "Más margen para tu negocio."),
];

/** Extra conversations beyond the plan: the price of a block of 50. */
export const extraBlock = { price: 15, conversations: 50 };
export const trialDays = 14;

export const euro = (n: number) => `${num(n)} €`;

/** Plain sentence for the assistant's knowledge. */
export function pricingKnowledge(): string {
  const lines = plans.map(
    (p) =>
      `${p.name}: ${euro(p.monthly)} al mes (${euro(p.yearly)} al mes con pago anual, ${euro(p.yearTotal)} al año), ${num(p.conversations)} conversaciones al mes.`,
  );
  return (
    `Precios de Klerk IA (IVA no incluido): ${lines.join(" ")} ` +
    `Cada plan lo incluye todo: ${included.join("; ")}. La única diferencia es el número de conversaciones. Pago anual = 2 meses gratis. ${trialDays} días de prueba gratis; después se cancela cuando quieras, mes a mes. ` +
    `Conversaciones extra: ${euro(extraBlock.price)} por cada ${extraBlock.conversations} conversaciones.`
  );
}
