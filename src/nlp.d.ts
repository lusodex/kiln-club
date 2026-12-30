declare module '@nlpjs/neural' {
  export class NeuralNetwork {
    train(data: { input: Record<string, number>; output: Record<string, number> }[]): void;
    run(input: Record<string, number>): Record<string, number>;
  }
}
