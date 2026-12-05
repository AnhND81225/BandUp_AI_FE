export const WRITING_TASKS = {
  task1: {
    number: 1,
    title: "Writing Task 1 · Commuting Trends",
    prompt:
      "The table shows the percentage of commuters using four modes of transport in a city in 2010 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
    minWords: 150,
    minutes: 20,
    ideas: [
      "+ Public transport gained share overall",
      "+ Car use fell by 15 percentage points",
      "+ Cycling doubled over the period",
    ],
    outline: [
      ["1. Introduction", "Paraphrase what the table measures and its time period"],
      ["2. Overview", "Describe the main shifts without an opinion or explanation"],
      ["3. Key Comparisons", "Compare figures and support trends with accurate data"],
    ],
  },
  task2: {
    number: 2,
    title: "Writing Task 2 · Urban Transport Essay",
    prompt:
      "Some people believe governments should invest in public transport rather than building wider roads. To what extent do you agree or disagree?",
    minWords: 250,
    minutes: 25,
    ideas: [
      "+ Rail reduces peak-hour emissions per commuter",
      "+ Wider roads induce more private car demand",
      "+ Rural areas still need basic road maintenance",
    ],
    outline: [
      ["1. Intro & Thesis", "Paraphrase + largely agree with transit priority"],
      ["2. Body 1: Induced Demand", "Why road widening fails long-term"],
      ["3. Body 2: Transit Efficiency", "Concession on rural roads + rail benefits"],
    ],
  },
};
export const TASK1_TRANSPORT_DATA = [
  ["Car", 60, 45],
  ["Bus", 20, 25],
  ["Rail", 15, 20],
  ["Bicycle", 5, 10],
] as const;
