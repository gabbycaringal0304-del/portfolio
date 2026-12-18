import { useEffect, useState } from 'react';
import GooeyNav from './GooeyNav';
import './SiteNav.css';

const ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'About me', href: '#about' },
  { label: 'Certificates', href: '#certificates' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' }
];

export default function SiteNav() {
  const [active, setActive] = useState(0);

  // Highlight whichever section sits under the upper part of the screen.
  useEffect(() => {
    const ids = ITEMS.map(item => item.href.slice(1));
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = 0;
      ids.forEach((id, i) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className="site-nav">
      <GooeyNav
        items={ITEMS}
        activeIndex={active}
        onChange={index => setActive(index)}
        theme="dark"
        color="#fb1a43"
        activeTextColor="#ffffff"
        size="md"
        frame
        particleCount={15}
        spread={56}
        animationTime={600}
        timeVariance={300}
        gooeyness={0.5}
        wobble={0.5}
        hoverEffect
      />
    </div>
  );
}
