"use client";

import { Link } from "@/components/design/link";
import { PublicSupport } from "@/components/design/public-support";
import { CONTACT_EMAIL } from "@/lib/site";

function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <PublicSupport
      title="Política de privacidad"
      intro="Claridad sobre tus datos y sobre los servicios que hacen funcionar esta web."
      legal
    >
      <article className="legal-copy">
        <section>
          <h2>1. ¿Quién es el responsable?</h2>
          <p>Klerk IA es responsable del tratamiento de los datos personales a través de esta web. Klerk IA es un nombre comercial de Thomas Balthasar van Reijn, Calle Riera Blanca 196, 6º 4ª, 08902 L’Hospitalet de Llobregat (Barcelona), España. NIF: X6057414L. Puedes contactarnos en {mail} o en la <Link to="/contacto">página de contacto</Link>.</p>
        </section>
        <section>
          <h2>2. ¿Qué datos tratamos?</h2>
          <p><strong>La dirección de tu web.</strong> Si escribes la dirección de una web, leemos la información pública de esa web para crear una demo. Guardamos esa demo para que puedas compartir un enlace a ella.</p>
          <p><strong>Conversaciones.</strong> Los mensajes que escribes o dictas en un chat los tratamos para dar una respuesta. Para ello enviamos el texto a nuestro proveedor de IA.</p>
          <p><strong>Tu cuenta.</strong> Si creas una cuenta, guardamos tu nombre, tu correo y, si eliges una, tu contraseña (guardada de forma ilegible). Si accedes con Google o Microsoft, recibimos de ellos tu nombre, tu correo y tu foto de perfil. Por seguridad, guardamos en cada acceso la dirección IP y el tipo de navegador. Si invitas a un compañero, guardamos también ese correo. Los datos de la cuenta están en nuestra base de datos en Neon, en Fráncfort. Los correos sobre tu cuenta los enviamos a través de Resend.</p>
          <p><strong>Datos de contacto.</strong> Si dejas tu nombre, correo o teléfono, o nos escribes, los usamos para ponernos en contacto contigo.</p>
        </section>
        <section>
          <h2>3. ¿Para qué los usamos?</h2>
          <p>Solo para prestar el servicio, responder preguntas y ponernos en contacto contigo. Para ayudarte, en Klerk IA podemos ver tu panel contigo y cambiar ajustes por ti. No vendemos datos ni mostramos anuncios.</p>
        </section>
        <section>
          <h2>4. Cookies y tecnología</h2>
          <p>No usamos cookies de publicidad ni de seguimiento. Si accedes, ponemos una cookie que mantiene tu sesión iniciada. Esta web funciona en Vercel; allí se guardan brevemente datos técnicos como tu dirección IP para mantener la web segura y disponible.</p>
        </section>
        <section>
          <h2>5. ¿Cuánto tiempo guardamos los datos?</h2>
          <p>No más de lo necesario para el fin con el que nos los diste.</p>
        </section>
        <section>
          <h2>6. Conexión de agenda (Google y Microsoft)</h2>
          <p>Si, como empresario, conectas tu agenda de Google u Outlook, solo usamos tu disponibilidad (cuándo estás ocupado, sin títulos ni detalles) y la creación de citas en tu agenda. Una cita de un visitante aparece en tu agenda con nombre, asunto y hora. No leemos ni guardamos ningún otro contenido de la agenda. De tu cuenta conectada guardamos el correo, para que veas en el panel qué agenda está conectada.</p>
          <p>Para poder proponer horas, enviamos tus horas libres (solo día y hora) a nuestro proveedor de IA Anthropic, que redacta la respuesta en el chat. Los visitantes de tu web ven las horas propuestas.</p>
          <p><strong>Seguridad.</strong> Todos los datos viajan por una conexión cifrada (HTTPS/TLS). Tu clave de acceso la guardamos cifrada (AES-256) en nuestra base de datos. Solo tú y los compañeros que invites pueden gestionar la conexión, después de acceder.</p>
          <p><strong>Conservación y supresión.</strong> Tus horas ocupadas las consultamos en el momento y no las guardamos. Tu clave de acceso y el correo de tu cuenta conectada los guardamos mientras exista la conexión. Si en el panel, en Conexiones, pulsas Desconectar agenda, los eliminamos al instante. También puedes pedir la supresión en {mail}; lo haremos en un plazo de 30 días. También puedes retirar el acceso en tu cuenta de Google o Microsoft.</p>
          <p><strong>Con quién compartimos.</strong> Solo con los proveedores necesarios para que la conexión funcione: Vercel (alojamiento), Neon (base de datos, en Fráncfort) y Anthropic (solo tus horas libres, para la respuesta en el chat). Con nadie más. No los vendemos ni los usamos para anuncios ni para entrenar modelos de IA. El uso y la transferencia de información recibida de las API de Google se ajustan a la Google API Services User Data Policy, incluidos los requisitos de uso limitado (Limited Use). Solo las personas de Klerk IA que lo necesitan para dar soporte tienen acceso, nunca para leer tu agenda.</p>
          <p lang="en">The use of raw or derived user data received from Workspace APIs will adhere to the Google User Data Policy, including the Limited Use requirements.</p>
        </section>
        <section>
          <h2>7. Tus derechos</h2>
          <p>Puedes pedirnos acceso a tus datos, su rectificación o su supresión. Escribe a {mail}. Si no estás de acuerdo con cómo tratamos tus datos, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (AEPD).</p>
        </section>
      </article>
    </PublicSupport>
  );
}

export const Page = PrivacyPage;
