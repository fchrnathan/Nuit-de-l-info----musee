const CLE_STORAGE = 'musee_memoire';

export function getMemoire() {
  try {
    const data = localStorage.getItem(CLE_STORAGE);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.warn('Impossible de lire la mémoire :', e);
    return {};
  }
}

function setMemoire(memoire) {
  try {
    localStorage.setItem(CLE_STORAGE, JSON.stringify(memoire));
  } catch (e) {
    console.warn('Impossible d\'écrire la mémoire :', e);
  }
}

export function getEtatObjet(idObjet) {
  const memoire = getMemoire();
  return memoire[idObjet] || null;
}

export function sauverObjet(idObjet) {
  const memoire = getMemoire();
  memoire[idObjet] = 'sauve';
  setMemoire(memoire);
}

export function oublierObjet(idObjet) {
  const memoire = getMemoire();
  memoire[idObjet] = 'oublie';
  setMemoire(memoire);
}

export function resetMemoire() {
  localStorage.removeItem(CLE_STORAGE);
}

export function getStatistiques(musee) {
  const memoire = getMemoire();
  const tousObjets = musee.salles
    .filter(s => s.type === 'exposition')
    .flatMap(s => s.objets || []);

  const total = tousObjets.length;
  const sauves = tousObjets.filter(o => memoire[o.id] === 'sauve').length;
  const oublies = tousObjets.filter(o => memoire[o.id] === 'oublie').length;
  const nonVisites = total - sauves - oublies;

  return { total, sauves, oublies, nonVisites };
}

export function estConnu(idObjet) {
  return getEtatObjet(idObjet) !== null;
}