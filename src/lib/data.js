import { getDatabase } from "./mongodb.js";

/**
 * Get profile data from MongoDB
 */
export async function getProfile() {
  try {
    const db = await getDatabase();
    const profile = await db.collection("profiles").findOne({});

    if (!profile) return null;

    return {
      ...profile,
      _id: profile._id.toString(),
    };
  } catch (error) {
    console.warn("Failed to fetch profile from MongoDB:", error.message);
    return null;
  }
}
