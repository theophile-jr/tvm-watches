const initialWatchCount = 6;
const canonicalUrl = document.querySelector('link[rel="canonical"]').href;

function setupCatalogue() {
  const catalogue = document.querySelector('#watch-catalogue');
  const expand = document.querySelector('#catalogue-expand');
  const watches = [...catalogue.querySelectorAll('.watch')];
  const catalogueUrl = new URL('#boutique', canonicalUrl);

  for (const watch of watches) {
    const model = watch.querySelector('strong').textContent.trim();
    const reference = watch.querySelector('.watch-reference')?.textContent.trim();
    const price = watch.querySelector('.watch-price').textContent.trim();
    const destination = new URL(watch.href);
    const lines = [
      'Bonjour Tom, je suis intéressé par cette montre.',
      'Modèle : ' + model,
      reference,
      'Prix affiché : ' + price,
      catalogueUrl.href
    ];
    destination.searchParams.set('text', lines.filter(Boolean).join('\n'));
    watch.href = destination.href;
  }

  const extraWatches = watches.slice(initialWatchCount);
  if (!extraWatches.length) return;
  for (const watch of extraWatches) watch.classList.add('watch-extra');
  catalogue.classList.add('is-collapsed');
  expand.hidden = false;
  expand.addEventListener('click', () => {
    catalogue.classList.remove('is-collapsed');
    expand.hidden = true;
    extraWatches[0].focus({ preventScroll: true });
  }, { once: true });
}

function setupNavigation() {
  const links = [...document.querySelectorAll('.mobile-nav a, .desktop-nav a')];
  const sections = [...document.querySelectorAll('.desktop-nav a')].map(link => document.querySelector(link.hash));
  let frame = 0;
  let activeSection;

  function highlightSection() {
    frame = 0;
    const marker = Math.min(140, window.innerHeight * .24);
    let next = sections[0];
    for (const section of sections.slice(1)) {
      if (section.getBoundingClientRect().top <= marker) next = section;
    }
    const root = document.documentElement;
    if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 2) {
      next = sections.at(-1);
    }
    if (next === activeSection) return;
    for (const link of links) {
      if (link.hash === '#' + next.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    activeSection = next;
  }

  function scheduleHighlight() {
    if (!frame) frame = requestAnimationFrame(highlightSection);
  }

  window.addEventListener('scroll', scheduleHighlight, { passive: true });
  window.addEventListener('resize', scheduleHighlight);
  window.addEventListener('pageshow', scheduleHighlight);
  highlightSection();
}

function setupSourcingForm() {
  const form = document.querySelector('#sourcing-form');
  const whatsapp = document.querySelector('.contact-actions .button-primary').href;
  const required = [...form.querySelectorAll('input[required]')];

  for (const field of required) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of required) {
      field.setCustomValidity(field.value.trim() ? '' : 'Renseignez ce champ pour continuer.');
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const lines = [
      'Bonjour Tom, je souhaite vous confier une recherche personnalisée.',
      '',
      'Nom : ' + data.get('nom').trim(),
      'Montre recherchée : ' + data.get('montre').trim()
    ];
    for (const [field, label] of [
      ['budget', 'Budget (€)'],
      ['etat', 'État souhaité'],
      ['accessoires', 'Boîte et papiers'],
      ['echeance', 'Échéance'],
      ['details', 'Précisions']
    ]) {
      let value = data.get(field).trim();
      if (field === 'echeance' && value) value = value.split('-').reverse().join('/');
      if (value) lines.push(label + ' : ' + value);
    }
    const destination = new URL(whatsapp);
    destination.searchParams.set('text', lines.join('\n'));
    window.location.assign(destination.href);
  });
  form.querySelector('button[type="submit"]').disabled = false;
}

function setupSharing() {
  for (const button of document.querySelectorAll('[data-share]')) {
    const catalogue = button.dataset.share === 'catalogue';
    const url = new URL(catalogue ? '#boutique' : canonicalUrl, canonicalUrl).href;
    const result = document.querySelector('[data-share-result="' + button.dataset.share + '"]');
    const status = result.querySelector('[role="status"]');
    const input = result.querySelector('input');
    const shareData = { title: catalogue ? 'Montres disponibles — TVM Paris' : 'TVM Paris', url };
    const supportsShare = !!navigator.share && (!navigator.canShare || navigator.canShare(shareData));
    if (!supportsShare) button.querySelector('.share-label').textContent = 'Copier le lien';
    button.hidden = false;

    button.addEventListener('click', async () => {
      status.textContent = '';
      input.hidden = true;
      if (supportsShare) {
        try {
          await navigator.share(shareData);
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }

      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Lien copié.';
      } catch {
        input.value = url;
        input.hidden = false;
        input.focus();
        input.select();
        status.textContent = 'Copiez le lien sélectionné.';
      }
    });
  }
}

setupCatalogue();
setupNavigation();
setupSourcingForm();
setupSharing();
