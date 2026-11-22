// The Angular path ("full stack from a pythonist's side", seen from the frontend): eight gothic lands.
import type { Region } from '../types';
import { jsCore } from './js-core';
import { typescriptRegion } from './typescript';
import { htmlCssRegion } from './htmlcss';
import { angularRegion } from './angular';
import { reactivityRegion } from './reactivity';
import { wharfRegion } from './wharf';
import { clinicRegion } from './clinic';
import { clocktowerRegion } from './clocktower';

export const ANGULAR_REGIONS: Region[] = [jsCore, typescriptRegion, htmlCssRegion, angularRegion, reactivityRegion, wharfRegion, clinicRegion, clocktowerRegion];
