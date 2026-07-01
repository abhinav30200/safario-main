
import { getStayOption } from './utils/itineraryEngine.js';

async function testRecommendation(city) {
  console.log(`\n--- Testing ${city} ---`);
  try {
    const budgetPerPerson = 15000;
    const members = 2;
    const days = 4;
    
    const stayData = await getStayOption(city, budgetPerPerson, members, days);
    
    console.log(`Category: ${stayData.category}`);
    console.log(`Best Areas (Snippet): ${stayData.bestAreas.slice(0, 100)}...`);
    console.log(`Budget Hotels:`, stayData.hotels.budget.length > 0 ? stayData.hotels.budget[0] : 'None');
    console.log(`Premium Hotels:`, stayData.hotels.premium.length > 0 ? stayData.hotels.premium[0] : 'None');
    console.log(`Is Fallback: ${stayData.isFallback}`);
  } catch (error) {
    console.error(`Test failed for ${city}:`, error);
  }
}

async function runTests() {
  await testRecommendation('Varanasi');
  await testRecommendation('Rishikesh');
  await testRecommendation('Paris');
  await testRecommendation('Leh');
}

runTests();
