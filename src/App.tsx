import { ArrowUpRight, CalendarHeart, ShieldCheck, Sparkles } from 'lucide-react'

export default function App() {
  return (
    <main className="shell">
      <nav className="nav">
        <a className="brand" href="/" aria-label="Vexora Invitations home">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>VEXORA <i>INVITATIONS</i></span>
        </a>
        <span className="nav-note"><span className="status-dot" /> FOUNDATION BUILD</span>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span /> A NEW WAY TO CELEBRATE</div>
        <h1>Make the moment<br /><em>unforgettable.</em></h1>
        <p className="intro">Beautiful digital invitations and thoughtful event planning, brought together in one place.</p>
        <div className="actions">
          <a className="primary" href="mailto:hello@vexoralabs.com.lk">Get in touch <ArrowUpRight size={17} /></a>
          <span className="secure"><ShieldCheck size={16} /> Secure event experiences</span>
        </div>
        <div className="feature-row">
          <article><CalendarHeart /><h2>Meaningful events</h2><p>Wedding and birthday experiences designed around your day.</p></article>
          <article><Sparkles /><h2>Personal by design</h2><p>Distinctive invitation styles, built to feel like yours.</p></article>
          <article><ShieldCheck /><h2>Private by default</h2><p>Guest access and event data protected by Supabase policies.</p></article>
        </div>
      </section>
      <footer><span>© {new Date().getFullYear()} Vexora Labs</span><span>DESIGNED FOR THE MOMENTS THAT MATTER</span></footer>
    </main>
  )
}