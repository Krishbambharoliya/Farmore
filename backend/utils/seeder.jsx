import User from '../models/User.jsx';
import Product from '../models/Product.jsx';

export const seedDatabase = async () => {
  try {
    // 1. Seed Admin User
    const adminEmail = 'admin@farmora.com';
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: 'System Admin',
        email: adminEmail,
        password: 'Admin123!',
        role: 'admin',
        phone: '0000000000',
        address: {
          state: 'Maharashtra',
          district: 'Nagpur',
          village: 'Ramnagar',
          pincode: '440001',
        },
        isVerified: true,
      });
      console.log('Sample Admin user seeded.');
    }

    // 2. Seed Sample Farmer User
    const farmerEmail = 'farmer@farmora.com';
    let farmer = await User.findOne({ email: farmerEmail });
    if (!farmer) {
      farmer = await User.create({
        name: 'Sample Farmer',
        email: farmerEmail,
        password: 'Farmer123!',
        role: 'farmer',
        phone: '9876543211',
        address: {
          state: 'Maharashtra',
          district: 'Nagpur',
          village: 'Ramnagar',
          pincode: '440001',
        },
        landSize: 10,
        isVerified: true,
      });
      console.log('Sample Farmer user seeded.');
    }

    // 3. Seed Sample Buyer User
    const buyerEmail = 'buyer@farmora.com';
    let buyer = await User.findOne({ email: buyerEmail });
    if (!buyer) {
      buyer = await User.create({
        name: 'Sample Buyer',
        email: buyerEmail,
        password: 'Buyer123!',
        role: 'buyer',
        phone: '9876543212',
        address: {
          state: 'Maharashtra',
          district: 'Nagpur',
          village: 'Ramnagar',
          pincode: '440001',
        },
        companyName: 'Farmora Wholesale',
        gstNo: '27AAAAA1111A1Z1',
        isVerified: true,
      });
      console.log('Sample Buyer user seeded.');
    }

    // Update any existing products in DB missing required cropName or harvestDate
    await Product.updateMany(
      { $or: [{ cropName: { $exists: false } }, { harvestDate: { $exists: false } }] },
      { $set: { cropName: 'Organic Crop', harvestDate: new Date() } }
    );

    // 4. Seed 6 Products for the Sample Farmer if they don't have any
    const productCount = await Product.countDocuments({ farmer: farmer._id });
    if (productCount === 0) {
      const sampleProducts = [
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Basmati Rice',
          harvestDate: new Date(),
          title: 'Organic Basmati Rice',
          description: 'High quality premium long-grain organic Basmati rice directly from the farm.',
          category: 'grains',
          price: 75,
          aiPriceSuggested: 70,
          marketPriceReference: 72,
          quantity: 1000,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Tomatoes',
          harvestDate: new Date(),
          title: 'Fresh Organic Tomatoes',
          description: 'Fresh, juicy, hand-picked red tomatoes grown with zero chemical pesticides.',
          category: 'vegetables',
          price: 30,
          aiPriceSuggested: 28,
          marketPriceReference: 29,
          quantity: 500,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Alphonso Mangoes',
          harvestDate: new Date(),
          title: 'Sweet Alphonso Mangoes',
          description: 'Naturally ripened sweet Alphonso mangoes, rich flavor and aroma.',
          category: 'fruits',
          price: 150,
          aiPriceSuggested: 140,
          marketPriceReference: 145,
          quantity: 200,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Pigeon Peas (Toor Dal)',
          harvestDate: new Date(),
          title: 'Premium Pigeon Peas (Toor Dal)',
          description: 'Unpolished, nutrient-dense pigeon peas (Toor dal) freshly harvested.',
          category: 'pulses',
          price: 120,
          aiPriceSuggested: 115,
          marketPriceReference: 118,
          quantity: 400,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Cotton Fibers',
          harvestDate: new Date(),
          title: 'Pure Cotton Fibers',
          description: 'Soft, high-tensile organic cotton fiber bales suitable for spinning.',
          category: 'fibers',
          price: 80,
          aiPriceSuggested: 75,
          marketPriceReference: 78,
          quantity: 2000,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
        {
          farmer: farmer._id,
          farmerName: farmer.name,
          cropName: 'Mustard Seeds',
          harvestDate: new Date(),
          title: 'Cold-Pressed Mustard Oilseeds',
          description: 'High oil-content mustard seeds, perfect for extracting cold-pressed mustard oil.',
          category: 'oilseeds',
          price: 95,
          aiPriceSuggested: 90,
          marketPriceReference: 92,
          quantity: 800,
          unit: 'kg',
          images: ['/uploads/placeholder.png'],
          location: {
            state: farmer.address.state,
            district: farmer.address.district,
            village: farmer.address.village,
          },
          status: 'approved',
        },
      ];

      await Product.insertMany(sampleProducts);
      console.log('6 sample products seeded successfully.');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};
