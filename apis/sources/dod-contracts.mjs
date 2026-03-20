// DoD Contracts — war.gov (formerly defense.gov) daily award summaries
import { safeFetchText } from '../utils/fetch.mjs';

const LISTING_URL = 'https://www.war.gov/News/Contracts/';
const BROWSER_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const SPACE_KEYWORDS = /satellite|space|launch|SDA|orbital|spacecraft|missile defense|radar|hypersonic|GPS|AEHF|WGS|Starlink|SpaceX|rocket|payload/i;

export async function fetchDodContracts() {
  // Step 1: Get listing page to find today's/latest article URL
  const listing = await safeFetchText(LISTING_URL, { headers: BROWSER_HEADERS });
  if (listing.error) return { error: listing.error, awards: [] };

  // Extract article URLs — embedded in Vue.js data, not plain hrefs
  const articleUrls = [...new Set(
    [...(listing.text?.matchAll(/\/News\/Contracts\/Contract\/Article\/\d+\/[^\s"'<>]+/g) || [])]
      .map(m => `https://www.war.gov${m[0]}`)
  )];

  if (!articleUrls.length) return { error: 'no_articles_found', awards: [] };

  // Step 2: Fetch the most recent article (first link)
  const article = await safeFetchText(articleUrls[0], { headers: BROWSER_HEADERS });
  if (article.error) return { error: article.error, awards: [] };

  try {
    const awards = [];
    // Parse <div class="content"> blocks — each contains one service branch's contracts
    const blocks = article.text.match(/<div[^>]+class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi) || [];

    for (const block of blocks) {
      const text = block.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!SPACE_KEYWORDS.test(text)) continue;
      if (text.length < 80) continue;

      const amountMatch = text.match(/\$([0-9,]+(?:\.\d+)?)\s*(million|billion)?/i);
      let amount = 0;
      if (amountMatch) {
        const raw = parseFloat(amountMatch[1].replace(/,/g, ''));
        const unit = amountMatch[2]?.toLowerCase();
        // If unit is explicit, scale; otherwise raw value is already in dollars
        amount = unit === 'billion' ? raw * 1e9 : unit === 'million' ? raw * 1e6 : raw;
      }

      // Determine service branch
      const branch = /NAVY|NAVAIR|NAVSEA/i.test(text) ? 'Navy'
        : /AIR FORCE|SPACE FORCE|USSF|SSC/i.test(text) ? 'Air Force / Space Force'
        : /ARMY/i.test(text) ? 'Army'
        : /DARPA/i.test(text) ? 'DARPA'
        : /MDA/i.test(text) ? 'Missile Defense Agency'
        : 'DoD';

      awards.push({
        description: text.slice(0, 500),
        amount,
        branch,
        url: articleUrls[0],
        source: 'war.gov',
        date: new Date().toISOString().slice(0, 10),
      });
    }

    return { awards, articleUrl: articleUrls[0], source: 'war.gov' };
  } catch (err) {
    return { error: err.message, awards: [] };
  }
}
