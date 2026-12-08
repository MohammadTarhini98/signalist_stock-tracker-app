import "server-only";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db/mongodb";

/**
 * Read-only access to Better Auth's `user` collection for background jobs
 * (no request session there). Better Auth's MongoDB adapter stores ids as ObjectIds;
 * the rest of the app passes them around as strings.
 */

type UserDocument = {
    _id: ObjectId;
    name: string;
    email: string;
    investmentGoals?: string;
    riskTolerance?: string;
    preferredIndustry?: string;
};

export type EmailRecipient = {
    id: string;
    name: string;
    email: string;
    investmentGoals: string | null;
    riskTolerance: string | null;
    preferredIndustry: string | null;
};

const collection = () => db.collection<UserDocument>("user");

const toRecipient = (user: UserDocument): EmailRecipient => ({
    id: user._id.toHexString(),
    name: user.name,
    email: user.email,
    investmentGoals: user.investmentGoals ?? null,
    riskTolerance: user.riskTolerance ?? null,
    preferredIndustry: user.preferredIndustry ?? null,
});

const PROJECTION = { name: 1, email: 1, investmentGoals: 1, riskTolerance: 1, preferredIndustry: 1 } as const;

export async function getEmailRecipient(userId: string): Promise<EmailRecipient | null> {
    if (!ObjectId.isValid(userId)) return null;
    const user = await collection().findOne({ _id: new ObjectId(userId) }, { projection: PROJECTION });
    return user ? toRecipient(user) : null;
}

export async function getEmailRecipients(userIds: string[]): Promise<Map<string, EmailRecipient>> {
    const ids = userIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
    if (ids.length === 0) return new Map();
    const users = await collection().find({ _id: { $in: ids } }, { projection: PROJECTION }).toArray();
    return new Map(users.map((user) => [user._id.toHexString(), toRecipient(user)]));
}

/** Pages through user ids in a stable order (keyset pagination on _id). */
export async function listUserIds(afterId: string | null, limit: number): Promise<string[]> {
    const filter = afterId && ObjectId.isValid(afterId) ? { _id: { $gt: new ObjectId(afterId) } } : {};
    const users = await collection().find(filter, { projection: { _id: 1 } }).sort({ _id: 1 }).limit(limit).toArray();
    return users.map((user) => user._id.toHexString());
}
