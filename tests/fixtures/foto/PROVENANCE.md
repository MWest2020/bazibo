# Test images for Van een foto (Kleurplaten)

Every image here is **generated**, made on 7 December 2026 with Google's image model (Imagen, through
the Antigravity CLI `agy`, its `generate_image` tool) for the tests of `web/games/kleuren/foto*.js`.
None is a photo of a real person, and there are no children in them (Mark's assignment: "geen echte
foto's van kinderen"; the people asked for are fictional adults). They are test fixtures only: never
in `web/`, never shipped, never shown to players. The JPEGs were scaled to 768 px on the long side
with Pillow, which writes no EXIF (checked: none of them carries EXIF or a location).

Used by `tools/foto-evidence.py` (before and after at every detail level, timings, print previews)
and by `tests/smoke.py kfoto` (Chromium's fake camera plays `person-woman-closeup.jpg` and
`teddy.jpg`).

| File | People | Prompt (shortened; each person prompt also said: "Photorealistic smartphone photo ... The person is a fictional adult and must not resemble any real or famous person.") |
| --- | --- | --- |
| person-woman-closeup.jpg | 1 | head and shoulders of a smiling woman with freckles and long wavy red hair, plain wall |
| person-man-glasses.jpg | 1 | man with a short dark beard, black-rimmed glasses, curly hair, green sweater, living room |
| person-elderly.jpg | 1 | elderly woman with grey curly hair and wrinkles, laughing, blue cardigan, garden |
| person-two-adults.jpg | 2 | two adult friends side by side (a woman with a long braid, a bald man), city street |
| person-fullbody.jpg | 1 | full body: a man in a yellow raincoat and jeans on a park path, face visible |
| person-selfie.jpg | 1 | very close selfie: a woman with short black hair, dark skin, big earrings, bright lipstick |
| teddy.jpg | 0 | a worn brown teddy bear on a child's bed with a striped blanket |
| house.jpg | 0 | a Dutch brick terraced house with a red front door, white window frames and a bicycle |
| car.jpg | 0 | a small blue hatchback parked on a street, side view |
| cat.jpg | 0 | a ginger cat on a wooden floor looking at the camera |
| fruit.jpg | 0 | a bowl with apples, bananas and oranges on a kitchen table |

Eleven images, six with people (seven people in all).
