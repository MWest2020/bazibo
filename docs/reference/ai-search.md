# AI search and llms.txt

What `web/llms.txt` does and does not do, what does change how AI assistants answer, and what only
Mark can do. Written 10 Dec 2026 after Mark's mail: "Een llms.txt kan op een url. Wordt gevonden door
llms, neem ik aan net als een robot.txt?" (in ChatGPT, Bazibo came fourth for his question; he wants it higher).
The pages themselves: [Search engines](seo.md#game-pages).

## llms.txt: a proposal, not a standard

- `llms.txt` is a proposal by Jeremy Howard (Answer.AI, 3 Sep 2024): a Markdown file at the site's
  root with one H1, a short summary as a blockquote, then H2 sections of links, so an AI agent can
  read a site without its HTML ([llmstxt.org](https://llmstxt.org/)). The page calls itself "a
  proposal to standardise"; there is no standards body behind it.
- It is not like `robots.txt`. `robots.txt` is a standard every major crawler obeys (RFC 9309). No
  crawler is obliged to read `llms.txt`, and none of the big assistants has said it uses one for
  answers or ranking.
- Google says so in writing: you don't need "AI text files" to appear in Search or its AI features;
  llms.txt "will neither harm nor help your site's visibility or rankings in Google Search, as Google
  Search ignores them" ([Google Search Central, AI features](https://developers.google.com/search/docs/appearance/ai-features)).
- OpenAI's crawler page names robots.txt as the control for its bots and says nothing about reading
  llms.txt ([OpenAI crawlers](https://developers.openai.com/api/docs/bots)).
- Server-log studies in 2026 find llms.txt fetched rarely and unevenly: some requests by Amazon's,
  Meta's, OpenAI's and Anthropic's crawlers, most sites' files never requested in a month
  ([logs from 19 sites](https://seodima.com/notes/what-ai-crawlers-do-with-llms-txt/),
  [three days of logs](https://dev.to/censusadmin/do-ai-crawlers-read-llmstxt-what-three-days-of-server-logs-show-gpn),
  [nilkick](https://nilkick.com/resources/do-ai-crawlers-read-llms-txt)). These are blogs, not the
  vendors' own word.

So we keep `web/llms.txt` and `web/llms-full.txt` (cheap, generated with the pages, true facts only),
but expect little from them. When an assistant does fetch a page of ours on a user's question
(ChatGPT-User, for example), a short factual file is a good thing for it to find.

## What does change AI answers

1. **Pages that can be indexed, with the words people ask.** An assistant can only recommend what a
   search index holds. Before this change bazibo.nl had 11 addresses and the games lived inside one
   JavaScript page; now every game has its own page in Dutch and English, plus pages for teachers.
2. **Being in the indexes the assistants search.** ChatGPT search shows sites its crawler
   OAI-SearchBot may reach, and "sometimes partners with other search providers"; its help page
   points to Microsoft's privacy statement ([ChatGPT search](https://help.openai.com/en/articles/9237897-chatgpt-search)),
   and the Enterprise and Edu page names Bing ([ChatGPT search for Enterprise and Edu](https://help.openai.com/en/articles/10093903)).
   So Bing Webmaster Tools matters as much as Google Search Console. Google's AI Overviews and AI
   Mode need a page that is indexed and eligible for a snippet ([Google](https://developers.google.com/search/docs/appearance/ai-features)).
3. **No block on the AI search crawlers.** robots.txt lets every crawler in (`Allow: /`). bazibo.nl
   is served through Cloudflare (header `server: cloudflare`, checked 10 Dec 2026), and Cloudflare
   can block AI crawlers by a dashboard switch that robots.txt does not show. Mark checks it (step 3
   below).
4. **Structured data.** schema.org `MobileApplication` on the home page and a `VideoGame` per game
   page (ages, price, languages, `isAccessibleForFree`) give search engines the facts in a form they
   read without guessing.
5. **Being mentioned on sites they trust.** Assistants repeat what several independent sources say:
   press coverage, school and parenting sites, lists of
   educational apps, app review sites. A mention with a link to bazibo.nl counts more than anything
   on our own site.
6. **Wikidata and Wikipedia.** A Wikidata item ties the name, the website, the Play listing and the
   licence together for every system that reads it. A Wikipedia article needs independent sources
   (press) first; we never write one about ourselves.
7. **Reviews.** Ratings on Google Play feed the store and the assistants that read it.

## Kerndoelen

The teachers' page and the game pages group games by the learning areas of the Dutch kerndoelen
(Rekenen/wiskunde, Nederlands, Oriëntatie op jezelf en de wereld, Kunstzinnige oriëntatie,
Bewegingsonderwijs), by topic only and only where the game is about that topic (`area` in
`tools/site/learn.mjs`). We give no kerndoel numbers: we cannot check a number against SLO's text
here with enough certainty, and SLO has not reviewed any of it; the pages say so. Each area and each
game's area names its source in `learn.mjs` (`src`); the audit of every claim is in
[site facts](site-facts.md).

## Steps that need Mark

1. Bing Webmaster Tools: sign in at bing.com/webmasters and "Import from Google Search Console" for `sc-domain:bazibo.nl`, then submit `https://bazibo.nl/sitemap.xml`.
2. Google Search Console: after the next promote, submit `https://bazibo.nl/sitemap.xml` again (it now lists 105 addresses).
3. Cloudflare dashboard for bazibo.nl › Security › Bots (AI Crawl Control): make sure "Block AI bots" is off and OAI-SearchBot, Claude-SearchBot and PerplexityBot are allowed.
4. Press: send the teachers' page link (`https://bazibo.nl/nl/leerkrachten/`) to the reporters who covered Bazibo, and to one or two education sites.
5. Wikidata: create an item "Bazibo" (instance of: mobile app / video game) with the official website, the Play Store app ID and the MIT licence; it needs a Wikidata account.
6. Google Play: ask a few parents who like Bazibo for a review.
