// Handy oder Desktop? Fragen die Ladeseite (welche Startseite vorladen/öffnen) und startpage.html (Handys umleiten).
// Handy = Touch ohne Maus UND kurze Bildschirmseite < 600 px; Tablet = Touch ohne Maus ab 600 px -> Hinweisseite tablet.html
// (Laptops mit Touchscreen und iPads mit Trackpad haben eine Maus -> Desktop).
// Zum Testen erzwingen: ?mobile (Handy-Seite) oder ?desktop (Desktop-Seite, wird von der Ladeseite weitergereicht).
window.NIH_PHONE = (function(){
  const q = location.search;
  if(/[?&]desktop\b/.test(q)) return false;
  if(/[?&]mobile\b/.test(q)) return true;
  return matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
})();
window.NIH_PAGE = window.NIH_PHONE ? 'startpage-mobile-v2.html' : 'startpage.html' + (/[?&]desktop\b/.test(location.search) ? '?desktop' : '');
// Tablets: Seite gibt es nur für Handy und Desktop -> Hinweis „bitte auf mobil oder desktop wechseln“ (?mobile/?desktop umgeht ihn)
window.NIH_TABLET = !/[?&](?:desktop|mobile)\b/.test(location.search)
  && matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) >= 600;
if(window.NIH_TABLET) location.replace('tablet.html');
