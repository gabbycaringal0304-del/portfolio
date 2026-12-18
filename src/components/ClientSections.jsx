import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import './ClientSections.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Placeholder copy: Gabriel to confirm or rewrite
const SERVICES = [
  {
    title: 'Business systems',
    text: 'Attendance, payroll, inventory, reservations: the everyday work of your company, in one web system your team can use from any device.',
    tags: ['Admin dashboards', 'Reports', 'Approvals']
  },
  {
    title: 'Mobile apps',
    text: 'Android and iOS apps for your staff or your customers, connected to the same system, with features like face scan and GPS.',
    tags: ['Flutter', 'PWA', 'Offline ready']
  },
  {
    title: 'Websites',
    text: 'Fast, good-looking websites that tell people what you do and make it easy for them to contact or book with you.',
    tags: ['Business sites', 'Booking', 'Portfolios']
  },
  {
    title: 'Fixes and upgrades',
    text: 'Already have a system that is slow, broken or outdated? I can fix it, add the features you need, or move it to something new.',
    tags: ['Bug fixes', 'New features', 'Translation']
  }
];

const STEPS = [
  { title: 'Talk', text: 'Tell me what you need. The first call is free and there is no commitment.' },
  { title: 'Plan and quote', text: 'I send a clear plan of the screens and features, a timeline and a fixed price.' },
  { title: 'Build', text: 'You see progress every week and can try it yourself before it is finished.' },
  { title: 'Launch and support', text: 'I put it online, train your team and stay around to fix and improve it.' }
];

function useReveal(scope) {
  useGSAP(
    () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      gsap.utils.toArray('[data-reveal]', scope.current).forEach(el => {
        gsap.from(el, {
          y: 40,
          autoAlpha: 0,
          duration: 0.9,
          ease: 'power3.out',
          delay: Number(el.dataset.reveal || 0) * 0.08,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      });
    },
    { scope }
  );
}

export function Services() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section id="services" className="cs-section" ref={ref}>
      <p className="cs-eyebrow" data-reveal>What I can build for you</p>
      <h2 className="cs-title" data-reveal>Services</h2>
      <p className="cs-lead" data-reveal>
        I build web and mobile systems that save businesses time: <span>from the first idea to launch day.</span>
      </p>
      <ol className="cs-services">
        {SERVICES.map((service, index) => (
          <li key={service.title} className="cs-card" data-reveal={index}>
            <span className="cs-card-number">{String(index + 1).padStart(2, '0')}</span>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
            <ul className="cs-tags">
              {service.tags.map(tag => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Testimonial() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section id="testimonial" className="cs-section cs-quote" ref={ref}>
      <p className="cs-eyebrow" data-reveal>What clients say</p>
      <figure data-reveal="1">
        <span className="cs-quote-mark" aria-hidden="true">&ldquo;</span>
        <blockquote>
          [Client&rsquo;s words go here: what it was like working with you, and what changed for their business after
          the system went live.]
        </blockquote>
        <figcaption>
          <strong>[Client name]</strong>
          <span>[Role, Company]</span>
        </figcaption>
        <span className="cs-sample">Sample text: replace with a real quote</span>
      </figure>
    </section>
  );
}

export function Process() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section id="process" className="cs-section" ref={ref}>
      <p className="cs-eyebrow" data-reveal>Working together</p>
      <h2 className="cs-title" data-reveal>How I work</h2>
      <ol className="cs-steps">
        {STEPS.map((step, index) => (
          <li key={step.title} className="cs-step" data-reveal={index}>
            <span className="cs-step-dot">{index + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="cs-cta" data-reveal>
        <p>
          Have a project in mind? <span>Let&rsquo;s talk about it.</span>
        </p>
        <a className="cs-button" href="#contact">
          Start a project <span aria-hidden="true">&rarr;</span>
        </a>
        <small>
          Free first consultation <span className="cs-dot">&middot;</span> Replies within 24&nbsp;hours
        </small>
      </div>
    </section>
  );
}
