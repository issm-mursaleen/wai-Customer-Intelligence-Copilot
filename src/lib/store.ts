function genId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export interface Customer {
  id: string;
  uploadId: string;
  customerId: string;
  customerName: string;
  dateOfBirth: Date | null;
  productsHeld: string; // JSON string
  relationshipStart: Date | null;
  tenureMonths: number;
  balance: number;
  annualSpend: number;
  customerValue: number;
  lastActivityDate: Date | null;
  preferredChannel: string;
  transactionFreq: number;
  complaintCount: number;
  createdAt: Date;
}

export interface IntelligenceResult {
  id: string;
  customerId: string;
  valueScore: number;
  engagementScore: number;
  activityScore: number;
  purchaseProbability: number;
  churnRisk: number;
  segment: string;
  valueTier: string;
  upsellProduct: string | null;
  crossSellProduct: string | null;
  nextBestAction: string;
  estimatedOpportunity: number;
  upsellRationale: string | null;
  crossSellRationale: string | null;
  churnRationale: string;
  calculatedAt: Date;
}

export interface CustomerRecord extends Customer {
  intelligence: IntelligenceResult | null;
}

export interface DatasetUpload {
  id: string;
  filename: string;
  totalRows: number;
  validRows: number;
  warningCount: number;
  errorCount: number;
  status: string;
  uploadedAt: Date;
}

export interface OutreachMessage {
  id: string;
  conversationId: string;
  sender: string;
  content: string;
  sentAt: Date;
}

export interface ConversationRecord {
  id: string;
  customerId: string;
  offer: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  messages: OutreachMessage[];
}

// Module-level in-memory store (persists within a server process / serverless instance)
const uploads: DatasetUpload[] = [];
const customers: CustomerRecord[] = [];
const conversations: ConversationRecord[] = [];

// ── Uploads ───────────────────────────────────────────────────────────────────

export function addUpload(data: Omit<DatasetUpload, "id" | "uploadedAt">): DatasetUpload {
  const upload: DatasetUpload = { ...data, id: genId(), uploadedAt: new Date() };
  uploads.unshift(upload);
  return upload;
}

export function getUploads(): DatasetUpload[] {
  return uploads;
}

export function getUploadById(id: string): DatasetUpload | null {
  return uploads.find((u) => u.id === id) ?? null;
}

export function deleteUpload(id: string): void {
  const idx = uploads.findIndex((u) => u.id === id);
  if (idx !== -1) uploads.splice(idx, 1);
  for (let i = customers.length - 1; i >= 0; i--) {
    if (customers[i].uploadId === id) customers.splice(i, 1);
  }
}

// ── Customers ──────────────────────────────────────────────────────────────────

export function addCustomers(
  uploadId: string,
  rows: Omit<Customer, "id" | "uploadId" | "createdAt">[]
): CustomerRecord[] {
  const newCustomers: CustomerRecord[] = rows.map((row) => ({
    ...row,
    id: genId(),
    uploadId,
    createdAt: new Date(),
    intelligence: null,
  }));
  customers.push(...newCustomers);
  return newCustomers;
}

export function setCustomerIntelligence(
  customerId: string,
  intel: Omit<IntelligenceResult, "id" | "calculatedAt">
): void {
  const c = customers.find((c) => c.id === customerId);
  if (!c) return;
  c.intelligence = { ...intel, id: genId(), calculatedAt: new Date() };
}

export function getCustomers(): CustomerRecord[] {
  return customers;
}

export function getCustomerById(id: string): CustomerRecord | null {
  return customers.find((c) => c.id === id) ?? null;
}

// ── Conversations ─────────────────────────────────────────────────────────────

export function addConversation(data: {
  customerId: string;
  offer: string;
  status: string;
  messages: Array<{ sender: string; content: string; sentAt: Date }>;
}): ConversationRecord {
  const convId = genId();
  const now = new Date();
  const conv: ConversationRecord = {
    id: convId,
    customerId: data.customerId,
    offer: data.offer,
    status: data.status,
    createdAt: now,
    updatedAt: now,
    messages: data.messages.map((m) => ({ ...m, id: genId(), conversationId: convId })),
  };
  conversations.unshift(conv);
  return conv;
}

export function getConversations(): ConversationRecord[] {
  return conversations;
}

export function getConversationByCustomer(customerId: string): ConversationRecord | null {
  return (
    conversations.find(
      (c) => c.customerId === customerId && (c.status === "sent" || c.status === "replied")
    ) ?? null
  );
}

export function deleteConversation(id: string): void {
  const idx = conversations.findIndex((c) => c.id === id);
  if (idx !== -1) conversations.splice(idx, 1);
}
