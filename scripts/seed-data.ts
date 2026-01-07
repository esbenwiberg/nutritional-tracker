import { MongoClient, Db } from 'mongodb';

const MONGODB_CONNECTION_STRING = process.env.MONGODB_CONNECTION_STRING || 'mongodb://localhost:27017/nutrition-tracker';
const DATABASE_NAME = 'nutrition-tracker';

interface SeedUser {
  firebaseUid: string;
  email: string;
  displayName: string;
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  preferences: {
    dietaryRestrictions: string[];
    units: 'metric' | 'imperial';
  };
  createdAt: string;
  updatedAt: string;
}

interface SeedMeal {
  userId: string;
  timestamp: string;
  imageAnalyzed: boolean;
  foods: Array<{
    name: string;
    portion: string;
    macros: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
    micros?: Record<string, number>;
    microbiomeScore?: number;
  }>;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  overallMicrobiomeScore?: number;
  createdAt: string;
  updatedAt: string;
}

const sampleUsers: SeedUser[] = [
  {
    firebaseUid: 'demo-user-1',
    email: 'demo@example.com',
    displayName: 'Demo User',
    targets: {
      calories: 2000,
      protein: 150,
      carbs: 200,
      fat: 70,
    },
    preferences: {
      dietaryRestrictions: [],
      units: 'metric',
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    firebaseUid: 'demo-user-2',
    email: 'test@example.com',
    displayName: 'Test User',
    targets: {
      calories: 2500,
      protein: 180,
      carbs: 250,
      fat: 80,
    },
    preferences: {
      dietaryRestrictions: ['vegetarian'],
      units: 'metric',
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const sampleMeals: SeedMeal[] = [
  {
    userId: 'demo-user-1',
    timestamp: new Date().toISOString(),
    imageAnalyzed: true,
    foods: [
      {
        name: 'Grilled Chicken Breast',
        portion: '150g',
        macros: {
          calories: 248,
          protein: 46,
          carbs: 0,
          fat: 5,
        },
        micros: {
          vitaminB6: 0.9,
          iron: 1.2,
          zinc: 2.1,
        },
        microbiomeScore: 6,
      },
      {
        name: 'Brown Rice',
        portion: '200g',
        macros: {
          calories: 216,
          protein: 5,
          carbs: 45,
          fat: 2,
        },
        micros: {
          fiber: 3.5,
          magnesium: 43,
        },
        microbiomeScore: 8,
      },
      {
        name: 'Steamed Broccoli',
        portion: '100g',
        macros: {
          calories: 35,
          protein: 3,
          carbs: 7,
          fat: 0,
        },
        micros: {
          vitaminC: 89,
          vitaminK: 102,
          fiber: 2.6,
        },
        microbiomeScore: 9,
      },
    ],
    totals: {
      calories: 499,
      protein: 54,
      carbs: 52,
      fat: 7,
    },
    overallMicrobiomeScore: 7.7,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    userId: 'demo-user-1',
    timestamp: new Date(Date.now() - 86400000).toISOString(), // Yesterday
    imageAnalyzed: true,
    foods: [
      {
        name: 'Oatmeal with Berries',
        portion: '300g',
        macros: {
          calories: 320,
          protein: 12,
          carbs: 58,
          fat: 6,
        },
        micros: {
          fiber: 8,
          iron: 3.4,
        },
        microbiomeScore: 9,
      },
      {
        name: 'Greek Yogurt',
        portion: '150g',
        macros: {
          calories: 100,
          protein: 17,
          carbs: 6,
          fat: 1,
        },
        micros: {
          calcium: 187,
          probiotics: 1,
        },
        microbiomeScore: 8,
      },
    ],
    totals: {
      calories: 420,
      protein: 29,
      carbs: 64,
      fat: 7,
    },
    overallMicrobiomeScore: 8.5,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    userId: 'demo-user-2',
    timestamp: new Date().toISOString(),
    imageAnalyzed: true,
    foods: [
      {
        name: 'Vegetable Stir Fry with Tofu',
        portion: '400g',
        macros: {
          calories: 380,
          protein: 22,
          carbs: 35,
          fat: 18,
        },
        micros: {
          vitaminA: 450,
          vitaminC: 45,
          iron: 4.2,
        },
        microbiomeScore: 8,
      },
      {
        name: 'Quinoa',
        portion: '150g',
        macros: {
          calories: 180,
          protein: 7,
          carbs: 32,
          fat: 3,
        },
        micros: {
          fiber: 4,
          magnesium: 64,
        },
        microbiomeScore: 9,
      },
    ],
    totals: {
      calories: 560,
      protein: 29,
      carbs: 67,
      fat: 21,
    },
    overallMicrobiomeScore: 8.5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

async function seedDatabase(): Promise<void> {
  let client: MongoClient | null = null;

  try {
    console.log('🌱 Starting database seed...');
    console.log(`📡 Connecting to: ${MONGODB_CONNECTION_STRING}`);

    client = new MongoClient(MONGODB_CONNECTION_STRING);
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db: Db = client.db(DATABASE_NAME);

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await db.collection('users').deleteMany({});
    await db.collection('meals').deleteMany({});
    await db.collection('customFoods').deleteMany({});

    // Insert users
    console.log('👤 Inserting sample users...');
    const usersResult = await db.collection('users').insertMany(sampleUsers);
    console.log(`   Inserted ${usersResult.insertedCount} users`);

    // Insert meals
    console.log('🍽️  Inserting sample meals...');
    const mealsResult = await db.collection('meals').insertMany(sampleMeals);
    console.log(`   Inserted ${mealsResult.insertedCount} meals`);

    // Create indexes
    console.log('📇 Creating indexes...');
    await db.collection('users').createIndex({ firebaseUid: 1 }, { unique: true });
    await db.collection('meals').createIndex({ userId: 1, timestamp: -1 });
    await db.collection('customFoods').createIndex({ userId: 1 });
    console.log('   Indexes created');

    console.log('');
    console.log('✨ Database seeded successfully!');
    console.log('');
    console.log('Sample accounts:');
    console.log('  - demo@example.com (Demo User)');
    console.log('  - test@example.com (Test User - Vegetarian)');
    console.log('');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('📡 Database connection closed');
    }
  }
}

// Run the seed function
seedDatabase();
