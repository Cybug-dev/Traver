import { nigeriaStates } from "./nigeriaStates.js";

export { nigeriaStates };

export type NigeriaState = (typeof nigeriaStates)[number];

export function isNigeriaState(value: unknown): value is NigeriaState {
  return nigeriaStates.some((state) => state === value);
}
