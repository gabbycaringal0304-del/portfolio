import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ScrollExpand from './ScrollExpand';
import ScrollStack, { ScrollStackItem } from './ScrollStack';
import SpecularButton from './SpecularButton';
import Stack from './Stack';
import './ProjectShowcase.css';

// Full-screen view of one project: its screenshot grows from a framed card
// to full bleed as you scroll, the highlight text fades in over it, and then
// the feature screenshots stack up one by one.
//
// Both ScrollExpand and ScrollStack run in their "window scroll" mode but
// scroll inside this view instead: they measure positions on screen, so
// passing this view's scroll events on to window is all they need.
// One card in the feature stack. A card with `stack` shows its screens as a
// draggable Stack, and its title and text follow whichever screen is on top.
function FeatureCard({ feature, index }) {
  const [active, setActive] = useState(0);
  const screen = feature.stack?.[active];
  const title = screen?.title ?? feature.title;
  const text = screen?.text ?? feature.text;

  return (
    <>
      {feature.stack ? (
        <div className="feature-card-shot feature-card-shot--stack">
          <div
            className={`feature-card-stack${feature.stackAspect ? ' feature-card-stack--wide' : ''}`}
            style={feature.stackAspect ? { aspectRatio: feature.stackAspect } : undefined}
          >
            <Stack
              layout="fan"
              spread={feature.stackAspect ? 0.35 : 0.7}
              depth={0.45}
              radius={22}
              sendToBackOnClick
              autoplay
              autoplayDelay={4500}
              pauseOnHover
              onChange={setActive}
              cards={feature.stack.map(shot => (
                <img key={shot.src} src={shot.src} alt={shot.alt} draggable={false} />
              ))}
            />
          </div>
          <span className="feature-card-stack-hint">Drag or click to see the next screen</span>
        </div>
      ) : (
        <div className={`feature-card-shot${feature.fit === 'contain' ? ' feature-card-shot--contain' : ''}`}>
          <img src={feature.image} alt={feature.alt} loading="lazy" draggable={false} />
        </div>
      )}
      <div className="feature-card-body">
        <span className="feature-card-number">{String(index + 1).padStart(2, '0')}</span>
        {screen && <span className="feature-card-kicker">{feature.title}</span>}
        {/* key restarts the fade-in each time the screen changes */}
        <div key={active} className={screen ? 'feature-card-swap' : undefined} aria-live={screen ? 'polite' : undefined}>
          <h4 className="feature-card-title">{title}</h4>
          <p className="feature-card-text">{text}</p>
        </div>
        {screen && (
          <div className="feature-card-dots" aria-hidden="true">
            {feature.stack.map((shot, i) => (
              <span key={shot.src} className={i === active ? 'is-active' : undefined} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function ProjectShowcase({ project, onClose }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';

    // Capture phase so Escape closes this view without also closing the folder behind it
    const onKey = event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    rootRef.current?.querySelector('.showcase-close')?.focus();

    return () => {
      html.style.overflow = previous;
      window.removeEventListener('keydown', onKey, true);
    };
  }, [project, onClose]);

  if (!project) return null;
  const { showcase } = project;

  return createPortal(
    <div
      ref={rootRef}
      className="showcase"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title}: ${showcase.heading}`}
      // Keep clicks in here from reaching the folder's "click outside" handler
      onPointerDown={event => event.stopPropagation()}
    >
      <div className="showcase-scroll" onScroll={() => window.dispatchEvent(new Event('scroll'))}>
        <ScrollExpand
          className="showcase-expand"
          useWindowScroll
          src={showcase.image}
          alt={showcase.alt}
          title={project.title}
          scrollHint="Scroll to open"
          // Narrow screens get a wider resting frame so the title fits
          startWidth={window.innerWidth < 768 ? 80 : 46}
          startHeight={window.innerWidth < 768 ? 46 : 54}
          startRadius={22}
          mediaZoom={1.25}
          scrollDistance={1.1}
          holdDistance={0.6}
          overlayScrim={1}
        >
          <div className="showcase-highlight">
            <span className="showcase-kicker">{showcase.kicker}</span>
            <h3 className="showcase-heading">{showcase.heading}</h3>
            <p className="showcase-text">{showcase.text}</p>
            <span className="showcase-more">Keep scrolling for the features ↓</span>
          </div>
        </ScrollExpand>

        <section className="showcase-features" aria-label={`${project.title} features`}>
          <header className="showcase-features-head">
            <span className="showcase-kicker">Features</span>
            <h3 className="showcase-features-title">Inside {project.title}</h3>
          </header>

          <ScrollStack
            useWindowScroll
            smoothScroll={false}
            stackPosition="12%"
            itemDistance={120}
            itemStackDistance={28}
            itemScale={0.04}
            baseScale={0.85}
            dimAmount={0.3}
            holdDistance={260}
          >
            {showcase.features.map((feature, index) => (
              <ScrollStackItem key={feature.title} itemClassName="feature-card">
                <FeatureCard feature={feature} index={index} />
              </ScrollStackItem>
            ))}
          </ScrollStack>

          <div className="showcase-end">
            <SpecularButton
              size="md"
              radius={999}
              tint="#fb1a43"
              tintOpacity={1}
              textColor="#ffffff"
              lineColor="#ffffff"
              baseColor="#ff6b85"
              proximity={220}
              onClick={onClose}
            >
              ← Back to projects
            </SpecularButton>
          </div>
        </section>
      </div>

      <SpecularButton
        className="showcase-close"
        size="sm"
        radius={999}
        tint="#000000"
        tintOpacity={0.55}
        blur={8}
        textColor="#ffffff"
        lineColor="#fb1a43"
        baseColor="#5a5a5a"
        proximity={180}
        onClick={onClose}
      >
        Close ✕
      </SpecularButton>
    </div>,
    document.body
  );
}
