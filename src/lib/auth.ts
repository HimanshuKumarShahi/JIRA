import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { prisma } from "@/lib/prisma";
import { sendVerificationKeyEmail } from "@/lib/mailer";

const socialProviders: NonNullable<
  Parameters<typeof betterAuth>[0]["socialProviders"]
> = {};

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  };
}

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  socialProviders.github = {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    scope: ["read:user", "user:email"],
  };
}

export const authProviders = {
  google: Boolean(socialProviders.google),
  github: Boolean(socialProviders.github),
};

const VALID_DESIGNATIONS = new Set([
  "SOFTWARE_DEVELOPER",
  "WEB_DEVELOPER",
  "UI_UX_DESIGNER",
  "QA_ENGINEER",
  "DEVOPS_ENGINEER",
  "PRODUCT_MANAGER",
]);

const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
const trustedOrigins = new Set<string>([baseUrl]);
if (baseUrl.includes("localhost")) {
  trustedOrigins.add(baseUrl.replace("localhost", "127.0.0.1"));
}
if (process.env.VERCEL_URL) {
  trustedOrigins.add(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  trustedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  baseURL: baseUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: Array.from(trustedOrigins),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
  },
  socialProviders,
  user: {
    additionalFields: {
      designation: {
        type: "string",
        required: false,
        defaultValue: "SOFTWARE_DEVELOPER",
        input: true,
      },
      systemRole: {
        type: "string",
        required: false,
        defaultValue: "USER",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const rawDesignation =
            typeof user.designation === "string"
              ? user.designation
              : "SOFTWARE_DEVELOPER";
          return {
            data: {
              ...user,
              name: user.name?.trim() || user.email.split("@")[0] || "User",
              designation: VALID_DESIGNATIONS.has(rawDesignation)
                ? rawDesignation
                : "SOFTWARE_DEVELOPER",
              systemRole: "USER",
            },
          };
        },
      },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        await sendVerificationKeyEmail({
          to: email,
          otp,
          type,
          expiresMinutes: 10,
        });
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
