/**
 * Development seeder for Forever Moments Celebration Point.
 *
 * Usage:
 *   npm run seed
 *
 * Requires MONGODB_URI plus SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 * Safe to run multiple times - packages/gallery entries are upserted and the
 * admin account is only created when it does not already exist.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { AddOn, BusinessSettings, Gallery, Package, Review, User } from '../models/index.js';
import { DEFAULT_BUSINESS_SETTINGS } from '../services/businessSettingsService.js';

const PACKAGES = [
  {
    name: 'Standard Package',
    description:
      'Intimate one-hour celebration for couples with a decorated air-conditioned hall and bubble entry.',
    price: 1999,
    originalPrice: 2299,
    durationMinutes: 60,
    durationLabel: '1 hour',
    minGuests: 2,
    maxGuests: 2,
    variants: [
      {
        id: 'without-cake',
        label: 'Without cake',
        price: 1999,
        originalPrice: 2299,
        description: 'Celebration package for couples without cake.',
      },
      {
        id: 'with-cake',
        label: 'With cake',
        price: 2299,
        originalPrice: 2499,
        description: 'Celebration package for couples including cake.',
      },
    ],
    features: [
      'AC hall',
      'Decoration setup',
      'Bubble entry',
      'Cake option available (+₹300)',
    ],
    isActive: true,
    image: '/images/hero-celebration.jpg',
  },
  {
    name: 'Premium Package',
    description:
      'Popular celebration package for small groups with cake, private mini theatre and bubble entry.',
    price: 2999,
    originalPrice: 3499,
    // The owner's draft said "1/2 Hour"; keep the duration configurable through
    // the admin package API and use a 60-minute placeholder until confirmed.
    durationMinutes: 60,
    durationLabel: 'Duration to be confirmed',
    minGuests: 2,
    maxGuests: 5,
    features: [
      'Bubble entry',
      'Half kg cake',
      'AC hall',
      'Private mini theatre',
      'Ambient lighting',
    ],
    isActive: true,
    image: '/images/birthday-sparkler-cake.jpg',
  },
  {
    name: 'Platinum Package',
    description:
      'Luxury three-hour celebration up to 10 guests with fog entry, cake and projector screen.',
    price: 4999,
    originalPrice: 5999,
    durationMinutes: 180,
    durationLabel: '3 hours',
    minGuests: 1,
    maxGuests: 10,
    features: [
      'Fog entry',
      'Bubble entry',
      'Half kg cake',
      'AC hall',
      'Projector screen',
      'Full decoration',
    ],
    isActive: true,
    image: '/images/gallery-gold-party.jpg',
  },
];

const ADD_ONS = [
  {
    key: 'fog-entry',
    name: 'Fog Entry',
    description: 'Dramatic low-lying fog effect for your entry moment.',
    price: 300,
    pricingType: 'fixed',
    includedPackageNames: ['Platinum Package'],
    sortOrder: 10,
    isActive: true,
  },
  {
    key: 'photography-videography',
    name: 'Photography and Videography',
    description:
      'Professional photography and videography coverage quoted separately based on the celebration.',
    price: 0,
    pricingType: 'quote',
    includedPackageNames: [],
    sortOrder: 20,
    isActive: true,
  },
];

const GALLERY = [
  {
    imageUrl: '/images/hero-celebration.jpg',
    title: 'Celebration Hall',
    category: 'Venue',
    description: 'Warm gold lighting and balloon styling for an intimate celebration.',
  },
  {
    imageUrl: '/images/gallery-balloons.jpg',
    title: 'Balloon Arch',
    category: 'Decor',
    description: 'Custom balloon decoration for birthdays and anniversaries.',
  },
  {
    imageUrl: '/images/gallery-gold-party.jpg',
    title: 'Golden Party Setup',
    category: 'Decor',
    description: 'Luxury gold-themed table styling.',
  },
  {
    imageUrl: '/images/gallery-theatre.jpg',
    title: 'Private Mini Theatre',
    category: 'Experience',
    description: 'A private screening space for movie nights and surprises.',
  },
  {
    imageUrl: '/images/gallery-lounge.jpg',
    title: 'Celebration Lounge',
    category: 'Venue',
    description: 'Comfortable seating and ambient lighting for guests.',
  },
  {
    imageUrl: '/images/birthday-sparkler-cake.jpg',
    title: 'Sparkler Cake Moment',
    category: 'Celebrations',
    description: 'A signature cake reveal with sparklers.',
  },
];

const REVIEWS = [
  {
    customerName: 'Ananya R.',
    rating: 5,
    review:
      'The surprise birthday setup was beautiful and the team handled every detail. A truly memorable evening.',
    approvalStatus: 'Approved',
  },
  {
    customerName: 'Karthik S.',
    rating: 5,
    review:
      'We booked the platinum package for our anniversary. The private theatre and decoration were excellent.',
    approvalStatus: 'Approved',
  },
];

async function seed() {
  const adminName = process.env.SEED_ADMIN_NAME || 'Forever Moments Admin';
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set to create the administrator account'
    );
  }
  if (adminPassword.length < 6) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 6 characters');
  }

  await connectDB();

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      fullName: adminName,
      email: adminEmail,
      phone: '',
      password: adminPassword,
      role: 'admin',
    });
    console.log(`[Seed] Created admin account: ${admin.email}`);
  } else {
    let changed = false;
    if (admin.role !== 'admin') {
      admin.role = 'admin';
      changed = true;
    }
    if (admin.fullName !== adminName) {
      admin.fullName = adminName;
      changed = true;
    }
    if (changed) await admin.save();
    console.log(`[Seed] Admin account already exists: ${admin.email}`);
  }

  for (const pkg of PACKAGES) {
    await Package.findOneAndUpdate(
      { name: pkg.name },
      { $set: pkg },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
  }
  console.log(`[Seed] Upserted ${PACKAGES.length} packages`);

  for (const addOn of ADD_ONS) {
    await AddOn.findOneAndUpdate(
      { key: addOn.key },
      { $set: addOn },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
  }
  console.log(`[Seed] Upserted ${ADD_ONS.length} add-on services`);

  await BusinessSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { ...DEFAULT_BUSINESS_SETTINGS } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  console.log('[Seed] Ensured business settings document');

  for (const item of GALLERY) {
    await Gallery.findOneAndUpdate(
      { title: item.title },
      { $set: { ...item, isActive: true } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
  }
  console.log(`[Seed] Upserted ${GALLERY.length} gallery images`);

  for (const review of REVIEWS) {
    const exists = await Review.exists({
      customerName: review.customerName,
      review: review.review,
    });
    if (!exists) {
      await Review.create(review);
    }
  }
  console.log(`[Seed] Ensured ${REVIEWS.length} sample reviews`);

  console.log('[Seed] Completed successfully');
}

seed()
  .catch((error) => {
    console.error(`[Seed Error] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

