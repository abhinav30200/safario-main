
// Node.js 18+ has native fetch, so no import needed.
async function testWikivoyage(city) {
  console.log(`\n--- Testing ${city} ---`);
  const url = `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(city)}&prop=sections|text&format=json`;
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'SafarioApp/1.0' }
    });
    const data = await response.json();
    
    if (data.error) {
      console.log(`Error: ${data.error.info}`);
      return;
    }

    const sections = data.parse.sections;
    const sleepSection = sections.find(s => s.line.toLowerCase() === 'sleep');
    
    if (!sleepSection) {
      console.log('No "Sleep" section found.');
      return;
    }

    console.log(`Found "Sleep" section at index ${sleepSection.index}`);

    const contentUrl = `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(city)}&section=${sleepSection.index}&prop=text&format=json`;
    const contentRes = await fetch(contentUrl, {
      headers: { 'User-Agent': 'SafarioApp/1.0' }
    });
    const contentData = await contentRes.json();
    const html = contentData.parse.text['*'];

    // Simple regex to find hotel-like entries or subsections
    // Wikivoyage uses <span class="vcard"> or <li> for listings
    // We can also look for <h3>Budget</h3> etc.
    
    console.log('Parsing content...');
    
    const categories = {
      budget: [],
      moderate: [],
      premium: []
    };

    // Split HTML by h3/h4 headers to find subcategories
    const parts = html.split(/<h[34][^>]*>/i);
    parts.forEach(part => {
      const titleMatch = part.match(/<span[^>]*class="mw-headline"[^>]*>(.*?)<\/span>/i);
      const title = titleMatch ? titleMatch[1].toLowerCase() : 'general';
      
      const content = part.split(/<\/h[34]>/i)[1] || part;
      
      // Look for listings in this part
      const listingRegex = /<li[^>]*>(.*?)<\/li>/gi;
      let match;
      const listings = [];
      while ((match = listingRegex.exec(content)) !== null) {
        // Clean HTML tags
        const text = match[1].replace(/<\/?[^>]+(>|$)/g, "").trim();
        if (text.length > 20) listings.push(text.slice(0, 150) + '...');
      }

      if (title.includes('budget')) categories.budget.push(...listings);
      else if (title.includes('mid-range') || title.includes('moderate')) categories.moderate.push(...listings);
      else if (title.includes('splurge') || title.includes('premium')) categories.premium.push(...listings);
      else if (title === 'general') categories.moderate.push(...listings); // Default to moderate if no subheader
    });

    console.log('Budget:', categories.budget.slice(0, 2));
    console.log('Moderate:', categories.moderate.slice(0, 2));
    console.log('Premium:', categories.premium.slice(0, 2));

  } catch (error) {
    console.error('Fetch error:', error);
  }
}

const cities = ['New Delhi', 'Paris', 'Agra'];
for (const city of cities) {
  await testWikivoyage(city);
}
