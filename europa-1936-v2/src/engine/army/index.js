// Armáda (M18): veřejné rozhraní. Vnitřní moduly (movement, combat, supply …) si engine volá sám přes system.js.
export * from './commands.js';
export * from './selectors.js';
export { deriveStats, validateTemplate, divisionName, templateUnits } from './stats.js';
export { findPath, pathHours, railLevel, stepHoursFor } from './paths.js';
export { C as ARMY, xpLevel, XP_NAMES } from './constants.js';
export { PLAN_MODES, MODE_NAMES } from './plans.js';
export { genLevel, xpForLevel, genMods, traitProgress, traitToEarn } from './leaders.js';
export { supplyFlow } from './supply.js';
export { freeMap, inPocket, surrenders } from './pockets.js';   // P24: obklíčení
export { logNeed, logRatios, builtRailEdges, nearTrack, divCount } from './logistics.js';   // S6
export { geo, adjacency } from './geo.js';
export { marchEta, marchPreview } from './march.js';
export { GEN_HIRE, hireCost, hireBlock, hireGeneral, promoteBlock, promoteGeneral, aiHireGenerals } from './hire.js';   // P12
export { TRAINS, trainsOf, trainById, railDistances, trainHours, trainBlock, deployTrain, moveTrainBlock, moveTrain, disbandTrain, railGunBonus, trainGarrison, trainsView } from './trains.js';   // P19
export { TRAIN_IDS } from '../../data/army/trains.js';
