# Product

## Register

product

## Users

Two kinds of people use the panel of the Axs platform (`apps/cms`, Payload with its own skin):

- **Axs staff.** They create clients and their sites, give access, choose the mold of each site and step into a
  client's space to help. They know the platform and use it every day.
- **Clients and their team** (the Titular and the people she adds, for example an Editora). Small business owners
  and creators in Formosa, Argentina, not technical. They come in from time to time, often from the phone, to change
  a photo, a text, the order of the sections or the WhatsApp number of their own site, and leave. Each one sees only
  her own space.

## Product Purpose

The panel is where a client edits her own site without asking anyone: the content lives in the CMS and the site reads
it from the API. She never designs from scratch: she writes her texts, picks her photos and chooses among options Axs
already designed (the variant of each section, the order, the palette, the animation style), and every combination the
panel allows has to look good. Success is a client who opens «Mi sitio», changes what she came to change, sees it on
the site at her side and saves, without a call to Axs.

## Brand Personality

Calm, clear and close. It speaks Rioplatense Spanish with voseo («Elegí una parte, cambiá lo que quieras y guardá.»),
says «cliente» in everything a person reads, and explains in plain words what a control does and what happens next.
It feels like a careful tool, not like a marketing page: the client's site is the colorful thing, the panel stays
quiet around it.

## Anti-references

- Generic admin dashboards with stat cards, charts and a wall of tables for someone who came to change one photo.
- The look of a template: identical card grids, a tiny uppercase eyebrow over every block, gradients and glass.
- Developer vocabulary in front of a client (ids, slugs, «bloques», «JSON», «draft»).
- Anything in `docs/anti-ia-principios.md` that applies to an interface: em dashes in visible text, pure black shadows,
  more than one accent, decorative motion.

## Design Principles

1. **The task first.** Each screen answers «what do you want to do?» and goes straight there (the summary shortcuts,
   the editor parts as tabs).
2. **Choose by seeing.** Palettes, icons and sections are picked with their look in view (swatches, glyphs, the first
   photo of each section, the site at the side), never by a name alone.
3. **Nothing the person cannot do.** A button that leads to a permission error is not shown; what she cannot change is
   shown read-only and says who changes it.
4. **Payload's own affordances, in the panel's voice.** Standard controls (tabs, lists, drawers, save bar) keep their
   behavior; the panel restyles them with its tokens instead of inventing new ones.
5. **Same rules for every client.** What the panel offers is presentation; the server enforces the rules and the
   isolation between clients.

## Accessibility & Inclusion

WCAG 2.2 AA. Text at 4.5:1 or more on every surface (the gray scale of `panel.css` is measured for it), focus always
visible with the panel ring, targets of 44 px on touch, choices that read without color (names on palettes and icons,
«(oculta)» on hidden sections), native radios and buttons, `prefers-reduced-motion` honored. Works at 390 px wide:
many clients edit from the phone.

**Known exception (WCAG 4.1.2 Name, Role, Value).** The tabs of the site editor are Payload 3.93.0's `tabs` field:
plain buttons without `role="tab"`, `role="tablist"` or `aria-selected`, so a screen reader does not hear which part is
open (sighted people see it by color, weight and a 3 px line). Fixing it means replacing Payload's tabs component; it
is recorded in `docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/decisiones.md` (D98) until then.
