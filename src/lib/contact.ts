/**
 * The contact address is deliberately not stored in the repo. Locally it comes from `.env`,
 * in CI from the CONTACT_EMAIL secret. Undefined when neither is set.
 */
export const contactEmail: string | undefined =
  import.meta.env.CONTACT_EMAIL || process.env.CONTACT_EMAIL || undefined;
