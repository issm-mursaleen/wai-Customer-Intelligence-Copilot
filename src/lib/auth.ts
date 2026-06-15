import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET ?? "wai-copilot-poc-secret"
);
const COOKIE = "wai_session";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

const DEMO_USER: SessionUser = { id: "demo-user", email: "demo@issm.ai", name: "Demo User" };

export async function signIn(email: string, password: string): Promise<SessionUser | null> {
  if (email === "demo@issm.ai" && password === "123") return DEMO_USER;
  return null;
}

export async function createSession(user: SessionUser): Promise<string> {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function getServerSession(): Promise<{ user: SessionUser } | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, SECRET);
    return { user: payload.user as SessionUser };
  } catch {
    return null;
  }
}

export { COOKIE };
