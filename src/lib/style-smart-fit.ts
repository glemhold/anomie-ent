
export type FitCategory =
  | "Tops"
  | "Bottoms"
  | "Shoes"
  | "Accessories";

export type FitModel = "male" | "female";

export type SmartFitPosition = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

type FitTemplate = Record<
  FitCategory,
  SmartFitPosition
>;

const FIT_TEMPLATES: Record<FitModel, FitTemplate> = {
  male: {
    Tops: {
      x: 50,
      y: 33,
      width: 47,
      height: 30,
      rotation: 0,
    },
    Bottoms: {
      x: 50,
      y: 66,
      width: 48,
      height: 37,
      rotation: 0,
    },
    Shoes: {
      x: 50,
      y: 89,
      width: 29,
      height: 12,
      rotation: 0,
    },
    Accessories: {
      x: 50,
      y: 16,
      width: 27,
      height: 15,
      rotation: 0,
    },
  },

  female: {
    Tops: {
      x: 50,
      y: 33,
      width: 45,
      height: 30,
      rotation: 0,
    },
    Bottoms: {
      x: 50,
      y: 66,
      width: 47,
      height: 37,
      rotation: 0,
    },
    Shoes: {
      x: 50,
      y: 89,
      width: 28,
      height: 12,
      rotation: 0,
    },
    Accessories: {
      x: 50,
      y: 16,
      width: 26,
      height: 15,
      rotation: 0,
    },
  },
};

export function getSmartFitPosition(
  category: FitCategory,
  model: FitModel,
): SmartFitPosition {
  return { ...FIT_TEMPLATES[model][category] };
}
