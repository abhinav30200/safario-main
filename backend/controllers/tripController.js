import Trip from '../models/Trip.js';
import User from '../models/User.js';
import { generateItinerary, getStayOption, validateBudget } from '../utils/itineraryEngine.js';
import { clearCache } from '../utils/cache.js';

/**
 * Create a new trip based on user input
 * Requires authentication - userId comes from JWT
 * @route POST /api/trip/create
 */
export const createTrip = async (req, res) => {
  try {
    const { destination, members, days, budgetPerPerson } = req.body;

    // Validation
    if (!destination || !members || !days || !budgetPerPerson) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: destination, members, days, budgetPerPerson'
      });
    }

    if (members < 1 || members > 100) {
      return res.status(400).json({
        success: false,
        message: 'Members must be between 1 and 100'
      });
    }

    if (days < 1 || days > 30) {
      return res.status(400).json({
        success: false,
        message: 'Days must be between 1 and 30'
      });
    }

    // New Budget Validation Logic
    const budgetCheck = validateBudget(parseInt(days), parseInt(budgetPerPerson));
    if (!budgetCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: budgetCheck.message
      });
    }

    // Generate Itinerary
    const itinerary = await generateItinerary(destination, parseInt(days), parseInt(budgetPerPerson));

    // Get Stay Recommendation
    const stayOption = await getStayOption(destination, parseInt(budgetPerPerson), parseInt(members), parseInt(days));

    // Create Trip in Database linked to the authenticated user
    const trip = await Trip.create({
      userId: req.user._id,
      destination,
      createdBy: req.user._id,
      groupMembers: [req.user._id],
      members: parseInt(members),
      days: parseInt(days),
      budgetPerPerson: parseInt(budgetPerPerson),
      totalBudget: parseInt(members) * parseInt(budgetPerPerson),
      itinerary,
      stayOption
    });

    console.log(`✅ Trip created: ${trip._id} for ${destination} by user ${req.user._id}`);
    
    // Clear public trips list cache
    await clearCache('*trip/all*');

    return res.status(201).json({
      success: true,
      message: 'Trip created successfully',
      data: {
        tripId: trip._id,
        userId: trip.userId,
        destination: trip.destination,
        members: trip.members,
        days: trip.days,
        budgetPerPerson: trip.budgetPerPerson,
        totalBudget: trip.totalBudget,
        stayOption: trip.stayOption,
        itinerary: trip.itinerary
      }
    });

  } catch (error) {
    console.error('❌ Trip Creation Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error creating trip',
      error: error.message
    });
  }
};

/**
 * Get trips for the currently logged-in user
 * @route GET /api/trip/my
 */
export const getUserTrips = async (req, res) => {
  try {
    const trips = await Trip.find({ userId: req.user._id })
      .select('-__v')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: trips.length,
      data: trips
    });

  } catch (error) {
    console.error('❌ Fetch User Trips Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching your trips',
      error: error.message
    });
  }
};

/**
 * Get all trips (public - for browsing)
 * @route GET /api/trip/all
 */
export const getAllTrips = async (req, res) => {
  try {
    // Only fetch trips where the user is a group member
    const trips = await Trip.find({ groupMembers: req.user._id }).select('-__v').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: trips.length,
      data: trips
    });

  } catch (error) {
    console.error('❌ Fetch Trips Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching trips',
      error: error.message
    });
  }
};

/**
 * Get a specific trip by ID
 * @route GET /api/trip/:id
 */
export const getTripById = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await Trip.findById(id).populate('groupMembers', 'name email');

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: trip
    });

  } catch (error) {
    console.error('❌ Fetch Trip Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching trip',
      error: error.message
    });
  }
};

/**
 * Delete a trip (only owner or admin)
 * @route DELETE /api/trip/:id
 */
export const deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await Trip.findById(id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Only allow owner or admin
    if (trip.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this trip'
      });
    }

    await Trip.findByIdAndDelete(id);
    
    // Clear public trips list cache
    await clearCache('*trip/all*');

    return res.status(200).json({
      success: true,
      message: 'Trip deleted successfully'
    });

  } catch (error) {
    console.error('❌ Delete Trip Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error deleting trip',
      error: error.message
    });
  }
};

/**
 * Add a member to a trip via email
 */
export const addGroupMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    const trip = await Trip.findById(id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    // Security check: Only members can add other members
    if (!trip.groupMembers.some(m => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized to add members' });
    }

    const userToAdd = await User.findOne({ email });
    if (!userToAdd) return res.status(404).json({ success: false, message: 'User not found with this email' });

    if (trip.groupMembers.some(m => m.toString() === userToAdd._id.toString())) {
      return res.status(400).json({ success: false, message: 'User is already a member' });
    }

    trip.groupMembers.push(userToAdd._id);
    await trip.save();

    return res.status(200).json({ success: true, message: 'Member added successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
