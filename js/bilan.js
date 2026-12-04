import { getMemoire, getStatistiques, resetMemoire } from './memoire.js';

async function chargerMusee() {
  const reponse = await fetch('/data/musee.json');
  return await reponse.json();
}

function determinerMessage(musee, stats) {
  if (stats.total === 0) return "Le musée est vide.";
  
  if (stats.sauves === stats.total) {
    return musee.narration.bilan.parfait;
  } else if (stats.sauves === 0 && stats.oublies === 0) {
    return "Vous n'avez pas encore exploré le musée. Le futur attend vos pas.";
  } else if (stats.sauves === 0) {
    return musee.narration.bilan.aucun;
  } else if (stats.oublies > 0) {
    return musee.narration.bilan.echec
      .replace('{sauves}', stats.sauves)
      .replace('{total}', stats.total)
      .replace('{perdus}', stats.oublies);
  } else {
    return musee.narration.bilan.succes
      .replace('{sauves}', stats.sauves)
      .replace('{total}', stats.total);
  }
}

function genererCartes(musee) {
  const memoire = getMemoire();
  const grille = document.querySelector('#bilan-grille');
  const tousObjets = musee.salles
    .filter(s => s.type === 'exposition')
    .flatMap(s => s.objets || []);

  tousObjets.forEach(objet => {
    const etat = memoire[objet.id];
    let classe = 'non-visite';
    let statut = 'Non visité';
    let image = objet.image_net; 

    if (etat === 'sauve') {
      classe = 'sauve';
      statut = 'Sauvé';
    } else if (etat === 'oublie') {
      classe = 'oublie';
      statut = 'Oublié';
      image = objet.image_flou; 
    }

    const carte = document.createElement('div');
    carte.className = `carte-objet ${classe}`;
    carte.innerHTML = `
      <img src="${image}" alt="${objet.nom}" loading="lazy">
      <h3 class="carte-nom">${objet.nom}</h3>
      <span class="carte-statut">${statut}</span>
    `;
    grille.appendChild(carte);
  });
}

async function init() {
  try {
    const musee = await chargerMusee();
    const stats = getStatistiques(musee);
    
    document.querySelector('#stat-sauves').textContent = stats.sauves;
    document.querySelector('#stat-oublies').textContent = stats.oublies;
    document.querySelector('#stat-non-visites').textContent = stats.nonVisites;
    
    document.querySelector('#bilan-message').textContent = determinerMessage(musee, stats);
    
    genererCartes(musee);
    
    document.querySelector('#btn-rejouer').addEventListener('click', () => {
      if (confirm("Voulez-vous vraiment effacer votre progression et recommencer ?")) {
        resetMemoire();
        window.location.href = '/pages/salle.html?id=hall';
      }
    });

  } catch (erreur) {
    console.error("Erreur lors du chargement du bilan :", erreur);
    document.querySelector('#bilan-message').textContent = "Erreur de chargement des souvenirs...";
  }
}

document.addEventListener('DOMContentLoaded', init);