import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';

// Force node to use Google DNS for SRV resolution (fixes ETIMEOUT on Windows)
dns.setServers(['8.8.8.8', '8.8.4.4']);

dotenv.config();

const connect = async () => {
  try {
    console.log("Attempting to connect with Google DNS...");
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      family: 4 // Force IPv4
    });
    console.log("Connected Successfully using DNS workaround!");
    process.exit(0);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
};
connect();
