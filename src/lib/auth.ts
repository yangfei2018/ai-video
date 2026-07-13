import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyCode } from "./verification";
import { createDevUser, findDevUser } from "./dev-store";
import bcrypt from "bcryptjs";

const isDev = process.env.NODE_ENV === "development";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      id: "phone-code",
      name: "手机号验证码",
      credentials: { phone: { label: "手机号", type: "text" }, code: { label: "验证码", type: "text" } },
      async authorize(credentials) {
        if (!credentials.phone || !credentials.code) return null;
        const valid = await verifyCode(credentials.phone as string, undefined, credentials.code as string);
        if (!valid) return null;

        if (isDev) {
          let user = findDevUser(credentials.phone as string);
          if (!user) user = createDevUser({ phone: credentials.phone as string, name: "用户" + (credentials.phone as string).slice(-4) });
          return { id: user.id, name: user.name, phone: user.phone };
        }

        const { prisma } = await import("./prisma");
        let user = await prisma.user.findUnique({ where: { phone: credentials.phone as string } });
        if (!user) {
          user = await prisma.user.create({ data: { phone: credentials.phone as string, name: `用户${(credentials.phone as string).slice(-4)}` } });
          await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
        }
        return { id: user.id, name: user.name, phone: user.phone };
      },
    }),
    Credentials({
      id: "email-code",
      name: "邮箱验证码",
      credentials: { email: { label: "邮箱", type: "text" }, code: { label: "验证码", type: "text" } },
      async authorize(credentials) {
        if (!credentials.email || !credentials.code) return null;
        const valid = await verifyCode(undefined, credentials.email as string, credentials.code as string);
        if (!valid) return null;

        if (isDev) {
          let user = findDevUser(undefined, credentials.email as string);
          if (!user) user = createDevUser({ email: credentials.email as string, name: (credentials.email as string).split("@")[0] });
          return { id: user.id, name: user.name, email: user.email };
        }

        const { prisma } = await import("./prisma");
        let user = await prisma.user.findUnique({ where: { email: credentials.email as string } });
        if (!user) {
          user = await prisma.user.create({ data: { email: credentials.email as string, name: (credentials.email as string).split("@")[0] } });
          await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
        }
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
    Credentials({
      id: "password",
      name: "密码登录",
      credentials: { account: { label: "手机号/邮箱", type: "text" }, password: { label: "密码", type: "password" } },
      async authorize(credentials) {
        if (!credentials.account || !credentials.password) return null;
        const isPhone = /^1[3-9]\d{9}$/.test(credentials.account as string);

        if (isDev) {
          const user = findDevUser(isPhone ? credentials.account as string : null, isPhone ? null : credentials.account as string);
          if (!user || !user.password) return null;
          const valid = await bcrypt.compare(credentials.password as string, user.password);
          if (!valid) return null;
          return { id: user.id, name: user.name, email: user.email, phone: user.phone };
        }

        const { prisma } = await import("./prisma");
        const user = await prisma.user.findFirst({
          where: isPhone ? { phone: credentials.account as string } : { email: credentials.account as string },
        });
        if (!user || !user.password) return null;
        const valid = await bcrypt.compare(credentials.password as string, user.password);
        if (!valid) return null;
        return { id: user.id, name: user.name, email: user.email, phone: user.phone };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        if (isDev) {
          (session.user as any).credits = 20;
        } else {
          try {
            const { prisma } = await import("./prisma");
            const uc = await prisma.userCredits.findUnique({ where: { userId: token.id as string } });
            (session.user as any).credits = uc?.balance ?? 0;
          } catch { (session.user as any).credits = 0; }
        }
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
});
