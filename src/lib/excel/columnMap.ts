// Maps detected column headers → canonical field names
export const ALIASES: Record<string, string> = {
  // customer_id
  customer_id: "customer_id",
  customerid: "customer_id",
  "client id": "customer_id",
  clientid: "customer_id",
  "account id": "customer_id",
  accountid: "customer_id",
  id: "customer_id",
  // customer_name
  customer_name: "customer_name",
  customername: "customer_name",
  "client name": "customer_name",
  clientname: "customer_name",
  name: "customer_name",
  "full name": "customer_name",
  fullname: "customer_name",
  // date_of_birth
  date_of_birth: "date_of_birth",
  dateofbirth: "date_of_birth",
  dob: "date_of_birth",
  birthdate: "date_of_birth",
  // products_held
  products_held: "products_held",
  products: "products_held",
  "product holdings": "products_held",
  productholdings: "products_held",
  "products held": "products_held",
  // relationship_start_date
  relationship_start_date: "relationship_start_date",
  "relationship start": "relationship_start_date",
  "start date": "relationship_start_date",
  startdate: "relationship_start_date",
  "member since": "relationship_start_date",
  // relationship_tenure (months)
  relationship_tenure: "relationship_tenure",
  tenure: "relationship_tenure",
  "tenure months": "relationship_tenure",
  tenuremonths: "relationship_tenure",
  // balance
  balance: "balance",
  "account balance": "balance",
  accountbalance: "balance",
  "total balance": "balance",
  totalbalance: "balance",
  // annual_spend
  annual_spend: "annual_spend",
  annualspend: "annual_spend",
  "annual spend": "annual_spend",
  spend: "annual_spend",
  // customer_value
  customer_value: "customer_value",
  customervalue: "customer_value",
  "customer value": "customer_value",
  value: "customer_value",
  clv: "customer_value",
  ltv: "customer_value",
  // last_activity_date
  last_activity_date: "last_activity_date",
  lastactivitydate: "last_activity_date",
  "last active": "last_activity_date",
  lastactive: "last_activity_date",
  "last transaction": "last_activity_date",
  lasttransaction: "last_activity_date",
  "last activity": "last_activity_date",
  // preferred_channel
  preferred_channel: "preferred_channel",
  preferredchannel: "preferred_channel",
  "preferred communication": "preferred_channel",
  channel: "preferred_channel",
  "contact preference": "preferred_channel",
  // transaction_frequency
  transaction_frequency: "transaction_frequency",
  transactionfrequency: "transaction_frequency",
  "transaction frequency": "transaction_frequency",
  "tx frequency": "transaction_frequency",
  frequency: "transaction_frequency",
  // complaint_count
  complaint_count: "complaint_count",
  complaintcount: "complaint_count",
  "complaint count": "complaint_count",
  complaints: "complaint_count",
};

export const REQUIRED_FIELDS = ["customer_id", "customer_name"];
export const OPTIONAL_FIELDS = [
  "date_of_birth",
  "products_held",
  "relationship_start_date",
  "relationship_tenure",
  "balance",
  "annual_spend",
  "customer_value",
  "last_activity_date",
  "preferred_channel",
  "transaction_frequency",
  "complaint_count",
];

export function detectColumns(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const h of headers) {
    const normalized = h.toLowerCase().trim().replace(/\s+/g, " ");
    const canonical = ALIASES[normalized] ?? ALIASES[normalized.replace(/\s/g, "_")];
    if (canonical) mapping[h] = canonical;
  }
  return mapping;
}
