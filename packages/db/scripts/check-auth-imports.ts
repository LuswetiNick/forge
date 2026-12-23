import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth, type BetterAuthOptions } from "better-auth";

type Expect<Compatible extends true> = Compatible;
export type AdapterFits = Expect<
  ReturnType<typeof drizzleAdapter> extends NonNullable<BetterAuthOptions["database"]>
    ? true : false
>;
export type PasskeyFits = Expect<
  ReturnType<typeof passkey> extends NonNullable<BetterAuthOptions["plugins"]>[number]
    ? true : false
>;

if ([betterAuth, passkey, drizzleAdapter].some((entry) => typeof entry !== "function")) {
  throw new Error("Expected three callable Better Auth exports.");
}

console.log("Better Auth, passkey and Drizzle adapter imports resolved.");
