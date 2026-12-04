import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';

import {
  ajouterHotspotsSalle,
  marquerHotspotSauve,
  retirerHotspotOublie,
} from './hotspots.js';

import { sauverObjet, oublierObjet, getEtatObjet } from './memoire.js';

async function chargerMusee() {
  const reponse = await fetch('/data/musee.json');
  if (!reponse.ok) {
    throw new Error('Impossible de charger musee.json');
  }
  return await reponse.json();
}

function getSalleIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') || 'hall';
}

function initialiserViewer(salle) {
  const viewer = new Viewer({
    container: document.querySelector('#viewer'),
    panorama: salle.panorama,
    navbar: ['zoom', 'caption', 'fullscreen'],
    caption: salle.nom,
    loadingImg: '/assets/icones/loading.svg',
    loadingTxt: 'Chargement de la salle...',
    plugins: [[MarkersPlugin, {}]],
  });
  return viewer;
}

let timerInterval = null; 
let objetCourant = null;  

function ouvrirModaleObjet(objet, viewer, markersPlugin) {
  objetCourant = objet;

  const etat = getEtatObjet(objet.id);
  const estSauve = etat === 'sauve';

  const modale = document.querySelector('#modale-objet');
  if (!modale) return;

  const titre = document.querySelector('#objet-nom');
  if (estSauve) {
    titre.textContent = objet.nom;
    titre.classList.remove('glitch');
    titre.removeAttribute('data-text');
  } else {
    titre.textContent = 'O̷b̷j̷e̷t̷ ̷e̷n̷ ̷c̷o̷u̷r̷s̷ ̷d̷\'̷e̷f̷f̷a̷c̷e̷m̷e̷n̷t̷';
    titre.classList.add('glitch');
    titre.dataset.text = titre.textContent;
  }

  document.querySelector('#objet-meta').textContent = estSauve
    ? `${objet.annee_invention} — ${objet.inventeur}`
    : '??? — ???';

  const histoireEl = document.querySelector('#objet-histoire');
  if (estSauve) {
    histoireEl.textContent = objet.histoire;
    histoireEl.classList.remove('efface');
  } else {
    const moitie = Math.floor(objet.histoire.length / 2);
    histoireEl.textContent = objet.histoire.substring(0, moitie) + '… [effacé]';
    histoireEl.classList.add('efface');
  }

  document.querySelector('#objet-impact').textContent = estSauve ? objet.impact : '…';
  document.querySelector('#objet-anecdote').textContent = estSauve ? objet.anecdote : '…';

  const btnMemoriser = document.querySelector('#btn-memoriser');
  const timerContainer = document.querySelector('#timer-container');
  const timerBarre = document.querySelector('#timer-barre');
  const timerTexte = document.querySelector('#timer-texte');

  if (estSauve) {
    timerContainer.hidden = true;
    btnMemoriser.hidden = true;
  } else {
    timerContainer.hidden = false;
    btnMemoriser.hidden = false;
    demarrerTimer(objet, timerBarre, timerTexte, viewer, markersPlugin);
  }

  modale.hidden = false;
}

function demarrerTimer(objet, timerBarre, timerTexte, viewer, markersPlugin) {
  if (timerInterval) clearInterval(timerInterval);

  let tempsRestant = objet.duree_memoire || 15;
  const dureeTotale = tempsRestant;

  timerBarre.style.width = '100%';
  timerBarre.style.background = '#8B1A1A';
  timerTexte.textContent = `${tempsRestant}s`;

  timerInterval = setInterval(() => {
    tempsRestant--;
    const pourcentage = (tempsRestant / dureeTotale) * 100;
    timerBarre.style.width = `${pourcentage}%`;
    timerTexte.textContent = `${tempsRestant}s`;

    if (pourcentage < 30) {
      timerBarre.style.background = '#FF4444';
    }

    if (tempsRestant <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      oublierObjetCourant(viewer, markersPlugin);
    }
  }, 1000);
}

function oublierObjetCourant(viewer, markersPlugin) {
  if (!objetCourant) return;

  oublierObjet(objetCourant.id);
  retirerHotspotOublie(markersPlugin, objetCourant);

  document.querySelector('#modale-objet').hidden = true;

  afficherNotification('Oublié. Cette réussite ne reviendra pas.', 'echec');
  jouerSon('oubli');

  objetCourant = null;
  mettreAJourHUD();
}

function sauverObjetCourant(viewer, markersPlugin) {
  if (!objetCourant) return;

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  sauverObjet(objetCourant.id);
  marquerHotspotSauve(markersPlugin, objetCourant);

  document.querySelector('#modale-objet').hidden = true;

  afficherNotification('Mémorisé. L\'Humanité se souviendra.', 'succes');
  jouerSon('succes');

  objetCourant = null;
  mettreAJourHUD();
}

function fermerModale() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  document.querySelector('#modale-objet').hidden = true;
  objetCourant = null;
}

function afficherNotification(message, type = 'info') {
  const notif = document.createElement('div');
  notif.className = `notification notification-${type}`;
  notif.textContent = message;
  document.body.appendChild(notif);

  setTimeout(() => notif.classList.add('visible'), 10);
  setTimeout(() => {
    notif.classList.remove('visible');
    setTimeout(() => notif.remove(), 500);
  }, 3000);
}

function jouerSon(nom) {
  try {
    const audio = new Audio(`/assets/audio/${nom}.mp3`);
    audio.volume = 0.5;
    audio.play().catch(() => {});
  } catch (e) {}
}

function mettreAJourHUD() {
  chargerMusee().then(musee => {
    const tousObjets = musee.salles
      .filter(s => s.type === 'exposition')
      .flatMap(s => s.objets || []);

    const total = tousObjets.length;
    const sauves = tousObjets.filter(o => getEtatObjet(o.id) === 'sauve').length;

    const el = document.querySelector('#memoire-sauvee');
    const totalEl = document.querySelector('#memoire-totale');
    if (el) el.textContent = sauves;
    if (totalEl) totalEl.textContent = total;
  });
}

async function init() {
  try {
    const musee = await chargerMusee();
    const salleId = getSalleIdFromUrl();
    const salle = musee.salles.find(s => s.id === salleId);

    if (!salle) {
      console.error(`Salle introuvable : ${salleId}`);
      document.querySelector('#viewer').innerHTML =
        `<p style="color:#fff;padding:2rem;">Salle introuvable : ${salleId}</p>`;
      return;
    }

    const viewer = initialiserViewer(salle);
    const markersPlugin = viewer.getPlugin(MarkersPlugin);

    // 👇 CORRECTION ICI : Pas de await, et window.psvViewer est défini au bon endroit
    viewer.addEventListener('ready', () => {
      
      // On expose le viewer pour la console
      window.psvViewer = viewer;
      console.log("Viewer prêt ! Tape window.psvViewer dans la console.");

      ajouterHotspotsSalle(markersPlugin, salle, {
        onNavigate: (cible) => {
          window.location.href = `/pages/salle.html?id=${cible}`;
        },
        onOpenObjet: (objet) => {
          ouvrirModaleObjet(objet, viewer, markersPlugin);
        },
      });

      mettreAJourHUD();

      document.querySelector('#btn-fermer')?.addEventListener('click', fermerModale);
      document.querySelector('#btn-memoriser')?.addEventListener('click', () => {
        sauverObjetCourant(viewer, markersPlugin);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') fermerModale();
      });

      document.querySelector('#btn-plan')?.addEventListener('click', () => {
        window.location.href = '/pages/plan.html';
      });

      document.querySelector('#btn-mode-simple')?.addEventListener('click', () => {
        window.location.href = '/pages/archives.html';
      });

      document.querySelector('#btn-retour-hall')?.addEventListener('click', () => {
        window.location.href = '/pages/salle.html?id=hall';
      });
    });

  } catch (erreur) {
    console.error('Erreur lors de l\'initialisation :', erreur);
    document.querySelector('#viewer').innerHTML =
      `<p style="color:#fff;padding:2rem;">Erreur : ${erreur.message}</p>`;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}