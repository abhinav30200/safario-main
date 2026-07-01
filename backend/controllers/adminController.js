import User from '../models/User.js';
import Trip from '../models/Trip.js';

// ======================
// Admin Dashboard Stats
// ======================
export const getDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalTrips = await Trip.countDocuments();
    const recentUsers = await User.find()
      .select('-password -__v')
      .sort({ createdAt: -1 })
      .limit(5);
    const recentTrips = await Trip.find()
      .populate('userId', 'name email')
      .select('destination members days totalBudget createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    return res.json({
      success: true,
      data: { totalUsers, totalTrips, recentUsers, recentTrips }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching dashboard', error: error.message });
  }
};

// ======================
// All Users List
// ======================
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -__v')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching users', error: error.message });
  }
};

// ======================
// All Trips List (with user info)
// ======================
export const getAllTripsAdmin = async (req, res) => {
  try {
    const trips = await Trip.find()
      .populate('userId', 'name email')
      .select('-__v')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: trips.length,
      data: trips
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching trips', error: error.message });
  }
};

// ======================
// Analytics
// ======================
export const getAnalytics = async (req, res) => {
  try {
    // Most popular destinations
    const popularDestinations = await Trip.aggregate([
      { $group: { _id: '$destination', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Trips per day (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const tripsPerDay = await Trip.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return res.json({
      success: true,
      data: { popularDestinations, tripsPerDay }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching analytics', error: error.message });
  }
};

// ======================
// Delete User (and their trips)
// ======================
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account from admin panel' });
    }

    // Delete user's trips first
    await Trip.deleteMany({ userId: id });
    await User.findByIdAndDelete(id);

    return res.json({ success: true, message: 'User and their trips deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error deleting user', error: error.message });
  }
};

// ======================
// Delete Any Trip
// ======================
export const deleteTripAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await Trip.findById(id);

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    await Trip.findByIdAndDelete(id);

    return res.json({ success: true, message: 'Trip deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error deleting trip', error: error.message });
  }
};
