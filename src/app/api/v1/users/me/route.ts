import { requireUser, toMe } from "@/mock-api/auth";
import { handle } from "@/mock-api/http";

export const GET = handle((req) => Response.json(toMe(requireUser(req))));
