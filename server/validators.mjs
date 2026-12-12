// Minimal, dependency-free request validation used by every API route.

export class ValidationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "ValidationError";
    this.details = details;
  }
}

export function asObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("The request body must be a JSON object.");
  }
  return value;
}

export function stringField(source, key, options = {}) {
  const { min = 0, max = 20_000, required = true, label = key } = options;
  const raw = source[key];
  if (raw === undefined || raw === null) {
    if (required) throw new ValidationError(`"${label}" is required.`, { field: key });
    return "";
  }
  if (typeof raw !== "string") {
    throw new ValidationError(`"${label}" must be text.`, { field: key });
  }
  const value = raw.trim();
  if (value.length < min) {
    throw new ValidationError(
      min === 1 ? `"${label}" cannot be empty.` : `"${label}" must be at least ${min} characters.`,
      { field: key, min },
    );
  }
  if (value.length > max) {
    throw new ValidationError(`"${label}" must be at most ${max} characters.`, { field: key, max });
  }
  return value;
}

export const companyBrainSchema = (body) => {
  const source = asObject(body);
  return {
    context: stringField(source, "context", { min: 20, max: 40_000, label: "Company information" }),
    question: stringField(source, "question", { min: 3, max: 2_000, label: "Question" }),
  };
};

export const researchSchema = (body) => {
  const source = asObject(body);
  return {
    question: stringField(source, "question", { min: 3, max: 2_000, label: "Research prompt" }),
    context: stringField(source, "context", { min: 0, max: 40_000, required: false, label: "Research context" }),
  };
};

export const emailSchema = (body) => {
  const source = asObject(body);
  return {
    purpose: stringField(source, "purpose", { min: 3, max: 500, label: "Purpose" }),
    recipient: stringField(source, "recipient", { min: 0, max: 300, required: false, label: "Recipient" }),
    instructions: stringField(source, "instructions", { min: 3, max: 8_000, label: "Instructions" }),
    context: stringField(source, "context", { min: 0, max: 20_000, required: false, label: "Company context" }),
  };
};

export const financialSchema = (body) => {
  const source = asObject(body);
  return { csv: stringField(source, "csv", { min: 8, max: 400_000, label: "CSV data" }) };
};

export const agentGateSchema = (body) => {
  const source = asObject(body);
  return {
    action: stringField(source, "action", { min: 5, max: 4_000, label: "Proposed action" }),
    policies: stringField(source, "policies", { min: 0, max: 20_000, required: false, label: "Policy document" }),
  };
};
