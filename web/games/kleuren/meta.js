// What the shell needs to know about Kleurplaten, without loading the game.
export const meta = Object.freeze({
  id: 'kleuren',
  titleKey: 'games.kleuren',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  free: 9, // 6 pictures and 3 mandalas are free (FREE_PICTURES, FREE_MANDALAS); 13 with 'kleuren-meer' on (FREE_MORE, pages.js freePictureCount)
});
