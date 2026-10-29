import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";

export function getClientKey(request) {
  // Only trust forwarding headers when the deployment proxy overwrites them.
  const trustedHeader = process.env.VERCEL ? "x-vercel-forwarded-for" : process.env.TRUSTED_IP_HEADER;
  const value = trustedHeader ? request.headers.get(trustedHeader)?.split(",")[0].trim() : "";
  const address = value && isIP(value) ? value : "unknown";
  return createHash("sha256").update(address).digest("hex");
}

export async function acquireCooldown(db, key, seconds, now = new Date()) {
  const token = randomUUID();
  try {
    const result = await db.collection("interaction_limits").findOneAndUpdate(
      { _id: key, expiresAt: { $lte: now } },
      { $set: { expiresAt: new Date(now.getTime() + seconds * 1000), token } },
      { upsert: true, returnDocument: "after" },
    );
    return result?.token === token;
  } catch (error) {
    // A live lock, or a concurrent winner, already owns this unique _id.
    if (error.code === 11000) return false;
    throw error;
  }
}
