import { describe, expect, it } from "bun:test";
import { safeNext } from "./hooks";
import { loginSchema, registerSchema } from "./schemas";

const valid = { name: "Rafi", username: "rafi_2", email: "rafi@student.ac.id", password: "12345678", confirm: "12345678", agree: true };
const firstError = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0].message;

describe("register form", () => {
  it("accepts a valid account", () => expect(registerSchema.safeParse(valid).success).toBe(true));
  it("only requires 8 characters for the password", () => {
    expect(firstError(registerSchema.safeParse({ ...valid, password: "1234567", confirm: "1234567" }))).toBe("Use at least 8 characters.");
  });
  it("checks the username pattern", () => {
    expect(firstError(registerSchema.safeParse({ ...valid, username: "Rafi!" }))).toBe("3–20 lowercase letters, numbers or _");
  });
  it("needs matching passwords and accepted terms", () => {
    expect(firstError(registerSchema.safeParse({ ...valid, confirm: "nope" }))).toBe("Passwords don't match yet.");
    expect(firstError(registerSchema.safeParse({ ...valid, agree: false }))).toBe("Please accept the terms to continue.");
  });
});

describe("login form", () => {
  it("explains an empty or malformed email", () => {
    expect(firstError(loginSchema.safeParse({ email: "", password: "x", remember: true }))).toBe("Enter your email.");
    expect(firstError(loginSchema.safeParse({ email: "rafi@", password: "x", remember: true }))).toBe("That email looks off. Check for a typo.");
  });
});

describe("safeNext", () => {
  it("only allows same-site paths", () => {
    expect(safeNext("/habits?page=2")).toBe("/habits?page=2");
    expect(safeNext("//evil.com")).toBe("/today");
    expect(safeNext("https://evil.com")).toBe("/today");
    expect(safeNext(null)).toBe("/today");
  });
});
