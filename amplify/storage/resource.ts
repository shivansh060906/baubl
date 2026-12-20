import { defineStorage } from "@aws-amplify/backend";

/** Vendor portfolio photos. Public read, vendors write to their own folder. */
export const storage = defineStorage({
  name: "baublPortfolio",
  access: (allow) => ({
    "portfolio/*": [
      allow.guest.to(["read"]),
      allow.authenticated.to(["read"]),
      allow.groups(["VENDOR"]).to(["read", "write", "delete"]),
      allow.groups(["CUSTOMER"]).to(["read"]),
    ],
  }),
});
