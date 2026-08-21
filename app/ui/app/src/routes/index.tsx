import { createFileRoute } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import "./larcule.css";

type Service = {
  slug: string;
  title: string;
  intro: string;
  details: string[];
};
type Article = { slug: string; title: string; excerpt: string; date: string };

type Appointment = {
  service: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  message: string;
};

const contact = {
  phone: "+33748502859",
  phoneLabel: "+33 7 48 50 28 59",
  email: "contact.larcule@gmail.com",
  address: "20 Rue de la Montagne Ste Geneviève, 75005 Paris, France",
};

const services: Service[] = [
  {
    slug: "donation",
    title: "Donation & transmission anticipée",
    intro:
      "Organiser une donation simple, donation-partage ou transmission progressive avec un cadre fiscal et familial sécurisé.",
    details: [
      "Analyse de la situation familiale et patrimoniale",
      "Choix de l’acte adapté et explication des effets",
      "Préparation des pièces et signature authentique",
    ],
  },
  {
    slug: "succession",
    title: "Succession & règlement d’héritage",
    intro:
      "Accompagner héritiers et familles dans les démarches notariales, de l’ouverture du dossier jusqu’au partage.",
    details: [
      "Acte de notoriété, inventaire et attestations",
      "Déclaration de succession et options successorales",
      "Partage amiable et prévention des blocages",
    ],
  },
  {
    slug: "protection-du-conjoint",
    title: "Protection du conjoint & des proches",
    intro:
      "Clarifier les droits du conjoint, du partenaire ou des enfants et préparer les décisions importantes.",
    details: [
      "Conseil sur régime matrimonial et avantages matrimoniaux",
      "Testament, donation entre époux et clauses utiles",
      "Lecture pédagogique des conséquences civiles et fiscales",
    ],
  },
  {
    slug: "patrimoine-immobilier",
    title: "Patrimoine immobilier familial",
    intro:
      "Sécuriser les actes touchant aux biens immobiliers transmis, détenus en indivision ou reçus par succession.",
    details: [
      "Attestation immobilière et publicité foncière",
      "Indivision, démembrement et SCI familiale",
      "Coordination avec conseils fiscaux si nécessaire",
    ],
  },
];

const articles: Article[] = [
  {
    slug: "preparer-donation",
    title:
      "Préparer une donation : les questions à réunir avant le rendez-vous",
    excerpt:
      "Bénéficiaires, biens concernés, calendrier et objectifs familiaux : les éléments qui facilitent le premier échange.",
    date: "Placeholder — date à confirmer",
  },
  {
    slug: "ouvrir-succession",
    title: "Ouverture d’une succession : les premières démarches utiles",
    excerpt:
      "Un aperçu pédagogique des documents à rechercher et des interlocuteurs à prévenir après un décès.",
    date: "Placeholder — date à confirmer",
  },
  {
    slug: "conjoint-survivant",
    title: "Conjoint survivant : anticiper pour mieux protéger",
    excerpt:
      "Donation entre époux, testament et régime matrimonial : comprendre les leviers à étudier avec le notaire.",
    date: "Placeholder — date à confirmer",
  },
];

const slots = ["09:30", "11:00", "14:30", "16:00"];

function todayPlus(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function emailIsValid(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function phoneIsValid(phone: string) {
  return /^[+()\d\s.-]{8,}$/.test(phone);
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [appointment, setAppointment] = useState<Appointment>({
    service: services[0].title,
    date: todayPlus(2),
    time: slots[0],
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [appointmentSent, setAppointmentSent] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
    company: "",
  });
  const [contactSent, setContactSent] = useState(false);

  const appointmentErrors = useMemo(
    () => ({
      name:
        appointment.name.trim().length < 2 ? "Indiquez votre nom complet." : "",
      email: !emailIsValid(appointment.email)
        ? "Indiquez une adresse e-mail valide."
        : "",
      phone: !phoneIsValid(appointment.phone)
        ? "Indiquez un numéro de téléphone valide."
        : "",
    }),
    [appointment],
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Notary",
    name: "LARCULE ET ASSOCIES",
    address: {
      "@type": "PostalAddress",
      streetAddress: "20 Rue de la Montagne Ste Geneviève",
      addressLocality: "Paris",
      postalCode: "75005",
      addressCountry: "FR",
    },
    telephone: contact.phone,
    email: contact.email,
    areaServed: "France",
    legalName: "LARCULE ET ASSOCIES",
  };

  function submitAppointment(event: FormEvent) {
    event.preventDefault();
    if (Object.values(appointmentErrors).some(Boolean)) return;
    setAppointmentSent(true);
  }

  function submitContact(event: FormEvent) {
    event.preventDefault();
    if (
      contactForm.company ||
      contactForm.name.trim().length < 2 ||
      !emailIsValid(contactForm.email) ||
      contactForm.message.trim().length < 12
    )
      return;
    setContactSent(true);
  }

  return (
    <main className="site-shell">
      <title>LARCULE ET ASSOCIES | Notaire donation succession à Paris</title>
      <meta
        name="description"
        content="Cabinet notarial à Paris dédié aux donations, successions, protection des proches et transmission de patrimoine."
      />
      <meta
        property="og:title"
        content="LARCULE ET ASSOCIES — Notaires à Paris"
      />
      <meta
        property="og:description"
        content="Prendre rendez-vous avec un cabinet notarial parisien pour donation, succession et transmission patrimoniale."
      />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <header className="header">
        <a
          className="brand"
          href="#accueil"
          aria-label="Accueil LARCULE ET ASSOCIES"
        >
          <span className="crest">L&A</span>
          <span>
            LARCULE <b>ET ASSOCIES</b>
          </span>
        </a>
        <button
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="navigation"
        >
          Menu
        </button>
        <nav
          id="navigation"
          className={menuOpen ? "nav open" : "nav"}
          aria-label="Navigation principale"
        >
          {[
            "Cabinet",
            "Expertises",
            "Équipe",
            "Actualités",
            "FAQ",
            "Contact",
          ].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replace("é", "e")}`}>
              {item}
            </a>
          ))}
          <a className="nav-cta" href="#rendez-vous">
            Prendre rendez-vous
          </a>
        </nav>
      </header>

      <section id="accueil" className="hero section">
        <div>
          <p className="eyebrow">Notaire en donation & succession — Paris</p>
          <h1>Transmettre, protéger et régler une succession avec clarté.</h1>
          <p className="lead">
            LARCULE ET ASSOCIES accompagne particuliers, familles et héritiers
            dans les décisions notariales sensibles liées au patrimoine
            familial.
          </p>
          <div className="actions">
            <a className="button primary" href="#rendez-vous">
              Prendre rendez-vous
            </a>
            <a className="button secondary" href="#contact">
              Nous contacter
            </a>
          </div>
        </div>
        <aside className="hero-card">
          <h2>Accès rapide</h2>
          <p>{contact.address}</p>
          <a href={`tel:${contact.phone}`}>{contact.phoneLabel}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </aside>
      </section>

      <section id="cabinet" className="section split">
        <div>
          <p className="eyebrow">Analyse de la référence</p>
          <h2>Une structure claire, adaptée à votre cabinet</h2>
          <p>
            Le site de référence met en avant une navigation par expertise, une
            présentation de l’étude, des outils pratiques, la prise de
            rendez-vous, des publications et un contact visible. Ces principes
            sont repris ici avec une identité originale centrée sur la
            transmission familiale.
          </p>
        </div>
        <div className="panel">
          <h3>Direction artistique</h3>
          <p>
            Bleu encre, ivoire et accents champagne pour un rendu premium, sobre
            et institutionnel, complété par des cartes lisibles,
            micro-animations et contrastes accessibles.
          </p>
        </div>
      </section>

      <section id="expertises" className="section">
        <p className="eyebrow">Expertises</p>
        <h2>Services notariaux</h2>
        <div className="cards">
          {services.map((service) => (
            <article className="card" id={service.slug} key={service.slug}>
              <h3>{service.title}</h3>
              <p>{service.intro}</p>
              <ul>
                {service.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
              <a href="#rendez-vous">Demander un rendez-vous</a>
            </article>
          ))}
        </div>
      </section>

      <section id="equipe" className="section split">
        <div>
          <p className="eyebrow">Équipe</p>
          <h2>Interlocuteurs dédiés</h2>
          <p>
            <strong>Placeholder :</strong> ajoutez ici les noms, titres
            officiels et photos validées des notaires et collaborateurs du
            cabinet.
          </p>
        </div>
        <div className="team-card">
          <div className="avatar" aria-hidden="true">
            LA
          </div>
          <h3>Notaire référent</h3>
          <p>Donation, succession et transmission patrimoniale</p>
        </div>
      </section>

      <section id="rendez-vous" className="section appointment">
        <p className="eyebrow">Rendez-vous en ligne</p>
        <h2>Choisissez une prestation, une date et un créneau</h2>
        {appointmentSent ? (
          <div className="success" role="status">
            Demande confirmée pour le {appointment.date} à {appointment.time}.
            Un récapitulatif serait envoyé à {appointment.email} après
            raccordement à un service d’envoi.
          </div>
        ) : (
          <form onSubmit={submitAppointment} noValidate className="form-grid">
            <label>
              Type de prestation
              <select
                value={appointment.service}
                onChange={(e) =>
                  setAppointment({ ...appointment, service: e.target.value })
                }
              >
                {services.map((service) => (
                  <option key={service.slug}>{service.title}</option>
                ))}
              </select>
            </label>
            <label>
              Date
              <input
                type="date"
                min={todayPlus(1)}
                value={appointment.date}
                onChange={(e) =>
                  setAppointment({ ...appointment, date: e.target.value })
                }
                required
              />
            </label>
            <label>
              Créneau
              <select
                value={appointment.time}
                onChange={(e) =>
                  setAppointment({ ...appointment, time: e.target.value })
                }
              >
                {slots.map((slot) => (
                  <option key={slot}>{slot}</option>
                ))}
              </select>
            </label>
            <label>
              Nom complet
              <input
                value={appointment.name}
                onChange={(e) =>
                  setAppointment({ ...appointment, name: e.target.value })
                }
                aria-describedby="appointment-name-error"
                required
              />
              {appointmentErrors.name && (
                <span id="appointment-name-error" className="error">
                  {appointmentErrors.name}
                </span>
              )}
            </label>
            <label>
              Email
              <input
                type="email"
                value={appointment.email}
                onChange={(e) =>
                  setAppointment({ ...appointment, email: e.target.value })
                }
                required
              />
              {appointmentErrors.email && (
                <span className="error">{appointmentErrors.email}</span>
              )}
            </label>
            <label>
              Téléphone
              <input
                value={appointment.phone}
                onChange={(e) =>
                  setAppointment({ ...appointment, phone: e.target.value })
                }
                required
              />
              {appointmentErrors.phone && (
                <span className="error">{appointmentErrors.phone}</span>
              )}
            </label>
            <label className="wide">
              Message
              <textarea
                value={appointment.message}
                onChange={(e) =>
                  setAppointment({ ...appointment, message: e.target.value })
                }
                placeholder="Décrivez brièvement votre besoin, sans donnée sensible inutile."
              />
            </label>
            <button className="button primary" type="submit">
              Confirmer la demande
            </button>
          </form>
        )}
      </section>

      <section id="actualites" className="section">
        <p className="eyebrow">Publications</p>
        <h2>Actualités & ressources</h2>
        <div className="cards three">
          {articles.map((article) => (
            <article className="card" key={article.slug}>
              <p className="date">{article.date}</p>
              <h3>{article.title}</h3>
              <p>{article.excerpt}</p>
              <a href={`#${article.slug}`}>Lire le résumé</a>
            </article>
          ))}
        </div>
      </section>

      <section id="faq" className="section">
        <p className="eyebrow">FAQ</p>
        <h2>Questions fréquentes</h2>
        {[
          "Quels documents préparer pour une succession ?",
          "Peut-on organiser une donation en plusieurs étapes ?",
          "Le premier rendez-vous peut-il se faire à distance ?",
        ].map((q, i) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>
              {i === 0
                ? "Acte de décès, livret de famille, contrat de mariage, testament éventuel, titres de propriété et relevés utiles sont généralement demandés."
                : "Réponse personnalisée lors du rendez-vous selon votre situation familiale, patrimoniale et fiscale."}
            </p>
          </details>
        ))}
      </section>

      <section className="section testimonials">
        <p className="eyebrow">Témoignages</p>
        <h2>Retours clients</h2>
        <p>
          <strong>Placeholder :</strong> intégrer uniquement des avis
          authentiques et autorisés par les clients.
        </p>
      </section>

      <section id="contact" className="section contact">
        <div>
          <p className="eyebrow">Contact</p>
          <h2>Parlez-nous de votre situation</h2>
          <p>
            <a href={`tel:${contact.phone}`}>{contact.phoneLabel}</a>
            <br />
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <br />
            {contact.address}
          </p>
        </div>
        {contactSent ? (
          <div className="success" role="status">
            Message prêt à être transmis. Raccordez ce formulaire à votre
            solution e-mail ou CRM pour l’envoi réel.
          </div>
        ) : (
          <form onSubmit={submitContact} noValidate className="contact-form">
            <input
              name="company"
              value={contactForm.company}
              onChange={(e) =>
                setContactForm({ ...contactForm, company: e.target.value })
              }
              className="honeypot"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <label>
              Nom
              <input
                required
                value={contactForm.name}
                onChange={(e) =>
                  setContactForm({ ...contactForm, name: e.target.value })
                }
              />
            </label>
            <label>
              Email
              <input
                required
                type="email"
                value={contactForm.email}
                onChange={(e) =>
                  setContactForm({ ...contactForm, email: e.target.value })
                }
              />
            </label>
            <label>
              Message
              <textarea
                required
                minLength={12}
                value={contactForm.message}
                onChange={(e) =>
                  setContactForm({ ...contactForm, message: e.target.value })
                }
              />
            </label>
            <p className="hint">
              Protection anti-spam : champ invisible honeypot et validation côté
              client.
            </p>
            <button className="button primary" type="submit">
              Envoyer le message
            </button>
          </form>
        )}
      </section>

      <footer className="footer">
        <div>
          <strong>LARCULE ET ASSOCIES</strong>
          <p>
            Notaires & juristes associés — informations juridiques officielles à
            compléter.
          </p>
        </div>
        <nav aria-label="Pied de page">
          <a href="#expertises">Expertises</a>
          <a href="#rendez-vous">Prise de RDV</a>
          <a href="#contact">Contact</a>
          <a href="#mentions-legales">Mentions légales</a>
        </nav>
        <small id="mentions-legales">
          Mentions légales placeholder : compléter SIREN, forme juridique,
          directeur de publication, hébergeur et médiation.
        </small>
      </footer>
    </main>
  );
}

export const Route = createFileRoute("/")({ component: LandingPage });
