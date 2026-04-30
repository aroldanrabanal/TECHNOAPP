import type { NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { isAdminEmail } from "@/lib/admin/access";

export interface VerifiedAdmin {
  uid: string;
  email: string;
}

function getBearerToken(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim();
}

export async function verifyAdminRequest(
  request: NextRequest
): Promise<VerifiedAdmin | null> {
  const token = getBearerToken(request);

  if (!token) {
    return null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email ?? "";

    if (!isAdminEmail(email)) {
      return null;
    }

    return {
      uid: decoded.uid,
      email,
    };
  } catch {
    return null;
  }
}
