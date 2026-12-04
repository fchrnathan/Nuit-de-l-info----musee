import { getEtatObjet } from './memoire.js';

export function ajouterHotspotNavigation(markersPlugin, hotspot, onNavigate) {
  markersPlugin.addMarker({
    id: hotspot.id,
    position: { yaw: hotspot.position.yaw, pitch: hotspot.position.pitch },
    // On retire la classe 'hotspot' de la div racine. 
    // On garde 'hotspot-nav' pour le style, mais on laisse PSV gérer le clic.
    html: `<div class="hotspot-nav" style="pointer-events: none;">
             <img src="/assets/icones/hotspot-navigation.svg" alt="" class="hotspot-icone">
             <span class="hotspot-label">${hotspot.label}</span>
           </div>`,
    tooltip: hotspot.label,
    click: () => onNavigate(hotspot.cible),
  });
}

export function ajouterHotspotObjet(markersPlugin, objet, onOpen) {
  const etat = getEtatObjet(objet.id);

  if (etat === 'oublie') {
    return;
  }

  const estSauve = etat === 'sauve';
  const classeEtat = estSauve ? 'hotspot-sauve' : 'hotspot-instable';
  const contenu = estSauve ? '✦' : '?';
  const tooltip = estSauve
    ? `${objet.nom} (sauvé)`
    : 'Objet instable — cliquez pour mémoriser';

  markersPlugin.addMarker({
    id: `objet-${objet.id}`,
    position: { yaw: objet.position.yaw, pitch: objet.position.pitch },
    html: `<div class="hotspot-objet ${classeEtat}" style="pointer-events: none;">
             <span class="hotspot-icone">${contenu}</span>
           </div>`,
    tooltip: tooltip,
    click: () => onOpen(objet),
  });
}

export function marquerHotspotSauve(markersPlugin, objet) {
  const marker = markersPlugin.getMarker(`objet-${objet.id}`);
  if (!marker) return;

  marker.html = `<div class="hotspot-objet hotspot-sauve" style="pointer-events: none;">
                   <span class="hotspot-icone">✦</span>
                 </div>`;
  marker.tooltip = `${objet.nom} (sauvé)`;
}

export function retirerHotspotOublie(markersPlugin, objet) {
  const marker = markersPlugin.getMarker(`objet-${objet.id}`);
  if (marker) {
    markersPlugin.removeMarker(`objet-${objet.id}`);
  }
}

export function ajouterHotspotsSalle(markersPlugin, salle, callbacks) {
  if (salle.hotspots) {
    salle.hotspots.forEach(h => {
      ajouterHotspotNavigation(markersPlugin, h, callbacks.onNavigate);
    });
  }

  if (salle.objets) {
    salle.objets.forEach(o => {
      ajouterHotspotObjet(markersPlugin, o, callbacks.onOpenObjet);
    });
  }
}