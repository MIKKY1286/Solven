import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import InstallAppButton from '../common/InstallAppButton';
import { LinkedInIcon, GithubIcon, XIcon, YouTubeIcon } from '../common/BrandIcons';

const SOCIALS = [
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com',
    Icon: LinkedInIcon,
    hoverClass: 'hover:border-white hover:bg-white hover:text-[#0A66C2]',
  },
  {
    label: 'GitHub',
    href: 'https://github.com',
    Icon: GithubIcon,
    hoverClass: 'hover:border-white hover:bg-white hover:text-[#181717]',
  },
  {
    label: 'X',
    href: 'https://x.com',
    Icon: XIcon,
    hoverClass: 'hover:border-white hover:bg-white hover:text-[#000000]',
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    Icon: YouTubeIcon,
    hoverClass: 'hover:border-white hover:bg-white hover:text-[#FF0000]',
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#18246A] text-[#C7CEFC]">
      <div className="solven-container py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo variant="light" showTagline />
            <p className="mt-4 text-sm leading-relaxed text-[#C7CEFC]/80">
              A modern technology academy delivering structured, instructor-led engineering education
              for ambitious learners building real-world software careers.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {SOCIALS.map(({ label, href, Icon, hoverClass }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`SOLVENN on ${label}`}
                  title={label}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/85 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${hoverClass}`}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
            <div className="mt-4">
              <InstallAppButton variant="light" showFallbackHelp />
            </div>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Academy
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/about" className="transition hover:text-white">About SOLVENN</Link></li>
              <li><Link to="/curriculum" className="transition hover:text-white">Learning Curriculum</Link></li>
              <li><Link to="/instructors" className="transition hover:text-white">Our Instructors</Link></li>
              <li><Link to="/faqs" className="transition hover:text-white">Frequently Asked Questions</Link></li>
              <li><Link to="/contact" className="transition hover:text-white">Contact Admissions</Link></li>
              <li>
                <Link to="/verify" className="inline-flex items-center gap-1.5 font-semibold text-[#F05A1F] hover:underline">
                  <ShieldCheck className="h-4 w-4" /> Verify a Certificate
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Programmes
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/programmes" className="transition hover:text-white">All Programmes</Link></li>
              <li><Link to="/programmes/frontend-development" className="transition hover:text-white">Frontend Development</Link></li>
              <li><Link to="/programmes/backend-development" className="transition hover:text-white">Backend Development</Link></li>
              <li><Link to="/programmes/ui-ux-design" className="transition hover:text-white">UI/UX Design</Link></li>
              <li><Link to="/register" className="transition hover:text-white">Apply for Admission</Link></li>
              <li><Link to="/login" className="transition hover:text-white">Portal Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Contact
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#C7CEFC]/85">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" />
                <span>admissions@solvenn.academy</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" />
                <span>+234 (0) 800 765 8360</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" />
                <span>Live Online Globally • Lagos HQ</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#C7CEFC]/75 sm:flex-row">
          <p>© {new Date().getFullYear()} SOLVENN Technology Academy. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="transition hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="transition hover:text-white">
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
