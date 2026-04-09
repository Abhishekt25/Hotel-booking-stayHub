import { Link } from "react-router-dom";
import { Hotel, Mail, Phone, MapPin, Instagram, Twitter, Facebook } from "lucide-react";

const Footer: React.FC = () => (
  <footer className="bg-navy-950 text-gray-400 pt-16 pb-8 mt-20">
    <div className="container-page">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
        <div>
          <Link to="/" className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center">
              <Hotel className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-semibold text-white">
              Stay<span className="text-brand-400">Hub</span>
            </span>
          </Link>
          <p className="text-sm leading-relaxed mb-5">
            Discover extraordinary stays across India. From heritage havelis to luxury beach resorts — find your perfect escape.
          </p>
          <div className="flex gap-3">
            {([Instagram, Twitter, Facebook] as React.FC<{ className?: string }>[]).map((Icon, i) => (
              <a key={i} href="#" className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm">
            {[
              { label: "All Hotels", to: "/hotels" },
              { label: "Luxury Resorts", to: "/hotels?tags=luxury" },
              { label: "Beach Properties", to: "/hotels?tags=beach" },
              { label: "Heritage Hotels", to: "/hotels?tags=heritage" },
              { label: "Mountain Retreats", to: "/hotels?tags=mountain" },
            ].map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="hover:text-white transition-colors">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Company</h4>
          <ul className="space-y-2.5 text-sm">
            {["About Us", "Careers", "Press", "Blog", "Partner With Us"].map((l) => (
              <li key={l}><a href="#" className="hover:text-white transition-colors">{l}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Get in Touch</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 mt-0.5 text-brand-400 flex-shrink-0" />
              <span>support@stayhub.com</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 mt-0.5 text-brand-400 flex-shrink-0" />
              <span>+91 1800 123 4567</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 text-brand-400 flex-shrink-0" />
              <span>Mumbai, Maharashtra, India</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <p>© {new Date().getFullYear()} StayHub. All rights reserved.</p>
        <div className="flex gap-5">
          {["Privacy Policy", "Terms of Service", "Cookie Policy"].map((l) => (
            <a key={l} href="#" className="hover:text-white transition-colors">{l}</a>
          ))}
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
