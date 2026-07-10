import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    coupleId?: string;
  }
  interface Session {
    user: {
      id: string;
      coupleId: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    coupleId?: string;
  }
}
