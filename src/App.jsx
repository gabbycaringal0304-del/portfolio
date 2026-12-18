import SiteNav from './components/SiteNav';
import Hero from './components/Hero';
import MagnetLines from './components/MagnetLines';
import Projects from './components/Projects';
import Contact from './components/Contact';
import { Services, Testimonial, Process } from './components/ClientSections';

// Placeholders until these sections are designed
function Placeholder({ id, title }) {
  return (
    <section id={id} className="placeholder">
      <h2>{title}</h2>
      <p>Coming soon</p>
    </section>
  );
}

export default function App() {
  return (
    <>
      {/* Interactive background behind every section (React Bits MagnetLines) */}
      <div className="page-bg" aria-hidden="true">
        <MagnetLines
          lineColor="#3a3a3a"
          accentColor="#fb1a43"
          spacing={34}
          lineWidth={2}
          lineHeight={18}
          mode="orbit"
          shape="line"
          radius={220}
          fade={0.55}
        />
      </div>
      <SiteNav />
      <main>
        <Hero />

        <Placeholder id="about" title="About me" />
        <Services />
        <Placeholder id="certificates" title="Certificates" />
        <Projects />
        <Testimonial />
        <Process />
        <Contact />
      </main>
    </>
  );
}
