// What the shell needs to know about Kleurplaten, without loading the game.
export const meta = Object.freeze({
  id: 'kleuren',
  titleKey: 'games.kleuren',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  free: 13, // 6 + 4 pictures and 3 mandalas are free (FREE_PICTURES, FREE_MORE, FREE_MANDALAS) since 'kleuren-meer' is live (11 Dec 2026); 9 if it is killed (the offer counts with pages.js freePictureCount)
});
