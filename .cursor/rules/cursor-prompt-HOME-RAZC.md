# CURSOR PROMPT — HOME PAGE REDESIGN
## Inspiración RAZC adaptada a estética cyberpunk techno

---

## REFERENCIA VISUAL

El diseño de referencia (RAZC) tiene:
- Hero fullscreen con imagen atmosférica y título gigante superpuesto
- Navbar flotante con píldoras redondeadas
- Líneas verticales de grid como columnas decorativas
- Drop cap gigante en texto (primera letra enorme)
- Sección de 3 columnas: título | descripción | CTA
- "Scroll to Explore" con flecha animada en esquina derecha
- Imágenes con overlay de color vibrante (magenta/violet)
- Numeración de sección estilo editorial (01, 02...)
- Layout roto — elementos que se salen de la grid

Adapta todo esto al universo **cyberpunk techno de Praga**:
- Paleta: `#030314` bg, `#00e5ff` cyan, `#ff00aa` magenta, `#7b00ff` violet
- Tipografía display: `var(--font-orbitron)`
- Efectos: glow neon, scanlines, partículas, glitch

---

## ARCHIVO A MODIFICAR

`src/app/page.tsx` — Home page completa

**No toques**: lógica de datos, Firebase, rutas de API
**Sí puedes**: cambiar todo el markup, estructura, clases, animaciones

---

## SECCIÓN 1 — NAVBAR FLOTANTE

Crea un navbar fijo en la parte superior con estilo píldora, igual que RAZC pero cyberpunk:

```tsx
// Estructura:
<nav className="fixed top-4 left-0 right-0 z-50 flex items-center justify-between px-6">

  {/* Píldora izquierda — links de navegación */}
  <div
    className="flex items-center gap-1 rounded-full px-2 py-1.5"
    style={{
      background: 'rgba(8,8,31,0.85)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(0,229,255,0.15)',
      boxShadow: '0 0 20px rgba(0,229,255,0.08)',
    }}
  >
    {['Eventos', 'Salas', 'Comunidad'].map((item, i) => (
      <Link
        key={item}
        href={item === 'Eventos' ? '/events' : '#'}
        className="px-4 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-[0.15em] transition-all duration-200"
        style={i === 0
          ? { background: '#00e5ff', color: '#030314', fontFamily: 'var(--font-orbitron)' }
          : { color: 'rgba(0,229,255,0.6)', fontFamily: 'var(--font-orbitron)' }
        }
      >
        {item}
      </Link>
    ))}
  </div>

  {/* Píldora derecha — CTA */}
  <div
    className="flex items-center gap-3 rounded-full px-4 py-2"
    style={{
      background: 'rgba(8,8,31,0.85)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,0,170,0.2)',
      boxShadow: '0 0 20px rgba(255,0,170,0.08)',
    }}
  >
    <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#ff00aa]"
      style={{ fontFamily: 'var(--font-orbitron)' }}>
      Únete
    </span>
    <div className="h-7 w-7 rounded-full bg-[#ff00aa] flex items-center justify-center">
      <User className="h-3.5 w-3.5 text-[#030314]" />
    </div>
  </div>
</nav>
```

Anima el navbar al hacer scroll — reduce opacidad del bg cuando está en top:
```tsx
useEffect(() => {
  const onScroll = () => {
    const nav = navRef.current;
    if (!nav) return;
    const atTop = window.scrollY < 50;
    nav.style.opacity = atTop ? '0.7' : '1';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
}, []);
```

---

## SECCIÓN 2 — HERO FULLSCREEN

Ocupa el 100vh. Imagen de fondo atmosférica (dark rave/techno) con overlay.
Las líneas verticales de grid son decorativas, igual que en RAZC.

```tsx
<section ref={heroRef} className="relative h-screen overflow-hidden">

  {/* Imagen de fondo con overlay — usa una imagen de tu public/ o un gradient atmosférico */}
  <div className="absolute inset-0">
    {/* Si no tienes imagen: gradient atmosférico */}
    <div className="absolute inset-0" style={{
      background: 'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(123,0,255,0.35) 0%, rgba(255,0,170,0.15) 40%, #030314 75%)',
    }} />
    {/* Overlay scanlines */}
    <div className="absolute inset-0 pointer-events-none" style={{
      backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 4px)',
    }} />
    {/* Vignette */}
    <div className="absolute inset-0" style={{
      background: 'radial-gradient(ellipse 100% 100% at 50% 50%, transparent 40%, rgba(3,3,20,0.85) 100%)',
    }} />
  </div>

  {/* Líneas verticales de grid — igual que RAZC */}
  {[20, 38, 62, 80].map((pct) => (
    <div
      key={pct}
      className="absolute top-0 bottom-0 w-px pointer-events-none"
      style={{
        left: `${pct}%`,
        background: 'rgba(0,229,255,0.06)',
      }}
    />
  ))}

  {/* Texto intro lateral izquierdo — estilo RAZC */}
  <div className="absolute left-6 top-1/3 max-w-[140px]" ref={introTextRef} style={{ opacity: 0 }}>
    <p className="font-mono text-[11px] leading-5 text-[#00e5ff55]">
      <span className="text-3xl font-black text-[#00e5ff] leading-none" style={{ fontFamily: 'var(--font-orbitron)' }}>D</span>
      onde el underground<br />de Praga cobra<br />vida cada noche.
    </p>
  </div>

  {/* Redes sociales lateral izquierdo */}
  <div className="absolute left-6 bottom-32 flex flex-col gap-3" ref={socialsRef} style={{ opacity: 0 }}>
    {['RA', 'IG', 'TW'].map((s) => (
      <span key={s} className="font-mono text-[10px] text-[#00e5ff33] hover:text-[#00e5ff] transition-colors cursor-none">
        {s}
      </span>
    ))}
  </div>

  {/* TÍTULO PRINCIPAL — enorme, superpuesto como en RAZC */}
  <div className="absolute inset-0 flex flex-col items-center justify-center">
    <h1
      ref={titleRef}
      className="text-center font-black uppercase leading-none tracking-[-0.04em] select-none"
      style={{
        fontFamily: 'var(--font-orbitron)',
        fontSize: 'clamp(4rem, 16vw, 14rem)',
        color: 'white',
        textShadow: '0 0 80px rgba(0,229,255,0.3), 0 0 160px rgba(123,0,255,0.2)',
        opacity: 0,
      }}
    >
      TECHNO<br />
      <span style={{ color: '#00e5ff', textShadow: '0 0 40px #00e5ff, 0 0 80px rgba(0,229,255,0.5)' }}>
        APP
      </span>
    </h1>

    {/* CTA circular central — igual que el "Sign Up" de RAZC */}
    <div
      ref={ctaCircleRef}
      className="mt-8 relative cursor-none"
      style={{ opacity: 0 }}
      onMouseEnter={() => animate(ctaCircleRef.current!, { scale: 1.1, duration: 300, ease: 'outBack' })}
      onMouseLeave={() => animate(ctaCircleRef.current!, { scale: 1, duration: 300, ease: 'outElastic(1, 0.5)' })}
    >
      <Link href="/events">
        <div
          className="h-24 w-24 rounded-full flex flex-col items-center justify-center border"
          style={{
            background: 'rgba(255,255,255,0.95)',
            borderColor: 'rgba(0,229,255,0.3)',
            boxShadow: '0 0 40px rgba(0,229,255,0.3), 0 0 80px rgba(123,0,255,0.2)',
          }}
        >
          <span className="text-[10px] font-bold text-[#030314]" style={{ fontFamily: 'var(--font-orbitron)' }}>Ver</span>
          <span className="text-lg font-black text-[#030314] leading-tight" style={{ fontFamily: 'var(--font-orbitron)' }}>Eventos</span>
        </div>
      </Link>
    </div>
  </div>

  {/* "Scroll to Explore" — esquina inferior derecha como RAZC */}
  <div
    ref={scrollHintRef}
    className="absolute bottom-8 right-6 flex flex-col items-center gap-2"
    style={{ opacity: 0 }}
  >
    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff55]">
      Scroll to Explore
    </span>
    <div ref={arrowRef} className="text-[#00e5ff66]">↓</div>
  </div>
</section>
```

**Animación de entrada del hero** — usa anime.js con timeline:

```tsx
useEffect(() => {
  const tl = createTimeline({ ease: 'outExpo' });

  tl.add(titleRef.current!, {
    opacity: [0, 1],
    translateY: [-40, 0],
    duration: 1000,
  }, 200);

  tl.add(introTextRef.current!, {
    opacity: [0, 1],
    translateX: [-20, 0],
    duration: 700,
  }, 600);

  tl.add(socialsRef.current!, {
    opacity: [0, 1],
    translateY: [10, 0],
    duration: 500,
  }, 800);

  tl.add(ctaCircleRef.current!, {
    opacity: [0, 1],
    scale: [0.7, 1],
    duration: 600,
    ease: 'outBack(1.4)',
  }, 900);

  tl.add(scrollHintRef.current!, {
    opacity: [0, 1],
    duration: 500,
  }, 1100);

  // Flecha rebotando en loop
  animate(arrowRef.current!, {
    translateY: [0, 6, 0],
    duration: 1400,
    loop: true,
    ease: 'inOutSine',
  });

  // Glitch periódico en el título
  const scheduleGlitch = () => {
    const delay = 3000 + Math.random() * 5000;
    return setTimeout(() => {
      if (!titleRef.current) return;
      animate(titleRef.current, {
        translateX: [0, -3, 3, -2, 2, 0],
        skewX: [0, -1, 1, 0],
        duration: 250,
        ease: 'linear',
        onComplete: () => { timer = scheduleGlitch(); },
      });
    }, delay);
  };
  let timer = scheduleGlitch();

  return () => clearTimeout(timer);
}, []);
```

---

## SECCIÓN 3 — TRES COLUMNAS (estilo RAZC "Who We Are")

Adaptada como presentación de la app. Separada del hero por una línea neon.

```tsx
<section className="relative border-t border-[#00e5ff0f] py-20">

  {/* Líneas verticales continuas */}
  {[33, 66].map((pct) => (
    <div key={pct} className="absolute top-0 bottom-0 w-px"
      style={{ left: `${pct}%`, background: 'rgba(0,229,255,0.05)' }} />
  ))}

  <div className="mx-auto max-w-screen-xl px-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-[#00e5ff0f]">

      {/* Col 1 — Título editorial con drop cap */}
      <div className="py-10 md:px-10 md:py-0" ref={col1Ref} style={{ opacity: 0 }}>
        <h2 className="font-black uppercase leading-tight"
          style={{ fontFamily: 'var(--font-orbitron)', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
          <span style={{ fontSize: '5rem', lineHeight: 0.8, color: '#00e5ff',
            textShadow: '0 0 30px rgba(0,229,255,0.6)', display: 'block' }}>P</span>
          raga<br />Underground
        </h2>
      </div>

      {/* Col 2 — Descripción con drop cap estilo RAZC */}
      <div className="py-10 md:px-10 md:py-0" ref={col2Ref} style={{ opacity: 0 }}>
        <p className="text-[#ffffff66] leading-7 text-sm">
          <span className="float-left text-5xl font-black leading-none mr-2 text-[#ff00aa]"
            style={{ fontFamily: 'var(--font-orbitron)' }}>E</span>
          ncontramos los mejores eventos de techno en Praga, clasificados por estilo y sala,
          para que nunca te pierdas una noche que recuerde.
        </p>
      </div>

      {/* Col 3 — CTA */}
      <div className="py-10 md:px-10 md:py-0 flex flex-col justify-between" ref={col3Ref} style={{ opacity: 0 }}>
        <p className="font-black text-white text-xl leading-tight"
          style={{ fontFamily: 'var(--font-orbitron)' }}>
          Sé parte de<br />algo grande
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link href="/login"
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-all"
            style={{
              fontFamily: 'var(--font-orbitron)',
              background: 'rgba(8,8,31,0.9)',
              border: '1px solid rgba(0,229,255,0.25)',
              color: '#00e5ff',
            }}>
            Entrar
          </Link>
          <div className="h-9 w-9 rounded-full flex items-center justify-center"
            style={{ background: '#00e5ff', boxShadow: '0 0 20px rgba(0,229,255,0.5)' }}>
            <ArrowRight className="h-4 w-4 text-[#030314]" />
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
```

**Animación de las 3 columnas** con Intersection Observer:

```tsx
useEffect(() => {
  const cols = [col1Ref.current, col2Ref.current, col3Ref.current].filter(Boolean);
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      animate(cols, {
        opacity: [0, 1],
        translateY: [32, 0],
        duration: 700,
        delay: stagger(120),
        ease: 'outExpo',
      });
      observer.disconnect();
    }
  }, { threshold: 0.2 });
  if (col1Ref.current) observer.observe(col1Ref.current.parentElement!);
  return () => observer.disconnect();
}, []);
```

---

## SECCIÓN 4 — EDITORIAL STATEMENT (estilo "WE'RE NOT JUST A MODELING AGENCY")

```tsx
<section className="relative py-24 overflow-hidden border-t border-[#00e5ff0f]">

  <div className="mx-auto max-w-screen-xl px-6">
    <div className="grid md:grid-cols-2 gap-12 items-center">

      {/* Texto enorme estilo editorial */}
      <div ref={statementRef} style={{ opacity: 0 }}>
        {/* Número de sección */}
        <span className="font-mono text-[11px] text-[#00e5ff33] tracking-[0.3em]">01</span>

        <h2 className="mt-4 font-black uppercase leading-[0.9] tracking-[-0.03em]"
          style={{
            fontFamily: 'var(--font-orbitron)',
            fontSize: 'clamp(2.5rem, 6vw, 5rem)',
            color: 'white',
          }}>
          NO SOLO<br />
          <span style={{ color: '#ff00aa', textShadow: '0 0 30px rgba(255,0,170,0.5)' }}>
            UN LISTADO
          </span><br />
          DE EVENTOS
        </h2>

        {/* Línea magenta decorativa — como en RAZC */}
        <div className="mt-6 h-px w-24"
          style={{ background: 'linear-gradient(90deg, #ff00aa, transparent)' }} />

        <p className="mt-6 text-[#ffffff55] text-sm leading-7 max-w-sm">
          Una plataforma viva que conecta la comunidad techno de Praga.
          Descubre salas, sigue artistas y marca los eventos que no quieres perderte.
        </p>

        <span className="mt-8 block font-mono text-[10px] text-[#00e5ff33] tracking-[0.3em]">01</span>
      </div>

      {/* Imagen con overlay magenta/violet — estilo RAZC */}
      <div ref={imageRef} className="relative h-80 md:h-96 overflow-hidden rounded-2xl" style={{ opacity: 0 }}>
        {/* Placeholder atmosférico si no hay imagen */}
        <div className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 30% 50%, rgba(255,0,170,0.4) 0%, rgba(123,0,255,0.6) 50%, #030314 100%)',
          }}
        />
        {/* Grid overlay */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.1) 3px, rgba(0,0,0,0.1) 4px)',
          }}
        />
        {/* Texto decorativo sobre imagen */}
        <div className="absolute bottom-6 left-6">
          <span className="hud-badge hud-badge-magenta">Prague Techno</span>
        </div>
      </div>
    </div>
  </div>
</section>
```

**Animación con scroll:**
```tsx
useEffect(() => {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      const tl = createTimeline({ ease: 'outExpo' });
      tl.add(statementRef.current!, { opacity: [0,1], translateX: [-40,0], duration: 800 }, 0);
      tl.add(imageRef.current!, { opacity: [0,1], translateX: [40,0], duration: 800 }, 100);
      observer.disconnect();
    }
  }, { threshold: 0.15 });
  if (statementRef.current) observer.observe(statementRef.current);
  return () => observer.disconnect();
}, []);
```

---

## SECCIÓN 5 — FRASE GIGANTE (estilo "We Believe Beauty Knows No Boundaries")

```tsx
<section className="relative py-32 overflow-hidden border-t border-[#00e5ff0f]">

  {/* Imagen de fondo desvanecida */}
  <div className="absolute inset-0 opacity-20"
    style={{
      background: 'radial-gradient(ellipse at 50% 100%, rgba(0,229,255,0.3) 0%, transparent 70%)',
    }}
  />

  <div className="mx-auto max-w-screen-xl px-6" ref={phraseRef} style={{ opacity: 0 }}>
    <h2 className="font-black uppercase leading-[0.85] tracking-[-0.04em]"
      style={{
        fontFamily: 'var(--font-orbitron)',
        fontSize: 'clamp(3rem, 9vw, 9rem)',
        color: 'white',
      }}>
      <span style={{ color: '#00e5ff', fontSize: '1.3em', lineHeight: 0.8 }}>L</span>
      a música<br />no tiene<br />
      <span style={{
        WebkitTextStroke: '1px rgba(0,229,255,0.4)',
        color: 'transparent',
      }}>
        fronteras.
      </span>
    </h2>
  </div>
</section>
```

**Efecto outline en la última palabra** (igual que RAZC con el texto fantasma) + animación:
```tsx
useEffect(() => {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      animate(phraseRef.current!, {
        opacity: [0, 1],
        translateY: [60, 0],
        duration: 1000,
        ease: 'outExpo',
      });
      observer.disconnect();
    }
  }, { threshold: 0.1 });
  if (phraseRef.current) observer.observe(phraseRef.current);
  return () => observer.disconnect();
}, []);
```

---

## SECCIÓN 6 — PRÓXIMOS EVENTOS PREVIEW

Muestra 3 eventos destacados con el mismo estilo de imagen con overlay de RAZC.
Usa datos reales de Firestore si están disponibles, si no usa los mocks.

```tsx
<section className="relative py-20 border-t border-[#00e5ff0f]">
  <div className="mx-auto max-w-screen-xl px-6">

    <div className="flex items-end justify-between mb-12">
      <div>
        <span className="font-mono text-[11px] text-[#00e5ff33] tracking-[0.3em]">02</span>
        <h2 className="mt-2 font-black uppercase text-3xl" style={{ fontFamily: 'var(--font-orbitron)' }}>
          Próximos<br />
          <span className="text-[#ff00aa]">Eventos</span>
        </h2>
      </div>
      <Link href="/events" className="cyber-btn">Ver todos →</Link>
    </div>

    {/* Grid de 3 eventos — cards estilo RAZC con overlay */}
    <div className="grid md:grid-cols-3 gap-4" ref={eventsPreviewRef}>
      {previewEvents.map((event, i) => (
        <Link key={event.id} href={`/events/${event.id}`}
          className="group relative h-72 overflow-hidden rounded-2xl block"
          style={{ opacity: 0 }}
          data-preview-card
        >
          {/* Imagen o gradient */}
          {event.imageUrl ? (
            <Image src={event.imageUrl} alt={event.title} fill className="object-cover transition-transform duration-700 group-hover:scale-[1.08]" />
          ) : (
            <div className="absolute inset-0" style={{
              background: i % 2 === 0
                ? 'radial-gradient(ellipse at 30% 50%, rgba(255,0,170,0.5), rgba(123,0,255,0.7), #030314)'
                : 'radial-gradient(ellipse at 70% 30%, rgba(0,229,255,0.4), rgba(123,0,255,0.6), #030314)',
            }} />
          )}

          {/* Overlay gradiente inferior */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#030314] via-[#030314aa] to-transparent" />

          {/* Scanlines */}
          <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.03) 3px, rgba(0,229,255,0.03) 4px)' }} />

          {/* Info */}
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="flex flex-wrap gap-1.5 mb-2">
              {(event.aiTechnoStyles ?? []).slice(0,2).map(s => (
                <EventStyleBadge key={s} style={s} />
              ))}
            </div>
            <h3 className="font-black uppercase text-sm leading-tight text-white truncate"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {event.title}
            </h3>
            <p className="font-mono text-[10px] text-[#00e5ff66] mt-1">{event.venue}</p>
          </div>
        </Link>
      ))}
    </div>
  </div>
</section>
```

**Animación del grid de preview:**
```tsx
useEffect(() => {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      const cards = eventsPreviewRef.current?.querySelectorAll('[data-preview-card]');
      if (cards) animate(cards, {
        opacity: [0, 1],
        translateY: [40, 0],
        scale: [0.96, 1],
        duration: 700,
        delay: stagger(100),
        ease: 'outExpo',
      });
      observer.disconnect();
    }
  }, { threshold: 0.1 });
  if (eventsPreviewRef.current) observer.observe(eventsPreviewRef.current);
  return () => observer.disconnect();
}, [previewEvents]);
```

---

## FOOTER MÍNIMO

```tsx
<footer className="border-t border-[#00e5ff0f] py-10">
  <div className="mx-auto max-w-screen-xl px-6 flex items-center justify-between">
    <span className="font-black text-sm text-[#00e5ff33]"
      style={{ fontFamily: 'var(--font-orbitron)' }}>
      TECHNOAPP
    </span>
    <span className="font-mono text-[10px] text-[#ffffff22] tracking-[0.2em]">
      PRAGUE UNDERGROUND © 2025
    </span>
  </div>
</footer>
```

---

## IMPORTS NECESARIOS EN page.tsx

```tsx
'use client'; // necesario por los refs y efectos

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { animate, stagger, createTimeline } from 'animejs';
import { User, ArrowRight } from 'lucide-react';
import { EventStyleBadge } from '@/components/event-style-badge';
import { GlitchText } from '@/components/glitch-text'; // solo si lo usas en alguna sección
```

Si la página necesita datos del servidor (previewEvents), conviértela en dos capas:
- `page.tsx` → Server Component que fetcha los eventos y pasa props
- `home-client.tsx` → Client Component con todo el markup y animaciones

---

## NOTAS FINALES

1. **Las líneas verticales de grid** son `position: absolute` dentro de cada `<section>` con `overflow: hidden` — no se salen del contenedor
2. **El efecto outline en texto** usa `WebkitTextStroke: '1px color'` + `color: 'transparent'`
3. **Los gradientes atmosféricos** reemplazan las imágenes cuando no hay foto disponible — se ven igual de bien
4. **No uses `useAnimateOnScroll`** aquí — cada sección tiene su propio IntersectionObserver para más control sobre el timing
5. **El navbar debe ser `'use client'`** por el listener de scroll
6. Mantén el `<CyberBackground />` del layout — el canvas de partículas se ve por debajo de todo
