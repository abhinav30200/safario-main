import User from '../models/User.js';
import bcrypt from 'bcryptjs';

// ============================================
// Hardcoded Admin Credentials
// ============================================
const ADMIN_EMAIL = 'admin@safario.in';
const ADMIN_PASSWORD = 'admin123';
const ADMIN_NAME = 'Safario Admin';

/**
 * Seeds the default admin user on server startup.
 * If the admin already exists, it skips creation.
 */
export const seedAdmin = async () => {
  try {
    const existing = await User.findOne({ email: ADMIN_EMAIL });
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
    
    if (existing) {
      existing.password = hashedPassword;
      existing.role = 'admin';
      await existing.save();
      console.log(`\n🛡️  Admin account credentials verified & updated`);
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: 'admin'
      });
      console.log(`\n🛡️  Admin account created successfully`);
    }

    console.log(`╔═══════════════════════════════════════════════╗`);
    console.log(`║  🔑 ADMIN LOGIN CREDENTIALS                  ║`);
    console.log(`║  Email:    ${ADMIN_EMAIL}              ║`);
    console.log(`║  Password: ${ADMIN_PASSWORD}                        ║`);
    console.log(`╚═══════════════════════════════════════════════╝\n`);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
  }
};
