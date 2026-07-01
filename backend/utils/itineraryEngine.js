/**
 * Itinerary Generation Engine
 * Generates day-wise itineraries and detailed stay recommendations using Wikipedia & Wikivoyage APIs
 */

/**
 * Validate if the budget is realistic for the trip duration
 * Minimum threshold: ₹1000 per person per day
 */
export const validateBudget = (days, budgetPerPerson) => {
  const minBudgetPerDay = 1000;
  const totalMinBudget = days * minBudgetPerDay;
  if (budgetPerPerson < totalMinBudget) {
    return {
      isValid: false,
      message: `Your budget for a ${days}-day trip is too low. Please increase it to at least ₹${totalMinBudget} (₹${minBudgetPerDay}/day) for a viable student trip.`
    };
  }
  return { isValid: true };
};

/**
 * Fetch a place in between two coordinates using Wikipedia Geosearch
 */
async function fetchIntermediatePlace(coord1, coord2) {
  if (!coord1 || !coord2) return null;
  
  const midLat = (coord1.lat + coord2.lat) / 2;
  const midLon = (coord1.lon + coord2.lon) / 2;

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gsradius=5000&gscoord=${midLat}|${midLon}&format=json&gslimit=5`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Safario/1.0' } });
    const data = await res.json();
    
    if (data.query && data.query.geosearch && data.query.geosearch.length > 0) {
      const place = data.query.geosearch[0];
      return {
        place: place.title,
        description: `Experience ${place.title}, a beautiful spot on your route.`
      };
    }
  } catch (e) {
    console.error('Intermediate Search Error:', e);
  }
  return null;
}

/**
 * Fetch accommodations using Nominatim (OpenStreetMap) API
 */
async function fetchNominatimAccommodations(query) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=10`;
    const res = await fetch(url, { 
      headers: { 
        'User-Agent': 'Safario/1.0',
        'Accept-Language': 'en'
      } 
    });
    const data = await res.json();
    
    return data.map(item => {
      const name = item.display_name.split(',')[0];
      const addressParts = item.display_name.split(',');
      const locality = addressParts.length > 2 ? addressParts[1].trim() : '';
      return `${name}${locality ? ' (' + locality + ')' : ''}`;
    });
  } catch (e) {
    console.error(`Nominatim Error for ${query}:`, e);
    return [];
  }
}

/**
 * Fetch dining options using Nominatim API based on budget tier
 */
async function fetchNominatimDining(destination, budgetTier) {
  try {
    const categories = {
      'Economy': 'cafe,fast_food,pub',
      'Standard': 'restaurant,cafe',
      'Premium': 'restaurant'
    };
    const amenities = categories[budgetTier] || 'restaurant';
    const url = `https://nominatim.openstreetmap.org/search?q=${amenities}+in+${encodeURIComponent(destination)}&format=json&limit=15`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Safario/1.0' } });
    const data = await res.json();
    return data.map(item => item.display_name.split(',')[0]);
  } catch (e) {
    console.error('Dining Fetch Error:', e);
    return [];
  }
}

/**
 * Calculate stay option based on budget
 */
export const getStayOption = async (destination, budgetPerPerson, members, days) => {
  const dailyBudget = budgetPerPerson / days;
  const stayBudgetPerNight = dailyBudget * 0.4;
  
  let stayData = {
    category: 'Standard Stay',
    estimatedPricePerNight: Math.round(stayBudgetPerNight),
    description: `Stay recommendations for your trip to ${destination}.`,
    bestAreas: '',
    hotels: { budget: [], moderate: [], premium: [] },
    isFallback: false,
    budgetStatus: dailyBudget < 2000 ? 'Budget Traveler' : (dailyBudget < 5000 ? 'Comfort Explorer' : 'Luxury Voyager')
  };

  const hotels = await fetchNominatimAccommodations(`hotels in ${destination}`);
  const hostels = await fetchNominatimAccommodations(`hostels in ${destination}`);
  const cityExtract = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(destination)}&format=json`, { headers: { 'User-Agent': 'Safario/1.0' } }).then(r => r.json());

  const pageId = cityExtract.query ? Object.keys(cityExtract.query.pages)[0] : null;
  const extract = pageId && pageId !== "-1" ? cityExtract.query.pages[pageId].extract : '';
  stayData.bestAreas = extract ? extract.split('.').slice(0, 3).join('.') + '.' : `${destination} offers diverse options.`;

  if (stayBudgetPerNight < 1500) {
    stayData.category = "Budget & Backpacker Recommendations";
    stayData.hotels.budget = hostels.length > 0 ? hostels.slice(0, 5) : hotels.slice(5, 10);
  } else if (stayBudgetPerNight < 4000) {
    stayData.category = "Comfortable & Mid-Range Stays";
    stayData.hotels.moderate = hotels.slice(0, 5);
    stayData.hotels.budget = hostels.slice(0, 3);
  } else {
    stayData.category = "Premium & Luxury Selection";
    stayData.hotels.premium = hotels.slice(0, 5);
    stayData.hotels.moderate = hotels.slice(5, 8);
  }
  
  if (stayData.hotels.premium.length === 0 && stayData.hotels.budget.length === 0 && stayData.hotels.moderate.length === 0) {
    stayData.isFallback = true;
    stayData.hotels.budget = [`Local Guest Houses near ${destination} Center`];
  }

  return stayData;
};

/**
 * Fetch driving distance using OSRM API
 */
async function getDistancePair(coord1, coord2) {
  if (!coord1 || !coord2) return { distance: 5, duration: 600 };
  try {
    const url = `http://router.project-osrm.org/route/v1/driving/${coord1.lon},${coord1.lat};${coord2.lon},${coord2.lat}?overview=false`;
    const res = await fetch(url);
    if (!res.ok) return { distance: 5, duration: 600 };
    const data = await res.json();
    if (data.routes && data.routes.length > 0) {
      return { distance: data.routes[0].distance / 1000, duration: data.routes[0].duration };
    }
  } catch (e) {
    console.error('OSRM err:', e.message);
  }
  return { distance: 5, duration: 600 };
}

function getDynamicTransportPrice(distanceKm, durationSec, type, budgetTier) {
  const durationMin = durationSec / 60;
  let cost = 0;
  if (type === 'car') {
    cost = 50 + (distanceKm * 15) + (durationMin * 2);
  } else if (type === 'auto') {
    cost = 25 + (distanceKm * 12) + (durationMin * 1);
  } else {
    cost = distanceKm * 5 + 10;
  }
  return Math.ceil(cost);
}

/**
 * Generate day-wise itinerary with Intermediate Pitstops and Dining
 */
export const generateItinerary = async (destination, numDays, budgetPerPerson) => {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=tourist+attractions+in+${encodeURIComponent(destination)}&utf8=&format=json`;
    const response = await fetch(url, { headers: { 'User-Agent': 'SafarioApp/1.0' } });
    const data = await response.json();
    const searchResults = data.query?.search || [];

    const dailyBudget = budgetPerPerson / numDays;
    const transportBudgetPerDay = dailyBudget * 0.2;
    const budgetTier = dailyBudget < 2000 ? 'Economy' : (dailyBudget < 5000 ? 'Standard' : 'Premium');

    const titles = searchResults.map(item => item.title);
    const coordsMap = {};
    if (titles.length > 0) {
      const batch = titles.slice(0, 50);
      try {
        const coordsUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(batch.join('|'))}&prop=coordinates&format=json`;
        const coordsRes = await fetch(coordsUrl, { headers: { 'User-Agent': 'SafarioApp/1.0' } });
        if (coordsRes.ok) {
          const coordsData = await coordsRes.json();
          if (coordsData.query && coordsData.query.pages) {
            Object.values(coordsData.query.pages).forEach(page => {
              if (page.coordinates) coordsMap[page.title] = { lat: page.coordinates[0].lat, lon: page.coordinates[0].lon };
            });
          }
        }
      } catch (e) {
        console.error('Wikipedia Coords Fetch Error:', e.message);
      }
    }

    const activities = searchResults.map(item => ({
      place: item.title,
      description: (item.snippet || '').replace(/<\/?[^>]+(>|$)/g, "") || `Experience ${item.title}.`
    }));

    const itinerary = [];
    const activitiesPerDay = Math.ceil(activities.length / numDays);

    for (let day = 1; day <= numDays; day++) {
      const startIdx = (day - 1) * activitiesPerDay;
      const endIdx = Math.min(startIdx + activitiesPerDay, activities.length);
      const dayActivitiesRaw = activities.slice(startIdx, endIdx);
      const dayActivities = [];
      const times = ['Morning', 'Afternoon', 'Evening'];
      let currentDayTransportSpend = 0;

      const restaurants = await fetchNominatimDining(destination, budgetTier);
      const meals = {
        Breakfast: restaurants.slice(0, 3).length > 0 ? restaurants.slice(0, 3) : [`Local Breakfast Spot in ${destination}`],
        Lunch: restaurants.slice(3, 8).length > 0 ? restaurants.slice(3, 8) : [`Popular Lunch Place in ${destination}`],
        Dinner: restaurants.slice(8, 13).length > 0 ? restaurants.slice(8, 13) : [`Top Dinner Restaurant in ${destination}`]
      };

      // Morning Meal
      dayActivities.push({
        place: `Breakfast: ${meals.Breakfast[day % meals.Breakfast.length]}`,
        time: '7:30 AM',
        description: `Start your day with a delicious ${budgetTier} breakfast.`,
        isDining: true,
        transportSuggestion: { name: 'Local transit', estimatedCost: 0 }
      });

      for (let idx = 0; idx < dayActivitiesRaw.length; idx++) {
        const act = dayActivitiesRaw[idx];
        const timeOfDay = times[Math.min(idx, times.length - 1)]; 
        
        let availableBudget = transportBudgetPerDay - currentDayTransportSpend;
        let transportType = availableBudget >= 600 ? 'car' : (availableBudget >= 300 ? 'auto' : 'bus');

        // Lunch - in the middle
        if (idx === Math.floor(dayActivitiesRaw.length / 2) && idx > 0) {
          dayActivities.push({
            place: `Lunch: ${meals.Lunch[day % meals.Lunch.length]}`,
            time: '1:30 PM',
            description: `Fuel up with a ${budgetTier} lunch during your exploration.`,
            isDining: true,
            transportSuggestion: { name: 'On the way', estimatedCost: 0 }
          });
        }

        // Add Pitstop logic
        if (idx > 0) {
          const prevAct = dayActivitiesRaw[idx - 1];
          const pitstop = await fetchIntermediatePlace(coordsMap[prevAct.place], coordsMap[act.place]);
          if (pitstop) {
            dayActivities.push({
              place: `Pitstop: ${pitstop.place}`,
              time: 'On the way',
              description: pitstop.description,
              isPitstop: true,
              transportSuggestion: { name: 'Included in route', estimatedCost: 0 }
            });
          }
        }

        const route = idx === 0 ? { distance: 3, duration: 600 } : await getDistancePair(coordsMap[dayActivitiesRaw[idx-1].place], coordsMap[act.place]);
        const cost = getDynamicTransportPrice(route.distance, route.duration, transportType, budgetTier);
        currentDayTransportSpend += cost;

        let transportName = `${budgetTier} ${transportType === 'car' ? 'Private Cab' : (transportType === 'auto' ? 'Local Auto' : 'Public Bus')}`;

        dayActivities.push({
          place: act.place,
          time: timeOfDay,
          description: act.description,
          isPitstop: false,
          transportSuggestion: { name: transportName, estimatedCost: cost }
        });
      }

      // Evening Meal
      dayActivities.push({
        place: `Dinner: ${meals.Dinner[day % meals.Dinner.length]}`,
        time: '8:30 PM',
        description: `Wrap up your day with a fine ${budgetTier} dinner experience.`,
        isDining: true,
        transportSuggestion: { name: 'Short commute', estimatedCost: 0 }
      });
      
      if (dayActivities.length === 0) {
        dayActivities.push({ place: 'Local Exploration', time: 'Full Day', description: `Enjoy the vibes of ${destination}.`, transportSuggestion: { name: 'Walking', estimatedCost: 0 } });
      }

      itinerary.push({ day, activities: dayActivities });
    }

    return itinerary;
  } catch (error) {
    console.error('❌ Itinerary Error:', error.message);
    throw error;
  }
};

export default { generateItinerary, getStayOption, validateBudget };