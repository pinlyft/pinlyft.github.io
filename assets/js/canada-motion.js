/* Small, progressive enhancements for the Ontario page. */
(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const nav = document.querySelector('.canada-page .header nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = links.map(link => document.querySelector(link.getAttribute('href')));
    const marker = document.createElement('span');
    marker.className = 'ca-nav-marker';
    marker.setAttribute('aria-hidden', 'true');
    nav.prepend(marker);
    nav.classList.add('ca-nav-enhanced');
    let active = null;
    let frame = 0;
    function place(link) {
      if (!link) { marker.style.opacity = '0'; return; }
      marker.style.width = link.offsetWidth + 'px';
      marker.style.transform = 'translateX(' + link.offsetLeft + 'px)';
      marker.style.opacity = '1';
    }
    function update() {
      frame = 0;
      const threshold = document.querySelector('.header').getBoundingClientRect().bottom + 80;
      let next = null;
      sections.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= threshold) next = links[i];
      });
      active = next;
      links.forEach(link => {
        if (link === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      place(nav.querySelector('a:hover') || nav.querySelector('a:focus-visible') || active);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    links.forEach(link => {
      link.addEventListener('pointerenter', () => place(link));
      link.addEventListener('focus', () => place(link));
    });
    nav.addEventListener('pointerleave', () => place(nav.querySelector('a:focus-visible') || active));
    nav.addEventListener('focusout', schedule);
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule, {passive:true});
    document.fonts?.ready.then(schedule);
    update();
  }
  // The link's hit area stays fixed; only its decorative surface and label move.
  const cta = document.querySelector('.ca-hero .button[href="#apply"]');
  if (cta) {
    const label = document.createElement('span');
    label.textContent = cta.textContent;
    label.className = 'ca-magnetic-label';
    cta.replaceChildren(label);
    cta.classList.add('ca-magnetic');
    function reset() {
      cta.style.setProperty('--mag-x', '0px');
      cta.style.setProperty('--mag-y', '0px');
    }
    cta.addEventListener('pointermove', event => {
      if (motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
      const rect = cta.getBoundingClientRect();
      cta.style.setProperty('--mag-x', ((event.clientX - rect.left - rect.width / 2) / rect.width * 7).toFixed(2) + 'px');
      cta.style.setProperty('--mag-y', ((event.clientY - rect.top - rect.height / 2) / rect.height * 6).toFixed(2) + 'px');
    });
    cta.addEventListener('pointerleave', reset);
    cta.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    pointer.addEventListener('change', reset);
  }
})();
