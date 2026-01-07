import { MongoClient, Db, ObjectId, WithId, Document } from 'mongodb';
import {
  Meal,
  SaveMealRequest,
  FoodItem,
  CustomFood,
  CreateCustomFoodRequest,
  UpdateCustomFoodRequest,
  User,
  UserTargets,
  UpdateUserRequest,
  UpdateMealRequest,
  DailySummary,
  Activity,
  CreateActivityRequest,
} from '../types';

let client: MongoClient | null = null;
let db: Db | null = null;

const MONGODB_CONNECTION_STRING = process.env.MONGODB_CONNECTION_STRING || 'mongodb://localhost:27017/nutrition-tracker';
const DATABASE_NAME = 'nutrition-tracker';

const MEALS_COLLECTION = 'meals';
const CUSTOM_FOODS_COLLECTION = 'customFoods';
const USERS_COLLECTION = 'users';
const ACTIVITIES_COLLECTION = 'activities';

export async function getDatabase(): Promise<Db> {
  if (db) {
    return db;
  }

  if (!client) {
    client = new MongoClient(MONGODB_CONNECTION_STRING);
    await client.connect();
  }

  db = client.db(DATABASE_NAME);
  
  // Ensure indexes are created
  await ensureIndexes(db);
  
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const database = await getDatabase();
    await database.command({ ping: 1 });
    return true;
  } catch (error) {
    console.error('Database connection check failed:', error);
    return false;
  }
}

/**
 * Ensure required indexes exist for optimal query performance
 */
async function ensureIndexes(database: Db): Promise<void> {
  const mealsCollection = database.collection(MEALS_COLLECTION);
  const customFoodsCollection = database.collection(CUSTOM_FOODS_COLLECTION);
  const usersCollection = database.collection(USERS_COLLECTION);
  
  // Create compound index on userId and timestamp for efficient date range queries
  await mealsCollection.createIndex(
    { userId: 1, timestamp: -1 },
    { background: true }
  );
  
  // Create index on userId for user isolation queries
  await mealsCollection.createIndex(
    { userId: 1 },
    { background: true }
  );
  
  // Create index on userId for custom foods
  await customFoodsCollection.createIndex(
    { userId: 1 },
    { background: true }
  );
  
  // Create unique index on firebaseUid for users
  await usersCollection.createIndex(
    { firebaseUid: 1 },
    { unique: true, background: true }
  );
}

/**
 * Convert MongoDB document to Meal type
 */
function documentToMeal(doc: WithId<Document>): Meal {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    timestamp: doc.timestamp,
    imageAnalyzed: doc.imageAnalyzed,
    foods: doc.foods,
    totals: doc.totals,
    overallMicrobiomeScore: doc.overallMicrobiomeScore,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Save a new meal to the database
 * @param userId - The user's Firebase UID
 * @param mealData - The meal data to save
 * @returns The saved meal with generated ID
 */
export async function saveMeal(userId: string, mealData: SaveMealRequest): Promise<Meal> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  const now = new Date().toISOString();
  
  const meal: Omit<Meal, '_id'> = {
    userId,
    timestamp: mealData.timestamp || now,
    imageAnalyzed: true,
    foods: mealData.foods as FoodItem[],
    totals: mealData.totals,
    overallMicrobiomeScore: mealData.overallMicrobiomeScore,
    createdAt: now,
    updatedAt: now,
  };
  
  const result = await collection.insertOne(meal);
  
  return {
    ...meal,
    _id: result.insertedId.toString(),
  };
}

/**
 * Get meals for a user within a date range
 * @param userId - The user's Firebase UID
 * @param startDate - Optional start date (ISO string)
 * @param endDate - Optional end date (ISO string)
 * @returns Array of meals sorted by timestamp descending
 */
export async function getMealsByDateRange(
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<Meal[]> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  // Build query with user isolation
  const query: Record<string, unknown> = { userId };
  
  // Add date range filters if provided
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) {
      (query.timestamp as Record<string, string>).$gte = startDate;
    }
    if (endDate) {
      (query.timestamp as Record<string, string>).$lte = endDate;
    }
  }
  
  const documents = await collection
    .find(query)
    .sort({ timestamp: -1 })
    .toArray();
  
  return documents.map(documentToMeal);
}

/**
 * Get a single meal by ID
 * @param mealId - The meal's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @returns The meal or null if not found
 */
export async function getMealById(mealId: string, userId: string): Promise<Meal | null> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(mealId);
  } catch {
    return null; // Invalid ObjectId format
  }
  
  const document = await collection.findOne({
    _id: objectId,
    userId, // Ensure user can only access their own meals
  });
  
  if (!document) {
    return null;
  }
  
  return documentToMeal(document);
}

/**
 * Delete a meal by ID
 * @param mealId - The meal's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @returns True if deleted, false if not found
 */
export async function deleteMeal(mealId: string, userId: string): Promise<boolean> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(mealId);
  } catch {
    return false; // Invalid ObjectId format
  }
  
  const result = await collection.deleteOne({
    _id: objectId,
    userId, // Ensure user can only delete their own meals
  });
  
  return result.deletedCount === 1;
}

/**
 * Update a meal by ID
 * @param mealId - The meal's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @param updateData - The data to update
 * @returns The updated meal or null if not found
 */
export async function updateMeal(
  mealId: string,
  userId: string,
  updateData: UpdateMealRequest
): Promise<Meal | null> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(mealId);
  } catch {
    return null; // Invalid ObjectId format
  }
  
  const now = new Date().toISOString();
  
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
  };
  
  if (updateData.foods !== undefined) {
    updateFields.foods = updateData.foods;
  }
  if (updateData.totals !== undefined) {
    updateFields.totals = updateData.totals;
  }
  if (updateData.overallMicrobiomeScore !== undefined) {
    updateFields.overallMicrobiomeScore = updateData.overallMicrobiomeScore;
  }
  
  const result = await collection.findOneAndUpdate(
    { _id: objectId, userId },
    { $set: updateFields },
    { returnDocument: 'after' }
  );
  
  if (!result) {
    return null;
  }
  
  return documentToMeal(result);
}

// ============================================
// Custom Foods Functions
// ============================================

/**
 * Convert MongoDB document to CustomFood type
 */
function documentToCustomFood(doc: WithId<Document>): CustomFood {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    name: doc.name,
    defaultPortion: doc.defaultPortion,
    macros: doc.macros,
    micros: doc.micros,
    microbiomeScore: doc.microbiomeScore,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Create a new custom food
 * @param userId - The user's Firebase UID
 * @param foodData - The custom food data
 * @returns The created custom food
 */
export async function createCustomFood(
  userId: string,
  foodData: CreateCustomFoodRequest
): Promise<CustomFood> {
  const database = await getDatabase();
  const collection = database.collection(CUSTOM_FOODS_COLLECTION);
  
  const now = new Date().toISOString();
  
  const customFood: Omit<CustomFood, '_id'> = {
    userId,
    name: foodData.name,
    defaultPortion: foodData.defaultPortion,
    macros: foodData.macros,
    micros: foodData.micros,
    microbiomeScore: foodData.microbiomeScore,
    createdAt: now,
    updatedAt: now,
  };
  
  const result = await collection.insertOne(customFood);
  
  return {
    ...customFood,
    _id: result.insertedId.toString(),
  };
}

/**
 * Get all custom foods for a user
 * @param userId - The user's Firebase UID
 * @returns Array of custom foods
 */
export async function getCustomFoods(userId: string): Promise<CustomFood[]> {
  const database = await getDatabase();
  const collection = database.collection(CUSTOM_FOODS_COLLECTION);
  
  const documents = await collection
    .find({ userId })
    .sort({ name: 1 })
    .toArray();
  
  return documents.map(documentToCustomFood);
}

/**
 * Get a single custom food by ID
 * @param foodId - The custom food's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @returns The custom food or null if not found
 */
export async function getCustomFoodById(
  foodId: string,
  userId: string
): Promise<CustomFood | null> {
  const database = await getDatabase();
  const collection = database.collection(CUSTOM_FOODS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(foodId);
  } catch {
    return null;
  }
  
  const document = await collection.findOne({
    _id: objectId,
    userId,
  });
  
  if (!document) {
    return null;
  }
  
  return documentToCustomFood(document);
}

/**
 * Update a custom food
 * @param foodId - The custom food's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @param updateData - The data to update
 * @returns The updated custom food or null if not found
 */
export async function updateCustomFood(
  foodId: string,
  userId: string,
  updateData: UpdateCustomFoodRequest
): Promise<CustomFood | null> {
  const database = await getDatabase();
  const collection = database.collection(CUSTOM_FOODS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(foodId);
  } catch {
    return null;
  }
  
  const now = new Date().toISOString();
  
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
  };
  
  if (updateData.name !== undefined) {
    updateFields.name = updateData.name;
  }
  if (updateData.defaultPortion !== undefined) {
    updateFields.defaultPortion = updateData.defaultPortion;
  }
  if (updateData.macros !== undefined) {
    updateFields.macros = updateData.macros;
  }
  if (updateData.micros !== undefined) {
    updateFields.micros = updateData.micros;
  }
  if (updateData.microbiomeScore !== undefined) {
    updateFields.microbiomeScore = updateData.microbiomeScore;
  }
  
  const result = await collection.findOneAndUpdate(
    { _id: objectId, userId },
    { $set: updateFields },
    { returnDocument: 'after' }
  );
  
  if (!result) {
    return null;
  }
  
  return documentToCustomFood(result);
}

/**
 * Delete a custom food
 * @param foodId - The custom food's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @returns True if deleted, false if not found
 */
export async function deleteCustomFood(
  foodId: string,
  userId: string
): Promise<boolean> {
  const database = await getDatabase();
  const collection = database.collection(CUSTOM_FOODS_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(foodId);
  } catch {
    return false;
  }
  
  const result = await collection.deleteOne({
    _id: objectId,
    userId,
  });
  
  return result.deletedCount === 1;
}

// ============================================
// User Functions
// ============================================

/**
 * Convert MongoDB document to User type
 */
function documentToUser(doc: WithId<Document>): User {
  return {
    _id: doc._id.toString(),
    firebaseUid: doc.firebaseUid,
    email: doc.email,
    displayName: doc.displayName,
    targets: doc.targets,
    preferences: doc.preferences,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Get default user targets
 */
function getDefaultTargets(): UserTargets {
  return {
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 65,
  };
}

/**
 * Get a user by Firebase UID
 * @param firebaseUid - The user's Firebase UID
 * @returns The user or null if not found
 */
export async function getUser(firebaseUid: string): Promise<User | null> {
  const database = await getDatabase();
  const collection = database.collection(USERS_COLLECTION);
  
  const document = await collection.findOne({ firebaseUid });
  
  if (!document) {
    return null;
  }
  
  return documentToUser(document);
}

/**
 * Create a new user
 * @param firebaseUid - The user's Firebase UID
 * @param email - The user's email
 * @param displayName - Optional display name
 * @returns The created user
 */
export async function createUser(
  firebaseUid: string,
  email: string,
  displayName?: string
): Promise<User> {
  const database = await getDatabase();
  const collection = database.collection(USERS_COLLECTION);
  
  const now = new Date().toISOString();
  
  const user: Omit<User, '_id'> = {
    firebaseUid,
    email,
    displayName,
    targets: getDefaultTargets(),
    preferences: {
      units: 'metric',
    },
    createdAt: now,
    updatedAt: now,
  };
  
  const result = await collection.insertOne(user);
  
  return {
    ...user,
    _id: result.insertedId.toString(),
  };
}

/**
 * Get or create a user (for first access)
 * @param firebaseUid - The user's Firebase UID
 * @param email - The user's email
 * @param displayName - Optional display name
 * @returns The existing or newly created user
 */
export async function getOrCreateUser(
  firebaseUid: string,
  email: string,
  displayName?: string
): Promise<User> {
  const existingUser = await getUser(firebaseUid);
  
  if (existingUser) {
    return existingUser;
  }
  
  return createUser(firebaseUid, email, displayName);
}

/**
 * Update a user's profile
 * @param firebaseUid - The user's Firebase UID
 * @param updateData - The data to update
 * @returns The updated user or null if not found
 */
export async function updateUser(
  firebaseUid: string,
  updateData: UpdateUserRequest
): Promise<User | null> {
  const database = await getDatabase();
  const collection = database.collection(USERS_COLLECTION);
  
  const now = new Date().toISOString();
  
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
  };
  
  if (updateData.displayName !== undefined) {
    updateFields.displayName = updateData.displayName;
  }
  if (updateData.preferences !== undefined) {
    // Merge preferences
    const existingUser = await getUser(firebaseUid);
    if (existingUser) {
      updateFields.preferences = {
        ...existingUser.preferences,
        ...updateData.preferences,
      };
    }
  }
  
  const result = await collection.findOneAndUpdate(
    { firebaseUid },
    { $set: updateFields },
    { returnDocument: 'after' }
  );
  
  if (!result) {
    return null;
  }
  
  return documentToUser(result);
}

// ============================================
// Analytics Functions
// ============================================

/**
 * Get daily summaries for analytics
 * @param userId - The user's Firebase UID
 * @param startDate - Start date (ISO string)
 * @param endDate - End date (ISO string)
 * @returns Array of daily summaries
 */
export async function getDailySummaries(
  userId: string,
  startDate: string,
  endDate: string
): Promise<DailySummary[]> {
  const database = await getDatabase();
  const collection = database.collection(MEALS_COLLECTION);
  
  // Aggregate meals by date
  const pipeline = [
    {
      $match: {
        userId,
        timestamp: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },
    {
      $addFields: {
        dateOnly: { $substr: ['$timestamp', 0, 10] },
      },
    },
    {
      $group: {
        _id: '$dateOnly',
        totalCalories: { $sum: '$totals.calories' },
        totalProtein: { $sum: '$totals.protein' },
        totalCarbs: { $sum: '$totals.carbs' },
        totalFat: { $sum: '$totals.fat' },
        mealCount: { $sum: 1 },
        microbiomeScores: { $push: '$overallMicrobiomeScore' },
      },
    },
    {
      $project: {
        _id: 0,
        date: '$_id',
        totalCalories: 1,
        totalProtein: 1,
        totalCarbs: 1,
        totalFat: 1,
        mealCount: 1,
        averageMicrobiomeScore: {
          $cond: {
            if: { $gt: [{ $size: { $filter: { input: '$microbiomeScores', as: 'score', cond: { $ne: ['$$score', null] } } } }, 0] },
            then: {
              $avg: {
                $filter: {
                  input: '$microbiomeScores',
                  as: 'score',
                  cond: { $ne: ['$$score', null] },
                },
              },
            },
            else: 0,
          },
        },
      },
    },
    {
      $sort: { date: 1 },
    },
  ];
  
  const results = await collection.aggregate(pipeline).toArray();
  
  return results as DailySummary[];
}

// ============================================
// Activity Functions
// ============================================

/**
 * Convert MongoDB document to Activity type
 */
function documentToActivity(doc: WithId<Document>): Activity {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    date: doc.date,
    type: doc.type,
    duration: doc.duration,
    intensity: doc.intensity,
    notes: doc.notes,
    createdAt: doc.createdAt,
  };
}

/**
 * Create a new activity
 * @param userId - The user's Firebase UID
 * @param activityData - The activity data
 * @returns The created activity
 */
export async function createActivity(
  userId: string,
  activityData: CreateActivityRequest
): Promise<Activity> {
  const database = await getDatabase();
  const collection = database.collection(ACTIVITIES_COLLECTION);
  
  const now = new Date().toISOString();
  
  const activity: Omit<Activity, '_id'> = {
    userId,
    date: activityData.date,
    type: activityData.type,
    duration: activityData.duration,
    intensity: activityData.intensity,
    notes: activityData.notes,
    createdAt: now,
  };
  
  const result = await collection.insertOne(activity);
  
  return {
    ...activity,
    _id: result.insertedId.toString(),
  };
}

/**
 * Get activities for a user within a date range
 * @param userId - The user's Firebase UID
 * @param startDate - Optional start date (ISO string)
 * @param endDate - Optional end date (ISO string)
 * @returns Array of activities sorted by date descending
 */
export async function getActivitiesByDateRange(
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<Activity[]> {
  const database = await getDatabase();
  const collection = database.collection(ACTIVITIES_COLLECTION);
  
  const query: Record<string, unknown> = { userId };
  
  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      (query.date as Record<string, string>).$gte = startDate;
    }
    if (endDate) {
      (query.date as Record<string, string>).$lte = endDate;
    }
  }
  
  const documents = await collection
    .find(query)
    .sort({ date: -1 })
    .toArray();
  
  return documents.map(documentToActivity);
}

/**
 * Delete an activity by ID
 * @param activityId - The activity's MongoDB ObjectId
 * @param userId - The user's Firebase UID (for isolation)
 * @returns True if deleted, false if not found
 */
export async function deleteActivity(
  activityId: string,
  userId: string
): Promise<boolean> {
  const database = await getDatabase();
  const collection = database.collection(ACTIVITIES_COLLECTION);
  
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(activityId);
  } catch {
    return false;
  }
  
  const result = await collection.deleteOne({
    _id: objectId,
    userId,
  });
  
  return result.deletedCount === 1;
}

/**
 * Update a user's nutrition targets
 * @param firebaseUid - The user's Firebase UID
 * @param targets - The new targets (partial update supported)
 * @returns The updated user or null if not found
 */
export async function updateUserTargets(
  firebaseUid: string,
  targets: Partial<UserTargets>
): Promise<User | null> {
  const database = await getDatabase();
  const collection = database.collection(USERS_COLLECTION);
  
  const now = new Date().toISOString();
  
  // Get existing user to merge targets
  const existingUser = await getUser(firebaseUid);
  if (!existingUser) {
    return null;
  }
  
  const newTargets: UserTargets = {
    ...existingUser.targets,
    ...targets,
  };
  
  const result = await collection.findOneAndUpdate(
    { firebaseUid },
    { $set: { targets: newTargets, updatedAt: now } },
    { returnDocument: 'after' }
  );
  
  if (!result) {
    return null;
  }
  
  return documentToUser(result);
}
