// THE BRANCHES on the laptop, with sample numbers. says: the line under the picture. guests: [stars, what they said].
// It shows what an owner learns, never how the dashboard looks: competitors read this page too.
export const BRANCHES = [
  { name: "All branches", says: "Hamra and Verdun are doing well. Jounieh needs you.", guests: [] },
  {
    name: "Hamra",
    average: 4.7,
    says: "A great week in Hamra.",
    guests: [
      [5, "Best latte in town"],
      [5, "So friendly"],
    ],
  },
  {
    name: "Verdun",
    average: 4.5,
    says: "All good in Verdun.",
    guests: [
      [5, "Quick and kind"],
      [4, "Great cake"],
    ],
  },
  {
    name: "Jounieh",
    average: 3.8,
    says: "Guests in Jounieh waited too long.",
    guests: [
      [2, "Slow service"],
      [2, "Wrong order"],
    ],
  },
];

export const isLow = (average) => average < 4;
