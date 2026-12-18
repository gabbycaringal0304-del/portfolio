import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import SpecularButton from './SpecularButton';
import './ProjectsList.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Projects as cards: screenshot, title, client, description, tags and a button
// that opens the full highlight
export default function ProjectsList({ projects, onOpen }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.utils.toArray('[data-reveal]', ref.current).forEach(el => {
        gsap.from(el, {
          y: 50,
          autoAlpha: 0,
          duration: 0.9,
          ease: 'power3.out',
          delay: Number(el.dataset.reveal || 0) * 0.1,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      });
    },
    { scope: ref }
  );

  return (
    <section id="projects" className="pl" ref={ref}>
      <p className="pl-eyebrow" data-reveal>Selected work</p>
      <h2 className="pl-title" data-reveal>Projects</h2>

      <div className="pl-grid">
        {projects.map((project, index) => (
          <article key={project.key} className="pl-card" data-reveal={index}>
            <button
              type="button"
              className="pl-shot"
              onClick={() => onOpen(project)}
              aria-label={`Open ${project.title}`}
            >
              <img src={project.showcase.image} alt={project.showcase.alt} loading="lazy" />
            </button>
            <span className="pl-number">{project.number}</span>
            <h3 className="pl-card-title">{project.title}</h3>
            <span className="pl-client">{project.client}</span>
            <p className="pl-text">{project.description}</p>
            <span className="pl-tags">
              {project.tags.map(tag => (
                <span key={tag}>{tag}</span>
              ))}
            </span>
            <SpecularButton
              className="pl-button"
              size="sm"
              radius={999}
              tint="#fb1a43"
              tintOpacity={1}
              textColor="#ffffff"
              lineColor="#ffffff"
              baseColor="#5a5a5a"
              idleIntensity={0.5}
              proximity={200}
              onClick={() => onOpen(project)}
            >
              View highlight →
            </SpecularButton>
          </article>
        ))}
      </div>
    </section>
  );
}
