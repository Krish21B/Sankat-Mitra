
import React from "react";
import {
  ShieldCheck,
  Lock,
  Database,
  MapPin,
  Eye,
  FileText,
  ArrowLeft,
  AlertTriangle,
  Server,
  UserCheck,
  Mail,
  ChevronRight,
  Globe,
  Fingerprint,
  Scale,
  Clock3,
  ExternalLink,
} from "lucide-react";

import { Link } from "react-router-dom";
import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

// ============================================
// PRIVACY POLICY CONTENT
// ============================================

const sections = [
  {
    id: "information",
    number: "01",
    icon: Database,
    title: "Information We Collect",
    description:
      "The information we handle depends on how you interact with Sankat-Mitra and which services you choose to use.",
    subsections: [
      {
        title: "Account Information",
        paragraphs: [
          "When you register for an account, the registration form requests information such as your full name, email address, and password. A phone number may also be provided voluntarily.",
          "This information is used in connection with account registration, authentication, and access to platform features.",
        ],
      },
      {
        title: "Location and User-Provided Information",
        paragraphs: [
          "Certain features may process a location entered manually by you or supplied through your device, subject to your browser or device permissions.",
          "Information you voluntarily submit through searches, forms, or other platform features may be processed to provide the requested functionality.",
        ],
      },
      {
        title: "Technical Information",
        paragraphs: [
          "When you access the platform, technical information may be processed by the application infrastructure and service providers involved in delivering the service. The specific information depends on the deployed hosting, server, and analytics configuration.",
        ],
      },
    ],
  },
  {
    id: "usage",
    number: "02",
    icon: Fingerprint,
    title: "How We Use Information",
    description:
      "Information is used in connection with the operation, maintenance, and improvement of the Sankat-Mitra platform.",
    subsections: [
      {
        title: "Platform Operations",
        paragraphs: [
          "To create and manage user accounts, authenticate users, provide requested features, and maintain the availability of the platform.",
        ],
      },
      {
        title: "Disaster Intelligence Services",
        paragraphs: [
          "To process relevant inputs and provide weather information, disaster monitoring, geographical information, risk analysis, alerts, and other available platform functionality.",
        ],
      },
      {
        title: "Maintenance and Improvement",
        paragraphs: [
          "To investigate technical issues, maintain application functionality, improve user experience, and support the reliability of the services.",
        ],
      },
    ],
  },
  {
    id: "location",
    number: "03",
    icon: MapPin,
    title: "Location and Geographical Information",
    description:
      "Location-related functionality helps provide geographically relevant information.",
    subsections: [
      {
        title: "Location Permissions",
        paragraphs: [
          "Some platform features may request access to your device location through your browser. You can allow or deny this request using your browser or device settings.",
          "Where supported, you may enter a location or geographical coordinates manually instead of granting device-location permission.",
        ],
      },
      {
        title: "Purpose of Processing",
        paragraphs: [
          "Location inputs may be used to retrieve relevant weather forecasts, geographical information, disaster-related information, or other location-dependent results.",
        ],
      },
    ],
  },
  {
    id: "sharing",
    number: "04",
    icon: Server,
    title: "Third-Party Services and Data Sources",
    description:
      "Certain platform capabilities may depend on external services, data providers, or infrastructure providers.",
    subsections: [
      {
        title: "External Service Providers",
        paragraphs: [
          "Depending on the functionality being used, information may be transmitted to external providers to process a request or deliver a service.",
          "Examples may include weather data services, geographical data services, hosting infrastructure, and other integrations actually enabled in the deployed application.",
        ],
      },
      {
        title: "Independent Privacy Practices",
        paragraphs: [
          "External providers may process information under their own terms and privacy policies. Their practices are not automatically governed by this policy.",
          "Users should review the applicable privacy information of an external provider when interacting with a service that depends on that provider.",
        ],
      },
    ],
  },
  {
    id: "security",
    number: "05",
    icon: Lock,
    title: "Data Security",
    description:
      "Protecting information is an important consideration in the design and operation of the platform.",
    subsections: [
      {
        title: "Security Measures",
        paragraphs: [
          "Appropriate technical and organisational safeguards should be maintained to protect information handled by the application and its infrastructure.",
          "The specific safeguards depend on the deployed application, backend configuration, hosting environment, access controls, and operational procedures.",
        ],
      },
      {
        title: "Your Responsibility",
        paragraphs: [
          "You are responsible for maintaining the confidentiality of your account credentials. Do not share your password or provide account access to unauthorised individuals.",
        ],
      },
      {
        title: "No Absolute Guarantee",
        paragraphs: [
          "No internet-based platform or electronic transmission method can be guaranteed to be completely secure. We cannot promise absolute security against every possible threat.",
        ],
      },
    ],
  },
  {
    id: "retention",
    number: "06",
    icon: Clock3,
    title: "Data Retention",
    description:
      "Information retention depends on operational requirements and applicable obligations.",
    subsections: [
      {
        title: "Retention Principles",
        paragraphs: [
          "Information may be retained for the period necessary to support account operations, provide requested services, maintain system integrity, address legitimate operational requirements, and comply with applicable obligations.",
        ],
      },
      {
        title: "Deletion and Account Closure",
        paragraphs: [
          "Specific account-deletion procedures, retention periods, and deletion capabilities must be confirmed against the actual application and backend implementation.",
        ],
      },
    ],
  },
  {
    id: "rights",
    number: "07",
    icon: UserCheck,
    title: "Your Choices and Rights",
    description:
      "You have choices regarding certain information and permissions used by the platform.",
    subsections: [
      {
        title: "Optional Information",
        paragraphs: [
          "You may choose not to provide optional information, such as your phone number. Some functionality may require information that is necessary to fulfil your request.",
        ],
      },
      {
        title: "Device Permissions",
        paragraphs: [
          "You can manage location permissions through your browser or device settings. Declining permission may affect features that depend on device location.",
        ],
      },
      {
        title: "Privacy Requests",
        paragraphs: [
          "For questions or requests relating to your account information, contact the platform team through an officially published support channel.",
        ],
      },
    ],
  },
  {
    id: "emergency",
    number: "08",
    icon: AlertTriangle,
    title: "Emergency Information and Service Limitations",
    description:
      "Sankat-Mitra is designed to support access to disaster-related information and intelligence.",
    subsections: [
      {
        title: "Informational Purpose",
        paragraphs: [
          "The platform may provide weather information, disaster monitoring, risk analysis, alerts, satellite imagery, and related informational services.",
          "Information presented through the platform may be delayed, incomplete, unavailable, or subject to revision as underlying data sources change.",
        ],
      },
      {
        title: "Official Emergency Guidance",
        paragraphs: [
          "Sankat-Mitra does not replace government authorities, official emergency warnings, professional emergency responders, or other authorised sources of public-safety instructions.",
          "During an emergency, follow instructions issued by relevant government authorities and contact the appropriate emergency services directly.",
        ],
      },
    ],
  },
  {
    id: "children",
    number: "09",
    icon: ShieldCheck,
    title: "Children's Privacy",
    description:
      "The platform is not intended to encourage children to submit personal information without appropriate authorisation.",
    subsections: [
      {
        title: "Responsible Use",
        paragraphs: [
          "Individuals accessing the platform should do so in accordance with applicable age requirements, laws, and any rules established by their parent or legal guardian.",
          "If you believe personal information has been submitted inappropriately, contact the platform team through an officially published support channel.",
        ],
      },
    ],
  },
  {
    id: "changes",
    number: "10",
    icon: FileText,
    title: "Changes to This Privacy Policy",
    description:
      "This policy may be revised as the platform evolves.",
    subsections: [
      {
        title: "Policy Updates",
        paragraphs: [
          "We may update this policy to reflect changes to platform features, integrations, operational practices, or applicable legal requirements.",
          "The latest published version will be available on this page. Users are encouraged to review it periodically.",
        ],
      },
    ],
  },
];

// ============================================
// PRIVACY POLICY PAGE
// ============================================

export default function PrivacyPolicy() {
  const { theme } = useTheme();

  return (
    <div
      className="sm-privacy-page min-h-screen"
      data-theme={theme}
    >
      <style>{`
        .sm-privacy-page {
          --pp-bg: #08090d;
          --pp-surface: #101218;
          --pp-surface-alt: #141720;
          --pp-border: rgba(255,255,255,.085);
          --pp-heading: #f8fafc;
          --pp-text: #a1aab9;
          --pp-muted: #697386;
          --pp-accent: #ef4444;
          --pp-accent-soft: rgba(239,68,68,.09);
          --pp-line: rgba(255,255,255,.08);
          background: var(--pp-bg);
          color: var(--pp-heading);
          overflow: clip;
          transition: background .3s ease, color .3s ease;
        }

        .sm-privacy-page[data-theme="light"] {
          --pp-bg: #f4f6fa;
          --pp-surface: #ffffff;
          --pp-surface-alt: #f8fafc;
          --pp-border: #e2e8f0;
          --pp-heading: #111827;
          --pp-text: #475569;
          --pp-muted: #8490a2;
          --pp-accent: #dc2626;
          --pp-accent-soft: rgba(220,38,38,.065);
          --pp-line: #e2e8f0;
        }

        .pp-container {
          width: min(1180px, calc(100% - 40px));
          margin-inline: auto;
        }

        .pp-hero {
          position: relative;
          padding: 76px 0 58px;
          border-bottom: 1px solid var(--pp-line);
        }

        .pp-hero::before {
          content: "";
          position: absolute;
          width: 500px;
          height: 350px;
          top: -100px;
          left: 50%;
          transform: translateX(-50%);
          background: radial-gradient(
            ellipse,
            rgba(220,38,38,.12),
            transparent 70%
          );
          pointer-events: none;
        }

        .pp-hero-content {
          position: relative;
          z-index: 1;
          max-width: 850px;
        }

        .pp-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 13px;
          border: 1px solid rgba(239,68,68,.24);
          border-radius: 999px;
          background: var(--pp-accent-soft);
          color: var(--pp-accent);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: .18em;
          text-transform: uppercase;
        }

        .pp-title {
          margin-top: 25px;
          color: var(--pp-heading);
          font-size: clamp(38px, 6vw, 68px);
          font-weight: 850;
          letter-spacing: -.055em;
          line-height: 1.06;
        }

        .pp-title span {
          color: var(--pp-accent);
        }

        .pp-intro {
          max-width: 720px;
          margin-top: 23px;
          color: var(--pp-text);
          font-size: 15px;
          line-height: 1.9;
        }

        .pp-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-top: 27px;
          color: var(--pp-muted);
          font-size: 11px;
        }

        .pp-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }

        .pp-layout {
          display: grid;
          grid-template-columns: 245px minmax(0, 1fr);
          gap: 48px;
          padding-top: 52px;
          padding-bottom: 80px;
          align-items: start;
        }

        .pp-sidebar {
          position: sticky;
          top: 105px;
          padding: 20px 14px;
          border: 1px solid var(--pp-border);
          border-radius: 16px;
          background: var(--pp-surface);
        }

        .pp-sidebar-title {
          padding: 0 10px 15px;
          color: var(--pp-muted);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: .17em;
          text-transform: uppercase;
        }

        .pp-nav-link {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 10px;
          border-radius: 8px;
          color: var(--pp-text);
          font-size: 11px;
          line-height: 1.4;
          text-decoration: none;
          transition: color .2s ease, background .2s ease;
        }

        .pp-nav-link:hover {
          color: var(--pp-accent);
          background: var(--pp-accent-soft);
        }

        .pp-nav-number {
          color: var(--pp-muted);
          font-size: 9px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .pp-document {
          min-width: 0;
        }

        .pp-document-intro {
          padding: 27px 30px;
          margin-bottom: 18px;
          border: 1px solid var(--pp-border);
          border-radius: 15px;
          background: var(--pp-surface);
        }

        .pp-document-intro h2 {
          color: var(--pp-heading);
          font-size: 17px;
          font-weight: 750;
        }

        .pp-document-intro p {
          margin-top: 10px;
          color: var(--pp-text);
          font-size: 13px;
          line-height: 1.85;
        }

        .pp-section {
          scroll-margin-top: 105px;
          padding: 30px;
          margin-bottom: 17px;
          border: 1px solid var(--pp-border);
          border-radius: 15px;
          background: var(--pp-surface);
          transition: border-color .25s ease, background .25s ease;
          animation: ppReveal .55s ease both;
        }

        .pp-section:hover {
          border-color: rgba(239,68,68,.25);
        }

        .pp-section-heading {
          display: flex;
          align-items: flex-start;
          gap: 16px;
        }

        .pp-section-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 43px;
          width: 43px;
          height: 43px;
          border: 1px solid rgba(239,68,68,.20);
          border-radius: 12px;
          background: var(--pp-accent-soft);
          color: var(--pp-accent);
        }

        .pp-section-number {
          color: var(--pp-accent);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .15em;
        }

        .pp-section-title {
          margin-top: 5px;
          color: var(--pp-heading);
          font-size: 19px;
          font-weight: 780;
          letter-spacing: -.025em;
        }

        .pp-section-description {
          margin-top: 12px;
          color: var(--pp-text);
          font-size: 13px;
          line-height: 1.85;
        }

        .pp-subsection {
          padding-top: 21px;
          margin-top: 21px;
          border-top: 1px solid var(--pp-line);
        }

        .pp-subsection h3 {
          color: var(--pp-heading);
          font-size: 13px;
          font-weight: 700;
        }

        .pp-subsection p {
          margin-top: 9px;
          color: var(--pp-text);
          font-size: 12.5px;
          line-height: 1.9;
        }

        .pp-highlight {
          display: flex;
          gap: 15px;
          align-items: flex-start;
          padding: 23px;
          margin-top: 20px;
          border: 1px solid rgba(239,68,68,.2);
          border-radius: 14px;
          background: var(--pp-accent-soft);
        }

        .pp-highlight h3 {
          color: var(--pp-heading);
          font-size: 13px;
          font-weight: 750;
        }

        .pp-highlight p {
          margin-top: 7px;
          color: var(--pp-text);
          font-size: 12px;
          line-height: 1.85;
        }

        .pp-footer {
          padding: 35px 0;
          border-top: 1px solid var(--pp-line);
        }

        .pp-footer-inner {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
        }

        .pp-footer-copy {
          color: var(--pp-muted);
          font-size: 11px;
        }

        .pp-footer-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--pp-text);
          font-size: 12px;
          text-decoration: none;
          transition: color .2s ease;
        }

        .pp-footer-link:hover {
          color: var(--pp-accent);
        }

        .pp-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--pp-text);
          font-size: 12px;
          text-decoration: none;
          transition: color .2s ease;
        }

        .pp-back:hover {
          color: var(--pp-accent);
        }

        @keyframes ppReveal {
          from {
            opacity: 0;
            transform: translateY(13px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 900px) {
          .pp-layout {
            grid-template-columns: 1fr;
            gap: 25px;
          }

          .pp-sidebar {
            position: relative;
            top: auto;
          }

          .pp-sidebar-links {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 3px;
          }
        }

        @media (max-width: 560px) {
          .pp-container {
            width: min(100% - 28px, 1180px);
          }

          .pp-hero {
            padding: 52px 0 40px;
          }

          .pp-layout {
            padding-top: 28px;
            padding-bottom: 50px;
          }

          .pp-sidebar {
            padding: 16px 10px;
          }

          .pp-sidebar-links {
            grid-template-columns: 1fr;
          }

          .pp-section {
            padding: 21px 18px;
          }

          .pp-document-intro {
            padding: 21px;
          }

          .pp-section-title {
            font-size: 17px;
          }

          .pp-meta {
            gap: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pp-section {
            animation: none;
          }

          .pp-nav-link,
          .pp-back,
          .pp-footer-link {
            transition: none;
          }
        }
      `}</style>

      {/* SHARED TOP NAVIGATION */}
      <TopNavigation />

      {/* HERO */}
      <header className="pp-hero">
        <div className="pp-container">
          <div className="pp-hero-content">
            <Link to="/register" className="pp-back mb-8">
              <ArrowLeft size={15} />
              Back to registration
            </Link>

            <div>
              <span className="pp-eyebrow">
                <ShieldCheck size={14} />
                Trust · Privacy · Transparency
              </span>
            </div>

            <h1 className="pp-title">
              Privacy <span>&</span>
              <br />
              Policy.
            </h1>

            <p className="pp-intro">
              At Sankat-Mitra, responsible information handling is an
              important part of building a dependable disaster intelligence
              platform. This Privacy Policy explains the categories of
              information that may be processed, why they may be used, and
              the choices available to users when accessing our services.
            </p>

            <div className="pp-meta">
              <span className="pp-meta-item">
                <FileText size={13} />
                Policy version 1.0
              </span>
              <span className="pp-meta-item">
                <Clock3 size={13} />
                Effective date: 14 December 2026
              </span>
              <span className="pp-meta-item">
                <Globe size={13} />
                Sankat-Mitra Platform
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* DOCUMENT CONTENT */}
      <main className="pp-container">
        <div className="pp-layout">

          {/* TABLE OF CONTENTS */}
          <aside className="pp-sidebar">
            <p className="pp-sidebar-title">On this page</p>

            <nav className="pp-sidebar-links" aria-label="Privacy policy sections">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="pp-nav-link"
                >
                  <span className="pp-nav-number">
                    {section.number}
                  </span>
                  <span>{section.title}</span>
                  <ChevronRight size={12} className="ml-auto shrink-0 opacity-50" />
                </a>
              ))}
            </nav>
          </aside>

          {/* POLICY DOCUMENT */}
          <article className="pp-document">

            <div className="pp-document-intro">
              <h2>About this Privacy Policy</h2>
              <p>
                This document applies to your access to and use of the
                Sankat-Mitra platform, including its available disaster
                information, weather, geographical, and related digital
                services.
              </p>
              <p>
                The information described below reflects the types of
                processing that may occur depending on the features and
                integrations actually deployed. This document should be
                reviewed and updated whenever those practices change.
              </p>
            </div>

            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section
                  id={section.id}
                  key={section.id}
                  className="pp-section"
                >
                  <div className="pp-section-heading">
                    <div className="pp-section-icon">
                      <Icon size={21} />
                    </div>

                    <div className="min-w-0">
                      <span className="pp-section-number">
                        SECTION {section.number}
                      </span>

                      <h2 className="pp-section-title">
                        {section.title}
                      </h2>
                    </div>
                  </div>

                  <p className="pp-section-description">
                    {section.description}
                  </p>

                  {section.subsections.map((subsection) => (
                    <div
                      key={subsection.title}
                      className="pp-subsection"
                    >
                      <h3>{subsection.title}</h3>

                      {subsection.paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  ))}
                </section>
              );
            })}

            {/* IMPORTANT NOTICE */}
            <div className="pp-highlight">
              <AlertTriangle
                size={23}
                className="mt-0.5 shrink-0 text-red-500"
              />

              <div>
                <h3>Important public-safety notice</h3>
                <p>
                  Sankat-Mitra is an informational and disaster intelligence
                  platform. It is not a replacement for official emergency
                  warnings, government instructions, or emergency response
                  services. Always rely on authorised sources during an
                  emergency.
                </p>
              </div>
            </div>

            {/* CONTACT NOTICE */}
            <div className="pp-section mt-5">
              <div className="pp-section-heading">
                <div className="pp-section-icon">
                  <Mail size={21} />
                </div>

                <div>
                  <span className="pp-section-number">
                    PRIVACY SUPPORT
                  </span>
                  <h2 className="pp-section-title">
                    Questions About Privacy?
                  </h2>
                </div>
              </div>

              <p className="pp-section-description">
                If you have a question or concern about information associated
                with your use of Sankat-Mitra, please contact the platform
                team through its officially published support channel.
                A verified privacy contact will be published here once
                designated.
              </p>
            </div>

            {/* HELP & CONTACT ADMINISTRATOR */}
            <div className="pp-section mt-5">
              <div className="pp-section-heading">
                <div className="pp-section-icon">
                  <Mail size={21} />
                </div>

                <div>
                  <span className="pp-section-number">
                    PLATFORM SUPPORT
                  </span>

                  <h2 className="pp-section-title">
                    Help & Contact Administrator
                  </h2>
                </div>
              </div>

              <p className="pp-section-description">
                Need assistance with Sankat-Mitra? Contact the
                platform administrator for help with account
                registration, login difficulties, technical
                issues, or other platform-related queries.
              </p>

              <div className="pp-highlight">
                <Mail
                  size={21}
                  className="mt-0.5 shrink-0 text-red-500"
                />

                <div>
                  <h3>Administrator Support</h3>

                  <p>
                    For assistance, contact the Sankat-Mitra administrator:
                  </p>

                  <a
                    href="https://mail.google.com/mail/?view=cm&fs=1&to=biswadeepbiswas214002@gmail.com&su=Sankat-Mitra%20Support%20Request"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pp-footer-link mt-3"
                  >
                    <Mail size={15} />
                    Contact Administrator
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>

          </article>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="pp-footer">
        <div className="pp-container pp-footer-inner">
          <div>
            <p className="pp-footer-copy">
              © 2026 Sankat-Mitra. All rights reserved.
            </p>
            <p className="pp-footer-copy mt-2">
              Disaster Management Platform
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link to="/register" className="pp-footer-link">
              <ArrowLeft size={13} />
              Sign up
            </Link>

            <Link to="/login" className="pp-footer-link">
              Sign in
              <ExternalLink size={12} />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
