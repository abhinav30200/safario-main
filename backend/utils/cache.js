import Redis from 'ioredis';

let redisClient = null;

if (process.env.REDIS_URL) {
  try {
    redisClient = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false, // Do not queue commands when offline (prevents request hanging)
      connectTimeout: 5000,      // Timeout connection attempts quickly
      retryStrategy: () => null  // Do not keep trying if connection fails
    });
    
    redisClient.on('error', (err) => {
      console.warn('⚠️ Redis error/offline, caching will be bypassed:', err.message);
    });
  } catch (err) {
    console.warn('⚠️ Redis failed to initialize, caching will be bypassed.');
  }
}

/**
 * Express Middleware for caching routes
 * @param {number} durationInSeconds - Cache duration
 */
export const cacheMiddleware = (durationInSeconds = 300) => {
  return async (req, res, next) => {
    if (!redisClient || redisClient.status !== 'ready') {
      return next();
    }

    const key = `safario-cache:${req.originalUrl || req.url}`;

    try {
      const cachedData = await redisClient.get(key);
      if (cachedData) {
        console.log(`⚡ Cache hit for: ${key}`);
        return res.status(200).json(JSON.parse(cachedData));
      }

      // Intercept the res.send/res.json response to store it in cache
      const originalJson = res.json;
      res.json = (body) => {
        // Only cache successful requests
        if (res.statusCode >= 200 && res.statusCode < 300) {
          redisClient.set(key, JSON.stringify(body), 'EX', durationInSeconds)
            .catch(err => console.error('Redis cache save error:', err));
        }
        return originalJson.call(res, body);
      };
      
      next();
    } catch (error) {
      console.error('Redis middleware error, bypassing cache:', error);
      next();
    }
  };
};

/**
 * Clear cache by pattern
 * @param {string} pattern 
 */
export const clearCache = async (pattern) => {
  if (!redisClient || redisClient.status !== 'ready') return;
  try {
    const keys = await redisClient.keys(`safario-cache:${pattern}`);
    if (keys.length > 0) {
      await redisClient.del(...keys);
      console.log(`🧹 Cleared cache for pattern: ${pattern}`);
    }
  } catch (err) {
    console.error('Redis cache clear error:', err);
  }
};
