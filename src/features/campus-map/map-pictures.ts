import type { ImageSourcePropType } from "react-native";

// The building pictures drawn by scripts/render-campus-map.mjs: white on transparent, coloured by
// the map (Image tintColor). One per building id in src/constants/campus-buildings.ts, plus the
// unnamed annex. map-pictures.test.ts checks every building has one and that they still match
// the outlines. Pictures are JavaScript-side assets, so they ship in an over-the-air update.
export const BUILDING_PICTURES: Readonly<Record<string, ImageSourcePropType>> = {
  "A": require("../../../assets/campus-map/A.png"),
  "B": require("../../../assets/campus-map/B.png"),
  "C/D": require("../../../assets/campus-map/C-D.png"),
  "E": require("../../../assets/campus-map/E.png"),
  "F": require("../../../assets/campus-map/F.png"),
  "G": require("../../../assets/campus-map/G.png"),
  "H": require("../../../assets/campus-map/H.png"),
  "I": require("../../../assets/campus-map/I.png"),
  "J": require("../../../assets/campus-map/J.png"),
  "K": require("../../../assets/campus-map/K.png"),
  "L": require("../../../assets/campus-map/L.png"),
  "M": require("../../../assets/campus-map/M.png"),
  "N": require("../../../assets/campus-map/N.png"),
  "O": require("../../../assets/campus-map/O.png"),
  "P": require("../../../assets/campus-map/P.png"),
  "Q": require("../../../assets/campus-map/Q.png"),
};

export const ANNEX_PICTURE: ImageSourcePropType = require("../../../assets/campus-map/annex.png");
