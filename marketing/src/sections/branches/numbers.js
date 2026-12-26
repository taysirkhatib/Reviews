// SAMPLE NUMBERS: one week on the laptop. The first row is the three branches together: change one, change it too.
// low: how many low ratings. reasons: what guests said was wrong, the most first. latest: [guest, reason, contacted already?]
export const WEEK = [
  {
    name: "All branches",
    reviews: 287,
    moreReviews: "+21",
    average: 4.5,
    change: 0.1,
    low: 12,
    lowChange: "3 fewer",
    contacted: 11,
    days: [32, 35, 38, 36, 55, 52, 39],
    reasons: { Speed: 6, Coffee: 4, Staff: 2 },
    latest: [
      ["Rana Haddad", "Coffee not hot enough", true],
      ["Jad Fares", "Slow service", true],
      ["Tarek Aoun", "Wrong order", false],
    ],
  },
  {
    name: "Hamra",
    reviews: 142,
    moreReviews: "+9",
    average: 4.7,
    change: 0.2,
    low: 4,
    lowChange: "2 fewer",
    contacted: 4,
    days: [16, 17, 19, 18, 27, 26, 19],
    reasons: { Coffee: 2, Speed: 1, Staff: 1 },
    latest: [
      ["Rana Haddad", "Coffee not hot enough", true],
      ["Lina Saab", "Too much sugar", true],
      ["Maya Khoury", "Slow service", true],
    ],
  },
  {
    name: "Verdun",
    reviews: 88,
    moreReviews: "+8",
    average: 4.5,
    change: 0.1,
    low: 2,
    lowChange: "2 fewer",
    contacted: 2,
    days: [10, 11, 12, 11, 16, 16, 12],
    reasons: { Speed: 1, Staff: 1, Coffee: 0 },
    latest: [
      ["Jad Fares", "Slow service", true],
      ["Karim Nassar", "Nobody said hello", true],
    ],
  },
  {
    name: "Jounieh",
    reviews: 57,
    moreReviews: "+4",
    average: 3.8,
    change: -0.2,
    low: 6,
    lowChange: "1 more",
    contacted: 5,
    days: [6, 7, 7, 7, 12, 10, 8],
    reasons: { Speed: 4, Coffee: 2, Staff: 0 },
    latest: [
      ["Tarek Aoun", "Wrong order", false],
      ["Nour Khalil", "Slow service", true],
      ["Sami Daher", "Slow service", true],
    ],
  },
];

export const isLow = (average) => average < 4;
