// One public package, as the assistant knows it
export type CatalogPackage = {
  id: string;
  name: string;
  shortDescription: string;
  coverImage: string | null;
  pricePerPerson: number;
  minGuests: number;
  categoryName: string;
  businessName: string;
  menu: string[];
};

const maxCards = 3;

// Turns the ids the model picked into cards. Everything on a card comes from the database,
// so the model cannot invent a package or a price. The total is worked out here, never by the model.
export const buildCards = (catalog: CatalogPackage[], packageIds: string[], guests: number) => {
  const byId = new Map(catalog.map((item) => [item.id, item]));

  return [...new Set(packageIds)]
    .flatMap((id) => byId.get(id) ?? []) // an id we did not send is dropped
    .slice(0, maxCards)
    .map(({ id, name, coverImage, pricePerPerson, minGuests, categoryName, businessName }) => {
      const enoughGuests = guests >= minGuests;

      return {
        id,
        name,
        coverImage,
        pricePerPerson,
        minGuests,
        categoryName,
        businessName,
        guests: enoughGuests ? guests : null,
        estimatedTotal: enoughGuests ? pricePerPerson * guests : null,
      };
    });
};
