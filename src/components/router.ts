import { LitElement, css, html, nothing, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";

import { ServiceError, config, routing, type RoutingResponse, type RoutingRoute } from "@maptiler/client"; // @TODO replace with @maptiler/sdk when routing is available there
import type { ApiErrorCode, DistanceUnit, Locale, SimpleLocale } from "../types.js";
import styles from "./router.css?inline";

import "./configuration.js";
import type { MaptilerRoutingConfiguration } from "./configuration.js";
import "./route-tile.js";

type Prop = keyof MaptilerRoutingRouter;

@customElement("maptiler-routing-router")
export class MaptilerRoutingRouter extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) distanceUnit: DistanceUnit = "km";
  @property({ type: String }) locale: Locale = "en-150";

  @state() input?: MaptilerRoutingConfiguration.ValidConfig = {
    profile: "car",
    locations: [],
    carOptions: { mode: "fastest" },
  };
  @state() loadingPromise?: Promise<RoutingResponse>;
  @state() result?: RoutingResponse = {
    route: {
      summary: {
        cost: 9526.859,
        bbox: [14.380923, 49.158778, 16.615036, 50.099837],
        totalTime: 8607.968,
        totalLength: 217.995,
        toll: true,
        highway: true,
        ferry: false,
      },
      legs: [
        {
          summary: {
            cost: 9526.859,
            bbox: [14.380923, 49.158778, 16.615036, 50.099837],
            totalTime: 8607.968,
            totalLength: 217.995,
            toll: true,
            highway: true,
            ferry: false,
          },
          steps: [
            {
              time: 62.883,
              length: 0.213,
              streetName: "Staroměstské náměstí",
              maneuver: {
                instruction: "Drive north on Staroměstské náměstí.",
                type: "start",
              },
            },
            {
              time: 31.965,
              length: 0.124,
              streetName: "Masná",
              maneuver: {
                instruction: "Bear right onto Masná.",
                turnAngle: 24,
                type: "slightRightTurn",
              },
            },
            {
              time: 32.563,
              length: 0.122,
              streetName: "Masná",
              maneuver: {
                instruction: "Turn left to stay on Masná.",
                turnAngle: -85,
                type: "leftTurn",
              },
            },
            {
              time: 10.59,
              length: 0.041,
              streetName: "Masná",
              maneuver: {
                instruction: "Keep left to stay on Masná.",
                turnAngle: -9,
                type: "continue",
              },
            },
            {
              time: 24.109,
              length: 0.084,
              streetName: "Rybná",
              maneuver: {
                instruction: "Turn left onto Rybná.",
                turnAngle: 292,
                type: "leftTurn",
              },
            },
            {
              time: 43.2,
              length: 0.152,
              streetName: "Dlouhá",
              maneuver: {
                instruction: "Turn right onto Dlouhá.",
                turnAngle: -257,
                type: "rightTurn",
              },
            },
            {
              time: 60.95,
              length: 0.21,
              streetName: "Revoluční",
              maneuver: {
                instruction: "Turn left onto Revoluční.",
                turnAngle: 250,
                type: "leftTurn",
              },
            },
            {
              time: 148.97,
              length: 0.975,
              streetName: "Štefánikův most",
              maneuver: {
                instruction: "Continue on Štefánikův most.",
                turnAngle: 3,
                type: "continue",
              },
            },
            {
              time: 105.366,
              length: 0.694,
              streetName: "Milady Horákové/6",
              maneuver: {
                instruction: "Turn left onto Milady Horákové/6.",
                turnAngle: -56,
                type: "leftTurn",
              },
            },
            {
              time: 545.508,
              length: 8.706,
              streetName: "MO",
              maneuver: {
                instruction: "Turn right to take the Městský okruh ramp toward Karlovy Vary/Břevnov.",
                turnAngle: 33,
              },
            },
            {
              time: 324.039,
              length: 5.442,
              streetName: "MO",
              maneuver: {
                instruction: "Keep left to stay on MO toward Brno.",
                turnAngle: -3,
                type: "continue",
              },
            },
            {
              time: 6587.336,
              length: 196.302,
              streetName: "8",
              maneuver: {
                instruction: "Take the exit toward Brno.",
                turnAngle: 5,
              },
              details: {
                toll: true,
                highway: true,
              },
            },
            {
              time: 68.699,
              length: 1.124,
              streetName: "52/Vídeňská",
              maneuver: {
                instruction: "Take exit 194B toward Brno-centrum.",
                turnAngle: 25,
              },
            },
            {
              time: 31.566,
              length: 0.595,
              streetName: "52/Heršpická",
              maneuver: {
                instruction: "Keep right to take 52/Heršpická.",
                turnAngle: -354,
                type: "continue",
              },
            },
            {
              time: 168.222,
              length: 1.303,
              streetName: "Heršpická/52",
              maneuver: {
                instruction: "Keep right to stay on Heršpická/52.",
                turnAngle: -4,
                type: "continue",
              },
            },
            {
              time: 16.656,
              length: 0.097,
              streetName: "Poříčí/42",
              maneuver: {
                instruction: "Turn right onto Poříčí/42.",
                turnAngle: 86,
                type: "rightTurn",
              },
            },
            {
              time: 22.835,
              length: 0.171,
              streetName: "Opuštěná/42",
              maneuver: {
                instruction: "Keep left to take Opuštěná/42.",
                turnAngle: -8,
                type: "continue",
              },
            },
            {
              time: 96.617,
              length: 0.621,
              streetName: "Uhelná",
              maneuver: {
                instruction: "Turn left onto Uhelná.",
                turnAngle: -56,
                type: "leftTurn",
              },
            },
            {
              time: 46.539,
              length: 0.297,
              streetName: "Úzká",
              maneuver: {
                instruction: "Turn right onto Úzká.",
                turnAngle: 88,
                type: "rightTurn",
              },
            },
            {
              time: 7.379,
              length: 0.023,
              streetName: "Úzká",
              maneuver: {
                instruction: "Continue on Úzká.",
                turnAngle: -4,
                type: "continue",
              },
            },
            {
              time: 38.984,
              length: 0.243,
              streetName: "Dornych",
              maneuver: {
                instruction: "Bear left onto Dornych.",
                turnAngle: 326,
                type: "slightLeftTurn",
              },
            },
            {
              time: 49.446,
              length: 0.171,
              streetName: "Nádražní",
              maneuver: {
                instruction: "Turn left onto Nádražní.",
                turnAngle: 284,
                type: "leftTurn",
              },
            },
            {
              time: 22.181,
              length: 0.086,
              streetName: "Benešova",
              maneuver: {
                instruction: "Bear right onto Benešova.",
                turnAngle: -336,
                type: "slightRightTurn",
              },
            },
            {
              time: 20.468,
              length: 0.058,
              streetName: "Benešova",
              maneuver: {
                instruction: "Turn left to stay on Benešova.",
                turnAngle: 268,
                type: "leftTurn",
              },
            },
            {
              time: 40.887,
              length: 0.138,
              streetName: "Novobranská",
              maneuver: {
                instruction: "Turn left onto Novobranská.",
                turnAngle: -90,
                type: "leftTurn",
              },
            },
            {
              time: 0,
              length: 0,
              maneuver: {
                instruction: "You have arrived at your destination.",
                type: "destination",
              },
            },
          ],
        },
      ],
    },
    alternates: [
      {
        summary: {
          cost: 14108.782,
          bbox: [14.421313, 49.191655, 16.61645, 50.149741],
          totalTime: 13460.663,
          totalLength: 250.777,
          toll: true,
          highway: true,
          ferry: false,
        },
        legs: [
          {
            summary: {
              cost: 14108.782,
              bbox: [14.421313, 49.191655, 16.61645, 50.149741],
              totalTime: 13460.663,
              totalLength: 250.777,
              toll: true,
              highway: true,
              ferry: false,
            },
            steps: [
              {
                time: 62.883,
                length: 0.213,
                streetName: "Staroměstské náměstí",
                maneuver: {
                  instruction: "Drive north on Staroměstské náměstí.",
                  type: "start",
                },
              },
              {
                time: 31.965,
                length: 0.124,
                streetName: "Masná",
                maneuver: {
                  instruction: "Bear right onto Masná.",
                  turnAngle: 24,
                  type: "slightRightTurn",
                },
              },
              {
                time: 32.563,
                length: 0.122,
                streetName: "Masná",
                maneuver: {
                  instruction: "Turn left to stay on Masná.",
                  turnAngle: -85,
                  type: "leftTurn",
                },
              },
              {
                time: 10.59,
                length: 0.041,
                streetName: "Masná",
                maneuver: {
                  instruction: "Keep left to stay on Masná.",
                  turnAngle: -9,
                  type: "continue",
                },
              },
              {
                time: 24.109,
                length: 0.084,
                streetName: "Rybná",
                maneuver: {
                  instruction: "Turn left onto Rybná.",
                  turnAngle: 292,
                  type: "leftTurn",
                },
              },
              {
                time: 43.2,
                length: 0.152,
                streetName: "Dlouhá",
                maneuver: {
                  instruction: "Turn right onto Dlouhá.",
                  turnAngle: -257,
                  type: "rightTurn",
                },
              },
              {
                time: 60.95,
                length: 0.21,
                streetName: "Revoluční",
                maneuver: {
                  instruction: "Turn left onto Revoluční.",
                  turnAngle: 250,
                  type: "leftTurn",
                },
              },
              {
                time: 47.26,
                length: 0.312,
                streetName: "Štefánikův most",
                maneuver: {
                  instruction: "Continue on Štefánikův most.",
                  turnAngle: 3,
                  type: "continue",
                },
              },
              {
                time: 806.688,
                length: 7.16,
                streetName: "nábřeží Kapitána Jaroše",
                maneuver: {
                  instruction: "Turn right onto nábřeží Kapitána Jaroše.",
                  turnAngle: -278,
                  type: "rightTurn",
                },
              },
              {
                time: 25.509,
                length: 0.263,
                maneuver: {
                  instruction: "Take the Veselská exit toward Hradec Králové/Mladá Boleslav.",
                  turnAngle: 4,
                },
              },
              {
                time: 181.455,
                length: 3.203,
                streetName: "601/E 55/Kbelská",
                maneuver: {
                  instruction: "Keep right to take 601/E 55/Kbelská toward Mladá Boleslav/Hradec Králové.",
                  turnAngle: 6,
                  type: "continue",
                },
              },
              {
                time: 226.899,
                length: 4.348,
                streetName: "10M",
                maneuver: {
                  instruction: "Keep right to take 10M toward Hradec Králové/Brno.",
                  turnAngle: 9,
                  type: "continue",
                },
              },
              {
                time: 21.738,
                length: 0.332,
                streetName: "E 55",
                maneuver: {
                  instruction: "Take exit 1 onto D0/Pražský okruh toward Brno/Hradec Králové.",
                  turnAngle: 1,
                },
              },
              {
                time: 76.817,
                length: 1.648,
                streetName: "D0/E 55/E 65/Pražský okruh",
                maneuver: {
                  instruction: "Take the D0/Pražský okruh ramp toward Plzeň/Brno/Hradec Králové.",
                  turnAngle: 8,
                },
                details: {
                  highway: true,
                },
              },
              {
                time: 14.148,
                length: 0.216,
                maneuver: {
                  instruction: "Take exit 60 onto D11 toward Wrocław/Hradec Králové.",
                  turnAngle: 6,
                },
              },
              {
                time: 2813.245,
                length: 84.75,
                streetName: "D11/E 67",
                maneuver: {
                  instruction: "Keep left to take D11/E 67 toward Wrocław/Hradec Králové.",
                  turnAngle: -1,
                  type: "continue",
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 1067.52,
                length: 32.222,
                streetName: "D35/E 442",
                maneuver: {
                  instruction: "Take exit 84 onto D 35 toward Olomouc/Pardubice/Hradec Králové.",
                  turnAngle: 8,
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 76.392,
                length: 0.81,
                streetName: "E 442",
                maneuver: {
                  instruction: "Take the exit.",
                  turnAngle: 4,
                },
              },
              {
                time: 387.724,
                length: 5.593,
                streetName: "17/E 442",
                maneuver: {
                  instruction: "Turn left toward Olomouc/Vysoké Mýto.",
                  turnAngle: -20,
                  type: "leftTurn",
                },
              },
              {
                time: 193.517,
                length: 2.765,
                streetName: "35",
                maneuver: {
                  instruction: "Turn right toward 35/Olomouc/Vysoké Mýto.",
                  turnAngle: 72,
                  type: "rightTurn",
                },
              },
              {
                time: 12.063,
                length: 0.069,
                streetName: "Hradecká",
                maneuver: {
                  instruction: "Enter Hradecká and take the 4th exit onto 35.",
                  exitNumber: 4,
                  turnAngle: 45,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 220.527,
                length: 3.121,
                streetName: "35",
                maneuver: {
                  instruction: "Exit the roundabout onto 35.",
                  turnAngle: 25,
                  type: "roundaboutExit",
                },
              },
              {
                time: 6.117,
                length: 0.036,
                streetName: "Husova",
                maneuver: {
                  instruction: "Enter Husova and take the 2nd exit onto Husova/35.",
                  exitNumber: 2,
                  turnAngle: 15,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 854.673,
                length: 12.302,
                streetName: "35",
                maneuver: {
                  instruction: "Exit the roundabout onto Husova/35. Continue on 35.",
                  turnAngle: -17,
                  type: "roundaboutExit",
                },
              },
              {
                time: 7.387,
                length: 0.037,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto Sokolovská/35/E 442.",
                  exitNumber: 2,
                  turnAngle: 14,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 72.806,
                length: 1.047,
                streetName: "Sokolovská/35/E 442",
                maneuver: {
                  instruction: "Exit the roundabout onto Sokolovská/35/E 442.",
                  turnAngle: 13,
                  type: "roundaboutExit",
                },
              },
              {
                time: 4.711,
                length: 0.024,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto Kpt. Jaroše/35/E 442.",
                  exitNumber: 2,
                  turnAngle: 30,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 759.515,
                length: 16.759,
                streetName: "E 442",
                maneuver: {
                  instruction: "Exit the roundabout onto Kpt. Jaroše/35/E 442. Continue on E 442.",
                  turnAngle: 20,
                  type: "roundaboutExit",
                },
                details: {
                  highway: true,
                },
              },
              {
                time: 22.353,
                length: 0.243,
                maneuver: {
                  instruction: "Take exit 200.",
                  turnAngle: 8,
                },
              },
              {
                time: 11.31,
                length: 0.066,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit toward 43/Brno/Svitavy.",
                  exitNumber: 2,
                  turnAngle: 54,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 246.937,
                length: 3.565,
                streetName: "43/E 461",
                maneuver: {
                  instruction: "Exit the roundabout toward 43/Brno/Svitavy.",
                  turnAngle: -6,
                  type: "roundaboutExit",
                },
              },
              {
                time: 7.886,
                length: 0.043,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit toward 43/Brno/Letovice.",
                  exitNumber: 2,
                  turnAngle: 13,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 1784.105,
                length: 25.741,
                streetName: "43/E 461",
                maneuver: {
                  instruction: "Exit the roundabout toward 43/Brno/Letovice.",
                  turnAngle: -1,
                  type: "roundaboutExit",
                },
              },
              {
                time: 5.847,
                length: 0.029,
                streetName: "Podkostelní náměstí",
                maneuver: {
                  instruction: "Enter Podkostelní náměstí and take the 2nd exit onto 43/E 461.",
                  exitNumber: 2,
                  turnAngle: 31,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 495.478,
                length: 7.147,
                streetName: "43/E 461",
                maneuver: {
                  instruction: "Exit the roundabout onto 43/E 461.",
                  turnAngle: 23,
                  type: "roundaboutExit",
                },
              },
              {
                time: 5.746,
                length: 0.034,
                maneuver: {
                  instruction: "Enter the roundabout and take the 1st exit onto 43/E 461.",
                  exitNumber: 1,
                  turnAngle: 50,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 543.664,
                length: 7.839,
                streetName: "43/E 461",
                maneuver: {
                  instruction: "Exit the roundabout onto 43/E 461.",
                  turnAngle: 68,
                  type: "roundaboutExit",
                },
              },
              {
                time: 4.67,
                length: 0.026,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit toward 43/Brno.",
                  exitNumber: 2,
                  turnAngle: 26,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 1360.413,
                length: 21.907,
                streetName: "43/E 461",
                maneuver: {
                  instruction: "Exit the roundabout toward 43/Brno.",
                  turnAngle: -17,
                  type: "roundaboutExit",
                },
              },
              {
                time: 99.474,
                length: 1.903,
                streetName: "43",
                maneuver: {
                  instruction: "Keep left to stay on 43 toward Praha/Olomouc/Bratislava/Wien.",
                  turnAngle: -3,
                  type: "continue",
                },
              },
              {
                time: 51.048,
                length: 0.407,
                streetName: "42",
                maneuver: {
                  instruction: "Take the exit on the left toward Centrum.",
                  turnAngle: -5,
                },
              },
              {
                time: 26.59,
                length: 0.132,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto Sportovní.",
                  exitNumber: 2,
                  turnAngle: 23,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 372.918,
                length: 2.391,
                streetName: "Sportovní",
                maneuver: {
                  instruction: "Exit the roundabout onto Sportovní.",
                  turnAngle: 31,
                  type: "roundaboutExit",
                },
              },
              {
                time: 17.199,
                length: 0.089,
                streetName: "Bratislavská",
                maneuver: {
                  instruction: "Turn right onto Bratislavská.",
                  turnAngle: 88,
                  type: "rightTurn",
                },
              },
              {
                time: 129.007,
                length: 0.793,
                streetName: "Koliště",
                maneuver: {
                  instruction: "Turn left onto Koliště.",
                  turnAngle: -95,
                  type: "leftTurn",
                },
              },
              {
                time: 49.486,
                length: 0.171,
                streetName: "Nádražní",
                maneuver: {
                  instruction: "Turn right onto Nádražní.",
                  turnAngle: 100,
                  type: "rightTurn",
                },
              },
              {
                time: 22.181,
                length: 0.086,
                streetName: "Benešova",
                maneuver: {
                  instruction: "Bear right onto Benešova.",
                  turnAngle: -336,
                  type: "slightRightTurn",
                },
              },
              {
                time: 20.468,
                length: 0.058,
                streetName: "Benešova",
                maneuver: {
                  instruction: "Turn left to stay on Benešova.",
                  turnAngle: 268,
                  type: "leftTurn",
                },
              },
              {
                time: 40.887,
                length: 0.138,
                streetName: "Novobranská",
                maneuver: {
                  instruction: "Turn left onto Novobranská.",
                  turnAngle: -90,
                  type: "leftTurn",
                },
              },
              {
                time: 0,
                length: 0,
                maneuver: {
                  instruction: "You have arrived at your destination.",
                  type: "destination",
                },
              },
            ],
          },
        ],
      },
      {
        summary: {
          cost: 15137.884,
          bbox: [14.421313, 49.180288, 17.212132, 50.149741],
          totalTime: 14763.608,
          totalLength: 319.733,
          toll: true,
          highway: true,
          ferry: false,
        },
        legs: [
          {
            summary: {
              cost: 15137.884,
              bbox: [14.421313, 49.180288, 17.212132, 50.149741],
              totalTime: 14763.608,
              totalLength: 319.733,
              toll: true,
              highway: true,
              ferry: false,
            },
            steps: [
              {
                time: 62.883,
                length: 0.213,
                streetName: "Staroměstské náměstí",
                maneuver: {
                  instruction: "Drive north on Staroměstské náměstí.",
                  type: "start",
                },
              },
              {
                time: 31.965,
                length: 0.124,
                streetName: "Masná",
                maneuver: {
                  instruction: "Bear right onto Masná.",
                  turnAngle: 24,
                  type: "slightRightTurn",
                },
              },
              {
                time: 32.563,
                length: 0.122,
                streetName: "Masná",
                maneuver: {
                  instruction: "Turn left to stay on Masná.",
                  turnAngle: -85,
                  type: "leftTurn",
                },
              },
              {
                time: 10.59,
                length: 0.041,
                streetName: "Masná",
                maneuver: {
                  instruction: "Keep left to stay on Masná.",
                  turnAngle: -9,
                  type: "continue",
                },
              },
              {
                time: 24.109,
                length: 0.084,
                streetName: "Rybná",
                maneuver: {
                  instruction: "Turn left onto Rybná.",
                  turnAngle: 292,
                  type: "leftTurn",
                },
              },
              {
                time: 43.2,
                length: 0.152,
                streetName: "Dlouhá",
                maneuver: {
                  instruction: "Turn right onto Dlouhá.",
                  turnAngle: -257,
                  type: "rightTurn",
                },
              },
              {
                time: 60.95,
                length: 0.21,
                streetName: "Revoluční",
                maneuver: {
                  instruction: "Turn left onto Revoluční.",
                  turnAngle: 250,
                  type: "leftTurn",
                },
              },
              {
                time: 47.26,
                length: 0.312,
                streetName: "Štefánikův most",
                maneuver: {
                  instruction: "Continue on Štefánikův most.",
                  turnAngle: 3,
                  type: "continue",
                },
              },
              {
                time: 806.688,
                length: 7.16,
                streetName: "nábřeží Kapitána Jaroše",
                maneuver: {
                  instruction: "Turn right onto nábřeží Kapitána Jaroše.",
                  turnAngle: -278,
                  type: "rightTurn",
                },
              },
              {
                time: 25.509,
                length: 0.263,
                maneuver: {
                  instruction: "Take the Veselská exit toward Hradec Králové/Mladá Boleslav.",
                  turnAngle: 4,
                },
              },
              {
                time: 181.455,
                length: 3.203,
                streetName: "601/E 55/Kbelská",
                maneuver: {
                  instruction: "Keep right to take 601/E 55/Kbelská toward Mladá Boleslav/Hradec Králové.",
                  turnAngle: 6,
                  type: "continue",
                },
              },
              {
                time: 226.899,
                length: 4.348,
                streetName: "10M",
                maneuver: {
                  instruction: "Keep right to take 10M toward Hradec Králové/Brno.",
                  turnAngle: 9,
                  type: "continue",
                },
              },
              {
                time: 21.738,
                length: 0.332,
                streetName: "E 55",
                maneuver: {
                  instruction: "Take exit 1 onto D0/Pražský okruh toward Brno/Hradec Králové.",
                  turnAngle: 1,
                },
              },
              {
                time: 76.817,
                length: 1.648,
                streetName: "D0/E 55/E 65/Pražský okruh",
                maneuver: {
                  instruction: "Take the D0/Pražský okruh ramp toward Plzeň/Brno/Hradec Králové.",
                  turnAngle: 8,
                },
                details: {
                  highway: true,
                },
              },
              {
                time: 14.148,
                length: 0.216,
                maneuver: {
                  instruction: "Take exit 60 onto D11 toward Wrocław/Hradec Králové.",
                  turnAngle: 6,
                },
              },
              {
                time: 2813.245,
                length: 84.75,
                streetName: "D11/E 67",
                maneuver: {
                  instruction: "Keep left to take D11/E 67 toward Wrocław/Hradec Králové.",
                  turnAngle: -1,
                  type: "continue",
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 1067.52,
                length: 32.222,
                streetName: "D35/E 442",
                maneuver: {
                  instruction: "Take exit 84 onto D 35 toward Olomouc/Pardubice/Hradec Králové.",
                  turnAngle: 8,
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 76.392,
                length: 0.81,
                streetName: "E 442",
                maneuver: {
                  instruction: "Take the exit.",
                  turnAngle: 4,
                },
              },
              {
                time: 387.724,
                length: 5.593,
                streetName: "17/E 442",
                maneuver: {
                  instruction: "Turn left toward Olomouc/Vysoké Mýto.",
                  turnAngle: -20,
                  type: "leftTurn",
                },
              },
              {
                time: 193.517,
                length: 2.765,
                streetName: "35",
                maneuver: {
                  instruction: "Turn right toward 35/Olomouc/Vysoké Mýto.",
                  turnAngle: 72,
                  type: "rightTurn",
                },
              },
              {
                time: 12.063,
                length: 0.069,
                streetName: "Hradecká",
                maneuver: {
                  instruction: "Enter Hradecká and take the 4th exit onto 35.",
                  exitNumber: 4,
                  turnAngle: 45,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 220.527,
                length: 3.121,
                streetName: "35",
                maneuver: {
                  instruction: "Exit the roundabout onto 35.",
                  turnAngle: 25,
                  type: "roundaboutExit",
                },
              },
              {
                time: 6.117,
                length: 0.036,
                streetName: "Husova",
                maneuver: {
                  instruction: "Enter Husova and take the 2nd exit onto Husova/35.",
                  exitNumber: 2,
                  turnAngle: 15,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 854.673,
                length: 12.302,
                streetName: "35",
                maneuver: {
                  instruction: "Exit the roundabout onto Husova/35. Continue on 35.",
                  turnAngle: -17,
                  type: "roundaboutExit",
                },
              },
              {
                time: 7.387,
                length: 0.037,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto Sokolovská/35/E 442.",
                  exitNumber: 2,
                  turnAngle: 14,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 72.806,
                length: 1.047,
                streetName: "Sokolovská/35/E 442",
                maneuver: {
                  instruction: "Exit the roundabout onto Sokolovská/35/E 442.",
                  turnAngle: 13,
                  type: "roundaboutExit",
                },
              },
              {
                time: 4.711,
                length: 0.024,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto Kpt. Jaroše/35/E 442.",
                  exitNumber: 2,
                  turnAngle: 30,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 759.515,
                length: 16.759,
                streetName: "E 442",
                maneuver: {
                  instruction: "Exit the roundabout onto Kpt. Jaroše/35/E 442. Continue on E 442.",
                  turnAngle: 20,
                  type: "roundaboutExit",
                },
                details: {
                  highway: true,
                },
              },
              {
                time: 22.353,
                length: 0.243,
                maneuver: {
                  instruction: "Take exit 200.",
                  turnAngle: 8,
                },
              },
              {
                time: 24.008,
                length: 0.142,
                maneuver: {
                  instruction: "Enter the roundabout and take the 3rd exit toward 35/Olomouc/Moravská Třebová.",
                  exitNumber: 3,
                  turnAngle: 54,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 250.067,
                length: 3.61,
                streetName: "35/E 442",
                maneuver: {
                  instruction: "Exit the roundabout toward 35/Olomouc/Moravská Třebová.",
                  turnAngle: 19,
                  type: "roundaboutExit",
                },
              },
              {
                time: 3.827,
                length: 0.021,
                maneuver: {
                  instruction: "Enter the roundabout and take the 1st exit toward Olomouc/Moravská Třebová.",
                  exitNumber: 1,
                  turnAngle: 12,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 769.315,
                length: 11.107,
                streetName: "35/E 442",
                maneuver: {
                  instruction: "Exit the roundabout toward Olomouc/Moravská Třebová.",
                  turnAngle: 16,
                  type: "roundaboutExit",
                },
              },
              {
                time: 5.745,
                length: 0.027,
                maneuver: {
                  instruction: "Enter the roundabout and take the 2nd exit onto 35/E 442.",
                  exitNumber: 2,
                  turnAngle: 36,
                  type: "roundaboutEnter",
                },
              },
              {
                time: 1440.327,
                length: 20.796,
                streetName: "35/E 442",
                maneuver: {
                  instruction: "Exit the roundabout onto 35/E 442.",
                  turnAngle: 16,
                  type: "roundaboutExit",
                },
              },
              {
                time: 1089.092,
                length: 32.168,
                streetName: "E 442",
                maneuver: {
                  instruction: "Take the exit.",
                  turnAngle: 11,
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 26.435,
                length: 0.323,
                maneuver: {
                  instruction: "Take exit 267.",
                  turnAngle: 3,
                },
              },
              {
                time: 1344.446,
                length: 38.569,
                streetName: "D46",
                maneuver: {
                  instruction: "Keep right to take D46 toward Prostějov/Vyškov/Brno/Praha.",
                  turnAngle: 2,
                  type: "continue",
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 862.129,
                length: 25.872,
                streetName: "D1/E 462",
                maneuver: {
                  instruction: "Keep left to take D1/E 462 toward Brno/Vyškov.",
                  turnAngle: 2,
                  type: "continue",
                },
                details: {
                  toll: true,
                  highway: true,
                },
              },
              {
                time: 275.446,
                length: 5.149,
                streetName: "50",
                maneuver: {
                  instruction: "Take exit 203 onto 50 toward Svitavy/Brno-centrum.",
                  turnAngle: 3,
                },
              },
              {
                time: 258.399,
                length: 2.58,
                streetName: "42",
                maneuver: {
                  instruction: "Continue toward Centrum/Výstaviště BVV.",
                  turnAngle: 0,
                  type: "continue",
                },
              },
              {
                time: 116.044,
                length: 0.703,
                streetName: "Dornych",
                maneuver: {
                  instruction: "Turn right onto Dornych.",
                  turnAngle: 60,
                  type: "rightTurn",
                },
              },
              {
                time: 49.446,
                length: 0.171,
                streetName: "Nádražní",
                maneuver: {
                  instruction: "Turn left onto Nádražní.",
                  turnAngle: 284,
                  type: "leftTurn",
                },
              },
              {
                time: 22.181,
                length: 0.086,
                streetName: "Benešova",
                maneuver: {
                  instruction: "Bear right onto Benešova.",
                  turnAngle: -336,
                  type: "slightRightTurn",
                },
              },
              {
                time: 20.468,
                length: 0.058,
                streetName: "Benešova",
                maneuver: {
                  instruction: "Turn left to stay on Benešova.",
                  turnAngle: 268,
                  type: "leftTurn",
                },
              },
              {
                time: 40.887,
                length: 0.138,
                streetName: "Novobranská",
                maneuver: {
                  instruction: "Turn left onto Novobranská.",
                  turnAngle: -90,
                  type: "leftTurn",
                },
              },
              {
                time: 0,
                length: 0,
                maneuver: {
                  instruction: "You have arrived at your destination.",
                  type: "destination",
                },
              },
            ],
          },
        ],
      },
    ],
  } as unknown as RoutingResponse;
  @state() selectedRoute?: RoutingRoute;
  @state() errorCode?: ApiErrorCode;

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  #handleConfigurationValid(e: MaptilerRoutingConfiguration.ConfigValidEvent) {
    this.input = e.detail;
  }

  #handleConfigurationInvalid() {
    this.input = undefined;
  }

  #handleRouteTileOuterClick(route: RoutingRoute) {
    this.selectedRoute = route;
  }

  #getApiLanguage(): SimpleLocale {
    let locale: string | string[] = this.locale;
    if (Array.isArray(locale)) {
      locale = locale[locale.length - 1];
    }
    return locale.split(/\W/)[0] as SimpleLocale;
  }

  async #requestRoutes() {
    if (!this.input) {
      this.result = undefined;
      return;
    }

    try {
      const promise = routing.directionsPost({
        locations: this.input.locations,
        profile: this.input.profile,
        response: {
          units: this.distanceUnit,
          language: this.#getApiLanguage(),
          alternates: 2,
        },
        // departureTime: "2022-02-02T22:22",
        profileOptions: this.input.carOptions,
      });

      this.loadingPromise = promise;
      const result = await promise;
      if (this.loadingPromise !== promise) return;
      this.result = result;
    } catch (err: unknown) {
      if (err instanceof ServiceError) {
        const res = (await err.res.json()) as { code: string; message: string };
        this.errorCode = res.code as ApiErrorCode;
        console.error("[@maptiler/routing-control] Error when fetching routing results:", res.message);
      } else {
        throw err;
      }
    }
  }

  willUpdate(changedProperties: Map<string, unknown>) {
    if (!this.#isInitialized) return;

    if ((["input", "distanceUnit", "locale"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.input) {
        void this.#requestRoutes();
      } else {
        this.result = undefined;
      }
    }

    if ((["loadingPromise"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && this.loadingPromise) {
      this.result = undefined;
      this.errorCode = undefined;
    }

    if ((["result"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.result) {
        this.loadingPromise = undefined;
        this.selectedRoute = this.result.route;
      } else {
        this.selectedRoute = undefined;
      }
    }

    if ((["errorCode"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && this.errorCode) {
      this.loadingPromise = undefined;
    }
  }

  render() {
    /* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-non-null-assertion */
    return html`
      <maptiler-routing-configuration
        apiKey=${config.apiKey}
        @configvalid=${this.#handleConfigurationValid}
        @configinvalid=${this.#handleConfigurationInvalid}
      ></maptiler-routing-configuration>

      ${this.errorCode
        ? `ERROR ${this.errorCode}`
        : this.result !== undefined
          ? html`
              <maptiler-routing-route-tile
                ?selected=${this.result.route === this.selectedRoute}
                .route=${this.result.route}
                .distanceUnit=${this.distanceUnit}
                .locale=${this.locale}
                .profile=${this.input?.profile}
                .departureTime=${this.input?.departureTime}
                @outerclick=${() => {
                  this.#handleRouteTileOuterClick(this.result!.route);
                }}
                @innerclick=${() => {
                  console.log("SSD clicked on route inner", this.result?.route);
                }}
              ></maptiler-routing-route-tile>
              ${this.result.alternates?.map(
                (route) => html`
                  <maptiler-routing-route-tile
                    ?selected=${route === this.selectedRoute}
                    .route=${route}
                    .distanceUnit=${this.distanceUnit}
                    .locale=${this.locale}
                    .profile=${this.input?.profile}
                    .departureTime=${this.input?.departureTime}
                    @outerclick=${() => {
                      this.#handleRouteTileOuterClick(route);
                    }}
                    @innerclick=${() => {
                      console.log("SSD clicked on route inner", route);
                    }}
                  ></maptiler-routing-route-tile>
                `,
              )}
            `
          : this.loadingPromise
            ? "LOADING"
            : nothing}
    `;
    /* eslint-enable @typescript-eslint/unbound-method, @typescript-eslint/no-non-null-assertion */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-router": MaptilerRoutingRouter;
  }
}
