import axios from 'axios';

async function run() {
  try {
    console.log('Attempting to log in as admin...');
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@safario.in',
      password: 'admin123'
    });
    
    const token = loginRes.data.token;
    console.log('Login successful! Token acquired.');
    
    console.log('Fetching /api/trip/my...');
    const tripsRes = await axios.get('http://localhost:5000/api/trip/my', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Fetch successful! Trips response:', JSON.stringify(tripsRes.data, null, 2));
  } catch (err) {
    console.error('API Test Error:', err.response?.data || err.message);
  }
}

run();
