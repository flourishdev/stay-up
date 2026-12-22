// One pure rules entry point for both runtimes; keep the original geometry and data single-sourced.
export {
  houseGeometry,
  validateHouseGeometry,
} from "../../apps/game/src/house-geometry";
export {
  houseDoors,
  initialHouseDoorStates,
  nearbyHouseDoor,
  toggleHouseDoor,
  type HouseDoorStates,
} from "../../apps/game/src/house-doors";
export {
  houseMovementSolids,
  moveInHouse,
  resolveClosingHouseDoor,
} from "../../apps/game/src/house-movement";
export {
  advanceDoor,
  doorOpenFraction,
} from "../../apps/game/src/door-transitions";
export { displacement, houseMovementSpeed } from "./house-motion";
