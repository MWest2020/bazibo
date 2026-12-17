// Elastiekjesbord's "Maak deze vorm na" rounds: ten per age, written by hand for this app (our own shapes; plain
// figures of geometry). A shape is its corners, [x, y] pins from the top left, in order around. Copy rounds may be
// made anywhere on the board (moved, not turned); a mirror round shows `given` in grey left of the dotted line
// x = `axis` and asks for its mirror image on the right, in exactly its place.
// tests/elastiek.solvable.test.js proves every round fits its board, never crosses itself and is made by tapping its
// pins (and by following the help).

const copy = (shape) => Object.freeze({ kind: 'copy', shape });
const mirrorOf = (given, axis = 3) => Object.freeze({ kind: 'mirror', given, axis });

export const ROUNDS = Object.freeze({
  // 3-5, a board of 5 x 5: squares, triangles, rectangles
  t1: Object.freeze([
    copy([[0, 0], [1, 0], [1, 1], [0, 1]]), // a small square
    copy([[0, 0], [2, 0], [0, 2]]), // a triangle with a square corner
    copy([[0, 0], [2, 0], [2, 1], [0, 1]]), // a lying rectangle
    copy([[0, 0], [2, 0], [2, 2], [0, 2]]), // a bigger square
    copy([[0, 2], [2, 0], [4, 2]]), // a roof
    copy([[0, 0], [1, 0], [1, 3], [0, 3]]), // a standing rectangle
    copy([[0, 0], [2, 2], [0, 2]]), // a triangle the other way
    copy([[0, 0], [3, 0], [3, 3], [0, 3]]), // a big square
    copy([[0, 0], [4, 0], [2, 2]]), // a triangle pointing down
    copy([[0, 0], [4, 0], [4, 2], [0, 2]]), // a long rectangle
  ]),
  // 6-7, a board of 7 x 7: more corners, a house, an arrow
  t2: Object.freeze([
    copy([[0, 2], [2, 0], [4, 2], [4, 4], [0, 4]]), // a house
    copy([[2, 0], [4, 2], [2, 4], [0, 2]]), // a diamond
    copy([[0, 0], [1, 0], [1, 3], [3, 3], [3, 4], [0, 4]]), // an L
    copy([[1, 0], [3, 0], [4, 2], [0, 2]]), // a trapezium
    copy([[0, 1], [3, 1], [3, 0], [5, 2], [3, 4], [3, 3], [0, 3]]), // an arrow
    copy([[1, 0], [4, 0], [3, 2], [0, 2]]), // a leaning rectangle (parallelogram)
    copy([[0, 0], [6, 0], [5, 2], [1, 2]]), // a boat
    copy([[0, 0], [5, 0], [5, 1], [3, 1], [3, 4], [2, 4], [2, 1], [0, 1]]), // a T
    copy([[2, 0], [4, 2], [2, 5], [0, 2]]), // a kite
    copy([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [0, 3]]), // stairs
  ]),
  // 8-10, a board of 7 x 7: big shapes, and mirror images across the dotted line
  t3: Object.freeze([
    copy([[2, 0], [4, 0], [4, 2], [6, 2], [6, 4], [4, 4], [4, 6], [2, 6], [2, 4], [0, 4], [0, 2], [2, 2]]), // a plus
    mirrorOf([[0, 1], [2, 1], [0, 4]]), // a triangle
    copy([[3, 0], [6, 3], [4, 3], [4, 6], [2, 6], [2, 3], [0, 3]]), // an arrow up
    mirrorOf([[0, 0], [2, 0], [2, 2], [1, 3], [0, 2]]), // a flag
    copy([[2, 0], [4, 0], [6, 2], [4, 4], [2, 4], [0, 2]]), // a hexagon
    mirrorOf([[0, 0], [1, 0], [1, 4], [3, 4], [3, 5], [0, 5]]), // an L
    copy([[0, 0], [2, 2], [3, 0], [4, 2], [6, 0], [6, 4], [0, 4]]), // a crown
    mirrorOf([[0, 2], [2, 0], [3, 1], [1, 4]]), // a leaning four-corner
    copy([[0, 0], [4, 0], [4, 1], [1, 4], [4, 4], [4, 5], [0, 5], [0, 4], [3, 1], [0, 1]]), // a Z
    mirrorOf([[3, 1], [2, 0], [1, 0], [0, 1], [0, 3], [3, 6]]), // half a heart
  ]),
});

export const ROUNDS_PER_TIER = 10;
