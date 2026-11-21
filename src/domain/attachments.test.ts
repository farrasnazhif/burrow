import { describe, expect, it } from "bun:test";
import { attachmentError, TOO_BIG, WRONG_TYPE } from "./attachments";

const MB = 1024 * 1024;

describe("attachmentError", () => {
  it("accepts images and PDFs up to 5 MB", () => {
    expect(attachmentError({ name: "page.JPG", type: "image/jpeg", size: 2 * MB })).toBeNull();
    expect(attachmentError({ name: "log.pdf", type: "application/pdf", size: 5 * MB })).toBeNull();
  });
  it("rejects other types with 400", () => {
    expect(attachmentError({ name: "notes.docx", type: "application/msword", size: 10 })).toEqual({ status: 400, message: WRONG_TYPE });
    expect(attachmentError({ name: "virus.exe", type: "image/png", size: 10 })).toEqual({ status: 400, message: WRONG_TYPE });
  });
  it("rejects files over 5 MB with 413", () => {
    expect(attachmentError({ name: "scan.pdf", type: "application/pdf", size: 11.8 * MB })).toEqual({ status: 413, message: TOO_BIG });
  });
});
