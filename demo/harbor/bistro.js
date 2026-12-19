(() => {
  'use strict';
  const racine = document.querySelector('.bistro');
  const cible = selecteur => racine.querySelector(selecteur);
  const jours = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const midi = '11:30 am – 2:30 pm';
  const semaine = [midi, '5 – 10 pm'];
  const services = [
    ['Closed'], semaine, semaine, semaine,
    [midi, '5 pm – midnight'], ['5 pm – midnight'], ['Brunch 11 am – 3 pm', '5 – 9 pm']
  ];
  const jourLocal = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', timeZone: 'America/New_York'
  });
  function balise(nom, contenu = '', classe = '') {
    const el = document.createElement(nom);
    el.textContent = contenu;
    if (classe) el.className = classe;
    return el;
  }
  function horaires() {
    const aujourdHui = jourLocal.format(new Date());
    if (cible('#hours').dataset.day === aujourdHui) return;
    cible('#hours').dataset.day = aujourdHui;
    cible('#hours').replaceChildren(...jours.map((jour, i) => {
      const ligne = balise('div');
      const nom = balise('dt', jour);
      const heures = services[i].join('  ·  ');
      if (jour === aujourdHui) {
        nom.append(balise('span', 'Today'));
        cible('#day').textContent = jour + ' in New York';
        cible('#today').textContent = i === 0 ? 'Closed today · See weekly hours' : heures;
      }
      ligne.append(nom, balise('dd', heures));
      return ligne;
    }));
  }
  horaires();
  document.addEventListener('visibilitychange', horaires);
  window.setInterval(horaires, 60000);

  const dialogue = cible('dialog');
  const prix = nombre => '$' + (nombre / 100).toFixed(nombre % 100 ? 2 : 0);
  const categorie = plat => plat.category.replace(/^\d+[^a-z]+/i, '');
  function photo(plat, petite) {
    if (!plat.photo) return null;
    const url = new URL(plat.photo, window.location.href);
    if (url.origin !== location.origin && url.origin !== 'https://images.unsplash.com') return null;
    if (petite && url.hostname === 'images.unsplash.com') url.searchParams.set('w', '288');
    const image = balise('img');
    image.alt = petite ? '' : plat.name;
    image.loading = petite ? 'lazy' : 'eager';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove(), {once:true});
    image.src = url.href;
    return image;
  }
  function detail(plat) {
    const image = photo(plat, false);
    cible('#photo').replaceChildren(...(image ? [image] : []));
    cible('#course').textContent = categorie(plat);
    cible('#dish-title').textContent = plat.name;
    cible('#price').textContent = prix(plat.price_cents);
    cible('#description').textContent = plat.description;
    cible('#allergens').textContent = plat.allergens?.length
      ? 'Contains ' + plat.allergens.join(', ') + '.'
      : 'No allergen information listed.';
    dialogue.showModal();
    dialogue.scrollTop = 0;
  }
  dialogue.addEventListener('click', e => {
    if (e.target !== dialogue) return;
    const zone = dialogue.getBoundingClientRect();
    if (e.clientX < zone.left || e.clientX > zone.right || e.clientY < zone.top || e.clientY > zone.bottom) dialogue.close();
  });
  function lignePlat(plat) {
    const ligne = balise('button', '', 'dish');
    ligne.type = 'button';
    ligne.setAttribute('aria-haspopup', 'dialog');
    const vignette = balise('span', '', 'thumb');
    const image = photo(plat, true);
    if (image) vignette.append(image);
    const texte = balise('span');
    texte.append(balise('span', plat.name, 'title'), balise('span', plat.description, 'description'));
    ligne.append(vignette, texte, balise('span', prix(plat.price_cents), 'price'));
    ligne.addEventListener('click', () => detail(plat));
    return ligne;
  }
  function carte(plats) {
    const filtres = cible('.filters');
    const choix = ['All', ...new Set(plats.map(categorie))];
    const selectionner = choix => {
      for (const bouton of filtres.children) bouton.setAttribute('aria-pressed', String(bouton.textContent === choix));
      const selection = choix === 'All' ? plats : plats.filter(p => categorie(p) === choix);
      cible('.dishes').replaceChildren(...selection.map(lignePlat));
    };
    for (const type of choix) {
      const bouton = balise('button', type);
      bouton.type = 'button';
      bouton.addEventListener('click', () => selectionner(type));
      filtres.append(bouton);
    }
    selectionner(choix.includes('Mains') ? 'Mains' : 'All');
    filtres.hidden = false;
    cible('.loading').hidden = true;
  }
  async function charger() {
    try {
      const reponse = await fetch('./catalog.json');
      if (!reponse.ok) throw new Error();
      const plats = await reponse.json();
      if (!Array.isArray(plats) || !plats.length) throw new Error();
      carte(plats.sort((a,b) => a.category.localeCompare(b.category, 'en')));
    } catch {
      cible('.loading').textContent = 'The menu could not load. Try the table menu below or call our host.';
    }
  }
  charger();
})();
