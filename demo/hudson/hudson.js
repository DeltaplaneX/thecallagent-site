(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const mot = { appartement: "Apartment", maison: "House", local: "Commercial space" };
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const surface = valeur => Math.round(Number(valeur) * 10.76391).toLocaleString("en-US") + " sq ft";
  const resume = bien => [
    bien.bedrooms > 0 ? bien.bedrooms + (bien.bedrooms === 1 ? " bedroom" : " bedrooms") : mot[bien.type],
    surface(bien.surface_m2)
  ].join("   ·   ");
  const ville = bien => bien.city + ", NY " + bien.postal_code;
  const modal = el("details");
  const champs = [el("kind"), el("budget"), el("beds")];
  const hero = el("featurePhoto");
  const initiale = hero.src;
  let biens = [], selection = [], position = 0;

  function image(photo, bien, url = bien.photo) {
    photo.alt = bien.address + ", " + bien.city;
    photo.hidden = false;
    photo.onerror = () => { photo.hidden = true; };
    photo.src = url;
  }

  function fiche(bien) {
    image(el("detailPhoto"), bien);
    el("detailName").textContent = bien.address;
    el("detailRef").textContent = bien.ref + "   /   " + ville(bien);
    el("detailFacts").textContent = dollars.format(bien.price) + "   ·   " + resume(bien);
    el("description").textContent = bien.description;
    el("prompt").textContent = bien.status === "sous_offre"
      ? "Under offer. Ask Léa about similar properties."
      : "Ask Léa about " + bien.ref + " for pricing or a viewing.";
    modal.showModal();
    modal.scrollTop = 0;
  }

  el("close").addEventListener("click", () => modal.close());
  modal.querySelector("[data-call-agent]").addEventListener("click", () => modal.close(), true);
  modal.addEventListener("click", event => {
    if (event.target !== modal) return;
    const zone = modal.getBoundingClientRect();
    if (event.clientX < zone.left || event.clientX > zone.right || event.clientY < zone.top || event.clientY > zone.bottom) modal.close();
  });

  function couverture(decalage) {
    position = (position + decalage + selection.length) % selection.length;
    const bien = selection[position];
    image(hero, bien, bien.ref === "HUD-318" ? initiale : bien.photo);
    el("featureRef").textContent = "Featured   /   " + bien.ref + "   ·   " + bien.city;
    el("featureName").textContent = bien.address + "  ↗";
    document.querySelector(".hudson .pager").hidden = selection.length < 2;
    document.querySelector(".hudson .caption").hidden = false;
  }
  el("previous").onclick = () => couverture(-1);
  el("next").onclick = () => couverture(1);
  el("featured").onclick = () => fiche(selection[position]);

  function noeud(tag, classe, texte) {
    const n = document.createElement(tag);
    n.className = classe;
    if (texte) n.textContent = texte;
    return n;
  }

  function vignette(bien) {
    const bouton = noeud("button", "listing");
    const cadre = noeud("span", "photo");
    const img = document.createElement("img");
    img.loading = "lazy";
    image(img, bien);
    img.alt = "";
    cadre.append(img);
    cadre.append(noeud("span", "tag", bien.status === "sous_offre" ? "Under offer" : bien.ref));
    bouton.append(cadre, noeud("span", "address", bien.address), noeud("span", "city", ville(bien)));
    const ligne = noeud("span", "facts");
    ligne.append(noeud("strong", "price", dollars.format(bien.price)), noeud("span", "info", resume(bien)));
    bouton.append(ligne);
    bouton.addEventListener("click", () => fiche(bien));
    return bouton;
  }

  function filtrer() {
    const [type, prix, chambres] = champs.map(c => c.value);
    const liste = biens.filter(bien => (!type || bien.type === type)
      && (!prix || Number(bien.price) <= Number(prix))
      && Number(bien.bedrooms || 0) >= Number(chambres));
    el("cards").replaceChildren(...liste.map(vignette));
    el("count").textContent = liste.length ? liste.length + (liste.length === 1 ? " property" : " properties")
      : "No matches. Try a wider budget or fewer bedrooms.";
    el("clear").hidden = champs.every(c => c.selectedIndex === 0);
  }
  for (const c of champs) c.addEventListener("change", filtrer);
  el("clear").onclick = () => {
    for (const c of champs) c.selectedIndex = 0;
    filtrer();
    champs[0].focus();
  };

  async function charger() {
    try {
      const reponse = await fetch("./catalog.json");
      if (!reponse.ok) throw new Error();
      biens = (await reponse.json()).filter(b => ["mandat_simple", "mandat_exclusif", "sous_offre"].includes(b.status)
        && Object.hasOwn(mot, b.type) && Number(b.price) > 0 && Number(b.surface_m2) > 0
        && /^https:\/\/images\.unsplash\.com\/photo-/.test(b.photo));
      if (!biens.length) throw new Error();
      selection = biens.filter(b => b.status !== "sous_offre");
      if (selection.length) {
        position = Math.max(0, selection.findIndex(b => b.ref === "HUD-318"));
        couverture(0);
      }
      document.querySelector(".hudson .tools").hidden = false;
      filtrer();
    } catch {
      el("count").textContent = "Listings are temporarily unavailable. Call +1 510 945 3027 for details.";
    }
  }
  charger();
})();
