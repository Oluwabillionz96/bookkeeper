import { z } from "zod";

const emailSchema = z.email();

export const NAME_MAX_LENGTH = 100;

export function getNameIssue(value: string): string | null {
  const name = value.trim();

  if (!name) {
    return "Name is required";
  }

  if (name.length > NAME_MAX_LENGTH) {
    return `Name must be at most ${NAME_MAX_LENGTH} characters`;
  }

  return null;
}

export function getBusinessNameIssue(value: string): string | null {
  const name = value.trim();

  if (!name) {
    return "Business name is required";
  }

  if (name.length > NAME_MAX_LENGTH) {
    return `Business name must be at most ${NAME_MAX_LENGTH} characters`;
  }

  return null;
}

export function getEmailIssue(value: string): string | null {
  const email = value.trim();

  if (!email) {
    return "Email is required";
  }

  if (!emailSchema.safeParse(email).success) {
    return "Enter a valid email address";
  }

  return null;
}
