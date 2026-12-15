// The test build (bazibo-test-build-unlocked): tools/stage-accept.sh copies this file over
// web/js/test-build.js in the copy for bazibo-accept.pages.dev and the PR previews, and nowhere else.
// It lives outside web/ on purpose, so bazibo.nl, bazibo-prod.pages.dev and the store apps (all built from
// web/) cannot carry it; tools/check-no-test-build.mjs fails a build that ships with it.
// The badge and the Settings toggle speak only from here, so a build that ships has not even their words.
export const TEST_BUILD = Object.freeze({
  marker: 'bazibo-test-build-unlocked',
  unlocked: true,
  strings: {
    nl: {
      'testBuild.badge': 'Testversie: alles ontgrendeld',
      'testBuild.badgeLocked': 'Testversie: op slot, om de aankoop te testen',
      'testBuild.title': 'Testversie',
      'testBuild.text': 'Dit is de testsite. Alles is ontgrendeld, zonder code of aankoop. Zet het op slot om het aanbod en de aankoop te testen (tot je de pagina opnieuw laadt).',
      'testBuild.on': 'Ontgrendeld',
      'testBuild.off': 'Op slot',
    },
    en: {
      'testBuild.badge': 'Test build: everything unlocked',
      'testBuild.badgeLocked': 'Test build: locked, to test the purchase',
      'testBuild.title': 'Test build',
      'testBuild.text': 'This is the test site. Everything is unlocked, with no code or purchase. Lock it to test the offer and the purchase (until you reload the page).',
      'testBuild.on': 'Unlocked',
      'testBuild.off': 'Locked',
    },
    de: {
      'testBuild.badge': 'Testversion: alles frei­geschaltet',
      'testBuild.badgeLocked': 'Testversion: gesperrt, um den Kauf zu testen',
      'testBuild.title': 'Testversion',
      'testBuild.text': 'Das ist die Testseite. Alles ist freigeschaltet, ohne Code oder Kauf. Sperre es, um das Angebot und den Kauf zu testen (bis du die Seite neu lädst).',
      'testBuild.on': 'Frei­geschaltet',
      'testBuild.off': 'Gesperrt',
    },
    fr: {
      'testBuild.badge': 'Version de test\u00a0: tout est débloqué',
      'testBuild.badgeLocked': 'Version de test\u00a0: verrouillée, pour tester l’achat',
      'testBuild.title': 'Version de test',
      'testBuild.text': 'Ceci est le site de test. Tout est débloqué, sans code ni achat. Verrouille-le pour tester l’offre et l’achat (jusqu’à ce que tu recharges la page).',
      'testBuild.on': 'Débloquée',
      'testBuild.off': 'Verrouillée',
    },
    es: {
      'testBuild.badge': 'Versión de prueba: todo desbloqueado',
      'testBuild.badgeLocked': 'Versión de prueba: bloqueada, para probar la compra',
      'testBuild.title': 'Versión de prueba',
      'testBuild.text': 'Este es el sitio de prueba. Todo está desbloqueado, sin código ni compra. Bloquéalo para probar la oferta y la compra (hasta que vuelvas a cargar la página).',
      'testBuild.on': 'Desbloqueada',
      'testBuild.off': 'Bloqueada',
    },
  },
});
