import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Shuffle from './Shuffle';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Scroll progress (0–1) after which the intro text mounts and shuffles in.
const INTRO_AT = 0.55;

// Phones: like desktop, the photo ends on the left and the name sits on the right
const MOBILE_END = { x: '-29vw', y: '-9vh', scale: 0.95 };

export default function Hero() {
  const root = useRef(null);
  const [showIntro, setShowIntro] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          // phones and portrait tablets share the stacked layout
          small: '(max-width: 767px), (orientation: portrait) and (max-width: 1100px)',
          reduce: '(prefers-reduced-motion: reduce)',
          any: 'all'
        },
        ctx => {
          const { small, reduce } = ctx.conditions;
          const desktop = !small;

          // Centre the word and the photo inside GSAP's own transform, so the animation
          // always starts from the middle (the CSS translate can get lost otherwise)
          gsap.set('.hero-word', { translate: 'none', x: 0, y: 0, xPercent: -50, yPercent: -50 });
          gsap.set('.hero-figure', { translate: 'none', x: 0, xPercent: -50 });

          if (reduce) {
            gsap.set('.hero-word', { autoAlpha: 0 });
            gsap.set('.hero-photo--1', { autoAlpha: 0 });
            gsap.set('.hero-photo--2', { autoAlpha: 1 });
            gsap.set('.hero-figure', desktop ? { x: '-18vw' } : MOBILE_END);
            gsap.set('.hero-intro', { autoAlpha: 1 });
            setShowIntro(true);
            return;
          }

          const tl = gsap.timeline({
            defaults: { ease: 'power2.inOut' },
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: '+=150%',
              pin: true,
              scrub: 1,
              onUpdate: self => setShowIntro(self.progress >= INTRO_AT)
            }
          });

          tl.to('.hero-word', { autoAlpha: 0, scale: 1.08, duration: 0.45 }, 0)
            .to('.hero-scroll', { autoAlpha: 0, duration: 0.15 }, 0)
            .to(
              '.hero-figure',
              desktop ? { x: '-18vw', duration: 0.6 } : { ...MOBILE_END, duration: 0.6 },
              0
            )
            .to('.hero-photo--1', { autoAlpha: 0, duration: 0.3 }, 0.2)
            .to('.hero-photo--2', { autoAlpha: 1, duration: 0.3 }, 0.2)
            .to('.hero-intro', { autoAlpha: 1, duration: 0.2 }, INTRO_AT)
            // hold the final frame for a moment before the pin releases
            .to({}, { duration: 0.25 });
        }
      );

      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section className="hero" id="home" ref={root}>
      <header className="hero-bar">
        <span className="hero-tag">Web Developer</span>
      </header>

      <h1 className="hero-word" aria-label="Welcome to my portfolio">
        <span className="hero-word-kicker" aria-hidden="true">Welcome to my</span>
        <span className="hero-word-line">PORT</span>
        <span className="hero-word-line">FOLIO</span>
      </h1>

      <div className="hero-figure">
        <img className="hero-photo hero-photo--1" src="/images/hero-1.png" alt="Gabriel M. Caringal" />
        <img className="hero-photo hero-photo--2" src="/images/hero-2.png" alt="" aria-hidden="true" />
      </div>

      <div className="hero-intro">
        {showIntro && (
          <>
            <Shuffle
              tag="p"
              className="intro-hello"
              text="Hello, my name is"
              textAlign="left"
              effect="slide"
              shuffleDirection="right"
              duration={0.4}
              stagger={0.02}
              animationMode="sequence"
              rootMargin="0px"
              threshold={0}
            />
            <Shuffle
              tag="h2"
              className="intro-name"
              text="Gabriel M. Caringal"
              textAlign="left"
              effect="flip"
              shuffleDirection="down"
              duration={1.2}
              animationMode="sequence"
              shuffleTimes={7}
              ease="power2.out"
              stagger={0.05}
              scrambleCharset="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
              accentColor="#fb1a43"
              rootMargin="0px"
              threshold={0}
              triggerOnHover
            />
          </>
        )}
      </div>

      <div className="hero-scroll" aria-hidden="true">
        <span>Scroll</span>
        <i />
      </div>
    </section>
  );
}
