import connectDB from '../config/db.jsx';
import User from '../models/User.jsx';

const createAdminUser = async () => {
  try {
    await connectDB();

    const email = (process.env.ADMIN_EMAIL || 'admin@farmora.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'Admin123!';
    const name = process.env.ADMIN_NAME || 'System Admin';

    let adminUser = await User.findOne({ email });

    if (adminUser) {
      adminUser.name = name;
      adminUser.role = 'admin';
      adminUser.isVerified = true;
      adminUser.password = password;
      adminUser.phone = adminUser.phone || '0000000000';
      adminUser.address = adminUser.address || {
        state: 'Default',
        district: 'Default',
        village: 'Default',
        pincode: '000000',
      };

      await adminUser.save();
      console.log(`Admin account already existed. Updated to: ${email}`);
    } else {
      await User.create({
        name,
        email,
        password,
        role: 'admin',
        phone: '0000000000',
        address: {
          state: 'Default',
          district: 'Default',
          village: 'Default',
          pincode: '000000',
        },
        isVerified: true,
      });

      console.log(`Admin account created successfully: ${email}`);
    }

    console.log('Use these credentials to log in:');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
  } catch (error) {
    console.error('Failed to create admin user:', error.message);
    process.exit(1);
  }
};

createAdminUser();
