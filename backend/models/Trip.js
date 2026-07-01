import mongoose from 'mongoose';

/**
 * Trip Schema - Stores complete trip planning information
 * Includes destination, group size, duration, budget, itinerary, stay recommendations, and user link
 */
const tripSchema = new mongoose.Schema(
  {
    // Link to User
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    // Trip Basic Information
    destination: {
      type: String,
      required: true
    },
    
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      description: 'User who created the trip'
    },
    
    groupMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    
    members: {
      type: Number,
      required: true,
      min: 1,
      max: 100
    },
    
    days: {
      type: Number,
      required: true,
      min: 1,
      max: 30
    },
    
    budgetPerPerson: {
      type: Number,
      required: true,
      min: 500
    },
    
    // Calculated Fields
    totalBudget: {
      type: Number
    },
    
    // Stay Recommendation
    stayOption: {
      category: String,
      estimatedPricePerNight: Number,
      description: String,
      bestAreas: String,
      hotels: {
        budget: [String],
        moderate: [String],
        premium: [String]
      },
      isFallback: {
        type: Boolean,
        default: false
      },
      budgetStatus: String
    },
    
    // Day-wise Itinerary
    itinerary: [
      {
        day: Number,
        activities: [
          {
            place: String,
            time: {
              type: String,
              description: 'Time of activity (e.g., Morning, 7:30 AM)'
            },
            description: String,
            transportSuggestion: {
              name: String,
              estimatedCost: Number
            },
            isPitstop: {
              type: Boolean,
              default: false
            },
            isDining: {
              type: Boolean,
              default: false
            }
          }
        ]
      }
    ]
  },
  {
    timestamps: true,
    collection: 'trips'
  }
);

// Calculate total budget before saving
tripSchema.pre('save', function(next) {
  this.totalBudget = this.budgetPerPerson * this.members;
  next();
});

export default mongoose.model('Trip', tripSchema);