import {
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  ArrowUpRight,
} from "lucide-react";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Emergency Support", href: "/login" },
];

const services = [
  { label: "SOS Alerts", href: "/login" },
  { label: "Live Tracking", href: "/login" },
  { label: "Police Support", href: "/login" },
  { label: "Hospital Support", href: "/login" },
  { label: "Legal Assistance", href: "/login" },
];

function Footer() {
  return (
    <footer
      id="contact"
      className="relative overflow-hidden border-t border-white/10 bg-[#020617] pt-16 pb-8 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-72 w-72 bg-red-500/10 blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <a href="/" className="inline-flex items-center gap-2">
              <ShieldCheck
                size={34}
                className="text-red-500"
                aria-hidden="true"
              />

              <h2 className="text-2xl font-bold">
                Secure<span className="text-red-500">Circle</span>
              </h2>
            </a>

            <p className="mt-5 leading-relaxed text-gray-400">
              Your trusted safety platform connecting people with
              emergency support, authorities, and legal assistance.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-5 text-lg font-semibold">
              Quick Links
            </h3>

            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="inline-flex items-center gap-1 text-gray-400 transition-colors hover:text-red-400"
                  >
                    {link.label}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="mb-5 text-lg font-semibold">
              Services
            </h3>

            <ul className="space-y-3">
              {services.map((service) => (
                <li key={service.label}>
                  <a
                    href={service.href}
                    className="text-gray-400 transition-colors hover:text-red-400"
                  >
                    {service.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-5 text-lg font-semibold">
              Contact
            </h3>

            <div className="space-y-4 text-gray-400">
              <a
                href="mailto:support@securecircle.com"
                className="flex items-center gap-3 transition-colors hover:text-red-400"
              >
                <Mail size={18} className="shrink-0 text-red-500" />
                <span className="break-all">
                  support@securecircle.com
                </span>
              </a>

              <a
                href="tel:+911800000000"
                className="flex items-center gap-3 transition-colors hover:text-red-400"
              >
                <Phone size={18} className="shrink-0 text-red-500" />
                <span>+91 1800 000 000</span>
              </a>

              <p className="flex items-center gap-3">
                <MapPin size={18} className="shrink-0 text-red-500" />
                India
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} SecureCircle. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;