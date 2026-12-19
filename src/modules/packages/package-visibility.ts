// The rule for which packages the public may see: published and not deleted.
// (A package in an inactive category is hidden too. The packages list and details also check that.)
// One shared rule, so the category counts, the list and the details page can never disagree.
export const publicPackageFilter = { status: "published", deletedAt: null } as const;
