import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();
const html = document.documentElement;

// Hero tiles + scroll reveals, once and short: only when motion is allowed. With reduced motion everything is visible from the start.
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const hero = gsap.utils.toArray('[data-hero-item]');
  if (hero.length) gsap.fromTo(hero, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.05 });
  const reveals = gsap.utils.toArray('[data-reveal]');
  if (reveals.length) ScrollTrigger.batch(reveals as Element[], {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, overwrite: true }),
  });
  return () => html.classList.remove('motion');
});

// Filtering the catalog changes the page height: recalculate trigger positions.
addEventListener('catalogo:filtrado', () => ScrollTrigger.refresh());

// Button press feedback: lift on hover (real pointers only), press-down on tap. Retargetable tweens, so fast repeats never jump.
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const off: (() => void)[] = [];
  for (const el of document.querySelectorAll<HTMLElement>('[data-cta]')) {
    const flotante = el.hasAttribute('data-wa-flotante');
    const lift = (y: number) => () => gsap.to(el, { y: flotante ? 0 : y, scale: flotante && y ? 1.06 : 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
    const press = () => gsap.to(el, { scale: 0.97, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
    const release = () => gsap.to(el, { scale: 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
    const handlers: [string, EventListener][] = [['pointerdown', press], ['pointerup', release], ['pointercancel', release]];
    if (hover) handlers.push(['pointerenter', lift(-2)], ['pointerleave', lift(0)]);
    handlers.forEach(([ev, fn]) => el.addEventListener(ev, fn));
    off.push(() => handlers.forEach(([ev, fn]) => el.removeEventListener(ev, fn)));
  }
  return () => off.forEach((f) => f());
});
