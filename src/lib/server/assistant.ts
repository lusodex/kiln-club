import type { NeuralNetwork } from '@nlpjs/neural';
import type { Faq } from '../classes.ts';

// Small, offline intent model. The only outputs are the IDs of public, staff-approved answers.
const examples = {
  materials: [
    'clay provided',
    'tools provided',
    'clay in class fee',
    'does the studio supply tools',
    'included materials',
    'tools included in price',
    'provide the clay',
    'clay and tools',
    'need bring clay',
    'bring own tools',
    'are materials included',
    'do you supply clay',
    'are tools available'
  ],
  arrival: [
    'arrive early',
    'arrival time',
    'what time should we get there',
    'how early arrive',
    'when should i come',
    'how soon before class',
    'arrive before workshop',
    'when do we show up',
    'get there early'
  ],
  clothing: [
    'wear to studio',
    'clothes for class',
    'shoes',
    'outfit',
    'what to wear',
    'clothing recommended',
    'dress for workshop',
    'what should we wear',
    'do you have aprons',
    'apron provided'
  ],
  directions: [
    'directions',
    'address',
    'where is kiln club',
    'where is studio located',
    'how do i get to studio',
    'where are you',
    'location of studio',
    'find the studio',
    'studio address',
    'where is the class'
  ],
  length: [
    'class duration',
    'how long does workshop last',
    'how long is class',
    'how many hours',
    'workshop length',
    'how long are workshops',
    'how much time does class take',
    'how long does it take'
  ]
};
const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) || [];
const features = (tokens: string[]) => Object.fromEntries(tokens.map((t) => [t, 1]));
const corpus = Object.entries(examples).flatMap(([topic, phrases]) =>
  phrases.map((phrase) => ({ input: features(words(phrase)), output: { [topic]: 1 } }))
);
const vocabulary = new Set([
  ...corpus.flatMap((item) => Object.keys(item.input)),
  ...words(
    'hi hello thanks thank you please could can would me us my our a an need tell if there all classes with included for beginners wheel throwing pottery lesson lessons supplied supplies is it when should i do we have to by and are they any your cost'
  )
]);
let model: NeuralNetwork;
export type Provider = (question: string, entries: Faq[]) => Promise<string | null>;

export const classify: Provider = async (question, entries) => {
  if (!model) {
    const { NeuralNetwork } = await import('@nlpjs/neural');
    model = new NeuralNetwork();
    model.train(corpus);
  }
  const scores = Object.entries(model.run(features(words(question)))).sort((a, b) => b[1] - a[1]);
  const [topic, score] = scores[0];
  if (score < 0.53 || score - scores[1][1] < 0.35) return null;
  return entries.some((f) => f.topic === topic) ? topic : null;
};

// Unknown vocabulary, personal data, multiple intents and change requests go to a person
// before classification. A confident score alone cannot authorize a reply.
export function permittedQuestion(question: string) {
  if (question.length > 150 || !/^[a-z ,.'’!-]+\??$/i.test(question)) return false;
  const tokens = words(question);
  if (tokens.some((t) => !vocabulary.has(t))) return false;
  const topics = [
    /\b(clay|tools|materials)\b.*\b(bring|supply|supplied|included|provided|available|fee|price|cost)\b|\b(bring|supply|provide|included)\b.*\b(clay|tools|materials)\b/,
    /\b(wear|clothes|clothing|outfit|dress|shoes|aprons?)\b/,
    /\b(duration|length|how long|how many hours|how much time)\b/,
    /\b(where|location|address|directions|find|get to)\b/,
    /\b(arrive|arrival|early|get there|show up|before class|when should i come)\b/
  ];
  const plain = tokens.join(' ');
  return (
    topics.filter((pattern) => pattern.test(plain)).length === 1 &&
    !/\b(my|our) (class|workshop|lesson)\b/.test(plain)
  );
}
