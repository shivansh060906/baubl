import { generateClient } from "aws-amplify/data";
import { fetchAuthSession } from "aws-amplify/auth";
import type { Schema } from "../../../amplify/data/resource";
import { configureAws } from "../aws-config";
import { checkContact, publicName } from "../contact";
import { addressError } from "../validation";
import { orderNotices, parseEvents } from "../notifications";
import { uid } from "../ids";
import type { Design, Order, Vendor, Placement, PortfolioItem } from "../types";
import type { Repo } from "./index";

type Result<T> = { data?: T | null; errors?: readonly { message: string }[] };
function checked<T>(result: Result<T>): T | null {
  if (result.errors?.length) throw new Error(result.errors.map(e => e.message).join("; "));
  return result.data ?? null;
}
function required<T>(result: Result<T>): T {
  const value = checked(result);
  if (value === null) throw new Error("AWS returned no record.");
  return value;
}
function jsonArray<T>(value: unknown): T[] {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(parsed)) throw new Error("Invalid stored data.");
  return parsed as T[];
}
let dataClient: ReturnType<typeof generateClient<Schema>> | undefined;
async function client() {
  await configureAws();
  return dataClient ??= generateClient<Schema>();
}
async function identity() {
  await configureAws();
  const session = await fetchAuthSession();
  return session.tokens?.idToken?.payload.sub ?? null;
}
async function publicMode() {
  return (await identity()) ? "userPool" as const : "identityPool" as const;
}
async function requireOwner(owner: string) {
  if (await identity() !== owner) throw new Error("Sign in as the owner to continue.");
}
async function allPages<T>(load: (nextToken: string | null) => Promise<Result<T[]> & { nextToken?: string | null }>): Promise<T[]> {
  const rows: T[] = [];
  let token: string | null = null;
  do {
    const page = await load(token);
    rows.push(...(checked(page) ?? []));
    token = page.nextToken ?? null;
  } while (token);
  return rows;
}
type CloudDesign = Schema["Design"]["type"] | Schema["Draft"]["type"];
function designRecord(row: CloudDesign, status: Design["status"]): Design {
  return { id: row.id, ownerId: row.owner ?? "", ownerName: row.ownerName, name: row.name,
    status, placements: jsonArray<Placement>(row.placements), createdAt: row.createdAt, updatedAt: row.updatedAt };
}
/** AWSJSON can arrive as a string, a double-encoded string, or an already-parsed value. Never let a bad portfolio hide a vendor. */
function portfolioItems(value: unknown): PortfolioItem[] {
  let parsed: unknown = value;
  for (let i = 0; i < 3 && typeof parsed === "string"; i++) {
    try { parsed = JSON.parse(parsed); } catch { break; }
  }
  if (Array.isArray(parsed)) return parsed as PortfolioItem[];
  if (parsed != null && parsed !== "") console.warn("Unexpected vendor portfolio value, treating as empty:", value);
  return [];
}
function vendorRecord(row: Schema["Vendor"]["type"]): Vendor {
  return { id: row.id, ownerId: row.owner ?? "", name: row.name, tagline: row.tagline ?? "", city: row.city ?? "",
    email: row.email ?? "", phone: row.phone ?? "", makingCharge: row.makingCharge,
    turnaroundDays: row.turnaroundDays, portfolio: portfolioItems(row.portfolio) };
}
function orderRecord(row: Schema["Order"]["type"]): Order {
  if (!row.status) throw new Error("Order has no status.");
  return { id: row.id, designId: row.designId, designName: row.designName,
    customerId: row.customerOwner, customerName: row.customerName, vendorId: row.vendorId, vendorName: row.vendorName,
    status: row.status, decorTotal: row.decorTotal, makingCharge: row.makingCharge, quote: row.quote ?? undefined,
    customerNote: row.customerNote ?? undefined, vendorNote: row.vendorNote ?? undefined,
    deliveryAddress: row.deliveryAddress ?? undefined, paidAt: row.paidAt ?? undefined,
    createdAt: row.createdAt, updatedAt: row.updatedAt };
}
const newest = <T extends { updatedAt: string }>(a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt);
const userPool = { authMode: "userPool" as const };

export const amplifyRepo: Repo = {
  async getContact(userId) {
    await requireOwner(userId);
    const c = await client();
    const row = checked(await c.models.CustomerContact.get({ ownerId: userId }, userPool));
    return row ? { email: row.email, phone: row.phone, address: row.address ?? "" } : null;
  },
  async saveContact(userId, input) {
    const details = checkContact(input);
    const existing = await this.getContact(userId);
    const c = await client();
    const fields = { ownerId: userId, ...details, address: details.address || null };
    const model = c.models.CustomerContact;
    if (existing) required(await model.update(fields, userPool));
    else required(await model.create(fields, userPool));
    return details;
  },

  async listDesigns(ownerId) {
    await requireOwner(ownerId);
    const c = await client();
    const filter = { owner: { eq: ownerId } };
    const [finals, drafts] = await Promise.all([
      allPages<Schema["Design"]["type"]>(nextToken => c.models.Design.list({ filter, nextToken, ...userPool })),
      allPages<Schema["Draft"]["type"]>(nextToken => c.models.Draft.list({ filter, nextToken, ...userPool })),
    ]);
    const finalIds = new Set(finals.map(d => d.id));
    return [...finals.map(d => designRecord(d, "FINALISED")), ...drafts.filter(d => !finalIds.has(d.id)).map(d => designRecord(d, "DRAFT"))].sort(newest);
  },
  async getDesign(id) {
    const c = await client();
    const final = checked(await c.models.Design.get({ id }, { authMode: await publicMode() }));
    if (final) return designRecord(final, "FINALISED");
    if (!await identity()) return null;
    // Failed owner lookups can legitimately be unauthorised.
    const result = await c.models.Draft.get({ id }, userPool);
    if (result.errors?.length && result.errors.every(e => /unauthoriz|not authorized/i.test(e.message))) return null;
    const draft = checked(result);
    return draft ? designRecord(draft, "DRAFT") : null;
  },
  async saveDesign(input) {
    await requireOwner(input.ownerId);
    const c = await client();
    const id = input.id ?? uid();
    const existing = input.id ? await this.getDesign(id) : null;
    if (existing?.ownerId && existing.ownerId !== input.ownerId) throw new Error("This design belongs to another user.");
    if (existing?.status === "FINALISED") throw new Error("Finalised designs can't be edited.");
    const name = input.name.trim();
    if (!name || name.length > 100 || !input.placements.length || input.placements.length > 1000) throw new Error("Invalid tree name or decoration count.");
    const fields = { id, name, ownerName: publicName(input.ownerName), placements: JSON.stringify(input.placements) };
    if (input.status === "DRAFT") {
      const row = existing ? required(await c.models.Draft.update(fields, userPool)) : required(await c.models.Draft.create(fields, userPool));
      return designRecord(row, "DRAFT");
    }
    const row = required(await c.models.Design.create(fields, userPool));
    if (existing?.status === "DRAFT") {
      // Publication succeeds before cleanup; listDesigns suppresses any duplicate draft.
      await c.models.Draft.delete({ id }, userPool).catch(() => undefined);
    }
    return designRecord(row, "FINALISED");
  },
  async renameDesign(id, name) {
    const c = await client();
    const existing = await this.getDesign(id);
    if (!existing) throw new Error("Design not found.");
    await requireOwner(existing.ownerId);
    if (existing.status === "DRAFT") return designRecord(required(await c.models.Draft.update({ id, name }, userPool)), "DRAFT");
    return designRecord(required(await c.mutations.renameFinalDesign({ id, name }, userPool)), "FINALISED");
  },
  async deleteDesign(id) {
    const c = await client();
    const existing = await this.getDesign(id);
    if (!existing || existing.status !== "DRAFT") throw new Error("Only drafts can be deleted.");
    await requireOwner(existing.ownerId);
    checked(await c.models.Draft.delete({ id }, userPool));
  },
  async listVendors() {
    const c = await client(); const authMode = await publicMode();
    return (await allPages<Schema["Vendor"]["type"]>(nextToken => c.models.Vendor.list({ nextToken, authMode }))).map(vendorRecord);
  },
  async getVendor(id) {
    const c = await client();
    const row = checked(await c.models.Vendor.get({ id }, { authMode: await publicMode() }));
    return row ? vendorRecord(row) : null;
  },
  async getVendorByOwner(ownerId) { return this.getVendor(ownerId); },
  async saveVendor(vendor) {
    await requireOwner(vendor.ownerId);
    const c = await client();
    if (!vendor.id) {
      // Deterministic vendor ID makes concurrent profile initialization recoverable.
      const existing = await this.getVendor(vendor.ownerId);
      if (existing) return existing;
      const created = await c.mutations.createVendorProfile({ name: vendor.name, email: vendor.email }, userPool);
      if (created.errors?.length) {
        const concurrent = await this.getVendor(vendor.ownerId);
        if (concurrent) return concurrent;
      }
      return vendorRecord(required(created));
    }
    if (vendor.id !== vendor.ownerId) throw new Error("Invalid vendor identity.");
    if (!Number.isSafeInteger(vendor.makingCharge) || vendor.makingCharge < 0 || !Number.isSafeInteger(vendor.turnaroundDays) || vendor.turnaroundDays < 1) throw new Error("Invalid vendor charges or turnaround.");
    const { ownerId: _owner, portfolio, ...fields } = vendor;
    return vendorRecord(required(await c.models.Vendor.update({ ...fields, id: vendor.id, portfolio: JSON.stringify(portfolio) }, userPool)));
  },
  async listNotifications(user) {
    await requireOwner(user.id);
    const c = await client();
    const filter = user.role === "CUSTOMER" ? { customerOwner: { eq: user.id } } : { vendorOwner: { eq: user.id } };
    // Never fetch addresses or order notes for the bell.
    const rows = await allPages<Pick<Schema["Order"]["type"], "id" | "designName" | "vendorName" | "customerName" | "status" | "updatedAt" | "quote" | "history">>(
        nextToken => c.models.Order.list({
          filter, nextToken, ...userPool,
          selectionSet: ["id", "designName", "vendorName", "customerName", "status", "updatedAt", "quote", "history"],
        })
    );
    return orderNotices(rows.flatMap(row => row.status ? [{
      ...row, status: row.status, quote: row.quote ?? undefined, history: parseEvents(row.history),
    }] : []), user.role);
  },
  async listOrdersForCustomer(customerId) {
    await requireOwner(customerId);
    const c = await client();
    return (await allPages<Schema["Order"]["type"]>(nextToken => c.models.Order.list({ filter: { customerOwner: { eq: customerId } }, nextToken, ...userPool }))).map(orderRecord).sort(newest);
  },
  async listOrdersForVendor(vendorId) {
    await requireOwner(vendorId);
    const c = await client();
    return (await allPages<Schema["Order"]["type"]>(nextToken => c.models.Order.list({ filter: { vendorId: { eq: vendorId } }, nextToken, ...userPool }))).map(orderRecord).sort(newest);
  },
  async getOrder(id) {
    if (!await identity()) return null;
    const c = await client();
    const result = await c.models.Order.get({ id }, userPool);
    if (result.errors?.length && result.errors.every(e => /unauthoriz|not authorized/i.test(e.message))) return null;
    const row = checked(result);
    return row ? orderRecord(row) : null;
  },
  async createOrder(input) {
    await requireOwner(input.customerId);
    const problem = addressError(input.deliveryAddress);
    if (problem) throw new Error(problem);
    const c = await client();
    const row = required(await c.mutations.requestOrder({ designId: input.designId, vendorId: input.vendorId, customerNote: input.customerNote, deliveryAddress: input.deliveryAddress }, userPool));
    return orderRecord(row);
  },
  async updateOrder(id, patch) {
    if (!patch.status || !patch.updatedAt) throw new Error("Refresh the order before updating it.");
    const c = await client();
    return orderRecord(required(await c.mutations.advanceOrder({ id, status: patch.status, expectedUpdatedAt: patch.updatedAt, quote: patch.quote, vendorNote: patch.vendorNote }, userPool)));
  },
};