
import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  AlertTriangle,
  Ambulance,
  Baby,
  Building2,
  Car,
  ChevronRight,
  Flame,
  HeartPulse,
  Phone,
  Shield,
  Siren,
  Train,
  Users,
} from "lucide-react";

import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

gsap.registerPlugin(ScrollTrigger);

// ==========================================
// NATIONAL DISASTER MANAGEMENT CONTACTS
// ==========================================

const emergencyContacts = [
  {
    id: "112",
    title: "National Emergency Number",
    number: "112",
    description:
      "Police, Fire & Rescue, Medical and other emergency assistance.",
    icon: Siren,
    featured: true,
  },
  {
    id: "1078",
    title: "National Disaster Management Helpline",
    number: "1078",
    description:
      "National Disaster Management Authority (NDMA) helpline.",
    icon: AlertTriangle,
  },
  {
    id: "1070",
    title: "Disaster Management Control Room",
    number: "011-1070",
    description:
      "Disaster Management Division, Ministry of Home Affairs.",
    icon: Building2,
  },
  {
    id: "01123438253",
    title: "National Emergency Response Centre",
    number: "011-23438253",
    description:
      "Additional National Emergency Response Centre contact.",
    icon: Shield,
  },
];

// ==========================================
// ESSENTIAL EMERGENCY SERVICES
// ==========================================

const essentialServices = [
  {
    title: "Police",
    number: "100",
    description: "For immediate police assistance and threats.",
    icon: Shield,
  },
  {
    title: "Fire & Rescue",
    number: "101",
    description: "For fires, trapped persons and rescue emergencies.",
    icon: Flame,
  },
  {
    title: "National Ambulance Service (NAS) / Medical Emergency",
    number: "102",
    description: "For urgent medical and ambulance assistance.",
    icon: Ambulance,
  },
  {
    title: "Emergency Response",
    number: "112",
    description:
      "Single emergency response number available across India.",
    icon: HeartPulse,
  },
];

// ==========================================
// SPECIALISED HELPLINES
// ==========================================

const specialisedHelplines = [
  {
    title: "Women Helpline",
    number: "181",
    description:
      "Support and assistance for women in distress. Availability and routing can vary by State/UT.",
    icon: Users,
  },
  {
    title: "Child Helpline",
    number: "1098",
    description:
      "Government child protection and emergency assistance.",
    icon: Baby,
  },
  {
    title: "Indian Railways",
    number: "139",
    description:
      "Railway enquiry, assistance and passenger services.",
    icon: Train,
  },
  {
    title: "Road Accident Emergency",
    number: "1073",
    description:
      "Road accident and traffic emergency assistance.",
    icon: Car,
  },
];

// ==========================================
// CONTACT PAGE THEME STYLES
// ==========================================

function ContactThemeStyles() {
  return (
    <style>{`

      /* =====================================
         LIGHT THEME - CONTACT PAGE
      ===================================== */

      .contact-command-page[data-theme="light"] {
        background: #f1f5f9 !important;
        color: #172033 !important;
      }

      /* PAGE HEADER */

      .contact-command-page[data-theme="light"] .emergency-header {
        background: linear-gradient(
          135deg,
          #ffffff 0%,
          #f1f5f9 55%,
          #e8eef7 100%
        ) !important;

        border-color: #dbe3ee !important;
        box-shadow: 0 12px 35px rgba(15, 23, 42, 0.06) !important;
      }

      .contact-command-page[data-theme="light"] .emergency-header h1 {
        color: #111827 !important;
      }

      .contact-command-page[data-theme="light"] .emergency-header p {
        color: #64748b !important;
      }

      /* PRIMARY EMERGENCY PANEL */

      .contact-command-page[data-theme="light"] .emergency-primary > div {
        background: linear-gradient(
          110deg,
          #fff1f2,
          #ffffff
        ) !important;

        border-color: rgba(239, 68, 68, 0.25) !important;
      }

      .contact-command-page[data-theme="light"] .emergency-primary h2 {
        color: #991b1b !important;
      }

      .contact-command-page[data-theme="light"] .emergency-primary p {
        color: #475569 !important;
      }

      /* SECTION HEADINGS */

      .contact-command-page[data-theme="light"] .emergency-section-heading h2 {
        color: #172033 !important;
      }

      .contact-command-page[data-theme="light"] .emergency-section-heading p {
        color: #64748b !important;
      }

      /* CONTACT CARDS */

      .contact-command-page[data-theme="light"] .emergency-contact-card {
        background: #ffffff !important;
        background-image: none !important;

        border-color: #dbe3ee !important;
        box-shadow: 0 5px 18px rgba(15, 23, 42, 0.05) !important;
      }

      .contact-command-page[data-theme="light"] .emergency-contact-card h3 {
        color: #172033 !important;
      }

      .contact-command-page[data-theme="light"] .emergency-contact-card p {
        color: #64748b !important;
      }

      /* FEATURED CONTACT CARD */

      .contact-command-page[data-theme="light"] .emergency-contact-card.border-red-500\\/40 {
        background: linear-gradient(
          135deg,
          #fff1f2,
          #ffffff
        ) !important;

        border-color: rgba(239, 68, 68, 0.35) !important;
      }

      /* CONTACT ICONS */

      .contact-command-page[data-theme="light"] .emergency-contact-icon {
        background: #e8eef7 !important;
        color: #334155 !important;
        box-shadow: none !important;
      }

      .contact-command-page[data-theme="light"] .emergency-contact-card .emergency-contact-icon.bg-red-600 {
        background: #dc2626 !important;
        color: #ffffff !important;
      }

      /* CALL BUTTONS */

      .contact-command-page[data-theme="light"] .emergency-call-button:not(.emergency-main-call) {
        background: #f1f5f9 !important;
        color: #172033 !important;
        border-color: #dbe3ee !important;
      }

      .contact-command-page[data-theme="light"] .emergency-call-button:not(.emergency-main-call):hover {
        background: #e2e8f0 !important;
      }

      /* KEEP PRIMARY EMERGENCY BUTTON RED */

      .contact-command-page[data-theme="light"] .emergency-main-call {
        background: #dc2626 !important;
        color: #ffffff !important;
        border-color: #dc2626 !important;
      }

      /* SAFETY NOTICE */

      .contact-command-page[data-theme="light"] .emergency-section.border-amber-500\\/30 {
        background: #fffbeb !important;
        border-color: #fcd34d !important;
      }

      .contact-command-page[data-theme="light"] .emergency-section.border-amber-500\\/30 h2 {
        color: #92400e !important;
      }

      .contact-command-page[data-theme="light"] .emergency-section.border-amber-500\\/30 p {
        color: #78350f !important;
      }

      /* FOOTER */

      .contact-command-page[data-theme="light"] .emergency-footer {
        color: #64748b !important;
        border-color: #dbe3ee !important;
      }

      /* CARD HOVER */

      .contact-command-page[data-theme="light"] .emergency-contact-card:hover {
        box-shadow: 0 18px 35px rgba(15, 23, 42, 0.10) !important;
      }

      /* SMOOTH THEME TRANSITION */

      .contact-command-page,
      .contact-command-page .emergency-header,
      .contact-command-page .emergency-primary > div,
      .contact-command-page .emergency-contact-card,
      .contact-command-page .emergency-contact-icon,
      .contact-command-page .emergency-call-button,
      .contact-command-page .emergency-footer {
        transition:
          background-color 0.25s ease,
          background 0.25s ease,
          border-color 0.25s ease,
          color 0.25s ease,
          box-shadow 0.25s ease;
      }

      /* REDUCE MOTION */

      @media (prefers-reduced-motion: reduce) {
        .contact-command-page,
        .contact-command-page * {
          scroll-behavior: auto !important;
        }
      }

    `}</style>
  );
}

// ==========================================
// CONTACT CARD COMPONENT
// ==========================================

function ContactCard({ contact }) {
  const Icon = contact.icon;
  const phoneNumber = contact.number.replace(/[^0-9+]/g, "");

  return (
    <div
      className={`emergency-contact-card group flex h-full flex-col rounded-2xl border p-5 shadow-lg ${
        contact.featured
          ? "border-red-500/40 bg-gradient-to-br from-red-950/40 to-[#0d1b2a]"
          : "border-slate-700/60 bg-[#0d1b2a]"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div
          className={`emergency-contact-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
            contact.featured
              ? "bg-red-600 text-white shadow-lg shadow-red-900/30"
              : "bg-slate-800 text-slate-200"
          }`}
        >
          <Icon size={24} />
        </div>

        {contact.featured && (
          <span className="rounded-full border border-red-500/30 bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300">
            Emergency
          </span>
        )}
      </div>

      <h3 className="mt-4 text-lg font-bold leading-snug text-white">
        {contact.title}
      </h3>

      <p className="mb-5 mt-2 text-sm leading-6 text-slate-400">
        {contact.description}
      </p>

      <a
        href={`tel:${phoneNumber}`}
        className={`emergency-call-button mt-auto flex w-full items-center justify-between rounded-xl px-4 py-3 font-bold ${
          contact.featured
            ? "bg-red-600 text-white"
            : "border border-slate-700 bg-slate-800 text-white"
        }`}
        aria-label={`Call ${contact.title} at ${contact.number}`}
      >
        <span className="flex items-center gap-2">
          <Phone size={18} />
          {contact.number}
        </span>

        <ChevronRight size={18} />
      </a>
    </div>
  );
}

// ==========================================
// SECTION HEADING COMPONENT
// ==========================================

function SectionHeading({ title, description }) {
  return (
    <div className="emergency-section-heading mb-5">
      <h2 className="text-2xl font-bold tracking-tight text-white">
        {title}
      </h2>

      <p className="mt-1 text-sm leading-6 text-slate-400">
        {description}
      </p>
    </div>
  );
}

// ==========================================
// CONTACT PAGE
// ==========================================

function ContactPage() {
  const pageRef = useRef(null);

  // SHARED THEME CONTEXT

  const { theme } = useTheme();

  // ========================================
  // GSAP ANIMATIONS
  // ========================================

  useEffect(() => {
    const root = pageRef.current;

    if (!root) return;

    const eventCleanups = [];

    const ctx = gsap.context(() => {
      const motionQuery = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

      if (motionQuery.matches) {
        gsap.set(
          [
            ".emergency-header",
            ".emergency-primary",
            ".emergency-section",
            ".emergency-footer",
            ".emergency-contact-card",
          ],
          {
            opacity: 1,
            y: 0,
            scale: 1,
          }
        );

        return;
      }

      // PAGE INTRO

      const pageTimeline = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      pageTimeline
        .fromTo(
          ".emergency-header",
          {
            opacity: 0,
            y: 35,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
          }
        )
        .fromTo(
          ".emergency-primary",
          {
            opacity: 0,
            y: 35,
            scale: 0.98,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
          },
          "-=0.45"
        );

      // HEADER BACKGROUND GLOW

      gsap.to(".emergency-header-glow", {
        scale: 1.25,
        opacity: 0.75,
        duration: 5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(".emergency-primary-glow", {
        scale: 1.2,
        opacity: 0.65,
        duration: 4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // PRIMARY EMERGENCY BUTTON PULSE

      gsap.to(".emergency-main-call", {
        boxShadow: "0 0 28px rgba(239, 68, 68, 0.38)",
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // SECTION REVEALS

      gsap.utils.toArray(".emergency-section").forEach((section) => {
        gsap.fromTo(
          section,
          {
            opacity: 0,
            y: 45,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: section,
              start: "top 88%",
              once: true,
            },
          }
        );
      });

      // CONTACT CARD STAGGER

      gsap.utils.toArray(".emergency-section").forEach((section) => {
        const cards = section.querySelectorAll(
          ".emergency-contact-card"
        );

        if (!cards.length) return;

        gsap.fromTo(
          cards,
          {
            opacity: 0,
            y: 35,
            scale: 0.96,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            stagger: 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: section,
              start: "top 85%",
              once: true,
            },
          }
        );
      });

      // SECTION HEADING

      gsap.utils
        .toArray(".emergency-section-heading")
        .forEach((heading) => {
          gsap.fromTo(
            heading,
            {
              opacity: 0,
              x: -25,
            },
            {
              opacity: 1,
              x: 0,
              duration: 0.65,
              ease: "power2.out",
              scrollTrigger: {
                trigger: heading,
                start: "top 90%",
                once: true,
              },
            }
          );
        });

      // CARD HOVER

      gsap.utils
        .toArray(".emergency-contact-card")
        .forEach((card) => {
          const icon = card.querySelector(
            ".emergency-contact-icon"
          );

          const onEnter = () => {
            gsap.to(card, {
              y: -7,
              scale: 1.015,
              borderColor: "rgba(248, 113, 113, 0.6)",
              boxShadow:
                "0 18px 40px rgba(0,0,0,0.3), 0 0 22px rgba(239,68,68,0.1)",
              duration: 0.3,
              ease: "power2.out",
            });

            if (icon) {
              gsap.to(icon, {
                rotation: -7,
                scale: 1.1,
                duration: 0.3,
                ease: "back.out(2)",
              });
            }
          };

          const onLeave = () => {
            gsap.to(card, {
              y: 0,
              scale: 1,
              borderColor: "",
              boxShadow: "",
              duration: 0.35,
              ease: "power2.out",
            });

            if (icon) {
              gsap.to(icon, {
                rotation: 0,
                scale: 1,
                duration: 0.3,
                ease: "power2.out",
              });
            }
          };

          card.addEventListener("mouseenter", onEnter);
          card.addEventListener("mouseleave", onLeave);

          eventCleanups.push(() => {
            card.removeEventListener("mouseenter", onEnter);
            card.removeEventListener("mouseleave", onLeave);
          });
        });

      // CALL BUTTON HOVER

      gsap.utils
        .toArray(".emergency-call-button")
        .forEach((button) => {
          const onEnter = () => {
            gsap.to(button, {
              y: -2,
              duration: 0.2,
              ease: "power2.out",
            });
          };

          const onLeave = () => {
            gsap.to(button, {
              y: 0,
              duration: 0.2,
              ease: "power2.out",
            });
          };

          button.addEventListener("mouseenter", onEnter);
          button.addEventListener("mouseleave", onLeave);

          eventCleanups.push(() => {
            button.removeEventListener("mouseenter", onEnter);
            button.removeEventListener("mouseleave", onLeave);
          });
        });

      // FOOTER REVEAL

      gsap.fromTo(
        ".emergency-footer",
        {
          opacity: 0,
          y: 25,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".emergency-footer",
            start: "top 95%",
            once: true,
          },
        }
      );
    }, root);

    // CLEANUP

    return () => {
      eventCleanups.forEach((cleanup) => cleanup());
      ctx.revert();
    };
  }, []);

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div
      ref={pageRef}
      className="contact-command-page min-h-screen w-full overflow-x-hidden bg-[#07111b] text-white"
      data-theme={theme}
    >
      {/* SHARED NAVIGATION */}

      <TopNavigation />

      {/* THEME STYLES */}

      <ContactThemeStyles />

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">

          {/* PAGE HEADER */}

          <section className="emergency-header relative mb-8 overflow-hidden rounded-3xl border border-slate-700/60 bg-gradient-to-br from-[#10263b] via-[#0d1b2a] to-[#07111b] px-6 py-9 shadow-xl sm:px-8">

            <div className="emergency-header-glow pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-red-600/10 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-20 -left-20 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl" />

            <div className="relative max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-medium text-red-300">
                <Shield size={16} />
                Government Emergency Contacts
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Emergency Contacts
              </h1>

              <p className="mt-3 text-sm leading-7 text-slate-400 sm:text-base">
                Quick access to Indian government emergency services,
                disaster management authorities and specialised public
                helplines.
              </p>
            </div>
          </section>

          {/* PRIMARY EMERGENCY ACTION */}

          <section className="emergency-primary mb-10">
            <div className="relative overflow-hidden rounded-3xl border border-red-500/30 bg-gradient-to-r from-red-950/40 to-[#0d1b2a] p-5 shadow-lg sm:p-7">

              <div className="emergency-primary-glow pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-red-500/10 blur-3xl" />

              <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

                <div>
                  <div className="flex items-center gap-2 text-red-400">
                    <AlertTriangle size={20} />

                    <span className="font-bold">
                      Life-threatening emergency?
                    </span>
                  </div>

                  <h2 className="mt-2 text-3xl font-bold text-white">
                    Call 112
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                    India's unified emergency response number for police,
                    fire and rescue, medical assistance and other emergency
                    services.
                  </p>
                </div>

                <a
                  href="tel:112"
                  className="emergency-call-button emergency-main-call inline-flex min-w-44 items-center justify-center gap-2 rounded-2xl bg-red-600 px-7 py-4 text-lg font-bold text-white shadow-lg shadow-red-950/40"
                >
                  <Phone size={22} />
                  Call 112
                </a>
              </div>
            </div>
          </section>

          {/* DISASTER MANAGEMENT */}

          <section className="emergency-section mb-10">
            <SectionHeading
              title="Disaster Management"
              description="National-level disaster management and emergency response contacts."
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {emergencyContacts.map((contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                />
              ))}
            </div>
          </section>

          {/* ESSENTIAL EMERGENCY SERVICES */}

          <section className="emergency-section mb-10">
            <SectionHeading
              title="Essential Emergency Services"
              description="Common emergency services available through the national emergency response system."
            />

            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {essentialServices.map((contact) => (
                <ContactCard
                  key={contact.title}
                  contact={contact}
                />
              ))}
            </div>
          </section>

          {/* SPECIALISED HELPLINES */}

          <section className="emergency-section mb-10">
            <SectionHeading
              title="Specialised Helplines"
              description="Government helplines for specific situations and support services."
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {specialisedHelplines.map((contact) => (
                <ContactCard
                  key={contact.title}
                  contact={contact}
                />
              ))}
            </div>
          </section>

          {/* SAFETY NOTICE */}

          <section className="emergency-section rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
            <div className="flex gap-3">
              <AlertTriangle
                className="mt-0.5 shrink-0 text-amber-400"
                size={21}
              />

              <div>
                <h2 className="font-bold text-amber-300">
                  Important Emergency Guidance
                </h2>

                <p className="mt-2 text-sm leading-6 text-amber-100/70">
                  Use emergency numbers only when assistance is genuinely
                  required. During a disaster, provide your exact location,
                  describe the emergency clearly, follow instructions from
                  emergency responders and avoid blocking emergency lines
                  with non-urgent calls.
                </p>
              </div>
            </div>
          </section>

          {/* SOURCE NOTE */}

          <footer className="emergency-footer mt-8 border-t border-slate-700/60 pt-5 text-xs leading-6 text-slate-500">
            Contact information is based on Government of India emergency
            and disaster-management sources. Sankat-Mitra should periodically
            verify helpline numbers and State/UT-specific availability
            before production deployment.
          </footer>

        </div>
      </main>
    </div>
  );
}

export default ContactPage;
