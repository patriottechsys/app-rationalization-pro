import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { DemoButton } from "@/components/site/actions";
import { BackToTop, FooterVisual } from "@/components/site/footer-visual";
import { Reveal } from "@/components/motion/reveal";
import { site } from "@/config/site";
import { Logo } from "@/components/site/logo";
import { footerNav } from "@/config/nav";

const WORDMARK = "Rationalize.";

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-inverse text-on-inverse">
      <div className="page-container grid items-center gap-10 pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <p className="font-display text-display-2 text-on-inverse">Every app, accounted for.</p>
          <p className="mt-4 max-w-md text-lede text-on-inverse/75">
            Score it, place it, defend it. Start with the demo portfolio.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <DemoButton size="lg" variant="secondary" className="bg-on-inverse text-inverse" />
            <Button size="lg" variant="ghost" label="Open app" href="/portfolios" className="text-on-inverse" />
          </div>
        </div>
        <FooterVisual />
      </div>

      <nav aria-label="Footer" className="page-container mt-16 grid grid-cols-2 gap-10 border-t border-white/10 pt-12 md:grid-cols-4">
        {footerNav.map((col) => (
          <div key={col.label}>
            <p className="text-label text-on-inverse/60">{col.label}</p>
            <ul className="mt-4 space-y-3">
              {col.items.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-on-inverse/85 transition-colors duration-200 hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Oversized wordmark, letters rise in on first view */}
      <div aria-hidden className="page-container mt-16 select-none">
        <Reveal className="flex font-display text-[clamp(4rem,17vw,15rem)] leading-[0.8] font-extrabold tracking-[-0.04em] text-white/[0.07]">
          {WORDMARK.split("").map((ch, i) => (
            <span key={i}>{ch}</span>
          ))}
        </Reveal>
      </div>

      <div className="page-container flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-6 text-sm text-on-inverse/70">
        <Link href="/" aria-label={`${site.name} home`} className="text-on-inverse">
          <Logo />
        </Link>
        <p className="text-on-inverse/70">© {site.company}</p>
        <p className="text-on-inverse/70">Built for government and enterprise IT.</p>
        <BackToTop />
      </div>
    </footer>
  );
}
