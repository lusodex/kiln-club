declare global {
  namespace App {
    interface Locals {
      visitor: import('./lib/server/studio').Visitor;
      staff: boolean;
    }
  }
}
export {};
