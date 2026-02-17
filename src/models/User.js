const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    name: { type: String },
    avatar: { type: String },
    bio: { type: String },
    location: {
      city: String,
      postcode: String,
      country: String
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 }
    },
    // Placeholder for payment method references (tokenized or external id)
    paymentMethods: [
      {
        provider: String,
        reference: String,
        metadata: mongoose.Schema.Types.Mixed
      }
    ],
    // Trust badges (static): verified, ten_exchanges, five_stars
    badges: [{ type: String }],
    // Dynamic badges (monthly): top_trader with month info
    dynamicBadges: [
      {
        code: String,
        month: String // YYYY-MM
      }
    ],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    // flexible metadata for future extensions
    metadata: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);

userSchema.index({ blockedUsers: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.addRating = function (newRating) {
  const count = this.rating.count || 0;
  const avg = this.rating.average || 0;
  const total = avg * count + newRating;
  this.rating.count = count + 1;
  this.rating.average = total / this.rating.count;
  return this.save();
};

module.exports = mongoose.model('User', userSchema);
