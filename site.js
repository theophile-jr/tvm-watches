const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setupCatalogue() {
  const catalogue = document.querySelector('#watch-catalogue');
  const pagination = document.querySelector('.shop-pagination');
  const watches = [...catalogue.children];
  const pageSize = 4;
  if (watches.length <= pageSize) return;

  const desktop = matchMedia('(min-width: 960px)');
  const pages = [];
  const buttons = [];
  const fragment = document.createDocumentFragment();

  for (let start = 0; start < watches.length; start += pageSize) {
    const page = document.createElement('div');
    page.className = 'shop-page';
    page.append(...watches.slice(start, start + pageSize));
    fragment.append(page);
    pages.push(page);

    const index = buttons.length;
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = String(index + 1);
    button.type = 'button';
    button.setAttribute('aria-label', 'Page ' + (index + 1) + ' du catalogue');
    button.setAttribute('aria-controls', catalogue.id);
    button.append(number);
    button.addEventListener('click', () => {
      catalogue.scrollTo({ left: page.offsetLeft, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    buttons.push(button);
  }

  catalogue.append(fragment);
  pagination.append(...buttons);
  catalogue.classList.add('is-paginated');
  pagination.hidden = false;
  let activePage = -1;

  function syncPage() {
    if (desktop.matches || !catalogue.clientWidth) return;
    const target = Math.min(pages.length - 1, Math.max(0, Math.round(catalogue.scrollLeft / catalogue.clientWidth)));
    if (target === activePage) return;
    if (activePage >= 0) buttons[activePage].removeAttribute('aria-current');
    buttons[target].setAttribute('aria-current', 'true');
    activePage = target;
  }

  catalogue.addEventListener('scroll', syncPage, { passive: true });
  window.addEventListener('resize', syncPage);
  syncPage();
}

function setupNavigation() {
  const mobile = [...document.querySelectorAll('.mobile-nav a')];
  const desktop = [...document.querySelectorAll('.desktop-nav a')];
  const sections = mobile.map(link => document.querySelector(link.hash));
  let active = 0;
  let frame = 0;

  function highlightSection() {
    frame = 0;
    const marker = Math.min(140, window.innerHeight * .24);
    let next = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= marker) next = i;
    }
    const root = document.documentElement;
    if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 2) {
      next = sections.length - 1;
    }
    if (next === active) return;
    for (const links of [mobile, desktop]) {
      links[active].removeAttribute('aria-current');
      links[next].setAttribute('aria-current', 'location');
    }
    active = next;
  }

  function scheduleHighlight() {
    if (!frame) frame = requestAnimationFrame(highlightSection);
  }

  window.addEventListener('scroll', scheduleHighlight, { passive: true });
  window.addEventListener('resize', scheduleHighlight);
  window.addEventListener('pageshow', scheduleHighlight);
  highlightSection();
}

function setupSourcingScroll() {
  const link = document.querySelector('.hero-actions a[href="#sourcing"]');
  const target = document.querySelector(link.hash);
  const desktop = matchMedia('(min-width: 800px)');
  const root = document.documentElement;
  let stopScroll;

  link.addEventListener('click', event => {
    if (desktop.matches || reducedMotion.matches || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    stopScroll?.();
    const from = window.scrollY;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const to = Math.max(0, Math.min(from + target.getBoundingClientRect().top - margin, root.scrollHeight - root.clientHeight));
    const distance = to - from;
    const duration = Math.min(900, Math.max(360, 400 + Math.abs(distance) * .27));
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    let frame;

    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    root.classList.add('is-scrolling-to-sourcing');

    function stop() {
      cancelAnimationFrame(frame);
      controller.abort();
      root.classList.remove('is-scrolling-to-sourcing');
      stopScroll = undefined;
    }

    stopScroll = stop;
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) {
      window.addEventListener(type, stop, options);
    }

    const start = performance.now();
    function scroll(now) {
      const elapsed = Math.min(1, (now - start) / duration);
      const progress = elapsed < .5 ? 4 * elapsed ** 3 : 1 - (-2 * elapsed + 2) ** 3 / 2;
      window.scrollTo({ top: from + distance * progress, behavior: 'auto' });
      if (elapsed < 1) {
        frame = requestAnimationFrame(scroll);
      } else {
        stop();
        target.focus({ preventScroll: true });
      }
    }

    frame = requestAnimationFrame(scroll);
  });
}

function setupContact() {
  const form = document.querySelector('#sourcing-form');
  const share = document.querySelector('#share');
  const status = document.querySelector('#status');
  const whatsapp = document.querySelector('.contact-actions .button-primary').href;

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const lines = [
      'Bonjour Tom, demande de sourcing :',
      'Nom : ' + data.get('nom'),
      'Montre : ' + data.get('montre')
    ];
    if (data.get('budget')) lines.push('Budget : ' + data.get('budget'));
    if (data.get('details')) lines.push('Précisions : ' + data.get('details'));
    const destination = new URL(whatsapp);
    destination.searchParams.set('text', lines.join('\n'));
    window.location.assign(destination.href);
  });
  form.querySelector('button').disabled = false;

  share.hidden = false;
  share.addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href;
    status.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'TVM Paris', url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Lien copié.';
    } catch {
      status.textContent = 'Lien à partager : ' + url;
    }
  });
}

setupCatalogue();
setupNavigation();
setupSourcingScroll();
setupContact();
