// One dish on the Mensa menu, as OpenMensa lists it (#28). The texts are the Studierendenwerk's
// own, in German.
export type Meal = {
  id: number;
  name: string;
  // "Pottkieker", "CampusKlassiker", "Pastabar", …
  category: string;
  // Only the student price: everyone in the app is a student. null when the menu has none.
  studentPrice: number | null;
  // Diet and allergen labels: "Vegan", "Sellerie und Sellerieerzeugnisse", …
  notes: string[];
};

// One day of the menu. `date` is the Mensa's own day, "2026-12-08".
export type MenuDay = {
  date: string;
  closed: boolean;
  meals: Meal[];
};
